import Link from 'next/link';
import { MapPin, Building2, ArrowRight, Check } from '@/components/MaterialIcons';
import { Hostel } from '@/types';
import { formatCurrency, formatDate } from '@/lib/utils';
import { HOSTEL_TENANT_TYPE_LABELS, isHostelInfoStale } from '@/lib/hostels';
import SaveHostelButton from '@/app/browse-hostels/SaveHostelButton';

export default function HostelCard({
  hostel,
  saved = false,
  signedIn = false,
}: {
  hostel: Hostel;
  saved?: boolean;
  signedIn?: boolean;
}) {
  const photo = hostel.photos?.[0];
  
  return (
    <article className="overflow-hidden rounded-lg border border-slate-200 bg-white transition hover:border-blue-200 hover:shadow-md">
      <div className="flex h-[92px] items-center gap-4 bg-[#e7f3ff] px-4">
        {photo ? (
          <img src={photo} alt={hostel.name} className="h-16 w-16 rounded-md object-cover" />
        ) : (
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-md bg-white text-blue-400">
            <Building2 size={31} />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-semibold text-slate-900">Space to study.<br />Room to belong.</h2>
          <p className="mt-1 text-[9px] font-bold uppercase tracking-wide text-blue-600">Local living, simplified</p>
        </div>
        <SaveHostelButton hostelId={hostel.id} saved={saved} signedIn={signedIn} compact />
      </div>
      <div className="p-4">
        <div className="flex flex-wrap gap-1.5">
          <span className="rounded-full bg-amber-50 px-2 py-1 text-[9px] font-semibold text-amber-800">
            {hostel.admin_rating === null
              ? 'Awaiting admin rating'
              : `Admin rating ${hostel.admin_rating.toFixed(1)} / 5`}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-1 text-[9px] font-semibold text-blue-700">
            <Check size={10} /> {hostel.gender_restriction === 'mixed' ? 'All genders' : `${hostel.gender_restriction} only`}
          </span>
          <span className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[9px] font-semibold ${hostel.vacancy_status === 'available' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
            <Check size={10} /> {hostel.vacancy_status === 'available' ? `${hostel.vacancy_count} vacancies` : 'Currently full'}
          </span>
          {isHostelInfoStale(hostel.last_updated) ? (
            <span className="rounded-full bg-amber-50 px-2 py-1 text-[9px] font-semibold text-amber-800">
              Update overdue
            </span>
          ) : (
            <span className="rounded-full bg-slate-50 px-2 py-1 text-[9px] font-medium text-slate-500">
              Updated {formatDate(hostel.last_updated)}
            </span>
          )}
        </div>
        <h3 className="mt-3 text-sm font-semibold text-slate-900">{hostel.name}</h3>
        <p className="mt-1 flex items-center gap-1 text-[10px] text-slate-500">
          <MapPin size={11} className="shrink-0 text-blue-500" />
          <span className="line-clamp-1">{hostel.address}</span>
        </p>
        <p className="mt-2 text-[10px] text-slate-600">
          <span className="font-semibold">Accepts: </span>
          {(hostel.tenant_types || ['student']).map((type) => HOSTEL_TENANT_TYPE_LABELS[type]).join(', ')}
        </p>
        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[9px] text-slate-500">
          {Object.entries(hostel.services || {}).filter(([, enabled]) => enabled).slice(0, 3).map(([service]) => (
            <span key={service}>{service.replaceAll('_', ' ')}</span>
          ))}
          {Object.values(hostel.services || {}).every(enabled => !enabled) && <span>Verified student accommodation</span>}
        </div>
        <div className="mt-3 flex items-end justify-between border-t border-slate-100 pt-3">
          <div>
            <p className="text-[9px] text-slate-500">From</p>
            <p className="text-base font-bold text-slate-900">{formatCurrency(hostel.price_min)}</p>
            <p className="text-[9px] text-slate-500">per {hostel.price_period}</p>
          </div>
          <Link
            href={`/hostels/${hostel.id}`}
            className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-3 py-2 text-[10px] font-semibold text-blue-700 transition hover:bg-blue-100"
          >
            View hostel <ArrowRight size={12} />
          </Link>
        </div>
      </div>
    </article>
  );
}