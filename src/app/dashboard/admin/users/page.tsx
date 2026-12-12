import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import UserRoleSelect from './UserRoleSelect';
import { Users } from '@/components/MaterialIcons';
import { formatDate } from '@/lib/utils';
import { createAdminClient } from '@/lib/supabase/admin';
import UserAccountActions from './UserAccountActions';
import type { AccountStatus, UserRole } from '@/types';
import Link from 'next/link';
import { Eye } from '@/components/MaterialIcons';
import { getAccountTypeLabel } from '@/lib/account-type';

type UserAccountAudit = {
  id: string;
  target_user_id: string;
  target_email: string | null;
  target_name: string;
  target_phone: string | null;
  target_role: UserRole;
  actor_user_id: string;
  action: 'approve' | 'suspend' | 'reactivate' | 'delete';
  suspension_duration: string | null;
  outcome: 'pending' | 'completed' | 'failed';
  reason: string;
  failure_message: string | null;
  created_at: string;
  completed_at: string | null;
};

function getAuditWarning(message: string | null) {
  if (!message) return null;
  if (message.includes('GMAIL_USER') || message.includes('GMAIL_APP_PASSWORD')) {
    return 'Approval email was not sent because outbound email is not configured. Set GMAIL_USER and GMAIL_APP_PASSWORD on the server; the account is active and its in-app notice is available.';
  }
  return message;
}

