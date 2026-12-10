import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { formatDate } from '@/lib/utils';
import { getAccountTypeLabel } from '@/lib/account-type';
import type { AccountStatus, UserRole } from '@/types';

type UserSummary = {
  id: string;
  full_name: string;
  role: UserRole;
  caretaker_type: 'caretaker' | 'landlord' | null;
  tenant_type: 'lecturer' | 'other' | null;
  account_status: AccountStatus;
  suspended_until: string | null;
  registration_review_required: boolean;
  created_at: string;
};

function getStatusLabel(user: UserSummary) {
  if (user.account_status === 'suspended' && user.suspended_until) {
    return `Suspended; scheduled end ${new Date(user.suspended_until).toLocaleString()}`;
  }
  if (user.registration_review_required) return 'Pending admin review';
  return user.account_status.replace('_', ' ');
}

export default async function SecurityUsersPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile, error: profileError } = await supabase
    .from('users')
    .select('role, account_status')
    .eq('id', user.id)
    .single();
  if (profileError) throw new Error(`Unable to verify user-monitoring access: ${profileError.message}`);
  if (profile.role !== 'security' || profile.account_status !== 'active') redirect('/dashboard');

  const adminClient = createAdminClient();
  const { data: users, error: usersError } = await adminClient
    .from('users')
    .select('id, full_name, role, caretaker_type, tenant_type, account_status, suspended_until, registration_review_required, created_at')
    .neq('account_status', 'deleted')
    .order('created_at', { ascending: false });
  if (usersError) throw new Error(`Unable to load user monitoring records: ${usersError.message}`);

  const userRows = (users || []) as UserSummary[];

  return (
    <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-10">
      <header className="mb-7">
        <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.12em] text-blue-700">Read-only oversight</p>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Monitor users</h1>
        <p className="mt-2 text-sm text-slate-600">View account names, roles, and access status. Security personnel cannot change user accounts here.</p>
      </header>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full min-w-[680px]">
          <thead className="border-b bg-slate-50 text-left">
            <tr>
              <th className="p-4 text-xs font-semibold text-slate-600">Name</th>
              <th className="p-4 text-xs font-semibold text-slate-600">Role</th>
              <th className="p-4 text-xs font-semibold text-slate-600">Access status</th>
              <th className="p-4 text-xs font-semibold text-slate-600">Joined</th>
            </tr>
          </thead>
          <tbody>
            {userRows.map((account) => (
              <tr key={account.id} className="border-b last:border-0">
                <td className="p-4 text-sm font-medium text-slate-900">{account.full_name}</td>
                <td className="p-4 text-sm text-slate-700">{getAccountTypeLabel(account.role, account.caretaker_type, account.tenant_type)}</td>
                <td className="p-4">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                    account.account_status === 'active' ? 'bg-emerald-100 text-emerald-800' :
                    account.account_status === 'suspended' ? 'bg-amber-100 text-amber-800' :
                    'bg-blue-100 text-blue-800'
                  }`}>
                    {getStatusLabel(account)}
                  </span>
                  {account.registration_review_required && (
                    <span className="ml-2 text-xs font-medium text-rose-700">Previously deleted</span>
                  )}
                </td>
                <td className="p-4 text-sm text-slate-500">{formatDate(account.created_at)}</td>
              </tr>
            ))}
            {!userRows.length && (
              <tr><td colSpan={4} className="p-6 text-center text-sm text-slate-500">No user records are available.</td></tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="mt-4 text-xs text-slate-500">Email addresses, phone numbers, and identity documents are not available in this view.</p>
    </div>
  );
}
