import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { HOSTEL_INSPECTION_ITEMS, type HostelInspectionChecklist, type HostelInspectionResult } from '@/lib/hostel-inspections';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isInspectionResult(value: unknown): value is HostelInspectionResult {
  return value === 'good' || value === 'attention' || value === 'urgent';
}

function isUuid(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'A valid JSON request body is required.' }, { status: 400 });
  }
  if (!isRecord(body) || !isUuid(body.hostelId) || !isRecord(body.checklist)) {
    return NextResponse.json({ error: 'A hostel and complete inspection checklist are required.' }, { status: 400 });
  }

  const checklist: Partial<HostelInspectionChecklist> = {};
  for (const item of HOSTEL_INSPECTION_ITEMS) {
    const result = body.checklist[item.key];
    if (!isInspectionResult(result)) {
      return NextResponse.json({ error: `Select a valid status for ${item.label.toLowerCase()}.` }, { status: 400 });
    }
    checklist[item.key] = result;
  }

  const sessionClient = await createClient();
  const { data: { user }, error: authError } = await sessionClient.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: 'Sign in to record an inspection.' }, { status: 401 });
  }

  const { data: actor, error: actorError } = await sessionClient
    .from('users')
    .select('role, account_status')
    .eq('id', user.id)
    .maybeSingle();
  if (actorError) {
    return NextResponse.json({ error: `Unable to verify inspection access: ${actorError.message}` }, { status: 500 });
  }
  const allowedInspectionRoles = ['admin', 'security', 'student', 'tenant'];
  if (actor?.account_status !== 'active' || !allowedInspectionRoles.includes(actor.role)) {
    return NextResponse.json(
      { error: 'Only active students, tenants, security officers, and administrators can record inspections.' },
      { status: 403 },
    );
  }

  const adminClient = createAdminClient();
  let hostelQuery = adminClient.from('hostels').select('id, owner_id').eq('id', body.hostelId);
  if (actor.role !== 'admin') hostelQuery = hostelQuery.eq('status', 'approved');
  const { data: hostel, error: hostelError } = await hostelQuery.maybeSingle();
  if (hostelError) {
    return NextResponse.json({ error: `Unable to verify hostel ownership: ${hostelError.message}` }, { status: 500 });
  }
  if (!hostel) {
    return NextResponse.json({ error: 'The hostel was not found or is not available to your account.' }, { status: 404 });
  }

  const { data: inspection, error: insertError } = await adminClient
    .from('hostel_inspections')
    .insert({
      hostel_id: hostel.id,
      inspector_id: user.id,
      ...checklist,
    })
    .select('id, condition_status, inspected_at')
    .single();
  if (insertError) {
    return NextResponse.json({ error: `Unable to save inspection: ${insertError.message}` }, { status: 500 });
  }

  return NextResponse.json({ inspection }, { status: 201 });
}