export default async function UsersAdminPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  const { data: profile } = await supabase.from('users').select('role, account_status').eq('id', user.id).single();
  if (profile?.role !== 'admin' || profile.account_status !== 'active') redirect('/dashboard');

  const adminClient = createAdminClient();
  const [{ data: users, error: usersError }, { data: auditEntries, error: auditError }] = await Promise.all([
    adminClient.from('users')
      .select('id, full_name, phone, role, caretaker_type, tenant_type, account_status, suspended_until, registration_review_required, created_at')
      .neq('account_status', 'deleted')
      .order('created_at', { ascending: false }),
    adminClient.from('user_account_audit')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100),
  ]);
  if (usersError) throw new Error(`Unable to load users: ${usersError.message}`);
  if (auditError) throw new Error(`Unable to load user account audit history: ${auditError.message}`);

  const actorIds = [...new Set((auditEntries ?? []).map((entry) => entry.actor_user_id))];
  const { data: actors, error: actorsError } = actorIds.length > 0
    ? await adminClient.from('users').select('id, full_name').in('id', actorIds)
    : { data: [], error: null };
  if (actorsError) throw new Error(`Unable to load administrator names: ${actorsError.message}`);
  const actorNames = new Map((actors ?? []).map((actor) => [actor.id, actor.full_name]));

  return (
    <div className="max-w-6xl mx-auto p-6 py-10">
      <h1 className="text-3xl font-bold mb-3 flex items-center gap-2"><Users /> Manage Users</h1>
      <p className="mb-8 text-sm text-slate-600">Approve pending registrations, apply timed suspensions, or permanently delete accounts. Every action requires a reason and is recorded for administrator review.</p>
      <div className="bg-white rounded-xl border overflow-hidden">
        <div className="overflow-x-auto">
        <table className="w-full min-w-[950px]">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="text-left p-4 text-sm font-semibold">Name</th>
              <th className="text-left p-4 text-sm font-semibold">Phone</th>
              <th className="text-left p-4 text-sm font-semibold">Role</th>
              <th className="text-left p-4 text-sm font-semibold">Status</th>
              <th className="text-left p-4 text-sm font-semibold">Joined</th>
              <th className="text-left p-4 text-sm font-semibold">Profile</th>
              <th className="text-left p-4 text-sm font-semibold">Account actions</th>
            </tr>
          </thead>
          <tbody>
            {users?.map(u => (
              <tr key={u.id} className="border-b last:border-0 hover:bg-gray-50">
                <td className="p-4">{u.full_name}</td>
                <td className="p-4 text-sm text-gray-500">{u.phone || '—'}</td>
                <td className="p-4">
                  <UserRoleSelect userId={u.id} currentRole={u.role} />
                  {(u.role === 'caretaker' || u.role === 'tenant') && (
                    <span className="mt-1 block text-xs text-slate-500">
                      {getAccountTypeLabel(u.role, u.caretaker_type, u.tenant_type)}
                    </span>
                  )}
                </td>
                <td className="p-4">
                  <span className={`rounded-full px-2 py-1 text-xs font-semibold ${
                    u.account_status === 'suspended' ? 'bg-amber-100 text-amber-800' :
                    u.account_status === 'pending_approval' ? 'bg-blue-100 text-blue-800' :
                    'bg-emerald-100 text-emerald-800'
                  }`}>{u.account_status.replace('_', ' ')}</span>
                  {u.account_status === 'suspended' && u.suspended_until && (
                    <span className="mt-1 block text-xs text-slate-500">Scheduled end: {new Date(u.suspended_until).toLocaleString()}</span>
                  )}
                  {u.registration_review_required && (
                    <span className="mt-1 block text-xs font-semibold text-rose-700">Previously deleted — admin approval required</span>
                  )}
                </td>
                <td className="p-4 text-sm text-gray-500">{formatDate(u.created_at)}</td>
                <td className="p-4">
                  <Link href={`/dashboard/admin/users/${u.id}`} className="inline-flex items-center gap-1 rounded border border-blue-200 px-2.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-50">
                    <Eye size={13} /> View profile
                  </Link>
                </td>
                <td className="p-4"><UserAccountActions userId={u.id} status={u.account_status as Exclude<AccountStatus, 'deleted'>} /></td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </div>

      <section className="mt-10">
        <h2 className="mb-2 text-xl font-bold text-slate-900">Account action audit log</h2>
        <p className="mb-4 text-sm text-slate-600">The latest 100 actions, including deleted accounts. Identity snapshots are retained here to support cross-checking.</p>
        <div className="overflow-x-auto rounded-xl border bg-white">
          <table className="w-full min-w-[900px]">
            <thead className="border-b bg-gray-50">
              <tr>
                <th className="p-4 text-left text-sm font-semibold">Account</th>
                <th className="p-4 text-left text-sm font-semibold">Action / outcome</th>
                <th className="p-4 text-left text-sm font-semibold">Reason</th>
                <th className="p-4 text-left text-sm font-semibold">Administrator</th>
                <th className="p-4 text-left text-sm font-semibold">Date</th>
              </tr>
            </thead>
            <tbody>
              {(auditEntries as UserAccountAudit[] | null)?.map((entry) => (
                <tr key={entry.id} className="border-b last:border-0 align-top">
                  <td className="p-4 text-sm">
                    <span className="block font-semibold text-slate-900">{entry.target_name}</span>
                    <span className="block text-xs text-slate-500">{entry.target_email || 'Email unavailable'}</span>
                    {entry.target_phone && <span className="block text-xs text-slate-500">{entry.target_phone}</span>}
                    <span className="mt-1 block break-all font-mono text-[10px] text-slate-400">{entry.target_user_id}</span>
                  </td>
                  <td className="p-4 text-sm">
                    <span className="block font-semibold capitalize">{entry.action}</span>
                    {entry.suspension_duration && <span className="block text-xs text-slate-500">Duration: {entry.suspension_duration}</span>}
                    <span className={`text-xs font-semibold ${entry.outcome === 'completed' ? 'text-emerald-700' : entry.outcome === 'failed' ? 'text-rose-700' : 'text-amber-700'}`}>{entry.outcome}</span>
                    {getAuditWarning(entry.failure_message) && <span className="mt-1 block text-xs text-rose-700">{getAuditWarning(entry.failure_message)}</span>}
                  </td>
                  <td className="max-w-sm whitespace-pre-wrap p-4 text-sm text-slate-700">{entry.reason}</td>
                  <td className="p-4 text-sm text-slate-700">
                    {actorNames.get(entry.actor_user_id) ?? 'Administrator account unavailable'}
                  </td>
                  <td className="whitespace-nowrap p-4 text-xs text-slate-500">{formatDate(entry.created_at)}</td>
                </tr>
              ))}
              {!auditEntries?.length && (
                <tr><td colSpan={5} className="p-6 text-center text-sm text-slate-500">No account actions have been recorded.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}