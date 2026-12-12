import Link from 'next/link';
import { Suspense } from 'react';
import { Building2 } from '@/components/MaterialIcons';
import EmptyState from '@/components/EmptyState';
import HostelCard from '@/components/HostelCard';
import HostelMapLoader from '@/components/HostelMapLoader';
import LoadingSpinner from '@/components/LoadingSpinner';
import SearchFilters from '@/components/SearchFilters';
import { createClient } from '@/lib/supabase/server';
import { getPublicFeaturedHostels } from '@/lib/featured-hostels';
import { HOSTEL_SEARCH_AREAS } from '@/lib/hostel-search-areas';
import { matchesHostelFilters, parseHostelSearchFilters } from '@/lib/hostel-search-filters';
import type { Hostel } from '@/types';

type BrowseHostelsProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

async function HostelDirectory({
  searchParams,
  excludedIds,
  savedIds,
  signedIn,
}: BrowseHostelsProps & { excludedIds: string[]; savedIds: string[]; signedIn: boolean }) {
  const params = await searchParams;
  const supabase = await createClient();
  let query = supabase.from('hostels').select('*').eq('status', 'approved').eq('is_listed', true);

  const filters = parseHostelSearchFilters(params);

  if (filters.search) query = query.ilike('name', `%${filters.search}%`);
  const searchArea = HOSTEL_SEARCH_AREAS.find((item) => item.value === filters.area);
  if (searchArea) query = query.ilike('address', `%${searchArea.pattern}%`);
  if (filters.gender) query = query.eq('gender_restriction', filters.gender);
  if (filters.maxPrice && Number.isFinite(Number(filters.maxPrice))) {
    query = query.lte('price_min', Number(filters.maxPrice));
  }
  if (filters.vacancy === 'available') query = query.eq('vacancy_status', 'available');
  if (filters.tenant) query = query.contains('tenant_types', [filters.tenant]);
  for (const service of filters.services) query = query.eq(`services->>${service}`, 'true');
  if (filters.waterSource) {
    query = query
      .eq('services->>water', 'true')
      .contains('service_details', { water_sources: [filters.waterSource] });
  }
  if (filters.furnishing) query = query.eq('service_details->>furnishing_level', filters.furnishing);
  if (filters.chair) query = query.eq('service_details->>chair_material', filters.chair);
  if (filters.table) query = query.contains('service_details', { tables: [filters.table] });
  if (filters.bed) query = query.eq('service_details->>bed_setup', filters.bed);
  for (const furniture of filters.furniture) {
    query = query.eq(`service_details->>${furniture}`, 'true');
  }
  if (filters.toilet) query = query.eq('service_details->>toilet_type', filters.toilet);
  if (filters.toiletSeparation) query = query.eq('service_details->>toilet_gender_separation', filters.toiletSeparation);
  if (filters.bathroom) query = query.eq('service_details->>bathroom_type', filters.bathroom);
  if (filters.bathroomSeparation) query = query.eq('service_details->>bathroom_gender_separation', filters.bathroomSeparation);
  if (filters.internet) query = query.eq('service_details->>internet_type', filters.internet);
  if (filters.electricity) query = query.eq('service_details->>electricity_payment', filters.electricity);
  if (filters.cash) query = query.eq('payment_details->>cash_accepted', filters.cash === 'accepted' ? 'true' : 'false');
  if (filters.paymentMethod) query = query.contains('payment_details', { methods: [filters.paymentMethod] });
  if (filters.shortHolidayFee === 'listed') query = query.not('short_holiday_security_fee', 'is', null);
  if (filters.shortHolidayFee === 'none') query = query.is('short_holiday_security_fee', null);
  if (filters.longHolidayFee === 'listed') query = query.not('long_holiday_security_fee', 'is', null);
  if (filters.longHolidayFee === 'none') query = query.is('long_holiday_security_fee', null);
  if (excludedIds.length > 0) query = query.not('id', 'in', `(${excludedIds.join(',')})`);

  const { data, error } = await query.order('created_at', { ascending: false });
  if (error) {
    throw new Error(`Unable to load the hostel directory: ${error.message}`);
  }

  const hostels = (data ?? []) as Hostel[];
  if (hostels.length === 0) {
    return (
      <EmptyState
        icon={Building2}
        title="No more hostels found"
        description="Try adjusting your filters or check back as more approved listings become available."
      />
    );
  }

  return (
    <>
      <HostelMapLoader hostels={hostels} />
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm font-semibold text-slate-800">
          {hostels.length} {hostels.length === 1 ? 'hostel' : 'hostels'}
        </p>
        <p className="text-xs text-slate-500">Sort: Recently added</p>
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {hostels.map((hostel) => <HostelCard key={hostel.id} hostel={hostel} saved={savedIds.includes(hostel.id)} signedIn={signedIn} />)}
      </div>
    </>
  );
}

