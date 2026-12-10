import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getGmailSenderAddress, sendProjectEmail } from '@/lib/email';

export const runtime = 'nodejs';

type AnnouncementPayload = {
  subject?: unknown;
  message?: unknown;
};

async function getActiveAdmin() {
  const sessionClient = await createClient();
  const { data: { user }, error: authError } = await sessionClient.auth.getUser();
  if (authError || !user) {
    return { ok: false as const, error: 'Sign in as an administrator.', status: 401 as const };
  }

  const { data: profile, error: profileError } = await sessionClient
    .from('users')
    .select('role, account_status')
    .eq('id', user.id)
    .maybeSingle();
  if (profileError) {
    return { ok: false as const, error: `Unable to verify administrator access: ${profileError.message}`, status: 500 as const };
  }
  if (profile?.role !== 'admin' || profile.account_status !== 'active') {
    return { ok: false as const, error: 'Only active administrators can send announcements.', status: 403 as const };
  }

  return { ok: true as const, user };
}

export async function POST(request: NextRequest) {
  const access = await getActiveAdmin();
  if (!access.ok) {
    return NextResponse.json({ error: access.error }, { status: access.status });
  }

  let payload: AnnouncementPayload;
  try {
    payload = await request.json() as AnnouncementPayload;
  } catch {
    return NextResponse.json({ error: 'A valid JSON request body is required.' }, { status: 400 });
  }

  if (
    typeof payload.subject !== 'string' ||
    !payload.subject.trim() ||
    payload.subject.trim().length > 150 ||
    /[\r\n]/.test(payload.subject) ||
    typeof payload.message !== 'string' ||
    payload.message.trim().length < 5 ||
    payload.message.length > 5000
  ) {
    return NextResponse.json(
      { error: 'Provide a subject (up to 150 characters) and a message between 5 and 5,000 characters.' },
      { status: 400 },
    );
  }

  const adminClient = createAdminClient();
  const { data: activeProfiles, error: profilesError } = await adminClient
    .from('users')
    .select('id')
    .eq('account_status', 'active');
  if (profilesError) {
    return NextResponse.json({ error: `Unable to load active accounts: ${profilesError.message}` }, { status: 500 });
  }

  const activeIds = new Set((activeProfiles ?? []).map((profile) => profile.id));
  const optedInEmails: string[] = [];
  for (let page = 1; ; page += 1) {
    const { data, error } = await adminClient.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) {
      return NextResponse.json({ error: `Unable to load opted-in email recipients: ${error.message}` }, { status: 500 });
    }

    for (const recipient of data.users) {
      if (
        activeIds.has(recipient.id) &&
        recipient.email_confirmed_at &&
        recipient.user_metadata?.email_announcements_opt_in === true &&
        recipient.email
      ) {
        optedInEmails.push(recipient.email.trim().toLowerCase());
      }
    }

    if (data.users.length < 1000) break;
  }

  const recipients = Array.from(new Set(optedInEmails));
  const sentSince = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const [recentCampaignsResult, recentAlertNotificationsResult] = await Promise.all([
    adminClient
      .from('email_announcement_logs')
      .select('recipient_count')
      .in('status', ['sending', 'sent', 'failed'])
      .gte('created_at', sentSince),
    adminClient
      .from('alert_notification_logs')
      .select('recipient_count')
      .gte('created_at', sentSince),
  ]);
  const { data: recentCampaigns, error: recentCampaignsError } = recentCampaignsResult;
  const { data: recentAlertNotifications, error: recentAlertNotificationsError } = recentAlertNotificationsResult;
  if (recentCampaignsError) {
    return NextResponse.json({ error: `Unable to check Gmail's daily sending limit: ${recentCampaignsError.message}` }, { status: 500 });
  }
  if (recentAlertNotificationsError) {
    return NextResponse.json({ error: `Unable to check alert email sending limits: ${recentAlertNotificationsError.message}` }, { status: 500 });
  }
  const recipientsSentToday = (recentCampaigns ?? []).reduce(
    (total, campaign) => total + campaign.recipient_count,
    0,
  ) + (recentAlertNotifications ?? []).reduce((total, log) => total + log.recipient_count, 0);
  if (recipientsSentToday + recipients.length > 400) {
    return NextResponse.json(
      { error: `This announcement would exceed the project's 400-recipient daily safety limit. ${Math.max(0, 400 - recipientsSentToday)} recipient(s) remain today.` },
      { status: 429 },
    );
  }

  const { data: campaign, error: logError } = await adminClient
    .from('email_announcement_logs')
    .insert({
      sender_id: access.user.id,
      subject: payload.subject.trim(),
      recipient_count: recipients.length,
      status: 'sending',
    })
    .select('id')
    .single();
  if (logError) {
    return NextResponse.json({ error: `Unable to create the announcement audit record: ${logError.message}` }, { status: 500 });
  }

  let sentCount = 0;
  try {
    const senderAddress = getGmailSenderAddress();
    for (let index = 0; index < recipients.length; index += 40) {
      const batch = recipients.slice(index, index + 40);
      if (batch.length === 0) continue;

      await sendProjectEmail({
        to: senderAddress,
        bcc: batch,
        subject: payload.subject.trim(),
        text: [
          payload.message.trim(),
          '',
          'You received this optional announcement because you opted in to Hostel Hub emails.',
          'You can turn off optional announcements in Dashboard > My Profile.',
        ].join('\n'),
      });
      sentCount += batch.length;
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Email delivery failed.';
    const { error: updateError } = await adminClient
      .from('email_announcement_logs')
      .update({
        recipient_count: sentCount,
        status: 'failed',
        failure_message: message.slice(0, 1000),
      })
      .eq('id', campaign.id);
    if (updateError) {
      console.error('Unable to update failed email announcement log:', updateError.message);
    }
    return NextResponse.json(
      { error: `Announcement delivery failed after ${sentCount} recipients: ${message}` },
      { status: 502 },
    );
  }

  const { error: updateError } = await adminClient
    .from('email_announcement_logs')
    .update({ recipient_count: sentCount, status: 'sent' })
    .eq('id', campaign.id);
  if (updateError) {
    return NextResponse.json({ error: `Email was sent, but its audit record could not be updated: ${updateError.message}` }, { status: 500 });
  }

  return NextResponse.json({ success: true, recipientCount: sentCount });
}
