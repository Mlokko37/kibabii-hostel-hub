import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { EmailConfigurationError, sendProjectEmail } from '@/lib/email';
import type { UserRole } from '@/types';

type AccountAction = 'approve' | 'suspend' | 'reactivate' | 'delete';
type SuspensionDuration = '1h' | '6h' | '12h' | '24h' | '72h' | '168h' | '720h';

const SUSPENSION_DURATIONS: Record<SuspensionDuration, number> = {
  '1h': 60 * 60 * 1000,
  '6h': 6 * 60 * 60 * 1000,
  '12h': 12 * 60 * 60 * 1000,
  '24h': 24 * 60 * 60 * 1000,
  '72h': 72 * 60 * 60 * 1000,
  '168h': 168 * 60 * 60 * 1000,
  '720h': 720 * 60 * 60 * 1000,
};

type UserProfile = {
  id: string;
  full_name: string;
  phone: string | null;
  role: UserRole;
  caretaker_type: 'caretaker' | 'landlord' | null;
  tenant_type: 'lecturer' | 'other' | null;
  account_status: 'active' | 'pending_approval' | 'suspended' | 'deleted';
  suspended_until: string | null;
  registration_review_required: boolean;
  profile_image_path: string | null;
  student_id_card_path: string | null;
  student_id_card_back_path: string | null;
  national_id_path: string | null;
  national_id_back_path: string | null;
  gender: string | null;
  course: string | null;
  age: number | null;
  student_id_number: string | null;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isAccountAction(value: unknown): value is AccountAction {
  return value === 'approve' || value === 'suspend' || value === 'reactivate' || value === 'delete';
}

function isSuspensionDuration(value: unknown): value is SuspensionDuration {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(SUSPENSION_DURATIONS, value);
}

function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Unexpected account action error.';
}

