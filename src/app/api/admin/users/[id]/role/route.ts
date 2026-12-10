import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import type { UserRole } from '@/types';

function isUserRole(value: unknown): value is UserRole {
  return value === 'student' || value === 'tenant' || value === 'caretaker' || value === 'security' || value === 'admin';
}

function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id: targetId } = await params;
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return jsonError('A valid JSON request body is required.', 400);
  }

  if (
    typeof body !== 'object' ||
    body === null ||
    !('role' in body) ||
    !isUserRole(body.role)
  ) {
    return jsonError('Choose a valid account role.', 400);
  }
  const role = body.role;

  const sessionClient = await createClient();
  const { data: { user }, error: authError } = await sessionClient.auth.getUser();
  if (authError || !user) return jsonError('Please sign in as an administrator.', 401);

  const { data: actor, error: actorError } = await sessionClient
    .from('users')
    .select('role, account_status')
    .eq('id', user.id)
    .maybeSingle();

  if (actorError) return jsonError(`Unable to verify administrator access: ${actorError.message}`, 500);
  if (actor?.role !== 'admin' || actor.account_status !== 'active') {
    return jsonError('Only active administrators can change account roles.', 403);
  }
  if (targetId === user.id && role !== 'admin') {
    return jsonError('You cannot change your own administrator role.', 400);
  }

  let adminClient;
  try {
    adminClient = createAdminClient();
  } catch (error) {
    return jsonError(
      error instanceof Error ? error.message : 'Unable to initialize administrator access.',
      503,
    );
  }

  const { data: target, error: targetError } = await adminClient
    .from('users')
    .select('id, role, account_status')
    .eq('id', targetId)
    .maybeSingle();

  if (targetError) return jsonError(`Unable to load target account: ${targetError.message}`, 500);
  if (!target) return jsonError('This account was not found.', 404);
  if (target.account_status === 'deleted') {
    return jsonError('Deleted accounts cannot be assigned a role.', 409);
  }

  if (
    target.role === 'admin' &&
    target.account_status === 'active' &&
    role !== 'admin'
  ) {
    const { count, error: countError } = await adminClient
      .from('users')
      .select('id', { count: 'exact', head: true })
      .eq('role', 'admin')
      .eq('account_status', 'active');

    if (countError) return jsonError(`Unable to verify administrator count: ${countError.message}`, 500);
    if ((count ?? 0) <= 1) {
      return jsonError('The last active administrator cannot be demoted.', 409);
    }
  }

  const { error: updateError } = await adminClient
    .from('users')
    .update({ role, caretaker_type: null, tenant_type: null })
    .eq('id', targetId);

  if (updateError) return jsonError(`Unable to change account role: ${updateError.message}`, 500);
  return NextResponse.json({ success: true });
}
