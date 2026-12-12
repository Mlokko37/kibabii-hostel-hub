import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({
            request,
          })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // Refresh the session
  const { data: { user } } = await supabase.auth.getUser()
  let accountRole: string | null = null;

  if (
    user &&
    request.nextUrl.pathname !== '/account-disabled' &&
    request.nextUrl.pathname !== '/setup-required'
  ) {
    const { data: account, error } = await supabase
      .from('users')
      .select('role, account_status, caretaker_type, tenant_type, student_id_number, gender, course, age, student_id_card_path, student_id_card_back_path, national_id_path, national_id_back_path')
      .eq('id', user.id)
      .maybeSingle()

    if (error) {
      if (
        (error.code === '42703' && (
          error.message.includes('student_id_number') ||
          error.message.includes('caretaker_type') ||
          error.message.includes('tenant_type') ||
          error.message.includes('student_id_card_back_path') ||
          error.message.includes('national_id_back_path')
        )) ||
        error.code === '42P01'
      ) {
        const url = request.nextUrl.clone()
        url.pathname = '/setup-required'
        url.search = ''
        return NextResponse.redirect(url)
      }
      throw new Error(`Unable to verify account profile: ${error.message}`)
    }

    accountRole = account?.role ?? null;

    if (account?.account_status === 'suspended' || account?.account_status === 'deleted') {
      await supabase.auth.signOut({ scope: 'local' })
      const url = request.nextUrl.clone()
      url.pathname = '/account-disabled'
      url.search = ''
      return NextResponse.redirect(url)
    }

    const missingStudentDetails = account?.role === 'student' && (
      !account.student_id_number ||
      !account.gender ||
      !account.course ||
      !account.age ||
      !account.student_id_card_path ||
      !account.student_id_card_back_path
    )
    const missingNationalId = account && account.role !== 'student' && (
      !account.national_id_path ||
      !account.national_id_back_path
    )
    const missingAccountType =
      (account?.role === 'caretaker' && !account.caretaker_type) ||
      (account?.role === 'tenant' && !account.tenant_type)

    if (
      account &&
      request.nextUrl.pathname !== '/dashboard/profile' &&
      (missingStudentDetails || missingNationalId || missingAccountType)
    ) {
      const url = request.nextUrl.clone()
      url.pathname = '/dashboard/profile'
      url.search = ''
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

  const pathname = request.nextUrl.pathname;
  if (
    pathname !== '/setup-required' &&
    pathname !== '/maintenance' &&
    pathname !== '/registration-paused' &&
    pathname !== '/api/monitor/heartbeat'
  ) {
    const { data: config, error: configError } = await supabase
      .from('system_public_config')
      .select('maintenance_mode, registration_enabled')
      .maybeSingle();

    if (configError) {
      if (configError.code === '42P01') {
        const url = request.nextUrl.clone();
        url.pathname = '/setup-required';
        url.search = '';
        return NextResponse.redirect(url);
      }
      throw new Error(`Unable to load public system settings: ${configError.message}`);
    }

    if (!config) {
      throw new Error('Public system configuration has not been initialized.');
    }

    if (
      config.maintenance_mode &&
      accountRole !== 'admin'
    ) {
      if (pathname.startsWith('/api/')) {
        return NextResponse.json({ error: 'The service is temporarily under maintenance.' }, { status: 503 });
      }
      const url = request.nextUrl.clone();
      url.pathname = '/maintenance';
      url.search = '';
      return NextResponse.redirect(url);
    }

    if (!config.registration_enabled && pathname === '/register') {
      const url = request.nextUrl.clone();
      url.pathname = '/registration-paused';
      url.search = '';
      return NextResponse.redirect(url);
    }
  }

  // Protect the /dashboard routes
  if (!user && request.nextUrl.pathname.startsWith('/dashboard')) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    return NextResponse.redirect(url)
  }

  // Redirect logged-in users away from login/register pages
  if (user && (request.nextUrl.pathname === '/login' || request.nextUrl.pathname === '/register')) {
    const url = request.nextUrl.clone()
    url.pathname = '/dashboard'
    return NextResponse.redirect(url)
  }

  return supabaseResponse
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - images (public images)
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}