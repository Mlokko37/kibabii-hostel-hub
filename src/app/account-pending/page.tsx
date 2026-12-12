import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { Clock3, ShieldCheck } from '@/components/MaterialIcons';
import Link from 'next/link';

export default async function AccountPendingPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile, error } = await supabase
    .from('users')
    .select('account_status, registration_review_required')
    .eq('id', user.id)
    .maybeSingle();
  if (error) throw new Error(`Unable to load account approval status: ${error.message}`);
  if (profile?.account_status === 'active') redirect('/dashboard');
  if (profile?.account_status === 'suspended' || profile?.account_status === 'deleted') redirect('/account-disabled');

  return (
    <section className="mx-auto max-w-xl px-5 py-20 text-center">
      {profile?.registration_review_required
        ? <ShieldCheck className="mx-auto text-rose-600" size={40} />
        : <Clock3 className="mx-auto text-amber-600" size={40} />}
      <h1 className="mt-5 text-2xl font-bold text-slate-900">Administrator approval required</h1>
      <p className="mt-3 text-sm leading-6 text-slate-600">
        Your account has been created, but access is pending an administrator&apos;s review. We&apos;ll email you when a decision is made; you can sign in after approval using the password you chose during registration.
      </p>
      <p className="mt-4 text-sm leading-6 text-slate-600">
        You may still complete your profile and upload the required identity documents while approval is pending. Passwords are never sent by email.
      </p>
      <Link href="/dashboard/profile" className="mt-5 inline-flex rounded-md bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">
        Complete my profile
      </Link>
      {profile?.registration_review_required && (
        <p className="mt-4 rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm leading-6 text-rose-800">
          This registration was flagged because its identity matched an account that was previously permanently deleted. Only an administrator can approve access.
        </p>
      )}
    </section>
  );
}
