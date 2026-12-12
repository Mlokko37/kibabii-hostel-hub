'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

type ActionResult = { success: true } | { error: string };

const FLAG_CATEGORIES = ['identity_concern', 'conduct_concern', 'safety_concern', 'other'] as const;
const NOTIFICATION_CATEGORIES = ['instruction', 'account_update', 'safety_notice', 'other'] as const;

async function getActiveAdmin(): Promise<
  { userId: string; error?: never } | { userId?: never; error: string }
> {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return { error: 'Sign in as an administrator to continue.' };

  const { data: profile, error } = await supabase
    .from('users')
    .select('role, account_status')
    .eq('id', user.id)
    .maybeSingle();

  if (error) return { error: `Unable to verify administrator access: ${error.message}` };
  if (profile?.role !== 'admin' || profile.account_status !== 'active') {
    return { error: 'Only active administrators can manage notifications and user flags.' };
  }

  return { userId: user.id };
}

function getField(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === 'string' ? value.trim() : '';
}

function refreshNotificationViews() {
  revalidatePath('/dashboard/admin/notifications');
  revalidatePath('/dashboard/notifications');
}

export async function flagUser(formData: FormData): Promise<ActionResult> {
  const admin = await getActiveAdmin();
  if (admin.error) return { error: admin.error };

  const targetUserId = getField(formData, 'target_user_id');
  const category = getField(formData, 'category');
  const reason = getField(formData, 'reason');
  if (!targetUserId) return { error: 'Choose a user to flag.' };
  if (!FLAG_CATEGORIES.includes(category as (typeof FLAG_CATEGORIES)[number])) {
    return { error: 'Choose a valid flag category.' };
  }
  if (reason.length < 10 || reason.length > 1000) {
    return { error: 'Enter case details between 10 and 1000 characters.' };
  }

  const adminClient = createAdminClient();
  const { data: target, error: targetError } = await adminClient
    .from('users')
    .select('id, role, account_status')
    .eq('id', targetUserId)
    .maybeSingle();
  if (targetError) return { error: `Unable to load the selected account: ${targetError.message}` };
  if (!target || target.account_status === 'deleted' || target.role === 'admin') {
    return { error: 'This account cannot be flagged.' };
  }

  const { error } = await adminClient.from('user_flags').insert({
    target_user_id: targetUserId,
    flagged_by: admin.userId,
    category,
    reason,
  });
  if (error) return { error: `Unable to record the user flag: ${error.message}` };

  refreshNotificationViews();
  return { success: true };
}

export async function resolveUserFlag(formData: FormData): Promise<ActionResult> {
  const admin = await getActiveAdmin();
  if (admin.error) return { error: admin.error };

  const flagId = getField(formData, 'flag_id');
  const resolution = getField(formData, 'resolution');
  if (!flagId) return { error: 'The flag record is missing.' };
  if (resolution.length < 10 || resolution.length > 1000) {
    return { error: 'Enter resolution notes between 10 and 1000 characters.' };
  }

  const adminClient = createAdminClient();
  const { data, error } = await adminClient
    .from('user_flags')
    .update({
      status: 'resolved',
      resolved_by: admin.userId,
      resolved_at: new Date().toISOString(),
      resolution,
    })
    .eq('id', flagId)
    .eq('status', 'open')
    .select('id')
    .maybeSingle();

  if (error) return { error: `Unable to resolve the flag: ${error.message}` };
  if (!data) return { error: 'This flag is no longer open.' };

  refreshNotificationViews();
  return { success: true };
}

export async function publishAdminNotification(formData: FormData): Promise<ActionResult> {
  const admin = await getActiveAdmin();
  if (admin.error) return { error: admin.error };

  const recipient = getField(formData, 'recipient_user_id');
  const category = getField(formData, 'category');
  const title = getField(formData, 'title');
  const message = getField(formData, 'message');
  if (!NOTIFICATION_CATEGORIES.includes(category as (typeof NOTIFICATION_CATEGORIES)[number])) {
    return { error: 'Choose a valid notification category.' };
  }
  if (title.length < 1 || title.length > 120) {
    return { error: 'Enter a title between 1 and 120 characters.' };
  }
  if (message.length < 1 || message.length > 3000) {
    return { error: 'Enter a message between 1 and 3000 characters.' };
  }

  const recipientUserId = recipient === 'all' ? null : recipient;
  const adminClient = createAdminClient();
  if (recipientUserId) {
    const { data: target, error: targetError } = await adminClient
      .from('users')
      .select('id, account_status')
      .eq('id', recipientUserId)
      .maybeSingle();
    if (targetError) return { error: `Unable to load the selected recipient: ${targetError.message}` };
    if (!target || target.account_status === 'deleted') {
      return { error: 'Choose an existing, non-deleted account.' };
    }
  }

  const { error } = await adminClient.from('admin_notifications').insert({
    recipient_user_id: recipientUserId,
    created_by: admin.userId,
    category,
    title,
    message,
  });
  if (error) return { error: `Unable to publish the notification: ${error.message}` };

  refreshNotificationViews();
  return { success: true };
}

export async function deleteAdminNotification(formData: FormData): Promise<ActionResult> {
  const admin = await getActiveAdmin();
  if (admin.error) return { error: admin.error };

  const notificationId = getField(formData, 'notification_id');
  if (!notificationId) return { error: 'The notification record is missing.' };

  const adminClient = createAdminClient();
  const { data, error } = await adminClient
    .from('admin_notifications')
    .delete()
    .eq('id', notificationId)
    .select('id')
    .maybeSingle();

  if (error) return { error: `Unable to delete the notification: ${error.message}` };
  if (!data) return { error: 'This notification was not found.' };

  refreshNotificationViews();
  return { success: true };
}
