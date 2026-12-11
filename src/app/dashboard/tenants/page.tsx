import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import HostelTenantRoster, { type HostelTenantSummary } from './HostelTenantRoster';

type HostelRow = {
  id: string;
  name: string;
  address: string;
  status: string;
};

type AssignmentRow = {
  id: string;
  hostel_id: string;
  tenant_id: string;
  assigned_at: string;
};

type TenantRow = {
  id: string;
  full_name: string;
  tenant_type: string | null;
  account_status: string;
};

export default async function HostelTenantsPage() {
  const sessionClient = await createClient();
  const { data: { user } } = await sessionClient.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile, error: profileError } = await sessionClient
    .from('users')
    .select('role, account_status')
    .eq('id', user.id)
    .maybeSingle();
  if (profileError) throw new Error(`Unable to verify tenant directory access: ${profileError.message}`);
  if (
    profile?.account_status !== 'active' ||
    !['caretaker', 'admin', 'security'].includes(profile.role)
  ) {
    redirect('/dashboard');
  }

  const canManage = profile.role === 'caretaker';
  const adminClient = createAdminClient();
  let hostels: HostelRow[] = [];

  if (canManage) {
    const { data, error } = await adminClient
      .from('hostels')
      .select('id, name, address, status')
      .eq('owner_id', user.id)
      .order('name', { ascending: true });
    if (error) throw new Error(`Unable to load your rentals: ${error.message}`);
    hostels = (data ?? []) as HostelRow[];
  }

  let assignments: AssignmentRow[] = [];
  let migrationMissing = false;
  const hostelIds = hostels.map((hostel) => hostel.id);
  if (!canManage || hostelIds.length > 0) {
    let assignmentsQuery = adminClient
      .from('hostel_tenants')
      .select('id, hostel_id, tenant_id, assigned_at')
      .order('assigned_at', { ascending: false })
      .limit(10000);
    if (canManage) assignmentsQuery = assignmentsQuery.in('hostel_id', hostelIds);

    const { data, error } = await assignmentsQuery;
    if (error?.code === '42P01' || error?.code === 'PGRST205') {
      migrationMissing = true;
    } else if (error) {
      throw new Error(`Unable to load hostel tenant assignments: ${error.message}`);
    } else {
      assignments = (data ?? []) as AssignmentRow[];
    }
  }

  if (!canManage) {
    const assignedHostelIds = [...new Set(assignments.map((assignment) => assignment.hostel_id))];
    if (assignedHostelIds.length > 0) {
      const { data, error } = await adminClient
        .from('hostels')
        .select('id, name, address, status')
        .in('id', assignedHostelIds)
        .order('name', { ascending: true });
      if (error) throw new Error(`Unable to load assigned rental details: ${error.message}`);
      hostels = (data ?? []) as HostelRow[];
    }
  }

  const tenantIds = [...new Set(assignments.map((assignment) => assignment.tenant_id))];
  let tenants: TenantRow[] = [];
  if (tenantIds.length > 0) {
    const { data, error } = await adminClient
      .from('users')
      .select('id, full_name, tenant_type, account_status')
      .in('id', tenantIds)
      .eq('role', 'tenant')
      .neq('account_status', 'deleted');
    if (error) throw new Error(`Unable to load assigned tenant accounts: ${error.message}`);
    tenants = (data ?? []) as TenantRow[];
  }

  const tenantById = new Map(tenants.map((tenant) => [tenant.id, tenant]));
  const assignmentsByHostel = new Map<string, HostelTenantSummary[]>();
  for (const assignment of assignments) {
    const tenant = tenantById.get(assignment.tenant_id);
    if (!tenant) continue;

    const roster = assignmentsByHostel.get(assignment.hostel_id) ?? [];
    roster.push({
      assignment_id: assignment.id,
      id: tenant.id,
      full_name: tenant.full_name,
      tenant_type: tenant.tenant_type,
      account_status: tenant.account_status,
      assigned_at: assignment.assigned_at,
    });
    assignmentsByHostel.set(assignment.hostel_id, roster);
  }

  return (
    <main className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-10">
      <header className="mb-7">
        <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.12em] text-blue-700">
          Rental directory
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Tenants in hostels
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
          {canManage
            ? 'View tenants assigned to your hostels and link active tenant accounts to your rentals.'
            : 'View tenant accounts assigned to rentals across the hostel directory.'}
        </p>
      </header>

      {migrationMissing && (
        <div role="alert" className="mb-6 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm leading-5 text-amber-900">
          Apply <code className="rounded bg-white px-1 py-0.5 text-xs">20261211100000_add_hostel_tenant_assignments.sql</code> in Supabase to enable tenant assignments.
        </div>
      )}

      {hostels.length ? (
        <div className="space-y-4">
          {hostels.map((hostel) => (
            <HostelTenantRoster
              key={hostel.id}
              hostel={hostel}
              tenants={assignmentsByHostel.get(hostel.id) ?? []}
              canManage={canManage && !migrationMissing}
            />
          ))}
        </div>
      ) : (
        <section className="rounded-xl border border-slate-200 bg-white p-6 text-center">
          <h2 className="text-sm font-bold text-slate-900">
            {canManage ? 'No hostels available yet' : 'No tenant assignments yet'}
          </h2>
          <p className="mt-2 text-xs leading-5 text-slate-600">
            {canManage
              ? 'Add a hostel listing first; then you can assign active tenant accounts to it.'
              : 'Tenant accounts will appear here after they are assigned to a hostel.'}
          </p>
        </section>
      )}
    </main>
  );
}
