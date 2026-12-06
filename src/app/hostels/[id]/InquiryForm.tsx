'use client';

import { useState } from 'react';

export default function InquiryForm({
  hostelId,
  userEmail,
}: {
  hostelId: string;
  userEmail: string | null;
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

  const sendInquiry = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus(null);
    setErrorMessage(null);
    setIsSending(true);

    try {
      const response = await fetch('/api/hostel-inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hostelId, name, email, message }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) {
        setErrorMessage(result.error || 'Unable to send your inquiry.');
        return;
      }

      setName('');
      setEmail('');
      setMessage('');
      setStatus('Your inquiry has been emailed to the caretaker.');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to send your inquiry.');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <form onSubmit={sendInquiry} className="mt-5 space-y-3 border-t border-slate-100 pt-4">
      <h3 className="text-xs font-bold text-slate-900">Email the caretaker</h3>
      {!userEmail && (
        <>
          <label className="block text-[10px] font-medium text-slate-700">
            Your name
            <input
              required
              maxLength={120}
              autoComplete="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 text-xs"
            />
          </label>
          <label className="block text-[10px] font-medium text-slate-700">
            Your email
            <input
              required
              type="email"
              maxLength={254}
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 text-xs"
            />
          </label>
        </>
      )}
      <label className="block text-[10px] font-medium text-slate-700">
        Message
        <textarea
          required
          minLength={5}
          maxLength={2000}
          rows={4}
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          placeholder="Ask about availability, prices, or arranging a viewing."
          className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 text-xs"
        />
      </label>
      {errorMessage && <p role="alert" className="text-xs text-red-700">{errorMessage}</p>}
      {status && <p role="status" className="text-xs text-emerald-700">{status}</p>}
      <button
        type="submit"
        disabled={isSending}
        className="w-full rounded-md border border-blue-200 px-3 py-2.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-50 disabled:opacity-50"
      >
        {isSending ? 'Sending inquiry…' : 'Send email inquiry'}
      </button>
    </form>
  );
}
