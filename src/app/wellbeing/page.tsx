import Link from 'next/link';
import {
  ArrowRight,
  Brain,
  CheckCircle2,
  HeartPulse,
  Home,
  Info,
  ShieldAlert,
  Stethoscope,
  Users,
} from '@/components/MaterialIcons';

const supportAreas = [
  {
    icon: Stethoscope,
    title: 'Health services',
    description: 'For illness, injury, or health questions, seek advice from a qualified healthcare professional.',
    accent: 'bg-blue-50 text-blue-700',
  },
  {
    icon: Brain,
    title: 'Counselling & wellbeing',
    description: 'If you are feeling overwhelmed, ask the university’s official student-support team about counselling options.',
    accent: 'bg-violet-50 text-violet-700',
  },
  {
    icon: Users,
    title: 'People you trust',
    description: 'A trusted friend, family member, mentor, or lecturer can help you decide what support to seek next.',
    accent: 'bg-emerald-50 text-emerald-700',
  },
  {
    icon: Home,
    title: 'Healthy hostel living',
    description: 'Check water, sanitation, waste handling, ventilation, and secure doors when choosing accommodation.',
    accent: 'bg-amber-50 text-amber-800',
  },
];

const visitChecklist = [
  'Check the university’s current official support channels before travelling.',
  'Write down questions you want to ask; share only what feels necessary.',
  'If you prefer, ask someone you trust to accompany you.',
];

export default function StudentWellbeingPage() {
  return (
    <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-10">
      <header className="mb-7">
        <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.12em] text-blue-700">Kibabii community</p>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Your wellbeing comes first.</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
          Find a starting point for health, personal support, and safer student living. This page shares general guidance; it is not medical care or counselling.
        </p>
      </header>

      <div role="note" className="mb-7 flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3">
        <Info size={16} className="mt-0.5 shrink-0 text-amber-700" />
        <p className="text-xs leading-5 text-amber-900">
          Official campus contact details have not been verified for publication yet. Please confirm current services through the university before relying on a contact or schedule.
        </p>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(280px,0.75fr)]">
        <section>
          <div className="mb-4 flex items-end justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Find the right support</h2>
              <p className="mt-1 text-xs text-slate-500">Choose a trusted, appropriate next step for what you need.</p>
            </div>
            <span className="hidden text-[10px] font-semibold text-slate-400 sm:inline">Wellbeing resources</span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {supportAreas.map(({ icon: Icon, title, description, accent }) => (
              <article key={title} className="rounded-xl border border-slate-200 bg-white p-4">
                <span className={`inline-flex h-9 w-9 items-center justify-center rounded-lg ${accent}`}><Icon size={17} /></span>
                <h3 className="mt-3 text-xs font-bold text-slate-900">{title}</h3>
                <p className="mt-2 text-[11px] leading-5 text-slate-600">{description}</p>
              </article>
            ))}
          </div>

          <div className="mt-5 rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-start gap-3">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700"><HeartPulse size={17} /></span>
              <div>
                <h2 className="text-sm font-bold text-slate-900">Before your visit</h2>
                <p className="mt-1 text-xs leading-5 text-slate-500">A few simple steps can make it easier to find the support that fits.</p>
              </div>
            </div>
            <ul className="mt-4 space-y-3">
              {visitChecklist.map((item) => (
                <li key={item} className="flex gap-2.5 text-xs leading-5 text-slate-600">
                  <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-emerald-600" /> {item}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <aside className="space-y-4">
          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-sm font-bold text-slate-900">Safer places to live</h2>
            <p className="mt-2 text-xs leading-5 text-slate-600">
              Compare hostel facilities and review the latest condition checks where available. Contact the caretaker to confirm details before making a decision.
            </p>
            <Link href="/browse-hostels" className="mt-4 inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-700">
              Browse hostels <ArrowRight size={14} />
            </Link>
          </section>

          <section className="rounded-xl border border-rose-200 bg-rose-50 p-5">
            <h2 className="flex items-center gap-2 text-sm font-bold text-rose-900"><ShieldAlert size={16} /> Need urgent help?</h2>
            <p className="mt-2 text-xs leading-5 text-rose-800">
              This website is not an emergency service. If you or someone else is in immediate danger, contact campus security or local emergency services directly.
            </p>
            <Link href="/alerts" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-rose-800 hover:underline">
              View security alerts <ArrowRight size={13} />
            </Link>
          </section>

          <p className="rounded-lg bg-[#edf6ff] p-4 text-[10px] leading-4 text-slate-600">
            This page does not collect wellbeing requests or personal health information. Do not put sensitive details in public hostel or hazard reports.
          </p>
        </aside>
      </div>
    </div>
  );
}
