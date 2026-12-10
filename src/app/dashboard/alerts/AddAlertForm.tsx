'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

type AlertHostel = { id: string; name: string; address: string };

export default function AddAlertForm({ hostels }: { hostels: AlertHostel[] }) {
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formMessage, setFormMessage] = useState<string | null>(null);
  const [formWarning, setFormWarning] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: '',
    content: '',
    type: 'security',
    severity: 'medium',
    validityDays: '7',
    hostelId: '',
  });
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setFormError(null);
    setFormMessage(null);
    setFormWarning(null);
    try {
      const response = await fetch('/api/alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: form.title,
          content: form.content,
          type: form.type,
          severity: form.severity,
          validityDays: form.validityDays,
          hostelId: form.hostelId || null,
        }),
      });
      const result = await response.json() as { error?: string; warning?: string; notifiedCount?: number };
      if (!response.ok) {
        setFormError(result.error || 'Unable to publish alert.');
        return;
      }

      setFormMessage(`Alert published. ${result.notifiedCount ?? 0} opted-in user(s) were emailed.`);
      setFormWarning(result.warning || null);
      router.refresh();
      setForm({
        title: '',
        content: '',
        type: 'security',
        severity: 'medium',
        validityDays: '7',
        hostelId: '',
      });
    } catch (error) {
      setFormError(error instanceof Error ? `Unable to publish alert: ${error.message}` : 'Unable to publish alert.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white p-6 rounded-xl border shadow-sm sticky top-24">
      <h2 className="font-bold text-lg mb-4 text-red-600">Publish Alert</h2>
      <form onSubmit={handleSubmit} className="space-y-3">
        <input required placeholder="Alert Title" className="w-full border p-2 rounded text-sm" value={form.title} onChange={e => setForm({...form, title: e.target.value})} />
        <textarea required placeholder="Alert Details..." className="w-full border p-2 rounded text-sm" rows={4} value={form.content} onChange={e => setForm({...form, content: e.target.value})} />
        <select aria-label="Alert type" className="w-full border p-2 rounded text-sm" value={form.type} onChange={e => setForm({...form, type: e.target.value})}>
          <option value="security">Security</option>
          <option value="vacancy">Vacancy</option>
          <option value="maintenance">Maintenance</option>
          <option value="rule_change">Rule change</option>
        </select>
        <select className="w-full border p-2 rounded text-sm" value={form.severity} onChange={e => setForm({...form, severity: e.target.value})}>
          <option value="low">Low Severity</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
          <option value="critical">Critical</option>
        </select>
        <label className="block text-xs font-medium text-slate-600">
          Alert validity
          <select
            className="mt-1 w-full border p-2 rounded text-sm"
            value={form.validityDays}
            onChange={e => setForm({ ...form, validityDays: e.target.value })}
          >
            <option value="1">24 hours</option>
            <option value="3">3 days</option>
            <option value="7">7 days</option>
            <option value="30">30 days</option>
          </select>
        </label>
        <label className="block text-xs font-medium text-slate-600">
          Hostel or area
          <select
            className="mt-1 w-full border p-2 rounded text-sm"
            value={form.hostelId}
            onChange={e => setForm({ ...form, hostelId: e.target.value })}
          >
            <option value="">Community-wide alert</option>
            {hostels.map((hostel) => (
              <option key={hostel.id} value={hostel.id}>{hostel.name} — {hostel.address}</option>
            ))}
          </select>
        </label>
        {formError && <p role="alert" className="text-xs text-rose-700">{formError}</p>}
        {formMessage && <p role="status" className="text-xs text-emerald-700">{formMessage}</p>}
        {formWarning && <p role="status" className="text-xs text-amber-800">{formWarning}</p>}
        <button type="submit" disabled={loading} className="w-full bg-red-600 text-white font-bold py-2 rounded hover:bg-red-700 disabled:opacity-50">
          {loading ? 'Publishing...' : 'Publish Alert'}
        </button>
      </form>
    </div>
  );
}