import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { Activity, AlertTriangle, ArrowRight, Bell, Clock3, Gauge, Search, Users } from '@/components/MaterialIcons';
import AdminHealthCharts from './AdminHealthCharts';
import { HOSTEL_SEARCH_AREAS } from '@/lib/hostel-search-areas';

type SystemEvent = {
  event_type: 'page_load' | 'search' | 'server_error' | 'client_error' | 'heartbeat';
  route: string;
  area: string | null;
  event_label: string | null;
  status_code: number | null;
  created_at: string;
};

function describeQueryError(error: { message: string; code?: string; details?: string; hint?: string }) {
  const details = [error.message, error.details, error.hint, error.code].filter(Boolean);
  return details.length ? details.join(' | ') : 'Supabase returned no error details.';
}

function getUptime(pingCount: number, firstPing: string | null, lastPing: string | null, intervalMinutes: number, now: number) {
  const firstPingAt = firstPing ? Date.parse(firstPing) : Number.NaN;
  const lastPingAt = lastPing ? Date.parse(lastPing) : Number.NaN;
  if (pingCount < 2 || !Number.isFinite(firstPingAt) || !Number.isFinite(lastPingAt)) {
    return { percentage: null, downtimeMinutes: null, lastPing: Number.isFinite(lastPingAt) ? lastPingAt : null };
  }
  const intervalMs = intervalMinutes * 60_000;
  const expectedChecks = Math.floor((now - firstPingAt) / intervalMs);
  const missedChecks = Math.max(0, expectedChecks - (pingCount - 1));

  return {
    percentage: expectedChecks > 0
      ? Math.max(0, ((expectedChecks - missedChecks) / expectedChecks) * 100)
      : null,
    downtimeMinutes: missedChecks * intervalMinutes,
    lastPing: lastPingAt,
  };
}

