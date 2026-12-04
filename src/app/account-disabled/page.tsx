import Link from 'next/link';
import { ShieldAlert } from '@/components/MaterialIcons';

export default function AccountDisabledPage() {
  return (
    <section className="mx-auto max-w-xl px-5 py-20 text-center">
      <ShieldAlert className="mx-auto text-rose-600" size={40} />
      <h1 className="mt-5 text-2xl font-bold text-slate-900">This account is unavailable</h1>
      <p className="mt-3 text-sm leading-6 text-slate-600">
        This account has been suspended or removed and cannot access the platform.
        Contact the platform administrator if you believe this is a mistake.
      </p>
      <Link href="/" className="mt-6 inline-flex rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">
        Return home
      </Link>
    </section>
  );
}