export async function POST(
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

  if (!isRecord(body)) return jsonError('A valid JSON request body is required.', 400);
  const action = body.action;
  const reason = body.reason;
  if (!isAccountAction(action)) {
    return jsonError('Choose approve, suspend, reactivate, or delete.', 400);
  }
  if (typeof reason !== 'string' || reason.trim().length < 10 || reason.trim().length > 1000) {
    return jsonError('Enter a reason between 10 and 1000 characters.', 400);
  }
  if (action === 'suspend' && !isSuspensionDuration(body.duration)) {
    return jsonError('Choose a valid suspension duration.', 400);
  }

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
    return jsonError('Only active administrators can manage accounts.', 403);
  }
  if (targetId === user.id) return jsonError('You cannot suspend or delete your own account.', 400);

  let adminClient;
  try {
    adminClient = createAdminClient();
  } catch (error) {
    return jsonError(errorMessage(error), 503);
  }

  const { data: target, error: targetError } = await adminClient
    .from('users')
    .select('id, full_name, phone, role, caretaker_type, tenant_type, account_status, suspended_until, registration_review_required, profile_image_path, student_id_card_path, student_id_card_back_path, national_id_path, national_id_back_path, gender, course, age, student_id_number')
    .eq('id', targetId)
    .maybeSingle();

  if (targetError) return jsonError(`Unable to load target account: ${targetError.message}`, 500);
  if (!target) return jsonError('This account was not found.', 404);
  const targetProfile = target as UserProfile;

  if (targetProfile.account_status === 'deleted') {
    return jsonError('This account has already been permanently deleted.', 409);
  }
  if (action === 'approve' && targetProfile.account_status !== 'pending_approval') {
    return jsonError('Only accounts awaiting administrator approval can be approved.', 409);
  }
  if (action === 'suspend' && targetProfile.account_status !== 'active') {
    return jsonError('Only active accounts can be suspended.', 409);
  }
  if (action === 'reactivate' && targetProfile.account_status !== 'suspended') {
    return jsonError('Only suspended accounts can be reactivated.', 409);
  }

  if (targetProfile.role === 'admin' && (action === 'suspend' || action === 'delete')) {
    const { count, error: adminCountError } = await adminClient
      .from('users')
      .select('id', { count: 'exact', head: true })
      .eq('role', 'admin')
      .eq('account_status', 'active');

    if (adminCountError) return jsonError(`Unable to verify administrator count: ${adminCountError.message}`, 500);
    if ((count ?? 0) <= 1) return jsonError('The last active administrator cannot be suspended or deleted.', 409);
  }

  const { data: { user: authTarget }, error: authTargetError } =
    await adminClient.auth.admin.getUserById(targetId);
  if (authTargetError || !authTarget) {
    return jsonError(`Unable to verify the target authentication account: ${authTargetError?.message || 'Account not found.'}`, 500);
  }

  const { data: auditEntry, error: auditInsertError } = await adminClient
    .from('user_account_audit')
    .insert({
      target_user_id: targetProfile.id,
      target_email: authTarget.email ?? null,
      target_name: targetProfile.full_name,
      target_phone: targetProfile.phone,
      target_role: targetProfile.role,
      actor_user_id: user.id,
      action,
      suspension_duration: action === 'suspend' ? body.duration : null,
      outcome: 'pending',
      reason: reason.trim(),
    })
    .select('id')
    .single();

  if (auditInsertError || !auditEntry) {
    return jsonError(`Unable to record the account action: ${auditInsertError?.message || 'Audit record was not created.'}`, 500);
  }

  let cleanupWarning: string | null = null;
  try {
    if (action === 'suspend') {
      const duration = body.duration as SuspensionDuration;
      const { error: banError } = await adminClient.auth.admin.updateUserById(targetId, {
        ban_duration: duration,
      });
      if (banError) throw new Error(`Unable to block sign-in: ${banError.message}`);

      const suspendedUntil = new Date(Date.now() + SUSPENSION_DURATIONS[duration]).toISOString();
      const { error: profileError } = await adminClient
        .from('users')
        .update({ account_status: 'suspended', suspended_until: suspendedUntil })
        .eq('id', targetId);

      if (profileError) {
        const { error: rollbackError } = await adminClient.auth.admin.updateUserById(targetId, {
          ban_duration: 'none',
        });
        throw new Error(
          `Unable to suspend account: ${profileError.message}${rollbackError ? ` Sign-in rollback also failed: ${rollbackError.message}` : ''}`,
        );
      }
    } else if (action === 'reactivate') {
      const { error: unbanError } = await adminClient.auth.admin.updateUserById(targetId, {
        ban_duration: 'none',
      });
      if (unbanError) throw new Error(`Unable to restore sign-in: ${unbanError.message}`);

      const { error: profileError } = await adminClient
        .from('users')
        .update({ account_status: 'active', suspended_until: null })
        .eq('id', targetId);

      if (profileError) {
        const remainingHours = targetProfile.suspended_until
          ? Date.parse(targetProfile.suspended_until) <= Date.now()
            ? null
            : Math.max(1, Math.ceil((Date.parse(targetProfile.suspended_until) - Date.now()) / (60 * 60 * 1000)))
          : 876000;
        const { error: rollbackError } = await adminClient.auth.admin.updateUserById(targetId, {
          ban_duration: remainingHours === null ? 'none' : `${remainingHours}h`,
        });
        throw new Error(
          `Unable to reactivate account: ${profileError.message}${rollbackError ? ` Sign-in rollback also failed: ${rollbackError.message}` : ''}`,
        );
      }
    } else if (action === 'approve') {
      const { error: approvalError } = await adminClient
        .from('users')
        .update({ account_status: 'active', suspended_until: null, registration_review_required: false })
        .eq('id', targetId);
      if (approvalError) throw new Error(`Unable to approve account: ${approvalError.message}`);

      const { error: notificationError } = await adminClient.from('admin_notifications').insert({
        recipient_user_id: targetId,
        created_by: user.id,
        category: 'account_update',
        title: 'Your account has been approved',
        message: 'Your account is now active. Sign in using the email address and password you chose during registration. If you have forgotten your password, use the Forgot password option on the sign-in page.',
      });
      if (notificationError) {
        cleanupWarning = `Account was approved, but the in-app approval notice could not be created: ${notificationError.message}`;
      }

      if (authTarget.email) {
        try {
          await sendProjectEmail({
            to: authTarget.email,
            subject: 'Your Kibabii Hostel Hub account has been approved',
            text: [
              `Hello ${targetProfile.full_name},`,
              '',
              'Your Kibabii Hostel Hub account has been approved and is now active.',
              'Sign in using the email address and password you chose during registration. If you have forgotten your password, use the Forgot password option on the sign-in page.',
              '',
              'For your security, we will never send your password by email.',
            ].join('\n'),
          });
        } catch (emailError) {
          console.error('Unable to send account approval email:', emailError);
          const warning = emailError instanceof EmailConfigurationError
            ? 'Account was approved, but outbound email is not configured. Set GMAIL_USER and GMAIL_APP_PASSWORD in the server environment; the in-app approval notice is available.'
            : 'Account was approved, but the approval email could not be sent. Check the server email logs; the in-app approval notice is available.';
          cleanupWarning = cleanupWarning ? `${cleanupWarning} ${warning}` : warning;
        }
      } else {
        const warning = 'Account was approved, but no email address was available for the approval message.';
        cleanupWarning = cleanupWarning ? `${cleanupWarning} ${warning}` : warning;
      }
    } else {
      const { error: profileError } = await adminClient
        .from('users')
        .update({
          account_status: 'deleted',
          suspended_until: null,
          registration_review_required: false,
          full_name: 'Deleted account',
          phone: null,
          gender: null,
          course: null,
          age: null,
          student_id_number: null,
          caretaker_type: null,
          tenant_type: null,
          profile_image_path: null,
          student_id_card_path: null,
          student_id_card_back_path: null,
          national_id_path: null,
          national_id_back_path: null,
        })
        .eq('id', targetId);

      if (profileError) throw new Error(`Unable to archive account profile: ${profileError.message}`);

      const { error: deleteError } = await adminClient.auth.admin.deleteUser(targetId, true);
      if (deleteError) {
        const { error: rollbackError } = await adminClient
          .from('users')
          .update({
            account_status: targetProfile.account_status,
            suspended_until: targetProfile.suspended_until,
            registration_review_required: targetProfile.registration_review_required,
            full_name: targetProfile.full_name,
            phone: targetProfile.phone,
            profile_image_path: targetProfile.profile_image_path,
            student_id_card_path: targetProfile.student_id_card_path,
            student_id_card_back_path: targetProfile.student_id_card_back_path,
            national_id_path: targetProfile.national_id_path,
            national_id_back_path: targetProfile.national_id_back_path,
            gender: targetProfile.gender,
            course: targetProfile.course,
            age: targetProfile.age,
            student_id_number: targetProfile.student_id_number,
            caretaker_type: targetProfile.caretaker_type,
            tenant_type: targetProfile.tenant_type,
          })
          .eq('id', targetId);
        throw new Error(
          `Unable to permanently delete authentication account: ${deleteError.message}${rollbackError ? ` Profile restoration also failed: ${rollbackError.message}` : ''}`,
        );
      }

      const documentPaths = [
        targetProfile.profile_image_path,
        targetProfile.student_id_card_path,
        targetProfile.student_id_card_back_path,
        targetProfile.national_id_path,
        targetProfile.national_id_back_path,
      ].filter((path): path is string => Boolean(path));
      if (documentPaths.length) {
        const { error: documentCleanupError } = await adminClient.storage
          .from('user-verification-documents')
          .remove(documentPaths);
        if (documentCleanupError) {
          cleanupWarning = `Account was deleted, but private profile files could not be removed: ${documentCleanupError.message}`;
        }
      }
    }
  } catch (error) {
    const message = errorMessage(error);
    const { error: auditUpdateError } = await adminClient
      .from('user_account_audit')
      .update({ outcome: 'failed', failure_message: message })
      .eq('id', auditEntry.id);

    return jsonError(
      auditUpdateError
        ? `${message} The audit record could not be updated: ${auditUpdateError.message}`
        : message,
      500,
    );
  }

  const { error: auditCompleteError } = await adminClient
    .from('user_account_audit')
    .update({
      outcome: 'completed',
      completed_at: new Date().toISOString(),
      failure_message: cleanupWarning,
    })
    .eq('id', auditEntry.id);

  if (auditCompleteError) {
    return jsonError(
      `The account action completed, but its audit record remains pending: ${auditCompleteError.message}`,
      500,
    );
  }

  return NextResponse.json({ success: true, warning: cleanupWarning });
}