export default async function AdminHealthPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  const { data: profile, error: profileError } = await supabase
    .from('users')
    .select('role, account_status')
    .eq('id', user.id)
    .single();
  if (profileError) throw new Error(`Unable to verify administrator access: ${profileError.message}`);
  if (profile.role !== 'admin' || profile.account_status !== 'active') redirect('/dashboard');

  const adminClient = createAdminClient();
  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();
  const todayStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const sixDaysAgoStart = new Date(todayStart);
  sixDaysAgoStart.setUTCDate(sixDaysAgoStart.getUTCDate() - 6);
  const dailyWindows = Array.from({ length: 7 }, (_, index) => {
    const start = new Date(todayStart);
    start.setUTCDate(start.getUTCDate() - (6 - index));
    const end = new Date(start);
    end.setUTCDate(end.getUTCDate() + 1);
    return {
      label: start.toLocaleDateString('en', { weekday: 'short', timeZone: 'UTC' }),
      start: start.toISOString(),
      end: end.toISOString(),
    };
  });

  const [
    { count: userCount, error: usersError },
    { data: accounts, error: accountsError },
    { count: pageLoads24h, error: pageLoads24hError },
    { count: pageLoads7d, error: pageLoads7dError },
    { count: errors24h, error: errors24hError },
    { count: errors7d, error: errors7dError },
    { count: events24h, error: events24hError },
    { count: searches7d, error: searches7dError },
    { count: reports7d, error: reportsError },
    { count: alerts7d, error: alertsError },
    { count: openReports, error: openReportsError },
    { data: settings, error: settingsError },
    { data: recentErrors, error: recentErrorsError },
    { count: heartbeatCount, error: heartbeatCountError },
    { data: firstHeartbeat, error: firstHeartbeatError },
    { data: lastHeartbeat, error: lastHeartbeatError },
    { count: previousEvents, error: previousEventsError },
  ] = await Promise.all([
    adminClient.from('users').select('id', { count: 'exact', head: true }).neq('account_status', 'deleted'),
    adminClient.from('users').select('role').neq('account_status', 'deleted'),
    adminClient.from('system_events').select('id', { count: 'exact', head: true }).eq('event_type', 'page_load').gte('created_at', twentyFourHoursAgo),
    adminClient.from('system_events').select('id', { count: 'exact', head: true }).eq('event_type', 'page_load').gte('created_at', sevenDaysAgo),
    adminClient.from('system_events').select('id', { count: 'exact', head: true }).in('event_type', ['server_error', 'client_error']).gte('created_at', twentyFourHoursAgo),
    adminClient.from('system_events').select('id', { count: 'exact', head: true }).in('event_type', ['server_error', 'client_error']).gte('created_at', sevenDaysAgo),
    adminClient.from('system_events').select('id', { count: 'exact', head: true }).gte('created_at', twentyFourHoursAgo),
    adminClient.from('system_events').select('id', { count: 'exact', head: true }).eq('event_type', 'search').gte('created_at', sevenDaysAgo),
    adminClient.from('reports').select('id', { count: 'exact', head: true }).gte('created_at', sevenDaysAgo),
    adminClient.from('alerts').select('id', { count: 'exact', head: true }).gte('published_at', sevenDaysAgo),
    adminClient.from('reports').select('id', { count: 'exact', head: true }).eq('status', 'open'),
    adminClient.from('system_settings')
      .select('maintenance_mode, registration_enabled, log_retention_days, error_threshold_per_100_loads, monitor_interval_minutes, monitor_token_hash')
      .eq('id', 1)
      .single(),
    adminClient.from('system_events')
      .select('event_type, route, area, event_label, status_code, created_at')
      .in('event_type', ['server_error', 'client_error'])
      .gte('created_at', sevenDaysAgo)
      .order('created_at', { ascending: false })
      .limit(8),
    adminClient.from('system_events')
      .select('id', { count: 'exact', head: true })
      .eq('event_type', 'heartbeat')
      .gte('created_at', sevenDaysAgo),
    adminClient.from('system_events')
      .select('created_at')
      .eq('event_type', 'heartbeat')
      .gte('created_at', sevenDaysAgo)
      .order('created_at', { ascending: true })
      .limit(1)
      .maybeSingle(),
    adminClient.from('system_events')
      .select('created_at')
      .eq('event_type', 'heartbeat')
      .gte('created_at', sevenDaysAgo)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
    adminClient.from('system_events')
      .select('id', { count: 'exact', head: true })
      .gte('created_at', sixDaysAgoStart.toISOString())
      .lt('created_at', todayStart.toISOString()),
  ]);

  const queryErrors = [
    usersError, accountsError, pageLoads24hError, pageLoads7dError, errors24hError,
    errors7dError, events24hError, searches7dError, reportsError, alertsError,
    openReportsError, settingsError, recentErrorsError, heartbeatCountError,
    firstHeartbeatError, lastHeartbeatError, previousEventsError,
  ].filter(Boolean);
  if (queryErrors.length) {
    throw new Error(`Unable to load system health data: ${queryErrors.map((error) => error ? describeQueryError(error) : '').join('; ')}`);
  }
  if (!settings) throw new Error('System settings have not been initialized.');

  const errorRows = (recentErrors || []) as SystemEvent[];
  const uptime = getUptime(
    heartbeatCount || 0,
    firstHeartbeat?.created_at || null,
    lastHeartbeat?.created_at || null,
    settings.monitor_interval_minutes,
    now.getTime(),
  );
  const [dailyLoads, areaSearchCounts] = await Promise.all([
    Promise.all(dailyWindows.map(async (window) => {
      const [loads, errors] = await Promise.all([
        adminClient.from('system_events')
          .select('id', { count: 'exact', head: true })
          .eq('event_type', 'page_load')
          .gte('created_at', window.start)
          .lt('created_at', window.end),
        adminClient.from('system_events')
          .select('id', { count: 'exact', head: true })
          .in('event_type', ['server_error', 'client_error'])
          .gte('created_at', window.start)
          .lt('created_at', window.end),
      ]);
      if (loads.error || errors.error) {
        const error = loads.error || errors.error;
        throw new Error(`Unable to load daily system metrics: ${error ? describeQueryError(error) : ''}`);
      }
      return { label: window.label, pageLoads: loads.count || 0, errors: errors.count || 0 };
    })),
    Promise.all(HOSTEL_SEARCH_AREAS.map(async (area) => {
      const result = await adminClient.from('system_events')
        .select('id', { count: 'exact', head: true })
        .eq('event_type', 'search')
        .eq('area', area.value)
        .gte('created_at', sevenDaysAgo);
      if (result.error) {
        throw new Error(`Unable to load area search metrics: ${describeQueryError(result.error)}`);
      }
      return [area.value, result.count || 0] as const;
    })),
  ]);
  const areaCounts = Object.fromEntries(areaSearchCounts);
  const roleCounts: Record<string, number> = {};
  for (const account of accounts || []) {
    roleCounts[account.role] = (roleCounts[account.role] || 0) + 1;
  }
  const estimatedErrorRate = pageLoads7d
    ? ((errors7d || 0) / pageLoads7d) * 100
    : null;
  const highErrorRate = estimatedErrorRate !== null &&
    estimatedErrorRate > Number(settings.error_threshold_per_100_loads);
  const previousDailyAverage = (previousEvents || 0) / 6;
  const logSpike = (events24h || 0) > 100 && (
    previousDailyAverage === 0 || (events24h || 0) > previousDailyAverage * 2
  );

  return (
    <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-10">
      <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.12em] text-blue-700">Operations overview</p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">System health &amp; activity</h1>
          <p className="mt-2 text-sm text-slate-600">Recent usage, availability probes, errors, searches, and community activity.</p>
        </div>
        <Link href="/dashboard/admin/settings" className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:border-blue-200 hover:text-blue-700">
          Configure system <ArrowRight size={14} />
        </Link>
      </header>

      <section className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
        <MetricCard
          label="Uptime · 7d"
          value={uptime.percentage === null ? (settings.monitor_token_hash ? 'Awaiting probes' : 'Not configured') : `${uptime.percentage.toFixed(2)}%`}
          detail={uptime.lastPing ? `Last probe ${new Date(uptime.lastPing).toLocaleString()}` : 'Connect an external monitor'}
          icon={Activity}
          accent="blue"
        />
        <MetricCard
          label="Page loads · 24h"
          value={(pageLoads24h || 0).toLocaleString()}
          detail={`${(pageLoads7d || 0).toLocaleString()} in 7 days`}
          icon={Gauge}
          accent="emerald"
        />
        <MetricCard
          label="User accounts"
          value={(userCount || 0).toLocaleString()}
          detail="Non-deleted accounts"
          icon={Users}
          accent="violet"
        />
        <MetricCard
          label="Application errors · 24h"
          value={(errors24h || 0).toLocaleString()}
          detail={estimatedErrorRate === null ? 'Waiting for page-load data' : `${estimatedErrorRate.toFixed(2)} per 100 loads · 7d`}
          icon={AlertTriangle}
          accent={highErrorRate ? 'rose' : 'amber'}
          warning={highErrorRate}
        />
        <MetricCard
          label="Area searches · 7d"
          value={(searches7d || 0).toLocaleString()}
          detail="Selected hostel areas"
          icon={Search}
          accent="blue"
        />
        <MetricCard
          label="Telemetry events · 24h"
          value={(events24h || 0).toLocaleString()}
          detail="All recorded event types"
          icon={Activity}
          accent="amber"
        />
      </section>

      <section className="mb-6 rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900">User communication &amp; activity</h2>
            <p className="mt-1 text-[10px] text-slate-500">Reports and notices in the last seven days.</p>
          </div>
          <Link href="/dashboard/reports" className="text-[10px] font-semibold text-blue-700 hover:underline">Review reports →</Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <CompactMetric label="Reports received · 7d" value={(reports7d || 0).toLocaleString()} icon={Users} />
          <CompactMetric label="Open reports" value={(openReports || 0).toLocaleString()} icon={Clock3} />
          <CompactMetric label="Alerts published · 7d" value={(alerts7d || 0).toLocaleString()} icon={Bell} />
        </div>
      </section>

      {highErrorRate && (
        <div role="alert" className="mb-5 rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          Error events have exceeded your configured threshold of {settings.error_threshold_per_100_loads} per 100 page loads.
        </div>
      )}
      {!settings.monitor_token_hash && (
        <div className="mb-5 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm leading-5 text-amber-900">
          Uptime and downtime are not measured yet. Configure an external monitor and send authenticated heartbeats from System Settings.
        </div>
      )}
      {settings.monitor_token_hash && !uptime.lastPing && (
        <div className="mb-5 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm leading-5 text-amber-900">
          The monitor token is configured, but no heartbeat has been received in the last seven days.
        </div>
      )}
      {logSpike && (
        <div className="mb-5 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm leading-5 text-amber-900">
          {previousDailyAverage === 0
            ? 'Telemetry volume exceeded 100 events in 24 hours after a zero-volume baseline.'
            : 'Telemetry volume exceeded 100 events and is more than twice the average for the previous six complete days.'}
        </div>
      )}

      <div className="mb-6 grid gap-3 sm:grid-cols-2 2xl:grid-cols-4">
        <StatusCard title="Database connection" status="Connected" detail="System metrics and settings loaded successfully." />
        <StatusCard title="Public registration" status={settings.registration_enabled ? 'Open' : 'Paused'} detail="Managed in System Settings." />
        <StatusCard title="Maintenance mode" status={settings.maintenance_mode ? 'On' : 'Off'} detail="Non-admin app access follows this setting." />
        <StatusCard
          title="External uptime monitor"
          status={!settings.monitor_token_hash ? 'Not configured' : uptime.lastPing ? 'Receiving probes' : 'Awaiting probes'}
          detail={uptime.downtimeMinutes === null ? 'Uptime samples are not yet sufficient.' : `Estimated downtime: ${uptime.downtimeMinutes} minutes over 7 days.`}
        />
      </div>

      <AdminHealthCharts dailyLoads={dailyLoads} roleCounts={roleCounts} areaCounts={areaCounts} />

      <section className="mt-6 rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Recent errors</h2>
            <p className="mt-1 text-xs text-slate-500">Error type and route are recorded; request contents and messages are not retained.</p>
          </div>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-600">
            {errors7d || 0} in the last 7 days
          </span>
        </div>
        {errorRows.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px]">
              <thead className="bg-slate-50 text-left text-xs text-slate-500">
                <tr><th className="p-3 font-semibold">Type</th><th className="p-3 font-semibold">Route</th><th className="p-3 font-semibold">Status</th><th className="p-3 font-semibold">Time</th></tr>
              </thead>
              <tbody>
                {errorRows.map((event, index) => (
                  <tr key={`${event.created_at}-${index}`} className="border-t border-slate-100 text-xs">
                    <td className="p-3 font-semibold text-rose-700">{event.event_label || event.event_type.replace('_', ' ')}</td>
                    <td className="max-w-sm truncate p-3 font-mono text-slate-600">{event.route}</td>
                    <td className="p-3 text-slate-600">{event.status_code || '—'}</td>
                    <td className="whitespace-nowrap p-3 text-slate-500">{new Date(event.created_at).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="p-5 text-sm text-slate-500">No errors have been recorded in the last seven days.</p>
        )}
      </section>

      <p className="mt-4 text-[10px] leading-4 text-slate-500">
        Metrics begin after the monitoring migration is applied. Page loads and searches are deduplicated per signed-in user and minute. Downtime is estimated from missed external heartbeat intervals. {openReports || 0} reports currently remain open.
      </p>
    </div>
  );
}

