'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';

export default function EmailAnnouncementPreference({ initialValue }: { initialValue: boolean }) {
  const [enabled, setEnabled] = useState(initialValue);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const supabase = createClient();

  const updatePreference = async (value: boolean) => {
    setIsSaving(true);
    setMessage(null);
    setErrorMessage(null);
    const { error } = await supabase.auth.updateUser({
      data: { email_announcements_opt_in: value },
    });
    setIsSaving(false);

    if (error) {
      setErrorMessage(`Unable to update email preference: ${error.message}`);
      return;
    }

    setEnabled(value);
    setMessage(value ? 'Email announcements enabled.' : 'Email announcements disabled.');
  };

  return (
    <section className="mt-6 rounded-lg border border-slate-200 bg-white p-5">
      <h2 className="text-sm font-bold text-slate-900">Email announcements</h2>
      <p className="mt-1 text-xs leading-5 text-slate-600">
        Choose whether administrators can send you optional Hostel Hub announcements.
      </p>
      <label className="mt-4 flex items-center gap-2 text-xs font-medium text-slate-700">
        <input
          type="checkbox"
          checked={enabled}
          disabled={isSaving}
          onChange={(event) => void updatePreference(event.target.checked)}
          className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
        />
        Receive optional email announcements
      </label>
      {message && <p role="status" className="mt-3 text-xs text-emerald-700">{message}</p>}
      {errorMessage && <p role="alert" className="mt-3 text-xs text-red-700">{errorMessage}</p>}
    </section>
  );
}
