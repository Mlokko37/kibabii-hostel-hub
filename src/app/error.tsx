'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const pathname = usePathname();

  useEffect(() => {
    void fetch('/api/telemetry', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'client_error', route: pathname, errorName: error.name }),
      keepalive: true,
    }).catch((requestError: unknown) => {
      console.error('Unable to record client error telemetry:', requestError);
    });
  }, [error, pathname]);

  return (
    <div className="mx-auto max-w-2xl px-5 py-20">
      <section role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-6">
        <h1 className="text-xl font-bold text-slate-900">This page ran into a problem</h1>
        <p className="mt-2 text-sm leading-6 text-slate-700">
          The error has been recorded for system monitoring. Try again, and contact an administrator if it continues.
        </p>
        <button type="button" onClick={reset} className="mt-4 rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">
          Try again
        </button>
      </section>
    </div>
  );
}
