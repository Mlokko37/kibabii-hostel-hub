import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { Activity, AlertTriangle, ArrowRight, CheckCircle2, Clock3, ShieldAlert } from '@/components/MaterialIcons';
import HostelInspectionForm from './HostelInspectionForm';
import { HOSTEL_INSPECTION_ITEMS, type HostelInspectionItemKey, type HostelInspectionResult } from '@/lib/hostel-inspections';

type HostelRow = {
  id: string;
  name: string;
  address: string;
  status: string;
};

type InspectionRow = {
  id: string;
  hostel_id: string;
  condition_status: 'healthy' | 'attention' | 'urgent';
  inspected_at: string;
} & Record<HostelInspectionItemKey, HostelInspectionResult>;

const FRESHNESS_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;

function isCurrentInspection(inspection: InspectionRow | undefined, now: number) {
  return Boolean(inspection && now - Date.parse(inspection.inspected_at) < FRESHNESS_WINDOW_MS);
}

function statusStyle(status: InspectionRow['condition_status'] | null) {
  if (status === 'urgent') return 'bg-rose-50 text-rose-700';
  if (status === 'attention') return 'bg-amber-50 text-amber-800';
  if (status === 'healthy') return 'bg-emerald-50 text-emerald-700';
  return 'bg-slate-100 text-slate-600';
}

function inspectionIssues(inspection: InspectionRow) {
  return HOSTEL_INSPECTION_ITEMS
    .filter((item) => inspection[item.key] !== 'good')
    .map((item) => item.label);
}

