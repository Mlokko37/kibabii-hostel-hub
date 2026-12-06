import { timingSafeEqual } from 'node:crypto';
import { ImapFlow } from 'imapflow';
import { simpleParser } from 'mailparser';
import { NextResponse, type NextRequest } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getGmailInboundConfig } from '@/lib/email';

export const runtime = 'nodejs';

function isAuthorized(request: NextRequest) {
  const expectedToken = process.env.EMAIL_SYNC_TOKEN;
  const authorization = request.headers.get('authorization') || '';
  const providedToken = authorization.startsWith('Bearer ')
    ? authorization.slice('Bearer '.length)
    : '';

  if (!expectedToken || !providedToken) return false;
  const expected = Buffer.from(expectedToken);
  const provided = Buffer.from(providedToken);
  return expected.length === provided.length && timingSafeEqual(expected, provided);
}

function getAddress(value: { name?: string; address?: string } | undefined) {
  return {
    name: value?.name?.slice(0, 200) || null,
    address: value?.address?.trim().toLowerCase() || null,
  };
}

export async function POST(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Invalid email sync token.' }, { status: 401 });
  }

  let config: ReturnType<typeof getGmailInboundConfig>;
  try {
    config = getGmailInboundConfig();
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Gmail IMAP is not configured.' },
      { status: 503 },
    );
  }

  const adminClient = createAdminClient();
  const imap = new ImapFlow({
    host: 'imap.gmail.com',
    port: 993,
    secure: true,
    auth: { user: config.user, pass: config.password },
    logger: false,
  });

  let imported = 0;
  let skipped = 0;
  try {
    await imap.connect();
    const lock = await imap.getMailboxLock(config.folder, { readOnly: false });
    try {
      const mailbox = imap.mailbox;
      if (!mailbox) throw new Error('Gmail did not open the configured label.');

      const { data: previousState, error: stateError } = await adminClient
        .from('email_sync_state')
        .select('uid_validity, last_uid')
        .eq('folder', config.folder)
        .maybeSingle();
      if (stateError) {
        throw new Error(`Unable to load Gmail sync position: ${stateError.message}`);
      }

      const uidValidity = mailbox.uidValidity.toString();
      const lastUid = previousState?.uid_validity === uidValidity ? previousState.last_uid : 0;
      const newUids = await imap.search({ uid: `${lastUid + 1}:*` }, { uid: true });
      if (!Array.isArray(newUids)) {
        throw new Error('Gmail did not return messages in the configured label.');
      }

      for (const uid of newUids.slice(0, 25)) {
        const metadata = await imap.fetchOne(
          String(uid),
          { uid: true, envelope: true, internalDate: true, size: true },
          { uid: true },
        );
        if (!metadata || !metadata.envelope) {
          const { error } = await adminClient.from('email_sync_state').upsert({
            folder: config.folder,
            uid_validity: uidValidity,
            last_uid: uid,
            updated_at: new Date().toISOString(),
          }, { onConflict: 'folder' });
          if (error) throw new Error(`Unable to advance Gmail sync position: ${error.message}`);
          continue;
        }

        const recipients = (metadata.envelope.to || [])
          .map((address) => address.address?.trim().toLowerCase())
          .filter((address): address is string => Boolean(address));

        let sender = getAddress(metadata.envelope.from?.[0]);
        let subject = metadata.envelope.subject || '(no subject)';
        let bodyText = '[Email omitted because it exceeds the 1 MB import limit. Check Gmail for the full message and any attachments.]';
        let receivedAt = metadata.internalDate instanceof Date
          ? metadata.internalDate
          : metadata.internalDate
            ? new Date(metadata.internalDate)
            : new Date();
        if (!recipients.includes(config.inboundAddress.toLowerCase())) {
          skipped += 1;
        } else {
          if (typeof metadata.size === 'number' && metadata.size <= 1_000_000) {
            const message = await imap.fetchOne(
              String(uid),
              { uid: true, source: true },
              { uid: true },
            );
            if (!message || !message.source) {
              throw new Error(`Unable to download Gmail message ${uid}.`);
            }
            const parsed = await simpleParser(message.source);
            const parsedSender = getAddress(parsed.from?.value[0]);
            if (parsedSender.address) sender = parsedSender;
            subject = parsed.subject || subject;
            bodyText = (parsed.text || '[This email has no plain-text body.]').slice(0, 20000);
            if (parsed.date) receivedAt = parsed.date;
          }

          if (!sender.address) {
            skipped += 1;
          } else {
            const { error } = await adminClient.from('incoming_email_messages').upsert({
              external_id: `${config.folder}:${uidValidity}:${uid}`,
              from_address: sender.address,
              from_name: sender.name,
              to_address: config.inboundAddress,
              subject: subject.slice(0, 200),
              body_text: bodyText,
              received_at: receivedAt.toISOString(),
            }, { onConflict: 'external_id', ignoreDuplicates: true });

            if (error) {
              throw new Error(`Unable to save an incoming email: ${error.message}`);
            }
            imported += 1;
          }
        }

        const { error: updateStateError } = await adminClient.from('email_sync_state').upsert({
          folder: config.folder,
          uid_validity: uidValidity,
          last_uid: uid,
          updated_at: new Date().toISOString(),
        }, { onConflict: 'folder' });
        if (updateStateError) {
          throw new Error(`Unable to advance Gmail sync position: ${updateStateError.message}`);
        }
      }
    } finally {
      lock.release();
    }
  } catch (error) {
    console.error('Gmail inbound sync failed:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Gmail inbound sync failed.' },
      { status: 500 },
    );
  } finally {
    if (imap.usable) await imap.logout();
  }

  return NextResponse.json({ success: true, imported, skipped });
}
