'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { CheckCircle2, Eye, EyeOff, ShieldCheck } from '@/components/MaterialIcons'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(false)
  const [isRecovery, setIsRecovery] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const [supabase] = useState(() => createClient())

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        setIsRecovery(true)
        setNotice(null)
        setError(null)
      }
    })

    return () => subscription.unsubscribe()
  }, [supabase])

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setNotice(null)

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (error) {
      setError(error.message)
      setLoading(false)
    } else {
      router.push('/dashboard')
      router.refresh()
    }
  }

  const handlePasswordReset = async () => {
    setError(null)
    setNotice(null)
    if (!email.trim()) {
      setError('Enter your email address and we’ll send you a password reset link.')
      return
    }

    setLoading(true)
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/login`,
    })
    setLoading(false)

    if (error) {
      setError(error.message)
      return
    }

    setNotice('If an account exists for this email, you’ll receive a password reset link shortly.')
  }

  const handlePasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setNotice(null)
    setLoading(true)

    const { error } = await supabase.auth.updateUser({ password })

    if (error) {
      setError(error.message)
      setLoading(false)
      return
    }

    setIsRecovery(false)
    setPassword('')
    setNotice('Your password has been updated. You can now sign in.')
    setLoading(false)
  }

  return (
    <section className="mx-auto grid min-h-[58vh] max-w-6xl items-center gap-7 px-5 py-8 sm:px-8 sm:py-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
      <aside className="rounded-lg bg-[#edf6ff] p-6 sm:p-8">
        <p className="mb-5 inline-flex items-center rounded-full bg-white px-3 py-1 text-[9px] font-bold uppercase tracking-wide text-blue-700">
          <ShieldCheck size={13} /> For the Kibabii community
        </p>
        <h1 className="max-w-sm text-2xl font-bold leading-tight tracking-tight text-slate-900">
          Welcome home, Comrade.
        </h1>
        <p className="mt-3 max-w-md text-xs leading-5 text-slate-600">
          Verified spaces. Clear information. A more confident move.
        </p>
        <ul className="mt-5 space-y-3 text-[10px] leading-4 text-slate-700">
          <li className="flex gap-2.5"><CheckCircle2 size={14} className="mt-0.5 shrink-0 text-blue-600" /><span><strong>Find your space</strong><br />Discover hostels that match your style.</span></li>
          <li className="flex gap-2.5"><CheckCircle2 size={14} className="mt-0.5 shrink-0 text-blue-600" /><span><strong>Compare clearly</strong><br />See prices, vacancies and house rules.</span></li>
          <li className="flex gap-2.5"><CheckCircle2 size={14} className="mt-0.5 shrink-0 text-blue-600" /><span><strong>Stay informed</strong><br />Keep up with campus safety updates.</span></li>
        </ul>
        <Link href="/browse-hostels" className="mt-5 inline-block text-[9px] font-semibold text-blue-700 hover:text-blue-800">
          Find your next home →
        </Link>
      </aside>

      <div className="mx-auto w-full max-w-xl py-3">
        <h2 className="text-xl font-bold tracking-tight text-slate-900">Good to see you again.</h2>
        <p className="mt-1.5 text-[10px] leading-4 text-slate-600">Log in to find your next home or manage your listings.</p>

        <form className="mt-5 space-y-3" onSubmit={isRecovery ? handlePasswordUpdate : handleLogin}>
          {error && <div role="alert" className="rounded-md border border-red-200 bg-red-50 p-2.5 text-xs text-red-700">{error}</div>}
          {notice && <div role="status" className="rounded-md border border-blue-100 bg-blue-50 p-2.5 text-xs leading-4 text-blue-800">{notice}</div>}
          {!isRecovery && (
            <div>
              <label htmlFor="login-email" className="mb-1 block text-[10px] font-semibold text-slate-700">Email address</label>
              <input id="login-email" type="email" autoComplete="email" required placeholder="you@example.com"
                className="block w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
          )}
          <div>
            <label htmlFor="login-password" className="mb-1 block text-[10px] font-semibold text-slate-700">
              {isRecovery ? 'New password' : 'Password'}
            </label>
            <div className="relative">
              <input id="login-password" type={showPassword ? 'text' : 'password'} autoComplete={isRecovery ? 'new-password' : 'current-password'} required minLength={isRecovery ? 6 : undefined}
                placeholder={isRecovery ? 'Create a new password' : 'Enter your password'}
                className="block w-full rounded-md border border-slate-200 bg-white px-3 py-2 pr-16 text-xs text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                value={password} onChange={(e) => setPassword(e.target.value)} />
              <button type="button" onClick={() => setShowPassword((shown) => !shown)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute inset-y-0 right-2 inline-flex items-center gap-1 text-[9px] font-medium text-blue-600 hover:text-blue-800">
                {showPassword ? <EyeOff size={12} /> : <Eye size={12} />}
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>
          {!isRecovery && (
            <div className="flex items-center justify-between gap-3 text-[9px]">
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-slate-600">
                <input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-3 w-3 rounded border-slate-300 text-blue-600 focus:ring-blue-500" />
                Remember me
              </label>
              <button type="button" onClick={handlePasswordReset} disabled={loading}
                className="font-medium text-blue-600 hover:underline disabled:opacity-50">
                Forgot password?
              </button>
            </div>
          )}
          <button type="submit" disabled={loading}
            className="w-full rounded-md bg-blue-600 px-4 py-2.5 text-[10px] font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50">
            {loading ? (isRecovery ? 'Updating password...' : 'Logging in...') : (isRecovery ? 'Update password' : 'Log in')}
          </button>
        </form>
        <p className="mt-4 text-center text-[9px] text-slate-500">
          New to Kibabii Hostel Hub?{' '}
          <Link href="/register" className="font-semibold text-blue-700 hover:underline">Create an account</Link>
        </p>
      </div>
    </section>
  )
}