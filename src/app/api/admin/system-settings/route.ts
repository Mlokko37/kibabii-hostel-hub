import { createHash, randomBytes } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

type SettingsPayload = {
  maintenance_mode?: boolean;
  registration_enabled?: boolean;
  log_retention_days?: number;
  error_threshold_per_100_loads?: number;
  monitor_interval_minutes?: number;
  rotate_monitor_token?: boolean;
  monitor_token_hash?: string;
};

type AdminAccess =
  | { ok: true; user: { id: string } }
  | { ok: false; error: string; status: 401 | 403 | 500 };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isIntegerInRange(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;
}

async function getActiveAdmin(): Promise<AdminAccess> {
  const sessionClient = await createClient();
  const { data: { user }, error: authError } = await sessionClient.auth.getUser();
  if (authError || !user) return { ok: false, error: 'Sign in as an administrator.', status: 401 };

  const { data: actor, error: actorError } = await sessionClient
    .from('users')
    .select('role, account_status')
    .eq('id', user.id)
    .maybeSingle();
  if (actorError) return { ok: false, error: `Unable to verify administrator access: ${actorError.message}`, status: 500 };
  if (actor?.role !== 'admin' || actor.account_status !== 'active') {
    return { ok: false, error: 'Only active administrators can manage system settings.', status: 403 };
  }
  return { ok: true, user };
}

export async function GET() {
  const access = await getActiveAdmin();
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });

  const adminClient = createAdminClient();
  const { data: settings, error } = await adminClient
    .from('system_settings')
    .select('maintenance_mode, registration_enabled, log_retention_days, error_threshold_per_100_loads, monitor_interval_minutes, monitor_token_hash, updated_at')
    .eq('id', 1)
    .single();
  if (error) return NextResponse.json({ error: `Unable to load system settings: ${error.message}` }, { status: 500 });

  return NextResponse.json({
    settings: {
      maintenance_mode: settings.maintenance_mode,
      registration_enabled: settings.registration_enabled,
      log_retention_days: settings.log_retention_days,
      error_threshold_per_100_loads: settings.error_threshold_per_100_loads,
      monitor_interval_minutes: settings.monitor_interval_minutes,
      updated_at: settings.updated_at,
    },
    monitorConfigured: Boolean(settings.monitor_token_hash),
  });
}

export async function PATCH(request: NextRequest) {
  const access = await getActiveAdmin();
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'A valid JSON request body is required.' }, { status: 400 });
  }
  if (!isRecord(body)) return NextResponse.json({ error: 'A valid settings object is required.' }, { status: 400 });

  const payload: SettingsPayload = {};
  if ('maintenance_mode' in body) {
    if (typeof body.maintenance_mode !== 'boolean') return NextResponse.json({ error: 'Maintenance mode must be on or off.' }, { status: 400 });
    payload.maintenance_mode = body.maintenance_mode;
  }
  if ('registration_enabled' in body) {
    if (typeof body.registration_enabled !== 'boolean') return NextResponse.json({ error: 'Registration availability must be on or off.' }, { status: 400 });
    payload.registration_enabled = body.registration_enabled;
  }
  if ('log_retention_days' in body) {
    if (!isIntegerInRange(body.log_retention_days, 1, 365)) return NextResponse.json({ error: 'Log retention must be between 1 and 365 days.' }, { status: 400 });
    payload.log_retention_days = body.log_retention_days;
  }
  if ('error_threshold_per_100_loads' in body) {
    const threshold = body.error_threshold_per_100_loads;
    if (typeof threshold !== 'number' || !Number.isFinite(threshold) || threshold < 0 || threshold > 100) {
      return NextResponse.json({ error: 'The error threshold must be between 0 and 100 events per 100 loads.' }, { status: 400 });
    }
    payload.error_threshold_per_100_loads = threshold;
  }
  if ('monitor_interval_minutes' in body) {
    if (!isIntegerInRange(body.monitor_interval_minutes, 1, 60)) return NextResponse.json({ error: 'Monitor interval must be between 1 and 60 minutes.' }, { status: 400 });
    payload.monitor_interval_minutes = body.monitor_interval_minutes;
  }
  if ('rotate_monitor_token' in body) {
    if (body.rotate_monitor_token !== true) return NextResponse.json({ error: 'Monitor token rotation must be explicitly requested.' }, { status: 400 });
  }
  if ('prune_expired_logs' in body && body.prune_expired_logs !== true) {
    return NextResponse.json({ error: 'Log pruning must be explicitly requested.' }, { status: 400 });
  }

  const rotateMonitorToken = body.rotate_monitor_token === true;
  const shouldPruneLogs = 'log_retention_days' in body || body.prune_expired_logs === true;
  const hasSettings = Object.keys(payload).length > 0;
  if (!hasSettings && !rotateMonitorToken) {
    return NextResponse.json({ error: 'Choose at least one setting to update.' }, { status: 400 });
  }

  const adminClient = createAdminClient();
  const { data: current, error: currentError } = await adminClient
    .from('system_settings')
    .select('log_retention_days')
    .eq('id', 1)
    .single();
  if (currentError) return NextResponse.json({ error: `Unable to load current settings: ${currentError.message}` }, { status: 500 });

  let monitorToken: string | null = null;
  if (rotateMonitorToken) {
    monitorToken = randomBytes(32).toString('base64url');
    payload.monitor_token_hash = createHash('sha256').update(monitorToken).digest('hex');
  }

  const updates = {
    ...payload,
    updated_at: new Date().toISOString(),
    updated_by: access.user.id,
  };
  const { error: updateError } = await adminClient
    .from('system_settings')
    .update(updates)
    .eq('id', 1);
  if (updateError) return NextResponse.json({ error: `Unable to save system settings: ${updateError.message}` }, { status: 500 });

  let prunedEvents = 0;
  let pruneError: { message: string } | null = null;
  if (shouldPruneLogs) {
    const retentionDays = payload.log_retention_days ?? current.log_retention_days;
    const cutoff = new Date(Date.now() - retentionDays * 24 * 60 * 60 * 1000).toISOString();
    const result = await adminClient
      .from('system_events')
      .delete({ count: 'exact' })
      .lt('created_at', cutoff);
    prunedEvents = result.count ?? 0;
    pruneError = result.error;
  }

  return NextResponse.json({
    success: true,
    monitorToken,
    prunedEvents: prunedEvents ?? 0,
    warning: pruneError ? `Settings saved, but old event logs could not be pruned: ${pruneError.message}` : null,
  });
}
