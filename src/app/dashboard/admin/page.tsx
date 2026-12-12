import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { Building2, Users, FileText, ShieldAlert, ArrowRight, Activity, Settings2, Inbox } from '@/components/MaterialIcons';

export default async function AdminDashboard() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  const { data: profile } = await supabase.from('users').select('role').eq('id', user.id).single();
  if (profile?.role !== 'admin') redirect('/dashboard');

  const [{ count: pendingHostels }, { count: totalUsers }, { count: openReports }] = await Promise.all([
    supabase.from('hostels').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
    supabase.from('users').select('*', { count: 'exact', head: true }),
    supabase.from('reports').select('*', { count: 'exact', head: true }).eq('status', 'open'),
  ]);

  return (
    <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-10">
      <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.12em] text-blue-700">Platform overview</p>
      <h1 className="mb-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Admin Dashboard</h1>
      <p className="mb-7 text-sm text-slate-600">Review listings, support users, and keep the Kibabii community informed.</p>

      <div className="mb-9 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-amber-100 bg-amber-50 p-5">
          <p className="text-xs font-semibold text-amber-800">Pending hostels</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">{pendingHostels ?? 0}</p>
          <Building2 size={18} className="mt-3 text-amber-600" />
        </div>
        <div className="rounded-xl border border-blue-100 bg-blue-50 p-5">
          <p className="text-xs font-semibold text-blue-800">Registered users</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">{totalUsers ?? 0}</p>
          <Users size={18} className="mt-3 text-blue-600" />
        </div>
        <div className="rounded-xl border border-rose-100 bg-rose-50 p-5">
          <p className="text-xs font-semibold text-rose-800">Open reports</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">{openReports ?? 0}</p>
          <FileText size={18} className="mt-3 text-rose-600" />
        </div>
      </div>

      <h2 className="mb-4 text-sm font-bold text-slate-900">Administration</h2>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Link href="/dashboard/admin/hostels" className="group rounded-xl border border-slate-200 bg-white p-5 transition hover:border-blue-200 hover:shadow-md sm:p-6">
          <Building2 className="mb-3 text-blue-600" size={23} />
          <h2 className="mb-1 flex items-center justify-between text-base font-bold text-slate-900">Approve hostels <ArrowRight size={16} className="text-slate-400 transition group-hover:translate-x-1 group-hover:text-blue-600" /></h2>
          <p className="text-sm leading-5 text-slate-600">Review new hostel listings and approve or reject them.</p>
        </Link>
        <Link href="/dashboard/admin/users" className="group rounded-xl border border-slate-200 bg-white p-5 transition hover:border-blue-200 hover:shadow-md sm:p-6">
          <Users className="mb-3 text-blue-600" size={23} />
          <h2 className="mb-1 flex items-center justify-between text-base font-bold text-slate-900">Manage users <ArrowRight size={16} className="text-slate-400 transition group-hover:translate-x-1 group-hover:text-blue-600" /></h2>
          <p className="text-sm leading-5 text-slate-600">Manage roles, account access, and review account action history.</p>
        </Link>
        <Link href="/dashboard/admin/notifications" className="group rounded-xl border border-slate-200 bg-white p-5 transition hover:border-blue-200 hover:shadow-md sm:p-6">
          <Inbox className="mb-3 text-blue-600" size={23} />
          <h2 className="mb-1 flex items-center justify-between text-base font-bold text-slate-900">Notifications &amp; approvals <ArrowRight size={16} className="text-slate-400 transition group-hover:translate-x-1 group-hover:text-blue-600" /></h2>
          <p className="text-sm leading-5 text-slate-600">Approve caretaker and security accounts, flag cases, and publish user notices.</p>
        </Link>
        <Link href="/dashboard/admin/health" className="group rounded-xl border border-slate-200 bg-white p-5 transition hover:border-blue-200 hover:shadow-md sm:p-6">
          <Activity className="mb-3 text-blue-600" size={23} />
          <h2 className="mb-1 flex items-center justify-between text-base font-bold text-slate-900">System health <ArrowRight size={16} className="text-slate-400 transition group-hover:translate-x-1 group-hover:text-blue-600" /></h2>
          <p className="text-sm leading-5 text-slate-600">Monitor page loads, errors, searches, communications, and uptime probes.</p>
        </Link>
        <Link href="/dashboard/admin/settings" className="group rounded-xl border border-slate-200 bg-white p-5 transition hover:border-blue-200 hover:shadow-md sm:p-6">
          <Settings2 className="mb-3 text-blue-600" size={23} />
          <h2 className="mb-1 flex items-center justify-between text-base font-bold text-slate-900">System settings <ArrowRight size={16} className="text-slate-400 transition group-hover:translate-x-1 group-hover:text-blue-600" /></h2>
          <p className="text-sm leading-5 text-slate-600">Configure maintenance, registration availability, log retention, and monitoring.</p>
        </Link>
        <Link href="/dashboard/admin/email" className="group rounded-xl border border-slate-200 bg-white p-5 transition hover:border-blue-200 hover:shadow-md sm:p-6">
          <Inbox className="mb-3 text-blue-600" size={23} />
          <h2 className="mb-1 flex items-center justify-between text-base font-bold text-slate-900">Email <ArrowRight size={16} className="text-slate-400 transition group-hover:translate-x-1 group-hover:text-blue-600" /></h2>
          <p className="text-sm leading-5 text-slate-600">Review project email and send announcements to users who opted in.</p>
        </Link>
        <Link href="/dashboard/reports" className="group rounded-xl border border-slate-200 bg-white p-5 transition hover:border-blue-200 hover:shadow-md sm:p-6">
          <FileText className="mb-3 text-blue-600" size={23} />
          <h2 className="mb-1 flex items-center justify-between text-base font-bold text-slate-900">All reports <ArrowRight size={16} className="text-slate-400 transition group-hover:translate-x-1 group-hover:text-blue-600" /></h2>
          <p className="text-sm leading-5 text-slate-600">Review and manage reports submitted by students.</p>
        </Link>
        <Link href="/dashboard/alerts" className="group rounded-xl border border-slate-200 bg-white p-5 transition hover:border-blue-200 hover:shadow-md sm:p-6">
          <ShieldAlert className="mb-3 text-rose-600" size={23} />
          <h2 className="mb-1 flex items-center justify-between text-base font-bold text-slate-900">Security alerts <ArrowRight size={16} className="text-slate-400 transition group-hover:translate-x-1 group-hover:text-blue-600" /></h2>
          <p className="text-sm leading-5 text-slate-600">Publish and manage security updates for students.</p>
        </Link>
      </div>
    </div>
  );
}