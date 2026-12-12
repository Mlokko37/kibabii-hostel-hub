import { createHmac } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getPublicFeaturedHostels } from '@/lib/featured-hostels';
import { EmailConfigurationError, sendProjectEmail } from '@/lib/email';

export const runtime = 'nodejs';

type InquiryPayload = {
  hostelId?: unknown;
  name?: unknown;
  email?: unknown;
  message?: unknown;
  website?: unknown;
};

function isValidEmail(value: string) {
  return value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export async function POST(request: NextRequest) {
  let payload: InquiryPayload;
  try {
    payload = await request.json() as InquiryPayload;
  } catch {
    return NextResponse.json({ error: 'A valid JSON request body is required.' }, { status: 400 });
  }

  if (typeof payload.website === 'string' && payload.website.trim()) {
    return NextResponse.json({ error: 'Unable to send inquiry.' }, { status: 400 });
  }
  if (
    typeof payload.hostelId !== 'string' ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(payload.hostelId) ||
    typeof payload.message !== 'string' ||
    payload.message.trim().length < 5 ||
    payload.message.length > 2000
  ) {
    return NextResponse.json({ error: 'Provide a hostel and a message between 5 and 2,000 characters.' }, { status: 400 });
  }

  const sessionClient = await createClient();
  const { data: { user }, error: authError } = await sessionClient.auth.getUser();
  if (authError && authError.name !== 'AuthSessionMissingError') {
    return NextResponse.json({ error: `Unable to verify your account: ${authError.message}` }, { status: 500 });
  }

  const adminClient = createAdminClient();
  const { data: hostel, error: hostelError } = await adminClient
    .from('hostels')
    .select('id, name, owner_id, status, is_listed')
    .eq('id', payload.hostelId)
    .maybeSingle();
  if (hostelError) {
    return NextResponse.json({ error: `Unable to load hostel: ${hostelError.message}` }, { status: 500 });
  }
  if (!hostel || hostel.status !== 'approved' || !hostel.is_listed) {
    return NextResponse.json({ error: 'This hostel is not available for inquiries.' }, { status: 404 });
  }
  if (user?.id === hostel.owner_id) {
    return NextResponse.json({ error: 'You cannot send an inquiry to a hostel you own.' }, { status: 403 });
  }

  if (!user) {
    const featuredHostels = await getPublicFeaturedHostels(adminClient);
    if (!featuredHostels.some((featuredHostel) => featuredHostel.id === hostel.id)) {
      return NextResponse.json(
        { error: 'Create an account or log in to inquire about hostels beyond the public featured 10.' },
        { status: 403 },
      );
    }
  }

  const { data: owner, error: ownerError } = await adminClient
    .from('users')
    .select('full_name, role, account_status')
    .eq('id', hostel.owner_id)
    .maybeSingle();
  if (ownerError) {
    return NextResponse.json({ error: `Unable to verify caretaker account: ${ownerError.message}` }, { status: 500 });
  }
  if (!owner || owner.account_status !== 'active') {
    return NextResponse.json({ error: 'The caretaker is not currently able to receive inquiries.' }, { status: 409 });
  }

  const { data: ownerAuth, error: ownerAuthError } = await adminClient.auth.admin.getUserById(hostel.owner_id);
  if (ownerAuthError) {
    return NextResponse.json({ error: `Unable to load caretaker email: ${ownerAuthError.message}` }, { status: 500 });
  }
  const caretakerEmail = ownerAuth.user?.email;
  if (!caretakerEmail) {
    return NextResponse.json({ error: 'The caretaker account does not have an email address.' }, { status: 409 });
  }

  let senderName: string;
  let senderEmail: string;
  if (user) {
    const { data: sender, error: senderError } = await adminClient
      .from('users')
      .select('full_name, account_status')
      .eq('id', user.id)
      .maybeSingle();
    if (senderError) {
      return NextResponse.json({ error: `Unable to load your account details: ${senderError.message}` }, { status: 500 });
    }
    if (!sender || sender.account_status !== 'active' || !user.email) {
      return NextResponse.json({ error: 'An active account with an email address is required to send an inquiry.' }, { status: 403 });
    }
    senderName = sender.full_name;
    senderEmail = user.email;
  } else {
    if (typeof payload.name !== 'string' || typeof payload.email !== 'string') {
      return NextResponse.json({ error: 'Enter your name and email address.' }, { status: 400 });
    }
    senderName = payload.name.trim().replace(/\s+/g, ' ');
    senderEmail = payload.email.trim().toLowerCase();
    if (!senderName || senderName.length > 120 || !isValidEmail(senderEmail)) {
      return NextResponse.json({ error: 'Enter a valid name and email address.' }, { status: 400 });
    }
  }

  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceRoleKey) {
    return NextResponse.json({ error: 'Inquiry email is not configured on the server.' }, { status: 503 });
  }
  const forwardedIp = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  const clientIp = forwardedIp || request.headers.get('x-real-ip') || 'unknown';
  const fingerprintHash = createHmac('sha256', serviceRoleKey)
    .update(clientIp)
    .digest('hex');
  const cutoff = new Date(Date.now() - 15 * 60 * 1000).toISOString();
  const cleanupCutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  const { error: cleanupError } = await adminClient
    .from('hostel_inquiry_rate_limits')
    .delete()
    .lt('created_at', cleanupCutoff);
  if (cleanupError) {
    return NextResponse.json({ error: `Unable to check inquiry rate limits: ${cleanupError.message}` }, { status: 500 });
  }

  const { count, error: rateLimitError } = await adminClient
    .from('hostel_inquiry_rate_limits')
    .select('id', { count: 'exact', head: true })
    .eq('fingerprint_hash', fingerprintHash)
    .gte('created_at', cutoff);
  if (rateLimitError) {
    return NextResponse.json({ error: `Unable to check inquiry rate limits: ${rateLimitError.message}` }, { status: 500 });
  }
  if ((count ?? 0) >= 3) {
    return NextResponse.json({ error: 'Too many inquiries. Please try again in 15 minutes.' }, { status: 429 });
  }

  const { error: recordError } = await adminClient
    .from('hostel_inquiry_rate_limits')
    .insert({ fingerprint_hash: fingerprintHash });
  if (recordError) {
    return NextResponse.json({ error: `Unable to record inquiry rate limit: ${recordError.message}` }, { status: 500 });
  }

  const safeSubjectName = hostel.name.replace(/[\r\n]+/g, ' ').slice(0, 120);
  const body = [
    `New hostel inquiry for ${hostel.name}.`,
    '',
    `From: ${senderName}`,
    `Email: ${senderEmail}`,
    '',
    payload.message.trim(),
    '',
    'Reply directly to this email to contact the prospective tenant.',
  ].join('\n');

  try {
    await sendProjectEmail({
      to: caretakerEmail,
      replyTo: { name: senderName, address: senderEmail },
      subject: `Hostel inquiry: ${safeSubjectName}`,
      text: body,
    });
  } catch (error) {
    console.error('Unable to send hostel inquiry:', error);
    return NextResponse.json(
      {
        error: error instanceof EmailConfigurationError
          ? 'Email inquiries are temporarily unavailable. Please contact the platform administrator.'
          : 'Unable to send your inquiry right now. Please try again later.',
      },
      { status: error instanceof EmailConfigurationError ? 503 : 502 },
    );
  }

  return NextResponse.json({ success: true });
}
