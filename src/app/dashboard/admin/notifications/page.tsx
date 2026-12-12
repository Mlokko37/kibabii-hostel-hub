import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import NotificationsManagement from './NotificationsManagement';

export default async function AdminNotificationsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile, error: profileError } = await supabase
    .from('users')
    .select('role, account_status')
    .eq('id', user.id)
    .maybeSingle();
  if (profileError) throw new Error(`Unable to verify notifications access: ${profileError.message}`);
  if (profile?.account_status !== 'active' || !['admin', 'security'].includes(profile.role)) {
    redirect('/dashboard');
  }

  const adminClient = createAdminClient();
  const [usersResult, flagsResult, noticesResult] = await Promise.all([
    adminClient
      .from('users')
      .select('id, full_name, role, caretaker_type, account_status, created_at')
      .neq('account_status', 'deleted')
      .order('created_at', { ascending: false }),
    adminClient
      .from('user_flags')
      .select('id, target_user_id, category, reason, status, created_at, resolution')
      .order('created_at', { ascending: false }),
    adminClient
      .from('admin_notifications')
      .select('id, recipient_user_id, category, title, message, created_at')
      .order('created_at', { ascending: false }),
  ]);

  const queryError = usersResult.error || flagsResult.error || noticesResult.error;
  if (queryError) throw new Error(`Unable to load the notifications page: ${queryError.message}`);

  return (
    <main className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-10">
      <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.12em] text-blue-700">
        {profile.role === 'admin' ? 'Administrator controls' : 'Read-only oversight'}
      </p>
      <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Notifications &amp; approvals</h1>
      <p className="mb-7 mt-2 text-sm leading-6 text-slate-600">
        {profile.role === 'admin'
          ? 'Review role registrations, track user cases, and publish controlled notices.'
          : 'Monitor pending registrations, user cases, and notices. Only administrators can make changes.'}
      </p>
      <NotificationsManagement
        isAdmin={profile.role === 'admin'}
        users={usersResult.data ?? []}
        flags={flagsResult.data ?? []}
        notices={noticesResult.data ?? []}
      />
    </main>
  );
}
