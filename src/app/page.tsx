import { createClient } from '@/lib/supabase/server';
import Link from 'next/link';
import {
  ArrowRight,
  Bell,
  Building2,
  Check,
  MapPin,
  ShieldCheck,
  Zap,
} from '@/components/MaterialIcons';
import HostelCard from '@/components/HostelCard';
import SearchFilters from '@/components/SearchFilters';
import EmptyState from '@/components/EmptyState';
import { Suspense } from 'react';
import LoadingSpinner from '@/components/LoadingSpinner';
import HostelMapLoader from '@/components/HostelMapLoader';
import type { Hostel } from '@/types';
import { HOSTEL_SEARCH_AREAS } from '@/lib/hostel-search-areas';

type HomeProps = {
  searchParams: Promise<Record<string, string>>;
};

async function HostelsGrid({ searchParams }: HomeProps) {
  const params = await searchParams;
  const supabase = await createClient();

  let query = supabase.from('hostels').select('*').eq('status', 'approved');

  if (params.q) query = query.ilike('name', `%${params.q}%`);
  const searchArea = HOSTEL_SEARCH_AREAS.find((area) => area.value === params.area);
  if (searchArea) query = query.ilike('address', `%${searchArea.pattern}%`);
  if (params.gender) query = query.eq('gender_restriction', params.gender);
  if (params.max) query = query.lte('price_min', parseInt(params.max));
  if (params.vacancy === 'available') query = query.eq('vacancy_status', 'available');

  const { data: hostels } = await query.order('created_at', { ascending: false });

  if (!hostels || hostels.length === 0) {
    return (
      <EmptyState
        icon={Building2}
        title="No hostels found"
        description="Try adjusting your filters or check back soon as we add more verified listings."
      />
    );
  }

  return (
    <>
      <HostelMapLoader hostels={hostels as Hostel[]} />
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm font-semibold text-slate-800">
          {hostels.length} {hostels.length === 1 ? 'hostel' : 'hostels'}
        </p>
        <p className="text-xs text-slate-500">Sort: Recently added</p>
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
      {hostels.map((hostel) => (
        <HostelCard key={hostel.id} hostel={hostel} />
      ))}
      </div>
    </>
  );
}

function HostelDirectory({ searchParams }: HomeProps) {
  return (
    <section className="mx-auto min-h-[55vh] max-w-6xl px-5 py-8 sm:px-8 sm:py-10">
      <div className="mb-6">
        <p className="mb-1 text-[11px] font-medium text-slate-500">
          Home / Browse hostels
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Find a space that feels like you.
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Explore verified student accommodation around Kibabii University.
        </p>
      </div>
      <Suspense fallback={<LoadingSpinner text="Loading filters..." />}>
        <SearchFilters />
      </Suspense>
      <Suspense fallback={<LoadingSpinner text="Loading hostels..." />}>
        <HostelsGrid searchParams={searchParams} />
      </Suspense>
    </section>
  );
}

