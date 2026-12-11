'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff } from '@/components/MaterialIcons';
import { setHostelListingVisibility } from './actions';

export default function HostelListingButton({
  hostelId,
  isListed,
}: {
  hostelId: string;
  isListed: boolean;
}) {
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const toggleVisibility = () => {
    const nextIsListed = !isListed;
    const prompt = nextIsListed
      ? 'Restore this hostel to public listings?'
      : 'Take this hostel out of public listings? It will no longer appear in browsing or accept new inquiries.';
    if (!window.confirm(prompt)) return;

    setMessage(null);
    startTransition(async () => {
      const result = await setHostelListingVisibility(hostelId, nextIsListed);
      if ('error' in result) {
        setMessage(result.error ?? 'Unable to update this listing.');
        return;
      }
      router.refresh();
    });
  };

  return (
    <span>
      <button
        type="button"
        onClick={toggleVisibility}
        disabled={isPending}
        className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-[10px] font-semibold disabled:opacity-50 ${
          isListed
            ? 'border border-rose-200 bg-rose-50 text-rose-800 hover:bg-rose-100'
            : 'border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
        }`}
      >
        {isListed ? <EyeOff size={12} /> : <Eye size={12} />}
        {isPending ? 'Updating…' : isListed ? 'Take down listing' : 'Restore listing'}
      </button>
      {message && <span role="alert" className="mt-1 block text-right text-[10px] text-rose-700">{message}</span>}
    </span>
  );
}
