import Link from 'next/link';
import { UserRoundX } from '@/components/MaterialIcons';

export default function RegistrationPausedPage() {
  return (
    <main className="mx-auto max-w-2xl px-5 py-20">
      <section className="rounded-xl border border-blue-100 bg-blue-50 p-7 text-center">
        <UserRoundX size={30} className="mx-auto text-blue-700" />
        <h1 className="mt-4 text-2xl font-bold text-slate-900">Registration is paused</h1>
        <p className="mt-2 text-sm leading-6 text-slate-700">New account registration is temporarily unavailable. Existing users can still <Link href="/login" className="font-semibold text-blue-700 underline">log in</Link>.</p>
      </section>
    </main>
  );
}
