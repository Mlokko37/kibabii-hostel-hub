import { createAdminClient } from '@/lib/supabase/admin';

function getErrorName(error: unknown) {
  if (typeof error === 'object' && error !== null && 'name' in error && typeof error.name === 'string') {
    return error.name.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 60) || 'ServerError';
  }
  return 'ServerError';
}

export async function onRequestError(
  error: unknown,
  _request: { path: string; method: string; headers: Record<string, string | string[] | undefined> },
  context: { routePath: string; routeType: string; routerKind: string; revalidateReason?: string },
) {
  try {
    const adminClient = createAdminClient();
    const minuteBucket = Math.floor(Date.now() / 60_000);
    const route = context.routePath.slice(0, 200) || '/unknown';
    const digest = await globalThis.crypto.subtle.digest(
      'SHA-256',
      new TextEncoder().encode(`${context.routeType}:${context.routerKind}:${route}:${minuteBucket}`),
    );
    const dedupeKey = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
    const { error: insertError } = await adminClient.from('system_events').upsert({
      event_type: 'server_error',
      route,
      event_label: getErrorName(error),
      status_code: 500,
      dedupe_key: dedupeKey,
    }, { onConflict: 'dedupe_key', ignoreDuplicates: true });

    if (insertError) console.error('Unable to write server error telemetry:', insertError.message);
  } catch (loggingError) {
    console.error('Unable to initialize server error telemetry:', loggingError);
  }
}
