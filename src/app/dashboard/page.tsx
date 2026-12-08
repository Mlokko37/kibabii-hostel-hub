import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { Building2, ShieldAlert, FileText, Users, ArrowRight, Activity, Settings2, HeartPulse, UserRound } from '@/components/MaterialIcons';

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  const { data: profile, error: profileError } = await supabase
    .from('users')
    .select('*')
    .eq('id', user.id)
    .maybeSingle();
  if (profileError) {
    throw new Error(`Unable to load your account profile: ${profileError.message}`);
  }
  if (!profile) {
    return (
      <section className="mx-auto max-w-3xl px-5 py-12 sm:px-8">
        <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-6">
          <h1 className="text-xl font-bold text-slate-900">Account setup is incomplete</h1>
          <p className="mt-2 text-sm leading-6 text-slate-700">
            You are signed in, but your Hostel Hub profile has not been created.
            Please contact the platform administrator to complete account setup.
          </p>
        </div>
      </section>
    );
  }

  let profileImageUrl: string | null = null;
  if (profile.profile_image_path) {
    const { data: image, error: imageError } = await supabase.storage
      .from('user-verification-documents')
      .createSignedUrl(profile.profile_image_path, 3600);
    if (imageError) throw new Error(`Unable to load your dashboard profile image: ${imageError.message}`);
    profileImageUrl = image.signedUrl;
  }

  const cards: Record<string, { title: string; desc: string; href: string; icon: typeof Building2; color: string }[]> = {
    student: [
      { title: 'Browse Hostels', desc: 'Find verified hostels near you.', href: '/browse-hostels', icon: Building2, color: 'blue' },
      { title: 'Student Wellbeing', desc: 'Explore general health and support resources.', href: '/wellbeing', icon: HeartPulse, color: 'green' },
      { title: 'Submit a Report', desc: 'Report security or facility issues.', href: '/report', icon: ShieldAlert, color: 'red' },
    ],
    tenant: [
      { title: 'Browse Hostels', desc: 'Find verified hostels that welcome tenants.', href: '/browse-hostels', icon: Building2, color: 'blue' },
      { title: 'Student Wellbeing', desc: 'Explore general health and support resources.', href: '/wellbeing', icon: HeartPulse, color: 'green' },
      { title: 'Submit a Report', desc: 'Report security or facility issues.', href: '/report', icon: ShieldAlert, color: 'red' },
    ],
    caretaker: [
      { title: 'My Hostels', desc: 'Add and manage your listings.', href: '/dashboard/hostels', icon: Building2, color: 'green' },
      { title: 'Hostel Health', desc: 'Record condition checks for your listings.', href: '/dashboard/hostel-health', icon: HeartPulse, color: 'green' },
    ],
    security: [
      { title: 'Security Alerts', desc: 'Publish alerts to all students.', href: '/dashboard/alerts', icon: ShieldAlert, color: 'red' },
      { title: 'Student Reports', desc: 'Review hazards & resolve issues.', href: '/dashboard/reports', icon: FileText, color: 'gray' },
    ],
    admin: [
      { title: 'Approve Hostels', desc: 'Review pending hostel listings.', href: '/dashboard/admin/hostels', icon: Building2, color: 'purple' },
      { title: 'Manage Users', desc: 'Change roles and verify users.', href: '/dashboard/admin/users', icon: Users, color: 'blue' },
      { title: 'System Health', desc: 'Monitor activity, errors and uptime.', href: '/dashboard/admin/health', icon: Activity, color: 'blue' },
      { title: 'System Settings', desc: 'Configure platform availability and monitoring.', href: '/dashboard/admin/settings', icon: Settings2, color: 'gray' },
      { title: 'Hostel Health', desc: 'Inspect hostel conditions and track follow-ups.', href: '/dashboard/hostel-health', icon: HeartPulse, color: 'green' },
      { title: 'All Reports', desc: 'Oversee all hazard reports.', href: '/dashboard/reports', icon: FileText, color: 'gray' },
      { title: 'Security Alerts', desc: 'Publish critical alerts.', href: '/dashboard/alerts', icon: ShieldAlert, color: 'red' },
    ],
  };

  const userCards = cards[profile.role] || [];

  return (
    <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-10">
    <div className="mb-8 flex flex-col gap-5 rounded-xl border border-blue-100 bg-[#edf6ff] p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
      <div className="flex items-center gap-4">
        <span className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-white bg-white text-blue-700 shadow-sm sm:h-20 sm:w-20">
          {profileImageUrl
            ? <Image src={profileImageUrl} alt={`${profile.full_name} profile`} width={80} height={80} unoptimized className="h-full w-full object-cover" />
            : <UserRound size={32} />}
        </span>
        <div>
          <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.12em] text-blue-700">Your Kibabii Hostel Hub</p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Welcome, {profile.full_name}</h1>
          <p className="mt-2 text-sm text-slate-600">You&apos;re signed in as <span className="font-semibold capitalize text-slate-800">{profile.role}</span>.</p>
        </div>
      </div>
      <Link href="/dashboard/profile" className="inline-flex w-fit items-center rounded-md bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-blue-700">
        Edit Profile
      </Link>
    </div>

    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
      {userCards.map((c, i) => (
        <Link key={i} href={c.href} className="group rounded-xl border border-slate-200 bg-white p-5 transition hover:border-blue-200 hover:shadow-md sm:p-6">
          <span className={`mb-4 inline-flex h-10 w-10 items-center justify-center rounded-lg ${
            c.color === 'red' ? 'bg-rose-50 text-rose-600' :
            c.color === 'green' ? 'bg-emerald-50 text-emerald-600' :
            c.color === 'purple' ? 'bg-violet-50 text-violet-600' :
            c.color === 'gray' ? 'bg-slate-100 text-slate-600' :
            'bg-blue-50 text-blue-600'
          }`}>
            <c.icon size={20} />
          </span>
          <h2 className="mb-1 flex items-center justify-between text-base font-bold text-slate-900">
            {c.title} <ArrowRight size={16} className="text-slate-400 transition group-hover:translate-x-1 group-hover:text-blue-600" />
          </h2>
          <p className="text-sm leading-5 text-slate-600">{c.desc}</p>
        </Link>
      ))}
    </div>
    </div>
  );
}