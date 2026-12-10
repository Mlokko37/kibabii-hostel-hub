'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Bookmark } from '@/components/MaterialIcons';
import { setSavedHostel } from './actions';

type SaveHostelButtonProps = {
  hostelId: string;
  saved: boolean;
  signedIn: boolean;
  compact?: boolean;
};

export default function SaveHostelButton({
  hostelId,
  saved: initialSaved,
  signedIn,
  compact = false,
}: SaveHostelButtonProps) {
  const [saved, setSaved] = useState(initialSaved);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  if (!signedIn) {
    return (
      <Link
        href="/login"
        aria-label="Sign in to save this hostel"
        title="Sign in to save this hostel"
        className={`inline-flex items-center justify-center gap-1 rounded-md border border-slate-200 bg-white font-semibold text-slate-600 hover:bg-slate-50 ${compact ? 'h-8 w-8' : 'px-3 py-2 text-xs'}`}
      >
        <Bookmark size={15} />
        {!compact && 'Save'}
      </Link>
    );
  }

  const toggleSaved = () => {
    setErrorMessage(null);
    startTransition(async () => {
      const result = await setSavedHostel(hostelId, !saved);
      if ('error' in result) {
        setErrorMessage(result.error || 'Unable to update your saved hostels.');
        return;
      }
      setSaved(result.saved);
      router.refresh();
    });
  };

  return (
    <span className="inline-flex flex-col items-end">
      <button
        type="button"
        onClick={toggleSaved}
        disabled={isPending}
        aria-pressed={saved}
        aria-label={saved ? 'Remove saved hostel' : 'Save hostel'}
        title={saved ? 'Remove saved hostel' : 'Save hostel'}
        className={`inline-flex items-center justify-center gap-1 rounded-md border font-semibold transition disabled:opacity-50 ${saved ? 'border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'} ${compact ? 'h-8 w-8' : 'px-3 py-2 text-xs'}`}
      >
        <Bookmark size={15} />
        {!compact && (isPending ? 'Saving…' : saved ? 'Saved' : 'Save')}
      </button>
      {errorMessage && <span role="alert" className="mt-1 max-w-48 text-right text-[10px] text-rose-700">{errorMessage}</span>}
    </span>
  );
}
