'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import UserAccountActions from '@/app/dashboard/admin/users/UserAccountActions';
import {
  deleteAdminNotification,
  flagUser,
  publishAdminNotification,
  resolveUserFlag,
} from './actions';

type UserSummary = {
  id: string;
  full_name: string;
  role: string;
  caretaker_type: string | null;
  account_status: string;
  created_at: string;
};

type UserFlag = {
  id: string;
  target_user_id: string;
  category: string;
  reason: string;
  status: string;
  created_at: string;
  resolution: string | null;
};

type AdminNotification = {
  id: string;
  recipient_user_id: string | null;
  category: string;
  title: string;
  message: string;
  created_at: string;
};

type Action = (formData: FormData) => Promise<{ success: true } | { error: string }>;

const FLAG_LABELS: Record<string, string> = {
  identity_concern: 'Identity concern',
  conduct_concern: 'Conduct concern',
  safety_concern: 'Safety concern',
  other: 'Other',
};

const NOTIFICATION_LABELS: Record<string, string> = {
  instruction: 'Instruction',
  account_update: 'Account update',
  safety_notice: 'Safety notice',
  other: 'Other',
};

function displayRole(user: Pick<UserSummary, 'role' | 'caretaker_type'>) {
  if (user.role === 'caretaker' && user.caretaker_type === 'landlord') return 'Landlord';
  return user.role.charAt(0).toUpperCase() + user.role.slice(1);
}

function displayDate(value: string) {
  return new Date(value).toLocaleString();
}

