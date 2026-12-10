import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return request.cookies.getAll() },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) => supabaseResponse.cookies.set(name, value, options))
        },
      },
    }
  )

  const { data: { user } } = await supabase.auth.getUser()

  if (user && request.nextUrl.pathname !== '/account-disabled') {
    const { data: account, error: accountError } = await supabase
      .from('users')
      .select('account_status, suspended_until')
      .eq('id', user.id)
      .maybeSingle()

    if (accountError) {
      return NextResponse.json({ error: 'Unable to verify account access.' }, { status: 500 })
    }

    if (
      account?.account_status === 'suspended' &&
      account.suspended_until &&
      Date.parse(account.suspended_until) <= Date.now()
    ) {
      const { data: restored, error: restoreError } = await supabase.rpc('restore_expired_account_suspension')
      if (restoreError) {
        return NextResponse.json({ error: 'Unable to refresh expired account access.' }, { status: 500 })
      }
      if (restored) {
        account.account_status = 'active'
        account.suspended_until = null
      } else {
        const { data: refreshedAccount, error: refreshError } = await supabase
          .from('users')
          .select('account_status, suspended_until')
          .eq('id', user.id)
          .maybeSingle()
        if (refreshError) {
          return NextResponse.json({ error: 'Unable to refresh account access.' }, { status: 500 })
        }
        account.account_status = refreshedAccount?.account_status || 'deleted'
        account.suspended_until = refreshedAccount?.suspended_until || null
      }
    }

    if (account?.account_status === 'suspended' || account?.account_status === 'deleted') {
      await supabase.auth.signOut({ scope: 'local' })
      const url = request.nextUrl.clone()
      url.pathname = '/account-disabled'
      url.search = ''
      url.searchParams.set('reason', account.account_status)
      if (account.suspended_until) url.searchParams.set('until', account.suspended_until)
      return NextResponse.redirect(url)
    }

    const isPendingProfileEdit = request.nextUrl.pathname === '/dashboard/profile'
    if (
      account?.account_status === 'pending_approval' &&
      request.nextUrl.pathname !== '/account-pending' &&
      !isPendingProfileEdit
    ) {
      const url = request.nextUrl.clone()
      url.pathname = '/account-pending'
      url.search = ''
      return NextResponse.redirect(url)
    }

    if (request.nextUrl.pathname === '/account-pending' && account?.account_status !== 'pending_approval') {
      const url = request.nextUrl.clone()
      url.pathname = '/dashboard'
      url.search = ''
      return NextResponse.redirect(url)
    }
  }

  if (!user && request.nextUrl.pathname.startsWith('/dashboard')) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    return NextResponse.redirect(url)
  }

  if (user && (request.nextUrl.pathname === '/login' || request.nextUrl.pathname === '/register')) {
    const url = request.nextUrl.clone()
    url.pathname = '/dashboard'
    return NextResponse.redirect(url)
  }

  return supabaseResponse
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
}