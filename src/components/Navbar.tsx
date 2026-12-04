import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { LogOut, Building2, LayoutDashboard, ShieldAlert, Users, PlusCircle, HeartPulse, Activity } from '@/components/MaterialIcons';
import { redirect } from 'next/navigation';

export default async function Navbar() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  let profile = null;
  if (user) {
    const { data } = await supabase.from('users').select('*').eq('id', user.id).single();
    profile = data;
  }

  const handleSignOut = async () => {
    'use server';
    const supabase = await createClient();
    await supabase.auth.signOut();
    redirect('/login');
  };

  return (
    <nav className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/95 px-5 backdrop-blur sm:px-8">
      <div className="mx-auto flex min-h-[72px] max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-3 py-3">
        <Link href="/" className="flex items-center gap-2.5 text-sm font-bold tracking-tight text-slate-900">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white">
            <Building2 size={18} />
          </span>
          Kibabii Hostel Hub
        </Link>

        <div className="order-3 flex w-full flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-medium text-slate-600 sm:order-none sm:w-auto sm:gap-x-6">
          <Link href="/?browse=1" className="transition hover:text-blue-600">Browse Hostels</Link>
          <Link href="/wellbeing" className="transition hover:text-blue-600">Wellbeing</Link>
          <Link href="/report" className="inline-flex items-center gap-1.5 whitespace-nowrap text-rose-700 transition hover:text-rose-800"><ShieldAlert size={14} className="text-rose-600" /> Report a Hazard</Link>
          <Link href="/alerts" className="transition hover:text-blue-600">Security Alerts</Link>
        </div>

        <div className="flex items-center gap-2 text-xs font-semibold">
          {user ? (
            <>
              <Link href="/dashboard" className="hidden items-center gap-1.5 text-slate-600 transition hover:text-blue-600 sm:flex"><LayoutDashboard size={14} /> Dashboard</Link>

              {profile?.role === 'caretaker' && (
                <>
                  <Link href="/dashboard/hostels" className="hidden items-center gap-1.5 text-slate-600 transition hover:text-blue-600 lg:flex"><PlusCircle size={14} /> My Hostels</Link>
                  <Link href="/dashboard/hostel-health" className="hidden items-center gap-1.5 text-slate-600 transition hover:text-blue-600 lg:flex"><HeartPulse size={14} /> Hostel Health</Link>
                </>
              )}
              {profile?.role === 'security' && (
                <Link href="/dashboard/reports" className="hidden items-center gap-1.5 whitespace-nowrap text-rose-700 transition hover:text-rose-800 lg:flex"><ShieldAlert size={14} className="text-rose-600" /> Reports</Link>
              )}
              {profile?.role === 'admin' && (
                <>
                  <Link href="/dashboard/hostel-health" className="hidden items-center gap-1.5 text-slate-600 transition hover:text-blue-600 lg:flex"><HeartPulse size={14} /> Hostel Health</Link>
                  <Link href="/dashboard/admin/health" className="hidden items-center gap-1.5 whitespace-nowrap text-slate-600 transition hover:text-blue-600 lg:flex"><Activity size={14} className="text-blue-600" /> System Health</Link>
                  <Link href="/dashboard/admin" className="hidden items-center gap-1.5 text-slate-600 transition hover:text-blue-600 sm:flex"><Users size={14} /> Admin</Link>
                </>
              )}

              <form action={handleSignOut}>
                <button type="submit" className="flex items-center gap-1.5 rounded-md bg-slate-100 px-3 py-2 text-slate-700 transition hover:bg-slate-200">
                  <LogOut size={14} /> Sign out
                </button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className="rounded-md px-3 py-2 text-slate-700 transition hover:bg-slate-50 hover:text-blue-600">Login</Link>
              <Link href="/register" className="rounded-md bg-blue-600 px-4 py-2.5 text-white transition hover:bg-blue-700">Register</Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}