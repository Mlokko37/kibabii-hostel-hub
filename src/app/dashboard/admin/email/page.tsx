import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import EmailAnnouncementForm from './EmailAnnouncementForm';
import { formatDate } from '@/lib/utils';

type IncomingEmail = {
  id: string;
  from_address: string;
  from_name: string | null;
  subject: string;
  body_text: string;
  received_at: string;
};

type AnnouncementLog = {
  id: string;
  subject: string;
  recipient_count: number;
  status: 'sending' | 'sent' | 'failed';
  failure_message: string | null;
  created_at: string;
};

export default async function AdminEmailPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile, error: profileError } = await supabase
    .from('users')
    .select('role, account_status')
    .eq('id', user.id)
    .maybeSingle();
  if (profileError) throw new Error(`Unable to verify administrator access: ${profileError.message}`);
  if (profile?.role !== 'admin' || profile.account_status !== 'active') redirect('/dashboard');

  const [{ data: messages, error: messagesError }, { data: announcements, error: announcementsError }] = await Promise.all([
    supabase.from('incoming_email_messages')
      .select('id, from_address, from_name, subject, body_text, received_at')
      .order('received_at', { ascending: false })
      .limit(100),
    supabase.from('email_announcement_logs')
      .select('id, subject, recipient_count, status, failure_message, created_at')
      .order('created_at', { ascending: false })
      .limit(50),
  ]);
  if (messagesError) throw new Error(`Unable to load incoming email: ${messagesError.message}`);
  if (announcementsError) throw new Error(`Unable to load email announcement history: ${announcementsError.message}`);

  return (
    <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-10">
      <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.12em] text-blue-700">Communications</p>
      <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Email</h1>

      <section className="mt-8">
        <h2 className="mb-3 text-lg font-bold text-slate-900">Send an announcement</h2>
        <EmailAnnouncementForm />
      </section>

      <section className="mt-10">
        <h2 className="mb-3 text-lg font-bold text-slate-900">Incoming email</h2>
        <p className="mb-4 text-xs leading-5 text-slate-600">
          Only messages addressed to the configured project alias and labeled in Gmail are imported. Message bodies are stored as plain text.
        </p>
        {(messages as IncomingEmail[] | null)?.length ? (
          <div className="space-y-3">
            {(messages as IncomingEmail[]).map((message) => (
              <article key={message.id} className="rounded-lg border border-slate-200 bg-white p-5">
                <div className="flex flex-col justify-between gap-2 sm:flex-row">
                  <div>
                    <h3 className="font-semibold text-slate-900">{message.subject}</h3>
                    <p className="mt-1 text-xs text-slate-600">
                      {message.from_name ? `${message.from_name} <${message.from_address}>` : message.from_address}
                    </p>
                  </div>
                  <time className="text-xs text-slate-500">{formatDate(message.received_at)}</time>
                </div>
                <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">{message.body_text}</p>
              </article>
            ))}
          </div>
        ) : (
          <p className="rounded-lg border border-dashed border-slate-300 p-5 text-sm text-slate-500">
            No incoming project email has been imported yet.
          </p>
        )}
      </section>

      <section className="mt-10">
        <h2 className="mb-3 text-lg font-bold text-slate-900">Announcement history</h2>
        {(announcements as AnnouncementLog[] | null)?.length ? (
          <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
            <table className="w-full min-w-[640px]">
              <thead className="border-b bg-slate-50">
                <tr>
                  <th className="p-3 text-left text-xs font-semibold">Subject</th>
                  <th className="p-3 text-left text-xs font-semibold">Recipients</th>
                  <th className="p-3 text-left text-xs font-semibold">Status</th>
                  <th className="p-3 text-left text-xs font-semibold">Date</th>
                </tr>
              </thead>
              <tbody>
                {(announcements as AnnouncementLog[]).map((announcement) => (
                  <tr key={announcement.id} className="border-b last:border-0">
                    <td className="p-3 text-sm">{announcement.subject}</td>
                    <td className="p-3 text-sm">{announcement.recipient_count}</td>
                    <td className="p-3 text-sm">
                      <span className="capitalize">{announcement.status}</span>
                      {announcement.failure_message && (
                        <span className="mt-1 block text-xs text-red-700">{announcement.failure_message}</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap p-3 text-xs text-slate-500">{formatDate(announcement.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-slate-500">No announcements have been sent yet.</p>
        )}
      </section>
    </div>
  );
}
