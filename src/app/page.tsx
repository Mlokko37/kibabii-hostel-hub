import { createClient } from '@/lib/supabase/server';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Bell, MapPin, ShieldCheck, Zap } from '@/components/MaterialIcons';

export default async function Home() {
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
      <section className="relative isolate overflow-hidden">
        <Image
          src="/1.jpg"
          alt=""
          fill
          priority
          sizes="100vw"
          className="-z-20 object-cover object-center"
        />
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-r from-white/95 via-white/70 to-transparent" />
        <div className="mx-auto flex min-h-[420px] max-w-6xl items-center px-5 py-14 sm:px-8 sm:py-20 lg:min-h-[500px] lg:py-24">
        <div className="max-w-3xl">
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
          <p className="mt-5 flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck size={14} className="text-emerald-600" />
            Verified listings. A more confident move.
          </p>
        </div>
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
            href="/browse-hostels"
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
