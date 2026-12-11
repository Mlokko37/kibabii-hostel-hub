import { createClient } from '@/lib/supabase/server';
import ReportForm from './ReportForm';
import Link from 'next/link';
import { AlertTriangle, CheckCircle2, Clock3, ShieldAlert } from '@/components/MaterialIcons';
import type { Report } from '@/types';

export default async function ReportPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  
  const { data: hostels } = await supabase.from('hostels').select('id, name').eq('status', 'approved').eq('is_listed', true);

  const { data: myReports } = user ? await supabase
    .from('reports')
    .select('*, hostels(name)')
    .eq('reporter_id', user.id)
    .order('created_at', { ascending: false }) : { data: [] };

  return (
    <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-10">
      <div className="mb-5">
        <p className="mb-1 text-[11px] text-slate-500">Home / Report a hazard</p>
        <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-slate-900"><ShieldAlert className="text-rose-600" size={22} /> Help keep Comrades safe.</h1>
        <p className="mt-2 text-sm text-slate-600">Report a hazard around campus or student accommodation. Your report can help keep the community safe.</p>
      </div>

      <div className="mb-6 flex items-start gap-3 rounded-lg border border-rose-100 bg-rose-50 px-4 py-3">
        <AlertTriangle size={16} className="mt-0.5 shrink-0 text-rose-600" />
        <p className="text-xs leading-5 text-rose-800"><strong>In immediate danger?</strong> Don&apos;t wait for this form. Contact campus security or emergency services directly.</p>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_250px]">
        <section>
          <h2 className="mb-3 text-sm font-bold text-slate-900">Tell us what happened</h2>
          {user ? (
            <ReportForm hostels={hostels || []} />
          ) : (
            <div className="rounded-lg border border-slate-200 bg-white p-6">
              <p className="text-sm font-semibold text-slate-800">Log in to submit a report.</p>
              <p className="mt-1 text-xs text-slate-500">Your account helps security follow up if more information is needed.</p>
              <Link href="/login" className="mt-4 inline-flex rounded-md bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700">Log in</Link>
            </div>
          )}
        </section>

        <aside className="space-y-4">
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <h2 className="text-xs font-bold text-slate-900">A useful report includes...</h2>
            <ul className="mt-3 space-y-2 text-[10px] leading-4 text-slate-600">
              <li className="flex gap-2"><CheckCircle2 size={12} className="shrink-0 text-emerald-600" /> Where it happened</li>
              <li className="flex gap-2"><CheckCircle2 size={12} className="shrink-0 text-emerald-600" /> When you noticed it</li>
              <li className="flex gap-2"><CheckCircle2 size={12} className="shrink-0 text-emerald-600" /> What you observed</li>
              <li className="flex gap-2"><CheckCircle2 size={12} className="shrink-0 text-emerald-600" /> A photo, if safe to take</li>
            </ul>
          </div>
          <div className="rounded-lg bg-[#edf6ff] p-4">
            <h2 className="flex items-center gap-2 text-xs font-bold text-slate-900"><Clock3 size={14} className="text-blue-600" /> What happens next?</h2>
            <p className="mt-2 text-[10px] leading-4 text-slate-600">Security personnel review submitted reports and follow up where needed. Don&apos;t put yourself at risk to collect details.</p>
            <Link href="/alerts" className="mt-3 inline-block text-[10px] font-semibold text-blue-700 hover:underline">View community alerts →</Link>
          </div>
        </aside>
      </div>

      {user && (
        <section className="mt-8">
          <h2 className="mb-3 text-sm font-bold text-slate-900">Your submitted reports</h2>
          {myReports && myReports.length > 0 ? (
            <div className="grid gap-3 md:grid-cols-2">
              {myReports.map((r: Report) => (
                <article key={r.id} className="rounded-lg border border-slate-200 bg-white p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="rounded-full bg-slate-100 px-2 py-1 text-[9px] font-semibold uppercase text-slate-700">{r.type.replace('_', ' ')}</span>
                      <p className="mt-2 break-all text-[10px] font-medium text-slate-500">Reference: HH-{r.id.replaceAll('-', '').toUpperCase()}</p>
                    </div>
                    <span className={`rounded-full px-2 py-1 text-[9px] font-semibold uppercase ${r.status === 'resolved' ? 'bg-emerald-50 text-emerald-700' : r.status === 'in_progress' ? 'bg-amber-50 text-amber-700' : 'bg-rose-50 text-rose-700'}`}>{r.status.replace('_', ' ')}</span>
                  </div>
                  <p className="mt-3 text-xs leading-5 text-slate-700">{r.description}</p>
                  {r.photo_url && (
                    <a href={r.photo_url} target="_blank" rel="noreferrer" className="mt-3 inline-block">
                      <img src={r.photo_url} alt="Photo attached to your report" className="max-h-48 rounded-md object-cover" />
                    </a>
                  )}
                  <p className="mt-2 text-[10px] text-slate-400">{new Date(r.created_at).toLocaleString()}</p>
                  <p className="mt-2 border-t border-slate-100 pt-2 text-[10px] leading-4 text-slate-500">
                    {r.status === 'open'
                      ? 'Received: this report is awaiting review.'
                      : r.status === 'in_progress'
                        ? 'Under review: an authorized team member is following up.'
                        : 'Resolved: the report has been marked as addressed.'}
                  </p>
                </article>
              ))}
            </div>
          ) : (
            <p className="rounded-lg border border-slate-200 bg-white p-4 text-xs text-slate-500">You haven&apos;t submitted any reports yet.</p>
          )}
        </section>
      )}
    </div>
  );
}