export default async function HostelHealthPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile, error: profileError } = await supabase
    .from('users')
    .select('role, account_status')
    .eq('id', user.id)
    .single();
  if (profileError) throw new Error(`Unable to verify hostel health access: ${profileError.message}`);
  if (profile.account_status !== 'active') {
    redirect('/dashboard');
  }
  const canManageListings = profile.role === 'admin' || profile.role === 'caretaker';
  const canRecordInspections = ['admin', 'security', 'student', 'tenant'].includes(profile.role);

  const adminClient = createAdminClient();
  let hostelsQuery = adminClient
    .from('hostels')
    .select('id, name, address, status')
    .order('name', { ascending: true });
  if (profile.role === 'caretaker') {
    hostelsQuery = hostelsQuery.eq('owner_id', user.id);
  } else if (profile.role !== 'admin') {
    hostelsQuery = hostelsQuery.eq('status', 'approved');
  }
  const { data: hostels, error: hostelsError } = await hostelsQuery;
  if (hostelsError) throw new Error(`Unable to load hostels for inspection: ${hostelsError.message}`);

  const hostelRows = (hostels || []) as HostelRow[];
  const hostelIds = hostelRows.map((hostel) => hostel.id);
  let inspections: InspectionRow[] = [];
  let inspectionsMigrationMissing = false;

  if (hostelIds.length) {
    const { data, error } = await adminClient
      .from('hostel_inspections')
      .select('id, hostel_id, condition_status, inspected_at, water_supply, sanitation, electrical_safety, fire_safety, locks_security, waste_management')
      .in('hostel_id', hostelIds)
      .order('inspected_at', { ascending: false })
      .limit(2000);
    if (error?.code === '42P01' || error?.code === 'PGRST205') {
      inspectionsMigrationMissing = true;
    } else if (error) {
      throw new Error(`Unable to load hostel inspections: ${error.message}`);
    } else {
      inspections = (data || []) as InspectionRow[];
    }
  }

  const latestInspectionByHostel = new Map<string, InspectionRow>();
  for (const inspection of inspections) {
    if (!latestInspectionByHostel.has(inspection.hostel_id)) {
      latestInspectionByHostel.set(inspection.hostel_id, inspection);
    }
  }

  const now = new Date().getTime();
  const currentHostels = hostelRows.filter((hostel) => isCurrentInspection(latestInspectionByHostel.get(hostel.id), now));
  const latestInspections = Array.from(latestInspectionByHostel.values());
  const attentionFindings = latestInspections.reduce((total, inspection) =>
    total + HOSTEL_INSPECTION_ITEMS.filter((item) => inspection[item.key] === 'attention').length, 0);
  const urgentFindings = latestInspections.reduce((total, inspection) =>
    total + HOSTEL_INSPECTION_ITEMS.filter((item) => inspection[item.key] === 'urgent').length, 0);
  const coverage = hostelRows.length ? Math.round((currentHostels.length / hostelRows.length) * 100) : 0;
  const needsAttention = hostelRows.filter((hostel) => {
    const status = latestInspectionByHostel.get(hostel.id)?.condition_status;
    return status === 'attention' || status === 'urgent';
  });

  return (
    <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-10">
      <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.12em] text-blue-700">Accommodation care</p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">A healthier place to call home.</h1>
          <p className="mt-2 text-sm text-slate-600">Review essential hostel conditions and keep follow-ups visible.</p>
        </div>
        {canManageListings && (
          <Link href="/dashboard/hostels" className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:border-blue-200 hover:text-blue-700">
            Manage hostels <ArrowRight size={14} />
          </Link>
        )}
      </header>

      {inspectionsMigrationMissing && (
        <div role="alert" className="mb-6 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm leading-5 text-amber-900">
          Apply <code className="rounded bg-white px-1 py-0.5 text-xs">20261204170000_hostel_inspections.sql</code> in the Supabase SQL Editor to enable inspections.
        </div>
      )}

      <section className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Hostels on register" value={hostelRows.length.toLocaleString()} icon={Activity} tone="blue" />
        <MetricCard label="Reviewed in last 30 days" value={currentHostels.length.toLocaleString()} icon={CheckCircle2} tone="emerald" />
        <MetricCard label="Needs attention" value={attentionFindings.toLocaleString()} icon={AlertTriangle} tone="amber" />
        <MetricCard label="Urgent findings" value={urgentFindings.toLocaleString()} icon={ShieldAlert} tone="rose" />
      </section>

      <section className="mb-6 grid gap-4 lg:grid-cols-[minmax(0,1.45fr)_minmax(280px,0.75fr)]">
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Hostel condition register</h2>
              <p className="mt-1 text-xs text-slate-500">The latest inspection for each hostel. Checks are current for 30 days.</p>
            </div>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-600">{hostelRows.length} listed</span>
          </div>
          {hostelRows.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px]">
                <thead className="bg-slate-50 text-left text-[10px] text-slate-500">
                  <tr><th className="p-3 font-semibold">Hostel</th><th className="p-3 font-semibold">Last check</th><th className="p-3 font-semibold">Condition</th><th className="p-3 font-semibold">Follow-up</th></tr>
                </thead>
                <tbody>
                  {hostelRows.map((hostel) => {
                    const inspection = latestInspectionByHostel.get(hostel.id);
                    const issues = inspection ? inspectionIssues(inspection) : [];
                    const current = isCurrentInspection(inspection, now);
                    const status = current ? inspection?.condition_status || null : null;
                    return (
                      <tr key={hostel.id} className="border-t border-slate-100 text-xs">
                        <td className="p-3">
                          <span className="block font-semibold text-slate-800">{hostel.name}</span>
                          <span className="mt-1 block max-w-xs truncate text-[10px] text-slate-500">{hostel.address}</span>
                        </td>
                        <td className="whitespace-nowrap p-3 text-slate-600">{inspection ? new Date(inspection.inspected_at).toLocaleDateString() : 'Not checked'}</td>
                        <td className="p-3"><span className={`rounded-full px-2 py-1 text-[9px] font-bold uppercase ${statusStyle(status)}`}>{status || (inspection ? 'Overdue' : 'Not checked')}</span></td>
                        <td className="max-w-[200px] p-3 text-slate-600">{issues.length ? issues.join(', ') : status === 'healthy' ? 'No follow-up' : 'Inspection needed'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="p-5 text-sm text-slate-500">No hostel listings are available for inspection yet.</p>
          )}
        </div>

        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-bold text-slate-900">Health check coverage</h2>
          <p className="mt-1 text-xs text-slate-500">Current inspections completed in the last 30 days.</p>
          <div className="mt-5 flex items-end justify-between gap-3">
            <p className="text-3xl font-bold tracking-tight text-slate-900">{coverage}%</p>
            <p className="text-xs font-medium text-slate-500">{currentHostels.length} of {hostelRows.length} hostels</p>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-blue-600 transition-all" style={{ width: `${coverage}%` }} />
          </div>
          <div className="mt-5 space-y-3">
            <CoverageRow label="Current" value={currentHostels.length} total={hostelRows.length} tone="bg-emerald-500" />
            <CoverageRow label="Overdue or not checked" value={hostelRows.length - currentHostels.length} total={hostelRows.length} tone="bg-amber-500" />
          </div>
          <p className="mt-5 rounded-md bg-[#edf6ff] p-3 text-[10px] leading-4 text-slate-600">
            Complete an inspection at least once every 30 days to keep a hostel marked current.
          </p>
        </section>
      </section>

      <section className="grid items-start gap-4 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Needs attention</h2>
              <p className="mt-1 text-xs text-slate-500">Latest findings that need follow-up.</p>
            </div>
            <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-semibold text-amber-800">{needsAttention.length} hostels</span>
          </div>
          {needsAttention.length ? (
            <ul className="mt-4 space-y-3">
              {needsAttention.slice(0, 5).map((hostel) => {
                const inspection = latestInspectionByHostel.get(hostel.id);
                return (
                  <li key={hostel.id} className="flex items-start gap-3 rounded-lg border border-amber-100 bg-amber-50/60 p-3">
                    <AlertTriangle size={15} className="mt-0.5 shrink-0 text-amber-700" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-800">{hostel.name}</p>
                      <p className="mt-1 text-[10px] leading-4 text-slate-600">{inspection ? inspectionIssues(inspection).join(', ') || 'Urgent finding recorded' : 'Inspection required'}</p>
                    </div>
                    <span className={`ml-auto shrink-0 rounded-full px-2 py-1 text-[9px] font-bold uppercase ${statusStyle(inspection?.condition_status || null)}`}>{inspection?.condition_status}</span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-4 rounded-lg bg-emerald-50 p-4 text-xs leading-5 text-emerald-800">No open condition findings in the latest inspections.</p>
          )}
          {needsAttention.length > 5 && <p className="mt-3 text-[10px] text-slate-500">Showing 5 of {needsAttention.length} hostels requiring follow-up.</p>}
        </section>

        {canRecordInspections
          ? <HostelInspectionForm hostels={hostelRows} />
          : <section className="rounded-xl border border-slate-200 bg-white p-5"><h2 className="text-sm font-bold text-slate-900">Inspection checklist</h2><p className="mt-2 text-xs leading-5 text-slate-600">Active students, tenants, security officers, and administrators can submit inspections. This view is read-only for caretakers and landlords.</p></section>}
      </section>

      <p className="mt-5 flex items-start gap-2 text-[10px] leading-4 text-slate-500">
        <Clock3 size={12} className="mt-0.5 shrink-0" />
        Inspections are records of visible conditions, not official safety certifications. Contact the appropriate authorities for urgent hazards.
      </p>
    </div>
  );
}

function MetricCard({
  label,
  value,
  icon: Icon,
  tone,
}: {
  label: string;
  value: string;
  icon: typeof Activity;
  tone: 'blue' | 'emerald' | 'amber' | 'rose';
}) {
  const tones = {
    blue: 'bg-blue-50 text-blue-700',
    emerald: 'bg-emerald-50 text-emerald-700',
    amber: 'bg-amber-50 text-amber-800',
    rose: 'bg-rose-50 text-rose-700',
  };

  return (
    <article className="flex items-start justify-between rounded-xl border border-slate-200 bg-white p-4">
      <div>
        <p className="text-xs font-semibold text-slate-500">{label}</p>
        <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{value}</p>
      </div>
      <span className={`rounded-lg p-2 ${tones[tone]}`}><Icon size={17} /></span>
    </article>
  );
}

function CoverageRow({ label, value, total, tone }: { label: string; value: number; total: number; tone: string }) {
  const width = total ? (value / total) * 100 : 0;
  return (
    <div>
      <div className="mb-1 flex justify-between text-[10px] text-slate-600">
        <span>{label}</span><span>{value}</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
        <div className={`h-full rounded-full ${tone}`} style={{ width: `${width}%` }} />
      </div>
    </div>
  );
}
