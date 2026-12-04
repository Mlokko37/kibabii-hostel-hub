import { createHash } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { HOSTEL_SEARCH_AREAS } from '@/lib/hostel-search-areas';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function normalizeRoute(value: unknown): string | null {
  if (typeof value !== 'string' || value.length > 200 || !value.startsWith('/') || value.includes('?') || value.includes('#')) {
    return null;
  }
  return value
    .replace(/\/[0-9a-f]{8}-[0-9a-f-]{27,}/gi, '/[id]')
    .replace(/\/\d{4,}/g, '/[id]');
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'A valid JSON body is required.' }, { status: 400 });
  }
  if (!isRecord(body)) {
    return NextResponse.json({ error: 'A valid telemetry event is required.' }, { status: 400 });
  }

  const type = body.type;
  if (type !== 'page_load' && type !== 'search' && type !== 'client_error') {
    return NextResponse.json({ error: 'Unsupported telemetry event.' }, { status: 400 });
  }

  const route = type === 'search'
    ? '/search'
    : normalizeRoute(body.route);
  if (!route) return NextResponse.json({ error: 'Invalid route.' }, { status: 400 });

  let area: string | null = null;
  if (type === 'search') {
    if (typeof body.area !== 'string' || !HOSTEL_SEARCH_AREAS.some((item) => item.value === body.area)) {
      return NextResponse.json({ error: 'Choose a supported search area.' }, { status: 400 });
    }
    area = body.area;
  }

  const sessionClient = await createClient();
  const { data: { user }, error: authError } = await sessionClient.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: 'Sign in to record telemetry.' }, { status: 401 });
  }

  const minuteBucket = Math.floor(Date.now() / 60_000);
  const dedupeKey = createHash('sha256')
    .update(`${user.id}:${type}:${route}:${area || ''}:${minuteBucket}`)
    .digest('hex');
  const eventLabel = type === 'client_error' && typeof body.errorName === 'string'
    ? body.errorName.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 60) || 'ClientError'
    : null;

  let adminClient;
  try {
    adminClient = createAdminClient();
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Telemetry storage is unavailable.' },
      { status: 503 },
    );
  }

  const { error: insertError } = await adminClient.from('system_events').upsert({
    event_type: type,
    route,
    area,
    event_label: eventLabel,
    status_code: type === 'client_error' ? 500 : null,
    dedupe_key: dedupeKey,
  }, { onConflict: 'dedupe_key', ignoreDuplicates: true });

  if (insertError) {
    return NextResponse.json({ error: `Unable to record telemetry: ${insertError.message}` }, { status: 500 });
  }
  return NextResponse.json({ success: true });
}