export default async function Home({ searchParams }: HomeProps) {
  const params = await searchParams;
  const isBrowsing =
    params.browse === '1' || Boolean(params.q || params.gender || params.max);

  if (isBrowsing) {
    return <HostelDirectory searchParams={searchParams} />;
  }

  const supabase = await createClient();
  const { data: alerts } = await supabase
    .from('alerts')
    .select('id, title, content, severity')
    .eq('is_active', true)
    .or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`)
    .order('published_at', { ascending: false })
    .limit(1);
  const latestAlert = alerts?.[0];

  return (
    <>
      {latestAlert && (
        <div className="bg-rose-700 text-white">
          <Link
            href="/alerts"
            className="mx-auto flex max-w-6xl items-start gap-3 px-5 py-4 transition hover:bg-rose-800 sm:px-8"
          >
            <Bell size={20} className="mt-0.5 shrink-0" />
            <span className="min-w-0 flex-1">
              <span className="block text-[10px] font-bold uppercase tracking-wider">
                Active security alert · {latestAlert.severity} priority
              </span>
              <span className="mt-1 block text-sm font-bold">{latestAlert.title}</span>
              <span className="mt-1 block line-clamp-2 text-xs leading-5 text-rose-100">
                {latestAlert.content}
              </span>
            </span>
            <span className="shrink-0 self-center text-xs font-semibold">View alerts →</span>
          </Link>
        </div>
      )}
      <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-2 lg:gap-16 lg:py-24">
        <div>
          <div className="mb-5 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.13em] text-blue-600">
            <ShieldCheck size={15} />
            For the Kibabii community
          </div>
          <h1 className="max-w-xl text-4xl font-bold leading-[1.08] tracking-[-0.045em] text-slate-900 sm:text-5xl lg:text-[3.55rem]">
            Find Your Perfect Hostel at Kibabii University
          </h1>
          <p className="mt-5 max-w-xl text-base leading-7 text-slate-600">
            Verified accommodations, real-time vacancy updates, and campus
            security alerts. All in one place for Comrades.
          </p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/?browse=1"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              Browse Hostels <ArrowRight size={16} />
            </Link>
            <Link
              href="/list-hostel"
              className="inline-flex min-h-11 items-center justify-center rounded-md border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition hover:border-blue-200 hover:bg-blue-50"
            >
              List Your Hostel
            </Link>
          </div>
          <p className="mt-5 flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck size={14} className="text-emerald-600" />
            Verified listings. A more confident move.
          </p>
        </div>

        <div className="relative mx-auto w-full max-w-[500px]">
          <div className="mb-2 flex justify-between px-1 text-[9px] font-semibold uppercase tracking-[0.1em] text-slate-400">
            <span>Your next chapter starts here</span>
            <span>Product preview</span>
          </div>
          <article className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-[0_18px_55px_rgba(29,78,129,0.12)]">
            <div className="flex min-h-32 items-center gap-5 bg-blue-50 px-6 py-5 sm:px-8">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-white text-blue-500 shadow-sm">
                <Building2 size={37} />
              </div>
              <div>
                <h2 className="text-lg font-semibold leading-6 text-slate-900">
                  Space to study.
                  <br />
                  Room to belong.
                </h2>
                <p className="mt-2 text-[9px] font-bold uppercase tracking-[0.12em] text-blue-600">
                  Student living, simplified
                </p>
              </div>
            </div>

            <div className="p-5 sm:p-6">
              <div className="flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-semibold text-blue-700">
                  <Check size={11} /> Admin verified
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-700">
                  <Check size={11} /> Vacancies available
                </span>
              </div>
              <h3 className="mt-4 text-base font-semibold text-slate-900">
                Comrades Residence
              </h3>
              <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
                <MapPin size={13} className="shrink-0 text-blue-500" />
                Near Kibabii University · Sang&apos;alo
              </p>
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-slate-500">
                <span>Self-contained</span>
                <span>Water included</span>
                <span>Secure compound</span>
              </div>
              <div className="mt-4 flex items-end justify-between gap-4 border-t border-slate-100 pt-4">
                <div>
                  <p className="text-xl font-bold text-slate-900">KSh 6,500</p>
                  <p className="mt-0.5 text-[10px] text-slate-500">
                    per month · example price
                  </p>
                </div>
                <Link
                  href="/?browse=1"
                  className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 transition hover:bg-blue-100"
                >
                  View hostels <ArrowRight size={13} />
                </Link>
              </div>
            </div>
          </article>
        </div>
      </section>

      <section className="bg-[#f0f7fd]">
        <div className="mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
          <div className="mb-7 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              A smarter way to find your space.
            </h2>
            <p className="text-xs text-slate-500">
              Less guesswork. More peace of mind.
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            <FeatureCard
              icon={<ShieldCheck size={17} />}
              title="Verified & Secure"
              description="All listings are reviewed by admins. Get real-time security alerts."
            />
            <FeatureCard
              icon={<MapPin size={17} />}
              title="Easy Relocation"
              description="Know the exact location, prices, and rules before you move."
            />
            <FeatureCard
              icon={<Zap size={17} />}
              title="Real-time Vacancies"
              description="See which hostels have open rooms right now."
            />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            How It Works
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            From your first search to your next home, in three simple steps.
          </p>
        </div>
        <div className="mt-8 grid gap-8 md:grid-cols-3 md:gap-6">
          <StepCard
            number="01"
            title="Create a free account."
            description="Join the Kibabii Hostel Hub community and start your search."
          />
          <StepCard
            number="02"
            title="Filter by price, gender, and location."
            description="Find the right fit for your budget and the way you want to live."
          />
          <StepCard
            number="03"
            title="Call the caretaker directly and move in."
            description="Get the details, arrange a viewing, and make your next move."
          />
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-5 rounded-xl bg-[#edf6ff] px-6 py-6 sm:flex-row sm:items-center sm:px-8">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              Your next chapter deserves a better start.
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Find a place you can call home, Comrade.
            </p>
          </div>
          <Link
            href="/?browse=1"
            className="inline-flex shrink-0 items-center gap-2 rounded-md bg-blue-600 px-5 py-3 text-xs font-semibold text-white transition hover:bg-blue-700"
          >
            Browse Hostels <ArrowRight size={14} />
          </Link>
        </div>
      </section>
    </>
  );
}

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <article className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
      <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
        {icon}
      </span>
      <h3 className="mt-3 text-sm font-bold text-slate-900">{title}</h3>
      <p className="mt-2 text-xs leading-5 text-slate-500">{description}</p>
    </article>
  );
}

function StepCard({
  number,
  title,
  description,
}: {
  number: string;
  title: string;
  description: string;
}) {
  return (
    <article>
      <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-xs font-bold text-blue-600">
        {number}
      </span>
      <h3 className="mt-3 text-sm font-bold text-slate-900">{title}</h3>
      <p className="mt-2 text-xs leading-5 text-slate-500">{description}</p>
    </article>
  );
}
