import Link from 'next/link';
import Image from 'next/image';
import { createClient } from '@/lib/supabase/server';
import {
  LogOut,
  Building2,
  LayoutDashboard,
  ShieldAlert,
  Users,
  PlusCircle,
  HeartPulse,
  Activity,
  UserRound,
  Menu,
  Inbox,
  type MaterialIconComponent,
} from '@/components/MaterialIcons';
import { redirect } from 'next/navigation';

type NavigationItem = {
  href: string;
  label: string;
  icon: MaterialIconComponent;
  tone?: 'default' | 'alert';
  profileImage?: boolean;
};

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

  const accountItems: NavigationItem[] = user ? [
    { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/dashboard/profile', label: 'My Profile', icon: UserRound, profileImage: true },
    ...(profile?.account_status === 'active'
      ? [{ href: '/dashboard/notifications', label: 'My Notifications', icon: Inbox }]
      : []),
    ...(profile?.account_status === 'active'
      ? [{ href: '/dashboard/hostel-health', label: 'Hostel Health', icon: HeartPulse }]
      : []),
    ...(profile?.role === 'caretaker'
      ? [
          { href: '/dashboard/hostels', label: 'My Hostels', icon: PlusCircle },
          { href: '/dashboard/tenants', label: 'My Tenants', icon: Users },
        ]
      : []),
    ...(profile?.role === 'security'
      ? [
          { href: '/dashboard/security/users', label: 'Monitor Users', icon: Users },
          { href: '/dashboard/tenants', label: 'Rental Tenants', icon: Users },
          { href: '/dashboard/admin/notifications', label: 'Notification Oversight', icon: Inbox },
          { href: '/dashboard/reports', label: 'Reports', icon: ShieldAlert, tone: 'alert' as const },
        ]
      : []),
    ...(profile?.role === 'admin'
      ? [
          { href: '/dashboard/admin/health', label: 'System Health', icon: Activity },
          { href: '/dashboard/tenants', label: 'Rental Tenants', icon: Users },
          { href: '/dashboard/admin/notifications', label: 'Notifications & Approvals', icon: Inbox },
          { href: '/dashboard/admin', label: 'Admin', icon: Users },
        ]
      : []),
  ] : [];

  const renderAccountItems = (mobile: boolean) => accountItems.map((item) => {
    const Icon = item.icon;
    return (
      <Link
        key={item.href}
        href={item.href}
        aria-label={item.label}
        className={`flex items-center rounded-md transition ${
          mobile
            ? 'w-full gap-3 px-3 py-3 text-sm'
            : 'shrink-0 gap-1.5 px-1.5 py-2 text-xs'
        } ${
          item.tone === 'alert'
            ? 'text-rose-700 hover:bg-rose-50'
            : 'text-slate-600 hover:bg-slate-50 hover:text-blue-600'
        }`}
      >
        {item.profileImage && profileImageUrl
          ? <Image src={profileImageUrl} alt="" width={28} height={28} unoptimized className="h-7 w-7 rounded-full object-cover" />
          : <Icon size={16} className={item.tone === 'alert' ? 'text-rose-600' : ''} />}
        <span>{item.label}</span>
      </Link>
    );
  });

  const renderSignOut = (mobile: boolean) => (
    <form action={handleSignOut} className={mobile ? 'border-t border-slate-100 pt-2' : ''}>
      <button
        type="submit"
        className={`flex items-center gap-2 rounded-md bg-red-600 px-3 py-2 font-semibold text-white transition hover:bg-red-700 ${
          mobile ? 'w-full justify-center text-sm' : 'shrink-0 text-xs'
        }`}
      >
        <LogOut size={15} /> Sign out
      </button>
    </form>
  );

  return (
    <nav aria-label="Primary navigation" className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur sm:px-6 xl:px-8">
      <div className="mx-auto flex min-h-16 max-w-6xl items-center justify-between gap-3 py-2.5">
        <Link href="/" className="flex shrink-0 items-center gap-2 text-xs font-bold tracking-tight text-slate-900 sm:text-sm">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white">
            <Building2 size={18} />
          </span>
          Kibabii Hostel Hub
        </Link>

        <div className="hidden items-center gap-2 xl:flex">
          {user ? (
            <>
              {renderAccountItems(false)}
              {renderSignOut(false)}
            </>
          ) : (
            <>
              <Link href="/login" className="rounded-md px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 hover:text-blue-600">Login</Link>
              <Link href="/register" className="rounded-md bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-blue-700">Register</Link>
            </>
          )}
        </div>

        <details className="relative xl:hidden">
          <summary
            aria-label="Toggle navigation menu"
            className="flex h-11 cursor-pointer list-none items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 [&::-webkit-details-marker]:hidden"
          >
            <Menu size={19} />
            <span className="hidden sm:inline">Menu</span>
          </summary>
          <div className="absolute right-0 top-full z-[60] mt-2 max-h-[calc(100vh-5rem)] w-72 max-w-[calc(100vw-2rem)] overflow-y-auto rounded-xl border border-slate-200 bg-white p-2 shadow-xl">
            {user ? (
              <div className="space-y-1">
                {renderAccountItems(true)}
                {renderSignOut(true)}
              </div>
            ) : (
              <div className="space-y-1">
                <Link href="/login" className="block rounded-md px-3 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">Login</Link>
                <Link href="/register" className="block rounded-md bg-blue-600 px-3 py-3 text-sm font-semibold text-white hover:bg-blue-700">Register</Link>
              </div>
            )}
          </div>
        </details>
      </div>
    </nav>
  );
}
