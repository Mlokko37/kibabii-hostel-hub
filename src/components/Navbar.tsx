import Link from 'next/link';
import Image from 'next/image';
import { createClient } from '@/lib/supabase/server';
import { LogOut, Building2, LayoutDashboard, ShieldAlert, Users, PlusCircle, HeartPulse, Activity, UserRound } from '@/components/MaterialIcons';
import { redirect } from 'next/navigation';

export default async function Navbar() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  let profile = null;
  let profileImageUrl: string | null = null;
  if (user) {
    const { data, error } = await supabase
      .from('users')
      .select('role, account_status, profile_image_path')
      .eq('id', user.id)
      .maybeSingle();
    if (error) throw new Error(`Unable to load your navigation profile: ${error.message}`);
    profile = data;
    if (profile?.profile_image_path) {
      const { data: image, error: imageError } = await supabase.storage
        .from('user-verification-documents')
        .createSignedUrl(profile.profile_image_path, 3600);
      if (imageError) throw new Error(`Unable to load your profile image: ${imageError.message}`);
      profileImageUrl = image.signedUrl;
    }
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

        <div className="flex items-center gap-2 text-xs font-semibold">
          {user ? (
            <>
              <Link href="/dashboard" className="hidden items-center gap-1.5 text-slate-600 transition hover:text-blue-600 sm:flex"><LayoutDashboard size={14} /> Dashboard</Link>
              <Link
                href="/dashboard/profile"
                aria-label="My Profile"
                className="flex items-center gap-1.5 rounded-md px-2 py-1.5 text-slate-600 transition hover:bg-slate-50 hover:text-blue-600"
              >
                <span className="flex h-7 w-7 items-center justify-center overflow-hidden rounded-full bg-slate-100 text-slate-500">
                  {profileImageUrl
                    ? <Image src={profileImageUrl} alt="" width={28} height={28} unoptimized className="h-full w-full object-cover" />
                    : <UserRound size={15} />}
                </span>
                <span className="hidden sm:inline">My Profile</span>
              </Link>

              {profile?.account_status === 'active' && (
                <Link href="/dashboard/hostel-health" aria-label="Hostel Health" className="flex items-center gap-1.5 text-slate-600 transition hover:text-blue-600">
                  <HeartPulse size={14} /><span className="hidden sm:inline">Hostel Health</span>
                </Link>
              )}

              {profile?.role === 'caretaker' && (
                <>
                  <Link href="/dashboard/hostels" className="hidden items-center gap-1.5 text-slate-600 transition hover:text-blue-600 lg:flex"><PlusCircle size={14} /> My Hostels</Link>
                </>
              )}
              {profile?.role === 'security' && (
                <>
                  <Link href="/dashboard/security/users" className="hidden items-center gap-1.5 whitespace-nowrap text-slate-600 transition hover:text-blue-600 lg:flex"><Users size={14} /> Monitor Users</Link>
                  <Link href="/dashboard/reports" className="hidden items-center gap-1.5 whitespace-nowrap text-rose-700 transition hover:text-rose-800 lg:flex"><ShieldAlert size={14} className="text-rose-600" /> Reports</Link>
                </>
              )}
              {profile?.role === 'admin' && (
                <>
                  <Link href="/dashboard/admin/health" className="hidden items-center gap-1.5 whitespace-nowrap text-slate-600 transition hover:text-blue-600 lg:flex"><Activity size={14} className="text-blue-600" /> System Health</Link>
                  <Link href="/dashboard/admin" className="hidden items-center gap-1.5 text-slate-600 transition hover:text-blue-600 sm:flex"><Users size={14} /> Admin</Link>
                </>
              )}

              <form action={handleSignOut}>
                <button type="submit" className="flex items-center gap-1.5 rounded-md bg-red-600 px-3 py-2 text-white transition hover:bg-red-700">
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