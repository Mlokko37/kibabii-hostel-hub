'use client';
import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import { uploadReportPhoto } from '@/lib/supabase/storage';
import { Upload } from '@/components/MaterialIcons';

export default function ReportForm({ hostels }: { hostels: { id: string; name: string }[] }) {
  const [loading, setLoading] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [form, setForm] = useState({ type: 'security_hazard', hostel_id: '', description: '' });
  const router = useRouter();
  const supabase = createClient();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      alert('Please log in before submitting a report.');
      setLoading(false);
      return;
    }

    const { data: report, error } = await supabase.from('reports').insert({
      reporter_id: user.id,
      hostel_id: form.hostel_id || null,
      type: form.type,
      description: form.description,
    }).select().single();

    if (error) { alert(error.message); setLoading(false); return; }

    let photoError: string | null = null;
    if (file && report) {
      try {
        const photoUrl = await uploadReportPhoto(file, report.id);
        const { error: photoUpdateError } = await supabase
          .from('reports')
          .update({ photo_url: photoUrl })
          .eq('id', report.id);
        if (photoUpdateError) photoError = photoUpdateError.message;
      } catch (uploadError) {
        photoError = uploadError instanceof Error ? uploadError.message : 'Unable to upload report photo.';
      }
    }

    setForm({ type: 'security_hazard', hostel_id: '', description: '' });
    setFile(null);
    router.refresh();
    setLoading(false);
    alert(photoError
      ? `Your report was submitted, but its photo could not be attached: ${photoError}`
      : '✅ Report submitted successfully. Thank you!');
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-lg border border-slate-200 bg-white p-5 sm:p-6">
      <div>
        <label className="mb-1.5 block text-xs font-semibold text-slate-700">What would you like to report?</label>
        <select className="w-full rounded-md border border-slate-200 bg-white p-2.5 text-xs" value={form.type} onChange={e => setForm({...form, type: e.target.value})}>
          <option value="security_hazard">Security Hazard</option>
          <option value="facility_issue">Facility Issue</option>
        </select>
      </div>
      <div>
        <label className="mb-1.5 block text-xs font-semibold text-slate-700">Related hostel <span className="font-normal text-slate-400">(optional)</span></label>
        <select className="w-full rounded-md border border-slate-200 bg-white p-2.5 text-xs" value={form.hostel_id} onChange={e => setForm({...form, hostel_id: e.target.value})}>
          <option value="">General / Not specific</option>
          {hostels.map(h => <option key={h.id} value={h.id}>{h.name}</option>)}
        </select>
      </div>
      <div>
        <label className="mb-1.5 block text-xs font-semibold text-slate-700">Describe what happened</label>
        <textarea required rows={5} className="w-full rounded-md border border-slate-200 p-2.5 text-xs focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100" placeholder="Share where it happened and what you observed..." value={form.description} onChange={e => setForm({...form, description: e.target.value})} />
      </div>
      <div>
        <label className="mb-1.5 block text-xs font-semibold text-slate-700">Add supporting photo <span className="font-normal text-slate-400">(optional)</span></label>
        <div className="rounded-md border border-dashed border-slate-300 bg-slate-50 p-4 text-center">
          <input type="file" accept="image/*" onChange={e => setFile(e.target.files?.[0] || null)} className="hidden" id="report-file" />
          <label htmlFor="report-file" className="flex cursor-pointer flex-col items-center text-slate-500">
            <Upload size={20} className="mb-1 text-blue-600" />
            <span className="text-xs">{file ? file.name : 'Click to upload a photo'}</span>
            <span className="mt-1 text-[9px]">Only take a photo if it is safe.</span>
          </label>
        </div>
      </div>
      <button disabled={loading} className="w-full rounded-md bg-blue-600 py-2.5 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50">
        {loading ? 'Submitting...' : 'Submit report'}
      </button>
    </form>
  );
}