function MetricCard({
  label,
  value,
  detail,
  icon: Icon,
  accent,
  warning = false,
}: {
  label: string;
  value: string;
  detail: string;
  icon: typeof Activity;
  accent: 'blue' | 'emerald' | 'rose' | 'amber' | 'violet';
  warning?: boolean;
}) {
  const palette = {
    blue: 'bg-blue-50 text-blue-700',
    emerald: 'bg-emerald-50 text-emerald-700',
    rose: 'bg-rose-50 text-rose-700',
    amber: 'bg-amber-50 text-amber-700',
    violet: 'bg-violet-50 text-violet-700',
  }[accent];

  return (
    <article className={`rounded-xl border bg-white p-4 ${warning ? 'border-rose-200' : 'border-slate-200'}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-slate-500">{label}</p>
          <p className={`mt-2 text-2xl font-bold tracking-tight ${value === 'Not configured' ? 'text-slate-400' : 'text-slate-900'}`}>{value}</p>
        </div>
        <span className={`rounded-lg p-2 ${palette}`}><Icon size={17} /></span>
      </div>
      <p className="mt-3 text-[10px] leading-4 text-slate-500">{detail}</p>
    </article>
  );
}

function CompactMetric({ label, value, icon: Icon }: { label: string; value: string; icon: typeof Activity }) {
  return (
    <article className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white p-4">
      <span className="rounded-lg bg-slate-100 p-2 text-slate-600"><Icon size={16} /></span>
      <div><p className="text-[10px] text-slate-500">{label}</p><p className="mt-1 text-sm font-bold text-slate-900">{value}</p></div>
    </article>
  );
}

function StatusCard({ title, status, detail }: { title: string; status: string; detail: string }) {
  const isHealthy = status === 'Connected' || status === 'Open' || status === 'Off' || status === 'Receiving probes';
  return (
    <article className="rounded-lg border border-slate-200 bg-white p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xs font-semibold text-slate-700">{title}</h2>
        <span className={`rounded-full px-2 py-1 text-[10px] font-bold ${isHealthy ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'}`}>{status}</span>
      </div>
      <p className="mt-2 text-[10px] text-slate-500">{detail}</p>
    </article>
  );
}
