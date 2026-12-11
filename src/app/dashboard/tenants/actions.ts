'use server';

import { revalidatePath } from 'next/cache';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function getActiveCaretaker() {
  const sessionClient = await createClient();
  const { data: { user }, error: authError } = await sessionClient.auth.getUser();
  if (authError || !user) return { ok: false as const, error: 'Sign in to manage tenants.' };

  const adminClient = createAdminClient();
  const { data: profile, error: profileError } = await adminClient
    .from('users')
    .select('role, account_status')
    .eq('id', user.id)
    .maybeSingle();
  if (profileError) throw new Error(`Unable to verify tenant-management access: ${profileError.message}`);
  if (profile?.role !== 'caretaker' || profile.account_status !== 'active') {
    return { ok: false as const, error: 'Only active caretakers and landlords can manage tenant assignments.' };
  }

  return { ok: true as const, adminClient, userId: user.id };
}

async function isOwnedHostel(
  adminClient: Awaited<ReturnType<typeof createAdminClient>>,
  hostelId: string,
  userId: string,
) {
  const { data: hostel, error } = await adminClient
    .from('hostels')
    .select('id')
    .eq('id', hostelId)
    .eq('owner_id', userId)
    .maybeSingle();
  if (error) throw new Error(`Unable to verify hostel ownership: ${error.message}`);
  return Boolean(hostel);
}

export async function findAssignableTenants(hostelId: string, searchTerm: string) {
  if (!UUID_PATTERN.test(hostelId) || typeof searchTerm !== 'string' || searchTerm.trim().length < 2) {
    return { error: 'Enter at least two characters to search for a tenant.' };
  }

  const context = await getActiveCaretaker();
  if (!context.ok) return { error: context.error };
  const { adminClient, userId } = context;
  if (!await isOwnedHostel(adminClient, hostelId, userId)) {
    return { error: 'You can only assign tenants to hostels that you own.' };
  }

  const { data: assignments, error: assignmentsError } = await adminClient
    .from('hostel_tenants')
    .select('tenant_id')
    .eq('hostel_id', hostelId);
  if (assignmentsError) throw new Error(`Unable to check existing tenant assignments: ${assignmentsError.message}`);
  const assignedIds = new Set((assignments ?? []).map((assignment) => assignment.tenant_id));

  const { data: tenants, error: tenantsError } = await adminClient
    .from('users')
    .select('id, full_name, tenant_type')
    .eq('role', 'tenant')
    .eq('account_status', 'active')
    .ilike('full_name', `%${searchTerm.trim()}%`)
    .order('full_name', { ascending: true })
    .limit(100);
  if (tenantsError) throw new Error(`Unable to search active tenant accounts: ${tenantsError.message}`);

  return {
    tenants: (tenants ?? [])
      .filter((tenant) => !assignedIds.has(tenant.id))
      .slice(0, 20)
      .map((tenant) => ({
        id: tenant.id as string,
        full_name: tenant.full_name as string,
        tenant_type: tenant.tenant_type as string | null,
      })),
  };
}

export async function assignTenantToHostel(hostelId: string, tenantId: string) {
  if (!UUID_PATTERN.test(hostelId) || !UUID_PATTERN.test(tenantId)) {
    return { error: 'Choose a valid hostel and tenant account.' };
  }

  const context = await getActiveCaretaker();
  if (!context.ok) return { error: context.error };
  const { adminClient, userId } = context;
  if (!await isOwnedHostel(adminClient, hostelId, userId)) {
    return { error: 'You can only assign tenants to hostels that you own.' };
  }

  const { data: tenant, error: tenantError } = await adminClient
    .from('users')
    .select('id')
    .eq('id', tenantId)
    .eq('role', 'tenant')
    .eq('account_status', 'active')
    .maybeSingle();
  if (tenantError) throw new Error(`Unable to verify the tenant account: ${tenantError.message}`);
  if (!tenant) return { error: 'Only active tenant accounts can be assigned.' };

  const { error: insertError } = await adminClient
    .from('hostel_tenants')
    .insert({ hostel_id: hostelId, tenant_id: tenantId, assigned_by: userId });
  if (insertError?.code === '23505') return { error: 'This tenant is already assigned to that hostel.' };
  if (insertError) throw new Error(`Unable to assign tenant to hostel: ${insertError.message}`);

  revalidatePath('/dashboard/tenants');
  return { success: true };
}

export async function removeTenantFromHostel(assignmentId: string) {
  if (!UUID_PATTERN.test(assignmentId)) return { error: 'Choose a valid tenant assignment.' };

  const context = await getActiveCaretaker();
  if (!context.ok) return { error: context.error };
  const { adminClient, userId } = context;

  const { data: assignment, error: assignmentError } = await adminClient
    .from('hostel_tenants')
    .select('id, hostel_id')
    .eq('id', assignmentId)
    .maybeSingle();
  if (assignmentError) throw new Error(`Unable to load tenant assignment: ${assignmentError.message}`);
  if (!assignment || !await isOwnedHostel(adminClient, assignment.hostel_id, userId)) {
    return { error: 'You can only remove tenants from hostels that you own.' };
  }

  const { error: deleteError } = await adminClient
    .from('hostel_tenants')
    .delete()
    .eq('id', assignmentId);
  if (deleteError) throw new Error(`Unable to remove tenant assignment: ${deleteError.message}`);

  revalidatePath('/dashboard/tenants');
  return { success: true };
}
