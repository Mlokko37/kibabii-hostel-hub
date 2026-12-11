import { NextResponse, type NextRequest } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import { HOSTEL_SEARCH_AREAS } from '@/lib/hostel-search-areas';
import { sendProjectEmail, getGmailSenderAddress } from '@/lib/email';

export const runtime = 'nodejs';

const ALERT_TYPES = ['security', 'vacancy', 'maintenance', 'rule_change'] as const;
const SEVERITIES = ['low', 'medium', 'high', 'critical'] as const;
const VALIDITY_DAYS = [1, 3, 7, 30];
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type AlertPayload = {
  title?: unknown;
  content?: unknown;
  type?: unknown;
  severity?: unknown;
  validityDays?: unknown;
  hostelId?: unknown;
};

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

async function notifySubscribers({
  alertId,
  publisherId,
  title,
  content,
  type,
  severity,
  validityDays,
  hostelAddress,
}: {
  alertId: string;
  publisherId: string;
  title: string;
  content: string;
  type: (typeof ALERT_TYPES)[number];
  severity: (typeof SEVERITIES)[number];
  validityDays: number;
  hostelAddress: string | null;
}) {
  const admin = createAdminClient();
  const area = hostelAddress
    ? HOSTEL_SEARCH_AREAS.find((item) => hostelAddress.toLocaleLowerCase().includes(item.pattern.toLocaleLowerCase()))?.value
    : null;
  const recipients = new Set<string>();

  for (let page = 1; ; page += 1) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw new Error(`Unable to load alert subscriber preferences: ${error.message}`);
    const userIds = data.users.map((candidate) => candidate.id);
    const { data: activeProfiles, error: profilesError } = userIds.length
      ? await admin.from('users').select('id').in('id', userIds).eq('account_status', 'active')
      : { data: [], error: null };
    if (profilesError) {
      throw new Error(`Unable to verify active alert subscribers: ${profilesError.message}`);
    }
    const activeIds = new Set((activeProfiles ?? []).map((profile) => profile.id));

    for (const recipient of data.users) {
      if (!activeIds.has(recipient.id) || !recipient.email_confirmed_at || !recipient.email) continue;
      const metadata = recipient.user_metadata ?? {};
      if (metadata.alert_notifications_opt_in !== true) continue;

      const categories = isStringArray(metadata.alert_categories) ? metadata.alert_categories : [];
      const areas = isStringArray(metadata.alert_areas) ? metadata.alert_areas : [];
      if (!categories.includes(type)) continue;
      if (hostelAddress) {
        if (area ? !areas.includes('all') && !areas.includes(area) : !areas.includes('all')) continue;
      } else if (areas.length === 0) {
        continue;
      }

      recipients.add(recipient.email.trim().toLocaleLowerCase());
    }

    if (data.users.length < 1000) break;
  }

  const recipientList = Array.from(recipients);
  if (recipientList.length === 0) return { sent: 0, warning: 'Alert published. No active subscribers matched these preferences.' };

  const sentSince = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const [announcementLogs, alertLogs] = await Promise.all([
    admin.from('email_announcement_logs').select('recipient_count').gte('created_at', sentSince),
    admin.from('alert_notification_logs').select('recipient_count').gte('created_at', sentSince),
  ]);
  if (announcementLogs.error) throw new Error(`Unable to check the email sending limit: ${announcementLogs.error.message}`);
  if (alertLogs.error) throw new Error(`Unable to check alert email sending limits: ${alertLogs.error.message}`);

  const sentToday = [
    ...(announcementLogs.data ?? []),
    ...(alertLogs.data ?? []),
  ].reduce((total, log) => total + log.recipient_count, 0);

  const { data: log, error: logError } = await admin
    .from('alert_notification_logs')
    .insert({
      alert_id: alertId,
      sender_id: publisherId,
      recipient_count: recipientList.length,
      status: 'sending',
    })
    .select('id')
    .single();
  if (logError) throw new Error(`Unable to create the alert notification audit record: ${logError.message}`);

  if (sentToday + recipientList.length > 400) {
    const warning = `The alert was published, but optional email notifications were not sent because the shared 400-recipient daily safety limit would be exceeded.`;
    const { error } = await admin.from('alert_notification_logs').update({
      recipient_count: 0,
      status: 'failed',
      failure_message: warning,
    }).eq('id', log.id);
    if (error) throw new Error(`${warning} Unable to update the notification audit record: ${error.message}`);
    return { sent: 0, warning };
  }

  let sentCount = 0;
  try {
    const senderAddress = getGmailSenderAddress();
    for (let index = 0; index < recipientList.length; index += 40) {
      const batch = recipientList.slice(index, index + 40);
      await sendProjectEmail({
        to: senderAddress,
        bcc: batch,
        subject: `Hostel Hub alert: ${title}`,
        text: [
          `A ${severity} ${type.replace('_', ' ')} alert has been posted in Kibabii Hostel Hub.`,
          hostelAddress ? `Area: ${hostelAddress}` : 'This is a community-wide alert.',
          '',
          title,
          content,
          '',
          `This alert is valid for ${validityDays} day(s).`,
          'You received this message because you opted in to selected Hostel Hub alerts. Update your preferences in Dashboard > My Profile.',
          'For immediate danger, contact campus security or emergency services directly.',
        ].join('\n'),
      });
      sentCount += batch.length;
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Email delivery failed.';
    const { error: updateError } = await admin.from('alert_notification_logs').update({
      recipient_count: sentCount,
      status: 'failed',
      failure_message: message.slice(0, 1000),
    }).eq('id', log.id);
    if (updateError) {
      throw new Error(`Alert email failed after ${sentCount} recipients (${message}); unable to update its audit record: ${updateError.message}`);
    }
    return {
      sent: sentCount,
      warning: `The alert was published, but email delivery failed after ${sentCount} recipient(s): ${message}`,
    };
  }

  const { error: updateError } = await admin.from('alert_notification_logs').update({
    recipient_count: sentCount,
    status: 'sent',
  }).eq('id', log.id);
  if (updateError) {
    throw new Error(`Alert email was sent, but its audit record could not be updated: ${updateError.message}`);
  }
  return { sent: sentCount, warning: null };
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: 'Sign in as an authorized alert publisher.' }, { status: 401 });
  }

  const { data: profile, error: profileError } = await supabase
    .from('users')
    .select('role, account_status')
    .eq('id', user.id)
    .maybeSingle();
  if (profileError) {
    return NextResponse.json({ error: `Unable to verify publisher access: ${profileError.message}` }, { status: 500 });
  }
  if (!profile || profile.account_status !== 'active' || !['admin', 'security'].includes(profile.role)) {
    return NextResponse.json({ error: 'Only active security personnel or administrators can publish alerts.' }, { status: 403 });
  }

  let payload: AlertPayload;
  try {
    payload = await request.json() as AlertPayload;
  } catch {
    return NextResponse.json({ error: 'A valid JSON request body is required.' }, { status: 400 });
  }

  const title = typeof payload.title === 'string' ? payload.title.trim() : '';
  const content = typeof payload.content === 'string' ? payload.content.trim() : '';
  const validityDays = Number(payload.validityDays);
  if (
    !title || title.length > 150 || /[\r\n]/.test(title) ||
    content.length < 5 || content.length > 5000 ||
    typeof payload.type !== 'string' || !ALERT_TYPES.includes(payload.type as (typeof ALERT_TYPES)[number]) ||
    typeof payload.severity !== 'string' || !SEVERITIES.includes(payload.severity as (typeof SEVERITIES)[number]) ||
    !VALIDITY_DAYS.includes(validityDays) ||
    (payload.hostelId !== null && payload.hostelId !== undefined &&
      (typeof payload.hostelId !== 'string' || !UUID_PATTERN.test(payload.hostelId)))
  ) {
    return NextResponse.json({ error: 'Check the title, details, alert type, severity, validity period and selected hostel.' }, { status: 400 });
  }

  let hostelAddress: string | null = null;
  if (typeof payload.hostelId === 'string') {
    const { data: hostel, error } = await supabase
      .from('hostels')
      .select('id, address')
      .eq('id', payload.hostelId)
      .eq('status', 'approved')
      .eq('is_listed', true)
      .maybeSingle();
    if (error) return NextResponse.json({ error: `Unable to verify the selected hostel: ${error.message}` }, { status: 500 });
    if (!hostel) return NextResponse.json({ error: 'Choose an approved hostel or publish a community-wide alert.' }, { status: 400 });
    hostelAddress = hostel.address;
  }

  const expiresAt = new Date(Date.now() + validityDays * 24 * 60 * 60 * 1000);
  const { data: alert, error: insertError } = await supabase
    .from('alerts')
    .insert({
      publisher_id: user.id,
      hostel_id: typeof payload.hostelId === 'string' ? payload.hostelId : null,
      title,
      content,
      type: payload.type,
      severity: payload.severity,
      expires_at: expiresAt.toISOString(),
      is_active: true,
    })
    .select('id')
    .single();
  if (insertError) {
    return NextResponse.json({ error: `Unable to publish alert: ${insertError.message}` }, { status: 500 });
  }

  try {
    const notifications = await notifySubscribers({
      alertId: alert.id,
      publisherId: user.id,
      title,
      content,
      type: payload.type as (typeof ALERT_TYPES)[number],
      severity: payload.severity as (typeof SEVERITIES)[number],
      validityDays,
      hostelAddress,
    });
    return NextResponse.json({
      success: true,
      alertPublished: true,
      notifiedCount: notifications.sent,
      warning: notifications.warning,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to send optional email notifications.';
    return NextResponse.json({
      success: true,
      alertPublished: true,
      notifiedCount: 0,
      warning: `The alert was published, but optional email notifications could not be completed: ${message}`,
    });
  }
}
