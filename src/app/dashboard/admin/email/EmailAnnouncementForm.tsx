'use client';

import { useState } from 'react';

export default function EmailAnnouncementForm() {
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

  const sendAnnouncement = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!window.confirm('Send this announcement to all active users who opted in?')) return;

    setNotice(null);
    setErrorMessage(null);
    setIsSending(true);

    try {
      const response = await fetch('/api/email/announcements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subject, message }),
      });
      const result = await response.json() as { error?: string; recipientCount?: number };
      if (!response.ok) {
        setErrorMessage(result.error || 'Unable to send announcement.');
        return;
      }

      setNotice(`Announcement sent to ${result.recipientCount ?? 0} opted-in account(s).`);
      setSubject('');
      setMessage('');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to send announcement.');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <form onSubmit={sendAnnouncement} className="space-y-4 rounded-lg border border-slate-200 bg-white p-5">
      <label className="block text-xs font-semibold text-slate-700">
        Subject
        <input
          required
          maxLength={150}
          value={subject}
          onChange={(event) => setSubject(event.target.value)}
          className="mt-1 block w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
        />
      </label>
      <label className="block text-xs font-semibold text-slate-700">
        Message
        <textarea
          required
          minLength={5}
          maxLength={5000}
          rows={7}
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          className="mt-1 block w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
        />
      </label>
      <p className="text-xs leading-5 text-slate-500">
        Recipients are active users who confirmed their email and opted in. Recipients are hidden from one another.
      </p>
      {notice && <p role="status" className="text-sm text-emerald-700">{notice}</p>}
      {errorMessage && <p role="alert" className="text-sm text-red-700">{errorMessage}</p>}
      <button
        type="submit"
        disabled={isSending}
        className="rounded-md bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
      >
        {isSending ? 'Sending…' : 'Send announcement'}
      </button>
    </form>
  );
}
