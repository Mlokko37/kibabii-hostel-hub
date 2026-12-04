import { createHash, timingSafeEqual } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';

export async function POST(request: NextRequest) {
  const authorization = request.headers.get('authorization') || '';
  const providedToken = authorization.startsWith('Bearer ')
    ? authorization.slice('Bearer '.length)
    : '';
  if (!providedToken) {
    return NextResponse.json({ error: 'A monitor bearer token is required.' }, { status: 401 });
  }

  let adminClient;
  try {
    adminClient = createAdminClient();
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Health monitoring is unavailable.' },
      { status: 503 },
    );
  }

  const { data: settings, error: settingsError } = await adminClient
    .from('system_settings')
    .select('monitor_token_hash')
    .eq('id', 1)
    .single();
  if (settingsError) {
    return NextResponse.json({ error: `Unable to load monitor configuration: ${settingsError.message}` }, { status: 500 });
  }
  if (!settings.monitor_token_hash) {
    return NextResponse.json({ error: 'External monitoring is not configured.' }, { status: 503 });
  }

  const providedHash = createHash('sha256').update(providedToken).digest();
  const expectedHash = Buffer.from(settings.monitor_token_hash, 'hex');
  if (providedHash.length !== expectedHash.length || !timingSafeEqual(providedHash, expectedHash)) {
    return NextResponse.json({ error: 'Invalid monitor token.' }, { status: 401 });
  }

  const minuteBucket = Math.floor(Date.now() / 60_000);
  const { error: insertError } = await adminClient.from('system_events').upsert({
    event_type: 'heartbeat',
    route: '/api/monitor/heartbeat',
    status_code: 200,
    dedupe_key: `heartbeat:${minuteBucket}`,
  }, { onConflict: 'dedupe_key', ignoreDuplicates: true });
  if (insertError) {
    return NextResponse.json({ error: `Unable to record monitor heartbeat: ${insertError.message}` }, { status: 500 });
  }

  return NextResponse.json({ success: true, checkedAt: new Date().toISOString() });
}
