import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Bookmark, Building2 } from '@/components/MaterialIcons';
import EmptyState from '@/components/EmptyState';
import SaveHostelButton from '@/app/browse-hostels/SaveHostelButton';
import { formatCurrency, formatDate } from '@/lib/utils';
import { HOSTEL_TENANT_TYPE_LABELS, isHostelInfoStale } from '@/lib/hostels';
import { createClient } from '@/lib/supabase/server';
import type { Hostel } from '@/types';

export default async function SavedHostelsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: savedRows, error: savedError } = await supabase
    .from('saved_hostels')
    .select('hostel_id, created_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });
  if (savedError) throw new Error(`Unable to load your saved hostels: ${savedError.message}`);

  const savedIds = (savedRows ?? []).map((row) => row.hostel_id as string);
  const { data: rows, error: hostelsError } = savedIds.length
    ? await supabase.from('hostels').select('*').in('id', savedIds).eq('status', 'approved').eq('is_listed', true)
    : { data: [], error: null };
  if (hostelsError) throw new Error(`Unable to load your saved hostel details: ${hostelsError.message}`);

  const byId = new Map((rows ?? []).map((row) => [row.id as string, row as Hostel]));
  const hostels = savedIds.flatMap((id) => {
    const hostel = byId.get(id);
    return hostel ? [hostel] : [];
  });

  return (
    <main className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-10">
      <div className="mb-6">
        <p className="mb-1 text-[11px] font-medium text-slate-500">Dashboard / Saved hostels</p>
        <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          <Bookmark size={22} className="text-blue-600" /> Saved hostels
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Keep options together and compare key details before arranging a viewing.
        </p>
      </div>

      {hostels.length ? (
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="w-full min-w-[850px] border-collapse text-left text-xs">
            <caption className="sr-only">Comparison of saved hostel listings</caption>
            <thead className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-500">
              <tr>
                <th scope="col" className="px-4 py-3">Hostel</th>
                <th scope="col" className="px-4 py-3">Rent</th>
                <th scope="col" className="px-4 py-3">Availability</th>
                <th scope="col" className="px-4 py-3">Accepts</th>
                <th scope="col" className="px-4 py-3">Facilities</th>
                <th scope="col" className="px-4 py-3">Information</th>
                <th scope="col" className="px-4 py-3"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {hostels.map((hostel) => (
                <tr key={hostel.id} className="align-top">
                  <th scope="row" className="px-4 py-4 font-semibold text-slate-900">
                    <Link href={`/hostels/${hostel.id}`} className="hover:text-blue-700">{hostel.name}</Link>
                    <p className="mt-1 max-w-48 font-normal text-slate-500">{hostel.address}</p>
                    <p className="mt-2 font-normal text-slate-700 capitalize">{hostel.gender_restriction} accommodation</p>
                  </th>
                  <td className="whitespace-nowrap px-4 py-4 text-slate-700">
                    {formatCurrency(hostel.price_min)} – {formatCurrency(hostel.price_max)}
                    <span className="mt-1 block text-slate-500">per {hostel.price_period}</span>
                  </td>
                  <td className="px-4 py-4 text-slate-700">
                    {hostel.vacancy_status === 'available' ? `${hostel.vacancy_count} available` : 'Currently full'}
                  </td>
                  <td className="px-4 py-4 text-slate-700">
                    {(hostel.tenant_types || ['student']).map((type) => HOSTEL_TENANT_TYPE_LABELS[type]).join(', ')}
                  </td>
                  <td className="px-4 py-4 text-slate-700">
                    {Object.entries(hostel.services || {}).filter(([, enabled]) => enabled).map(([name]) => name.replaceAll('_', ' ')).join(', ') || 'Not listed'}
                  </td>
                  <td className="px-4 py-4 text-slate-700">
                    {hostel.admin_rating === null ? 'Not rated' : `Admin rating ${hostel.admin_rating.toFixed(1)} / 5`}
                    <span className="mt-1 block text-slate-500">
                      {isHostelInfoStale(hostel.last_updated) ? 'Update overdue' : `Updated ${formatDate(hostel.last_updated)}`}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-4">
                    <div className="flex flex-col items-end gap-2">
                      <Link href={`/hostels/${hostel.id}`} className="rounded-md bg-blue-50 px-3 py-2 font-semibold text-blue-700 hover:bg-blue-100">
                        View details
                      </Link>
                      <SaveHostelButton hostelId={hostel.id} saved signedIn compact />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="border-t border-slate-100 px-4 py-3 text-[10px] text-slate-500">
            Swipe or scroll horizontally to compare on a small screen. Confirm prices, vacancies and conditions with the caretaker.
          </p>
        </div>
      ) : (
        <EmptyState
          icon={Building2}
          title="No saved hostels yet"
          description="Save a listing from Browse Hostels and it will appear here for comparison."
        />
      )}
    </main>
  );
}
