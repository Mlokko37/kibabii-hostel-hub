import Link from 'next/link';
import { AlertTriangle, Bell, CheckCircle2, Clock3, ShieldCheck } from '@/components/MaterialIcons';
import { createClient } from '@/lib/supabase/server';

const severityStyles: Record<string, string> = {
  critical: 'bg-rose-100 text-rose-800',
  high: 'bg-rose-50 text-rose-700',
  medium: 'bg-amber-50 text-amber-700',
  low: 'bg-emerald-50 text-emerald-700',
};

const typeLabels: Record<string, string> = {
  security: 'Security',
  vacancy: 'Community',
  maintenance: 'Advisory',
  rule_change: 'Advisory',
};

export default async function SecurityAlertsPage() {
  const supabase = await createClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError && userError.name !== 'AuthSessionMissingError') {
    throw new Error(`Unable to verify your sign-in status: ${userError.message}`);
  }

  const { data: alerts, error } = await supabase
    .from('alerts')
    .select('id, title, content, type, severity, published_at, expires_at')
    .eq('is_active', true)
    .or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`)
    .order('published_at', { ascending: false });

  if (error) {
    throw new Error(`Unable to load security alerts: ${error.message}`);
  }

  return (
    <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-10">
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="mb-1 text-[11px] text-slate-500">Home / Security alerts</p>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-slate-900">
            <ShieldCheck size={23} className="text-blue-600" /> Community security alerts
          </h1>
          <p className="mt-2 text-sm text-slate-600">Important updates for safer living around Kibabii University.</p>
        </div>
        <Link href="/report" className="inline-flex items-center justify-center gap-2 rounded-md bg-rose-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-rose-700">
          <AlertTriangle size={14} /> Report a hazard
        </Link>
      </div>

      <div className="mb-5 flex items-start gap-3 rounded-lg border border-blue-100 bg-blue-50 px-4 py-3">
        <Bell size={15} className="mt-0.5 shrink-0 text-blue-600" />
        <p className="text-xs leading-5 text-blue-900">Please follow official guidance and report urgent hazards to campus security. This page shares updates published by the Kibabii Hostel Hub team.</p>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_250px]">
        <section aria-label="Active security alerts" className="space-y-3">
          {alerts?.length ? alerts.map((alert) => (
            <article key={alert.id} className="rounded-lg border border-slate-200 bg-white p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <span className={`rounded-full px-2 py-1 text-[9px] font-bold uppercase ${severityStyles[alert.severity] || severityStyles.medium}`}>
                      {alert.severity} priority
                    </span>
                    <span className="rounded-full bg-slate-100 px-2 py-1 text-[9px] font-semibold text-slate-600">
                      {typeLabels[alert.type] || 'Community'}
                    </span>
                  </div>
                  <h2 className="text-sm font-bold text-slate-900">{alert.title}</h2>
                </div>
                <time dateTime={alert.published_at} className="flex items-center gap-1 text-[10px] text-slate-400">
                  <Clock3 size={11} /> {new Date(alert.published_at).toLocaleString()}
                </time>
              </div>
              <p className="mt-3 whitespace-pre-wrap text-xs leading-5 text-slate-600">{alert.content}</p>
              {alert.expires_at && (
                <p className="mt-2 text-[10px] text-slate-500">
                  Valid until {new Date(alert.expires_at).toLocaleString()}
                </p>
              )}
              <p className="mt-3 inline-flex items-center gap-1.5 text-[9px] font-medium text-emerald-700"><CheckCircle2 size={12} /> Published by the safety team</p>
            </article>
          )) : (
            <div className="rounded-lg border border-slate-200 bg-white p-8 text-center">
              <Bell size={24} className="mx-auto text-slate-300" />
              <h2 className="mt-3 text-sm font-bold text-slate-800">No active alerts</h2>
              <p className="mt-1 text-xs text-slate-500">There are no current community safety updates. Check back for new notices.</p>
            </div>
          )}
        </section>

        <aside className="space-y-4">
          {user ? (
            <div className="rounded-lg border border-blue-100 bg-white p-4">
              <h2 className="text-xs font-bold text-slate-900">Latest security alert</h2>
              {alerts?.length ? (
                <>
                  <p className="mt-2 text-xs font-semibold text-slate-800">{alerts[0].title}</p>
                  <p className="mt-1 text-[10px] leading-4 text-slate-600">{alerts[0].content}</p>
                  <p className="mt-2 text-[10px] text-slate-500">
                    {alerts.length} active {alerts.length === 1 ? 'alert' : 'alerts'} · {new Date(alerts[0].published_at).toLocaleString()}
                  </p>
                </>
              ) : (
                <p className="mt-2 text-[10px] leading-4 text-slate-600">There are no active security alerts right now.</p>
              )}
            </div>
          ) : (
            <div className="rounded-lg border border-slate-200 bg-white p-4">
              <h2 className="text-xs font-bold text-slate-900">Keep safety close.</h2>
              <p className="mt-2 text-[10px] leading-4 text-slate-600">Log in to manage your hostel search and keep up with important community updates.</p>
              <Link href="/login" className="mt-3 block rounded-md bg-blue-600 px-3 py-2 text-center text-[10px] font-semibold text-white hover:bg-blue-700">Log in to your account</Link>
            </div>
          )}
          <div className="rounded-lg bg-[#edf6ff] p-4">
            <h2 className="text-xs font-bold text-slate-900">A few good habits</h2>
            <ul className="mt-3 space-y-2 text-[10px] leading-4 text-slate-600">
              <li>Share your plans with someone you trust.</li>
              <li>Keep emergency contacts close by.</li>
              <li>Report hazards as soon as it is safe.</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
