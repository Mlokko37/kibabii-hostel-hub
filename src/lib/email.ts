import 'server-only';
import nodemailer, { type SendMailOptions } from 'nodemailer';

export class EmailConfigurationError extends Error {
  constructor() {
    super('Email requires GMAIL_USER and GMAIL_APP_PASSWORD environment variables.');
    this.name = 'EmailConfigurationError';
  }
}

function getGmailConfig() {
  const user = process.env.GMAIL_USER;
  const password = process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, '');

  if (!user || !password) {
    throw new EmailConfigurationError();
  }

  return { user, password };
}

export function getGmailSenderAddress() {
  return getGmailConfig().user;
}

export async function sendProjectEmail(
  options: Omit<SendMailOptions, 'from'>,
) {
  const { user, password } = getGmailConfig();
  const transport = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: { user, pass: password },
  });

  try {
    return await transport.sendMail({
      from: { name: 'Kibabii Hostel Hub', address: user },
      ...options,
    });
  } finally {
    transport.close();
  }
}

export function getGmailInboundConfig() {
  const { user, password } = getGmailConfig();
  const folder = process.env.GMAIL_IMAP_FOLDER;
  const inboundAddress = process.env.GMAIL_INBOUND_ADDRESS;

  if (!folder || folder.trim().toLocaleUpperCase() === 'INBOX') {
    throw new Error('GMAIL_IMAP_FOLDER must name the dedicated Gmail label for project messages, not INBOX.');
  }
  if (!inboundAddress) {
    throw new Error('GMAIL_INBOUND_ADDRESS must be set to the dedicated project email alias.');
  }
  if (inboundAddress.toLocaleLowerCase() === user.toLocaleLowerCase()) {
    throw new Error('GMAIL_INBOUND_ADDRESS must use a dedicated Gmail alias, not the whole personal inbox.');
  }

  return { user, password, folder, inboundAddress };
}
