import { Clock3 } from '@/components/MaterialIcons';

export default function MaintenancePage() {
  return (
    <main className="mx-auto max-w-2xl px-5 py-20">
      <section className="rounded-xl border border-amber-200 bg-amber-50 p-7 text-center">
        <Clock3 size={30} className="mx-auto text-amber-700" />
        <h1 className="mt-4 text-2xl font-bold text-slate-900">We’ll be back soon</h1>
        <p className="mt-2 text-sm leading-6 text-slate-700">Kibabii Hostel Hub is temporarily undergoing maintenance. Please try again later.</p>
      </section>
    </main>
  );
}
