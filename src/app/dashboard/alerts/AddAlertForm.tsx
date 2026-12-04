'use client';
import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';

export default function AddAlertForm({ publisherId }: { publisherId: string }) {
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    title: '',
    content: '',
    type: 'security',
    severity: 'medium',
    validityDays: '7',
  });
  const router = useRouter();
  const supabase = createClient();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const expiresAt = new Date(
      Date.now() + Number(form.validityDays) * 24 * 60 * 60 * 1000,
    );
    const { error } = await supabase.from('alerts').insert({
      publisher_id: publisherId,
      title: form.title,
      content: form.content,
      type: form.type,
      severity: form.severity,
      expires_at: expiresAt.toISOString(),
      is_active: true,
    });
    if (!error) {
      router.refresh();
      setForm({
        title: '',
        content: '',
        type: 'security',
        severity: 'medium',
        validityDays: '7',
      });
    } else alert(error.message);
    setLoading(false);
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
        <button type="submit" disabled={loading} className="w-full bg-red-600 text-white font-bold py-2 rounded hover:bg-red-700 disabled:opacity-50">
          {loading ? 'Publishing...' : 'Publish Alert'}
        </button>
      </form>
    </div>
  );
}