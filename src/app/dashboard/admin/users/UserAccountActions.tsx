'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

type AccountStatus = Exclude<import('@/types').AccountStatus, 'deleted'>;

export default function UserAccountActions({
  userId,
  status,
}: {
  userId: string;
  status: AccountStatus;
}) {
  const [reason, setReason] = useState('');
  const [action, setAction] = useState<'suspend' | 'reactivate' | 'delete' | null>(null);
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
        body: JSON.stringify({ action, reason }),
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

  const beginAction = (nextAction: 'suspend' | 'reactivate' | 'delete') => {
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
        {status === 'active' ? (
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
              {loading ? 'Saving…' : action === 'delete' ? 'Confirm deletion' : action === 'suspend' ? 'Confirm suspension' : 'Confirm reinstatement'}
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
