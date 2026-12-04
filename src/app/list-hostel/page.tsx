import Link from 'next/link';
import { CheckCircle2, ClipboardCheck } from '@/components/MaterialIcons';
import { createClient } from '@/lib/supabase/server';
import AddHostelForm from '@/app/dashboard/hostels/AddHostelForm';

export default async function ListHostelPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: profile } = user
    ? await supabase.from('users').select('role').eq('id', user.id).single()
    : { data: null };
  const canList = profile?.role === 'caretaker' || profile?.role === 'admin';

  return (
    <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-10">
      <header className="mb-6 bg-[#edf6ff] px-5 py-6 sm:px-7 sm:py-7">
        <p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-blue-700">For caretakers</p>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Bring your hostel to the right tenants.
        </h1>
        <p className="mt-2 max-w-2xl text-xs leading-5 text-slate-600">
          Share clear details, say whether you accept students, lecturers, or other renters, and keep vacancies current.
        </p>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_250px]">
        <section>
          <h2 className="mb-3 text-sm font-bold text-slate-900">List your hostel</h2>
          {canList && user ? (
            <AddHostelForm ownerId={user.id} />
          ) : (
            <div className="rounded-lg border border-slate-200 bg-white p-5 sm:p-6">
              <h3 className="text-sm font-bold text-slate-900">
                {user ? 'A caretaker account is required' : 'Log in or create a caretaker account'}
              </h3>
              <p className="mt-2 text-xs leading-5 text-slate-600">
                {user
                  ? 'To publish a hostel listing, your account needs the caretaker role.'
                  : 'Sign in to add a listing, or create an account and choose Caretaker during registration.'}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {!user && (
                  <Link href="/register" className="rounded-md bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700">
                    Create an account
                  </Link>
                )}
                <Link href="/login" className="rounded-md border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                  Log in
                </Link>
              </div>
            </div>
          )}
        </section>

        <aside className="space-y-4">
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <h2 className="text-xs font-bold text-slate-900">Quality listings build trust.</h2>
            <ul className="mt-3 space-y-2 text-[10px] leading-4 text-slate-600">
              <li className="flex gap-2"><CheckCircle2 size={12} className="shrink-0 text-emerald-600" /> Be accurate about prices and availability.</li>
              <li className="flex gap-2"><CheckCircle2 size={12} className="shrink-0 text-emerald-600" /> Add a clear hostel photo.</li>
              <li className="flex gap-2"><CheckCircle2 size={12} className="shrink-0 text-emerald-600" /> Keep caretaker contact details current.</li>
            </ul>
          </div>
          <div className="rounded-lg bg-[#edf6ff] p-4">
            <h2 className="flex items-center gap-2 text-xs font-bold text-slate-900"><ClipboardCheck size={14} className="text-blue-600" /> What happens next?</h2>
            <ol className="mt-3 space-y-2 text-[10px] leading-4 text-slate-600">
              <li>1. Submit your hostel details.</li>
              <li>2. An admin reviews your listing.</li>
              <li>3. Once approved, students can find and contact you.</li>
            </ol>
          </div>
        </aside>
      </div>
    </div>
  );
}