export default function NotificationsManagement({
  isAdmin,
  users,
  flags,
  notices,
}: {
  isAdmin: boolean;
  users: UserSummary[];
  flags: UserFlag[];
  notices: AdminNotification[];
}) {
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const handleSubmit = (action: Action) => (formData: FormData) => {
    setError(null);
    setMessage(null);
    startTransition(async () => {
      const result = await action(formData);
      if ('error' in result) {
        setError(result.error);
        return;
      }
      setMessage('Changes saved.');
      router.refresh();
    });
  };

  const pendingRegistrations = users.filter((user) => user.account_status === 'pending_approval');
  const pendingCaretakers = pendingRegistrations.filter((user) => user.role === 'caretaker');
  const pendingSecurity = pendingRegistrations.filter((user) => user.role === 'security');
  const otherPending = pendingRegistrations.filter((user) => user.role !== 'caretaker' && user.role !== 'security');
  const flagTargets = users.filter((user) => user.role !== 'admin');
  const userById = new Map(users.map((user) => [user.id, user]));

  return (
    <div className="space-y-8">
      {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
      {message && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{message}</p>}

      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Pending registrations</h2>
            <p className="mt-1 text-sm text-slate-600">Caretaker/landlord and security accounts stay blocked until an administrator approves them.</p>
          </div>
          <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">{pendingRegistrations.length} awaiting review</span>
        </div>
        {pendingRegistrations.length === 0 ? (
          <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-600">There are no accounts awaiting approval.</p>
        ) : (
          <div className="space-y-6">
            {[
              { title: 'Caretaker and landlord applications', accounts: pendingCaretakers },
              { title: 'Security applications', accounts: pendingSecurity },
              { title: 'Other registration reviews', accounts: otherPending },
            ].filter((group) => group.accounts.length > 0).map((group) => (
              <div key={group.title}>
                <h3 className="mb-2 text-sm font-bold text-slate-800">{group.title}</h3>
                <div className="space-y-3">
                  {group.accounts.map((user) => (
                    <article key={user.id} className="flex flex-col gap-4 rounded-lg border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <h4 className="font-semibold text-slate-900">{user.full_name}</h4>
                        <p className="mt-1 text-sm text-slate-600">{displayRole(user)} · Registered {displayDate(user.created_at)}</p>
                      </div>
                      {isAdmin ? (
                        <UserAccountActions userId={user.id} status="pending_approval" />
                      ) : (
                        <p className="text-xs font-medium text-slate-500">Read-only review</p>
                      )}
                    </article>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="mb-5">
          <h2 className="text-lg font-bold text-slate-900">User flags and cases</h2>
          <p className="mt-1 text-sm text-slate-600">Flags are internal review records and do not automatically suspend or restrict an account.</p>
        </div>

        {isAdmin && (
          <form action={handleSubmit(flagUser)} className="mb-6 grid gap-3 rounded-lg bg-slate-50 p-4 md:grid-cols-2">
            <label className="text-xs font-semibold text-slate-700">
              User
              <select name="target_user_id" required defaultValue="" className="mt-1 block w-full rounded-md border border-slate-300 bg-white p-2.5 text-sm">
                <option value="" disabled>Select a user</option>
                {flagTargets.map((user) => (
                  <option key={user.id} value={user.id}>{user.full_name} · {displayRole(user)}</option>
                ))}
              </select>
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Case category
              <select name="category" required defaultValue="other" className="mt-1 block w-full rounded-md border border-slate-300 bg-white p-2.5 text-sm">
                <option value="identity_concern">Identity concern</option>
                <option value="conduct_concern">Conduct concern</option>
                <option value="safety_concern">Safety concern</option>
                <option value="other">Other</option>
              </select>
            </label>
            <label className="text-xs font-semibold text-slate-700 md:col-span-2">
              Case details (10–1000 characters)
              <textarea name="reason" required minLength={10} maxLength={1000} rows={3} className="mt-1 block w-full rounded-md border border-slate-300 bg-white p-2.5 text-sm" />
            </label>
            <button type="submit" disabled={isPending || flagTargets.length === 0} className="w-fit rounded-md bg-blue-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
              {isPending ? 'Saving…' : 'Flag user for review'}
            </button>
          </form>
        )}

        {flags.length === 0 ? (
          <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-600">No user flags have been recorded.</p>
        ) : (
          <div className="space-y-3">
            {flags.map((flag) => {
              const target = userById.get(flag.target_user_id);
              return (
                <article key={flag.id} className="rounded-lg border border-slate-200 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-semibold text-slate-900">{target?.full_name ?? 'Account no longer available'}</h3>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${flag.status === 'open' ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'}`}>
                      {flag.status === 'open' ? 'Open' : 'Resolved'}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    {FLAG_LABELS[flag.category] ?? flag.category} · {displayDate(flag.created_at)}
                  </p>
                  <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-700">{flag.reason}</p>
                  {flag.resolution && <p className="mt-3 rounded-md bg-emerald-50 p-3 text-sm text-emerald-900"><strong>Resolution:</strong> {flag.resolution}</p>}
                  {isAdmin && flag.status === 'open' && (
                    <form action={handleSubmit(resolveUserFlag)} className="mt-4 space-y-2 border-t border-slate-100 pt-4">
                      <input type="hidden" name="flag_id" value={flag.id} />
                      <label className="block text-xs font-semibold text-slate-700">
                        Resolution notes (10–1000 characters)
                        <textarea name="resolution" required minLength={10} maxLength={1000} rows={2} className="mt-1 block w-full rounded-md border border-slate-300 p-2.5 text-sm" />
                      </label>
                      <button type="submit" disabled={isPending} className="rounded-md border border-emerald-300 px-3 py-2 text-xs font-semibold text-emerald-800 disabled:opacity-50">
                        Resolve case
                      </button>
                    </form>
                  )}
                  {!isAdmin && flag.status === 'open' && <p className="mt-3 text-xs font-medium text-slate-500">Open case · view only</p>}
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="mb-5">
          <h2 className="text-lg font-bold text-slate-900">User notifications</h2>
          <p className="mt-1 text-sm text-slate-600">Publish instructions and updates for all users or one account. Recipients can view these messages but cannot change them.</p>
        </div>

        {isAdmin && (
          <form action={handleSubmit(publishAdminNotification)} className="mb-6 grid gap-3 rounded-lg bg-slate-50 p-4 md:grid-cols-2">
            <label className="text-xs font-semibold text-slate-700">
              Recipients
              <select name="recipient_user_id" defaultValue="all" className="mt-1 block w-full rounded-md border border-slate-300 bg-white p-2.5 text-sm">
                <option value="all">All users</option>
                {users.map((user) => (
                  <option key={user.id} value={user.id}>{user.full_name} · {displayRole(user)}</option>
                ))}
              </select>
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Category
              <select name="category" defaultValue="instruction" className="mt-1 block w-full rounded-md border border-slate-300 bg-white p-2.5 text-sm">
                <option value="instruction">Instruction</option>
                <option value="account_update">Account update</option>
                <option value="safety_notice">Safety notice</option>
                <option value="other">Other</option>
              </select>
            </label>
            <label className="text-xs font-semibold text-slate-700 md:col-span-2">
              Title (up to 120 characters)
              <input name="title" required maxLength={120} className="mt-1 block w-full rounded-md border border-slate-300 bg-white p-2.5 text-sm" />
            </label>
            <label className="text-xs font-semibold text-slate-700 md:col-span-2">
              Message (up to 3000 characters)
              <textarea name="message" required maxLength={3000} rows={4} className="mt-1 block w-full rounded-md border border-slate-300 bg-white p-2.5 text-sm" />
            </label>
            <button type="submit" disabled={isPending} className="w-fit rounded-md bg-blue-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
              {isPending ? 'Publishing…' : 'Publish notification'}
            </button>
          </form>
        )}

        {notices.length === 0 ? (
          <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-600">No user notifications have been published.</p>
        ) : (
          <div className="space-y-3">
            {notices.map((notice) => {
              const recipient = notice.recipient_user_id ? userById.get(notice.recipient_user_id) : null;
              return (
                <article key={notice.id} className="rounded-lg border border-slate-200 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">
                        {NOTIFICATION_LABELS[notice.category] ?? notice.category} · {notice.recipient_user_id ? `To ${recipient?.full_name ?? 'specific account'}` : 'All users'}
                      </p>
                      <h3 className="mt-1 font-semibold text-slate-900">{notice.title}</h3>
                    </div>
                    <time className="text-xs text-slate-500">{displayDate(notice.created_at)}</time>
                  </div>
                  <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-700">{notice.message}</p>
                  {isAdmin && (
                    <form action={handleSubmit(deleteAdminNotification)} className="mt-3">
                      <input type="hidden" name="notification_id" value={notice.id} />
                      <button type="submit" disabled={isPending} className="text-xs font-semibold text-rose-700 hover:underline disabled:opacity-50">
                        Remove notification
                      </button>
                    </form>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
