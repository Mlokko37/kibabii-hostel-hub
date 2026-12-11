import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import AddHostelForm from './AddHostelForm';
import { Building2, Eye, Pencil, MapPin, CheckCircle2 } from '@/components/MaterialIcons';
import EmptyState from '@/components/EmptyState';
import { formatCurrency } from '@/lib/utils';
import { isHostelInfoStale } from '@/lib/hostels';
import { HOSTEL_TENANT_TYPE_LABELS } from '@/lib/hostels';
import ConfirmListingButton from './ConfirmListingButton';
import HostelListingButton from './HostelListingButton';

export default async function MyHostelsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile } = await supabase.from('users').select('role').eq('id', user.id).single();
  if (profile?.role !== 'caretaker' && profile?.role !== 'admin') redirect('/dashboard');

  const { data: hostels } = await supabase
    .from('hostels').select('*').eq('owner_id', user.id).order('created_at', { ascending: false });

  return (
    <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-10">
      <div className="mb-6 bg-[#edf6ff] px-5 py-6 sm:px-7">
        <p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-blue-700">For caretakers</p>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Bring your hostel to the right tenants.</h1>
        <p className="mt-2 text-xs text-slate-600">Say whether you welcome students, lecturers, or other tenants, and keep vacancies current.</p>
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_250px]">
        <section>
          <h2 className="mb-3 text-sm font-bold text-slate-900">Add your hostel</h2>
          <AddHostelForm ownerId={user.id} />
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
            <h2 className="text-xs font-bold text-slate-900">What happens next?</h2>
            <ol className="mt-3 space-y-2 text-[10px] leading-4 text-slate-600">
              <li>1. Submit your hostel details.</li>
              <li>2. An admin reviews your listing.</li>
              <li>3. Once approved, students can find and contact you.</li>
            </ol>
          </div>
        </aside>
      </div>

      <section className="mt-9">
        <h2 className="mb-4 text-sm font-bold text-slate-900">Your listings</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {hostels && hostels.length > 0 ? hostels.map((hostel: {
            id: string;
            name: string;
            address: string;
            tenant_types: (keyof typeof HOSTEL_TENANT_TYPE_LABELS)[];
            last_updated: string;
            status: string;
            is_listed: boolean;
            price_min: number;
            vacancy_count: number;
          }) => (
            <article key={hostel.id} className="rounded-lg border border-slate-200 bg-white p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{hostel.name}</h3>
                  <p className="mt-1 flex items-center text-[10px] text-slate-500"><MapPin size={11} className="mr-1" /> {hostel.address}</p>
                  <p className="mt-2 text-[10px] text-slate-600">
                    Accepts: {(hostel.tenant_types || ['student']).map((type: keyof typeof HOSTEL_TENANT_TYPE_LABELS) => HOSTEL_TENANT_TYPE_LABELS[type]).join(', ')}
                  </p>
                  {isHostelInfoStale(hostel.last_updated) && (
                    <p className="mt-2 text-[10px] font-semibold text-amber-800">
                      Update overdue — refresh this listing to confirm details.
                    </p>
                  )}
                </div>
                <span className={`rounded-full px-2 py-1 text-[9px] font-bold ${
                  hostel.status === 'approved' && !hostel.is_listed ? 'bg-slate-100 text-slate-700' :
                  hostel.status === 'approved' ? 'bg-emerald-50 text-emerald-700' :
                  hostel.status === 'rejected' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'
                }`}>
                  {hostel.status === 'pending' ? 'IN REVIEW' :
                    hostel.status === 'approved' && !hostel.is_listed ? 'UNLISTED' : hostel.status.toUpperCase()}
                </span>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                <div>
                  <p className="text-sm font-bold text-slate-900">{formatCurrency(hostel.price_min)}</p>
                  <p className="text-[9px] text-slate-500">{hostel.vacancy_count} vacancies</p>
                </div>
                <div className="flex gap-2">
                  <Link href={`/hostels/${hostel.id}`} className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1.5 text-[10px] font-semibold text-slate-700 hover:bg-slate-200"><Eye size={12} /> View</Link>
                  <Link href={`/dashboard/hostels/${hostel.id}/edit`} className="inline-flex items-center gap-1 rounded-md bg-blue-600 px-2.5 py-1.5 text-[10px] font-semibold text-white hover:bg-blue-700"><Pencil size={12} /> Edit</Link>
                  {hostel.status === 'approved' && isHostelInfoStale(hostel.last_updated) && (
                    <ConfirmListingButton hostelId={hostel.id} />
                  )}
                </div>
              </div>
              {hostel.status === 'approved' && (
                <div className="mt-3 flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
                  <p className="text-[10px] text-slate-500">
                    {hostel.is_listed ? 'Visible in public hostel listings.' : 'Hidden from public hostel listings.'}
                  </p>
                  <HostelListingButton hostelId={hostel.id} isListed={hostel.is_listed} />
                </div>
              )}
            </article>
          )) : (
            <EmptyState icon={Building2} title="No hostels yet" description="Add your first hostel to start reaching students." />
          )}
        </div>
      </section>
    </div>
  );
}