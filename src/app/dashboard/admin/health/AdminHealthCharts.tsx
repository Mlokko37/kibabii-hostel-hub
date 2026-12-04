import { HOSTEL_SEARCH_AREAS } from '@/lib/hostel-search-areas';

export type DailySystemLoad = {
  label: string;
  pageLoads: number;
  errors: number;
};

export default function AdminHealthCharts({
  dailyLoads,
  roleCounts,
  areaCounts,
}: {
  dailyLoads: DailySystemLoad[];
  roleCounts: Record<string, number>;
  areaCounts: Record<string, number>;
}) {
  const maxLoads = Math.max(1, ...dailyLoads.map((day) => day.pageLoads));
  const maxErrors = Math.max(1, ...dailyLoads.map((day) => day.errors));
  const chart = { left: 34, right: 585, top: 16, bottom: 153 };
  const chartX = (index: number) => dailyLoads.length > 1
    ? chart.left + (index / (dailyLoads.length - 1)) * (chart.right - chart.left)
    : (chart.left + chart.right) / 2;
  const loadY = (value: number) => chart.bottom - (value / maxLoads) * (chart.bottom - chart.top);
  const errorY = (value: number) => chart.bottom - (value / maxErrors) * (chart.bottom - chart.top);
  const loadPoints = dailyLoads.map((day, index) => `${chartX(index)},${loadY(day.pageLoads)}`).join(' ');
  const errorPoints = dailyLoads.map((day, index) => `${chartX(index)},${errorY(day.errors)}`).join(' ');
  const loadArea = dailyLoads.length
    ? `M ${chartX(0)},${chart.bottom} L ${loadPoints.replace(/ /g, ' L ')} L ${chartX(dailyLoads.length - 1)},${chart.bottom} Z`
    : '';
  const roleSlices = [
    { key: 'student', label: 'Students', color: '#2563eb' },
    { key: 'tenant', label: 'Other tenants', color: '#7c3aed' },
    { key: 'caretaker', label: 'Caretakers', color: '#059669' },
    { key: 'security', label: 'Security', color: '#e11d48' },
    { key: 'admin', label: 'Admins', color: '#d97706' },
  ];
  const totalUsers = roleSlices.reduce((total, role) => total + (roleCounts[role.key] || 0), 0);
  let accumulated = 0;
  const pieStops = roleSlices.map((role) => {
    const start = accumulated;
    accumulated += totalUsers ? ((roleCounts[role.key] || 0) / totalUsers) * 100 : 0;
    return `${role.color} ${start}% ${accumulated}%`;
  });
  const maxAreaSearches = Math.max(1, ...HOSTEL_SEARCH_AREAS.map((area) => areaCounts[area.value] || 0));

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Page loads &amp; errors</h2>
            <p className="mt-1 text-xs text-slate-500">Daily authenticated page loads and captured application errors.</p>
          </div>
          <div className="flex flex-wrap gap-3 text-[10px] text-slate-500">
            <span className="inline-flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-blue-600" /> Page loads</span>
            <span className="inline-flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-rose-500" /> Errors · separate scale</span>
          </div>
        </div>
        <svg
          role="img"
          aria-label="Daily page loads and application errors for the last seven days"
          viewBox="0 0 600 190"
          className="mt-4 h-48 w-full overflow-visible"
          preserveAspectRatio="none"
        >
          {[0, 1, 2, 3].map((line) => {
            const y = chart.top + (line / 3) * (chart.bottom - chart.top);
            return <line key={line} x1={chart.left} y1={y} x2={chart.right} y2={y} stroke="#e2e8f0" strokeDasharray="3 5" />;
          })}
          {loadArea && <path d={loadArea} fill="rgba(37, 99, 235, 0.1)" />}
          {dailyLoads.length > 1 && <polyline points={loadPoints} fill="none" stroke="#2563eb" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />}
          {dailyLoads.length > 1 && <polyline points={errorPoints} fill="none" stroke="#e11d48" strokeWidth="2" strokeDasharray="5 4" strokeLinecap="round" strokeLinejoin="round" />}
          {dailyLoads.map((day, index) => (
            <g key={day.label}>
              <circle cx={chartX(index)} cy={loadY(day.pageLoads)} r="3.5" fill="#2563eb">
                <title>{`${day.label}: ${day.pageLoads} page loads`}</title>
              </circle>
              <circle cx={chartX(index)} cy={errorY(day.errors)} r="3" fill="#e11d48">
                <title>{`${day.label}: ${day.errors} errors`}</title>
              </circle>
              <text x={chartX(index)} y="178" textAnchor="middle" fill="#64748b" fontSize="10">{day.label}</text>
            </g>
          ))}
        </svg>
        <p className="mt-1 text-[9px] text-slate-400">The error series uses its own vertical scale so low-volume errors remain visible.</p>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-sm font-bold text-slate-900">User accounts by role</h2>
        <p className="mt-1 text-xs text-slate-500">Non-deleted accounts in the system.</p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-7">
          <div
            role="img"
            aria-label={`Pie chart showing ${totalUsers} user accounts by role`}
            className="h-36 w-36 rounded-full"
            style={{
              background: totalUsers
                ? `conic-gradient(${pieStops.join(', ')})`
                : '#e2e8f0',
            }}
          />
          <ul className="space-y-2">
            {roleSlices.map((role) => (
              <li key={role.key} className="flex min-w-36 items-center justify-between gap-4 text-xs">
                <span className="inline-flex items-center gap-2 text-slate-600">
                  <i className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: role.color }} />
                  {role.label}
                </span>
                <strong className="text-slate-900">{roleCounts[role.key] || 0}</strong>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-2">
        <h2 className="text-sm font-bold text-slate-900">Popular search areas</h2>
        <p className="mt-1 text-xs text-slate-500">Area-filter searches recorded during the last seven days.</p>
        <div className="mt-5 space-y-4">
          {HOSTEL_SEARCH_AREAS.map((area) => {
            const count = areaCounts[area.value] || 0;
            return (
              <div key={area.value} className="grid items-center gap-3 sm:grid-cols-[150px_minmax(0,1fr)_50px]">
                <span className="text-xs font-medium text-slate-700">{area.label}</span>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-blue-600" style={{ width: `${count ? Math.max(3, (count / maxAreaSearches) * 100) : 0}%` }} />
                </div>
                <span className="text-right text-xs font-semibold text-slate-700">{count}</span>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
