'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

type AccountStatus = Exclude<import('@/types').AccountStatus, 'deleted'>;
type AccountAction = 'approve' | 'suspend' | 'reactivate' | 'delete';

export default function UserAccountActions({
  userId,
  status,
}: {
  userId: string;
  status: AccountStatus;
}) {
  const [reason, setReason] = useState('');
  const [action, setAction] = useState<AccountAction | null>(null);
  const [duration, setDuration] = useState('1h');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const submitAction = async () => {
    if (!action) return;
    setError(null);
    setLoading(true);

    try {
      const response = await fetch(`/api/admin/users/${userId}/action`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, reason, duration }),
      });
      const result = await response.json() as { error?: string; warning?: string | null };

      if (!response.ok) {
        setError(result.error || 'Unable to update this account.');
        return;
      }

      setReason('');
      setAction(null);
      setNotice(result.warning || null);
      if (result.warning) window.alert(result.warning);
      router.refresh();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to reach the server.');
    } finally {
      setLoading(false);
    }
  };

  const beginAction = (nextAction: AccountAction) => {
    if (nextAction === 'delete' && !window.confirm(
      'Permanently delete this account? The user will lose access, their profile will be anonymized, and the identity and reason will remain in the restricted admin audit log. This cannot be undone.',
    )) return;
    setError(null);
    setAction(nextAction);
  };

  return (
    <div className="min-w-56 space-y-2">
      {notice && <p role="status" className="text-xs text-amber-800">{notice}</p>}
      <div className="flex flex-wrap gap-2">
        {status === 'pending_approval' ? (
          <button type="button" onClick={() => beginAction('approve')} className="rounded border border-blue-300 px-2 py-1 text-xs font-semibold text-blue-800 hover:bg-blue-50">
            Approve
          </button>
        ) : status === 'active' ? (
          <button type="button" onClick={() => beginAction('suspend')} className="rounded border border-amber-300 px-2 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-50">
            Suspend
          </button>
        ) : (
          <button type="button" onClick={() => beginAction('reactivate')} className="rounded border border-emerald-300 px-2 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-50">
            Reinstate
          </button>
        )}
        <button type="button" onClick={() => beginAction('delete')} className="rounded border border-rose-300 px-2 py-1 text-xs font-semibold text-rose-800 hover:bg-rose-50">
          Delete permanently
        </button>
      </div>
      {action && (
        <div className="space-y-2">
          {action === 'suspend' && (
            <label className="block text-xs font-medium text-slate-700">
              Suspension duration
              <select
                value={duration}
                onChange={(event) => setDuration(event.target.value)}
                className="mt-1 w-full rounded border border-slate-300 bg-white p-2 text-xs"
              >
                <option value="1h">1 hour</option>
                <option value="6h">6 hours</option>
                <option value="12h">12 hours</option>
                <option value="24h">24 hours</option>
                <option value="72h">3 days</option>
                <option value="168h">7 days</option>
                <option value="720h">30 days</option>
              </select>
            </label>
          )}
          <label className="block text-xs font-medium text-slate-700">
            Reason (required; 10–1000 characters)
            <textarea
              required
              minLength={10}
              maxLength={1000}
              rows={2}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              className="mt-1 w-full rounded border border-slate-300 p-2 text-xs"
            />
          </label>
          {error && <p role="alert" className="text-xs text-rose-700">{error}</p>}
          <div className="flex gap-2">
            <button type="button" disabled={loading || reason.trim().length < 10} onClick={submitAction} className="rounded bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50">
              {loading ? 'Saving…' :
                action === 'approve' ? 'Confirm approval' :
                action === 'delete' ? 'Confirm deletion' :
                action === 'suspend' ? 'Confirm suspension' : 'Confirm reinstatement'}
            </button>
            <button type="button" disabled={loading} onClick={() => { setAction(null); setError(null); }} className="rounded border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 disabled:opacity-50">
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