async function FeaturedHostelDirectory({
  searchParams,
  hostels,
  savedIds,
  signedIn,
}: BrowseHostelsProps & { hostels: Hostel[]; savedIds: string[]; signedIn: boolean }) {
  const params = await searchParams;
  const filters = parseHostelSearchFilters(params);
  const filteredHostels = hostels.filter((hostel) => matchesHostelFilters(hostel, filters));

  if (filteredHostels.length === 0) {
    return (
      <EmptyState
        icon={Building2}
        title="No featured hostels match"
        description="Try changing your search or filters. The public directory includes up to 10 featured available hostels."
      />
    );
  }

  return (
    <>
      <HostelMapLoader hostels={filteredHostels} />
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm font-semibold text-slate-800">
          {filteredHostels.length} matching featured {filteredHostels.length === 1 ? 'hostel' : 'hostels'}
        </p>
        <p className="text-xs text-slate-500">From the public top 10</p>
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {filteredHostels.map((hostel) => <HostelCard key={hostel.id} hostel={hostel} saved={savedIds.includes(hostel.id)} signedIn={signedIn} />)}
      </div>
    </>
  );
}

export default async function BrowseHostelsPage({ searchParams }: BrowseHostelsProps) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError && authError.name !== 'AuthSessionMissingError') {
    throw new Error(`Unable to verify the current user: ${authError.message}`);
  }

  const featuredHostels = await getPublicFeaturedHostels(supabase);
  const { data: savedRows, error: savedError } = user
    ? await supabase.from('saved_hostels').select('hostel_id').eq('user_id', user.id)
    : { data: [], error: null };
  if (savedError) throw new Error(`Unable to load saved hostel status: ${savedError.message}`);
  const savedIds = (savedRows ?? []).map((row) => row.hostel_id as string);

  return (
    <>
      <section className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-10">
        <div className="mb-6">
          <p className="mb-1 text-[11px] font-medium text-slate-500">Home / Browse hostels</p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Featured available hostels
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Explore up to 10 available listings, ranked by admin ratings when available. Ratings use caretaker details and admin review.
          </p>
        </div>

        {featuredHostels.length > 0 ? (
          <>
            <HostelMapLoader hostels={featuredHostels} />
            <div className="mb-4 flex items-center justify-between">
              <p className="text-sm font-semibold text-slate-800">
                {featuredHostels.length} featured {featuredHostels.length === 1 ? 'hostel' : 'hostels'}
              </p>
              <p className="text-xs text-slate-500">Ranked by admin rating</p>
            </div>
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
              {featuredHostels.map((hostel) => <HostelCard key={hostel.id} hostel={hostel} saved={savedIds.includes(hostel.id)} signedIn={Boolean(user)} />)}
            </div>
          </>
        ) : (
          <EmptyState
            icon={Building2}
            title="No available hostels yet"
            description="Check back when approved hostel listings have vacancies."
          />
        )}
      </section>

      <details className="group bg-[#edf6ff]">
        <summary className="mx-auto flex max-w-6xl cursor-pointer list-none items-center justify-between gap-4 px-5 py-7 text-left sm:px-8 [&::-webkit-details-marker]:hidden">
          <span className="text-lg font-bold text-slate-900">
            Choose a hostel of your preferred specification.
          </span>
          <span
            aria-hidden="true"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-xl font-medium text-blue-700 transition-transform group-open:rotate-45"
          >
            +
          </span>
        </summary>

        <section className="mx-auto min-h-[40vh] max-w-6xl px-5 pb-8 sm:px-8 sm:pb-10">
          <Suspense fallback={<LoadingSpinner text="Loading filters..." />}>
            <SearchFilters />
          </Suspense>

          {user ? (
            <>
              <div className="mb-6">
                <p className="mb-1 text-[11px] font-medium text-slate-500">Full directory</p>
                <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  Find a space that feels like you.
                </h2>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  Search all other approved listings and refine by your preferred details.
                </p>
              </div>
              <Suspense fallback={<LoadingSpinner text="Loading hostels..." />}>
                <HostelDirectory
                  searchParams={searchParams}
                  excludedIds={featuredHostels.map((hostel) => hostel.id)}
                  savedIds={savedIds}
                  signedIn={Boolean(user)}
                />
              </Suspense>
            </>
          ) : (
            <>
              <Suspense fallback={<LoadingSpinner text="Loading featured hostels..." />}>
                <FeaturedHostelDirectory searchParams={searchParams} hostels={featuredHostels} savedIds={savedIds} signedIn={Boolean(user)} />
              </Suspense>
              <div className="mt-10 max-w-xl py-2">
                <h2 className="text-lg font-bold text-slate-900">Want to explore more hostels?</h2>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  Create an account or log in to search the full directory and view more listings.
                </p>
                <div className="mt-5 flex flex-wrap gap-3">
                  <Link href="/register" className="rounded-md bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">
                    Create an account
                  </Link>
                  <Link href="/login" className="rounded-md border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                    Log in
                  </Link>
                </div>
              </div>
            </>
          )}
        </section>
      </details>
    </>
  );
}
