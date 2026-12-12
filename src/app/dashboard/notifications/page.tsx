import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

const categoryLabels: Record<string, string> = {
  instruction: 'Instruction',
  account_update: 'Account update',
  safety_notice: 'Safety notice',
  other: 'Other',
};

export default async function UserNotificationsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile, error: profileError } = await supabase
    .from('users')
    .select('account_status')
    .eq('id', user.id)
    .maybeSingle();
  if (profileError) throw new Error(`Unable to verify your notification access: ${profileError.message}`);
  if (profile?.account_status !== 'active') redirect('/dashboard');

  const adminClient = createAdminClient();
  const { data: notifications, error } = await adminClient
    .from('admin_notifications')
    .select('id, category, title, message, created_at')
    .or(`recipient_user_id.is.null,recipient_user_id.eq.${user.id}`)
    .order('created_at', { ascending: false });
  if (error) throw new Error(`Unable to load your notifications: ${error.message}`);

  return (
    <main className="mx-auto max-w-4xl px-5 py-8 sm:px-8 sm:py-10">
      <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.12em] text-blue-700">Administrator messages</p>
      <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">My notifications</h1>
      <p className="mb-7 mt-2 text-sm leading-6 text-slate-600">
        These notices are managed by administrators. They are read-only and visible only to you and authorized administrators.
      </p>
      {!notifications?.length ? (
        <p className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-600">You have no notifications.</p>
      ) : (
        <div className="space-y-3">
          {notifications.map((notification) => (
            <article key={notification.id} className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">
                {categoryLabels[notification.category] ?? notification.category}
              </p>
              <div className="mt-1 flex flex-wrap items-start justify-between gap-2">
                <h2 className="font-semibold text-slate-900">{notification.title}</h2>
                <time className="text-xs text-slate-500">{new Date(notification.created_at).toLocaleString()}</time>
              </div>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-700">{notification.message}</p>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
