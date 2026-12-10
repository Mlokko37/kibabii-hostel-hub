'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2 } from '@/components/MaterialIcons';
import { confirmHostelListing } from './actions';

export default function ConfirmListingButton({ hostelId }: { hostelId: string }) {
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const confirm = () => {
    if (!window.confirm('Confirm that the listed rent and vacancy information is still current?')) return;
    setMessage(null);
    startTransition(async () => {
      const result = await confirmHostelListing(hostelId);
      if ('error' in result) {
        setMessage(result.error || 'Unable to confirm this listing.');
        return;
      }
      setMessage('Listing confirmed for today.');
      router.refresh();
    });
  };

  return (
    <span>
      <button
        type="button"
        onClick={confirm}
        disabled={isPending}
        className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[10px] font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
      >
        <CheckCircle2 size={12} /> {isPending ? 'Confirming…' : 'Confirm details current'}
      </button>
      {message && <span role={message.startsWith('Listing') ? 'status' : 'alert'} className="mt-1 block text-right text-[10px] text-slate-600">{message}</span>}
    </span>
  );
}
