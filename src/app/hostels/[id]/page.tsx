import { createClient } from '@/lib/supabase/server';
import { notFound } from 'next/navigation';
import { MapPin, Phone, User, CheckCircle2, ShieldAlert, BadgeCheck, Building2, ArrowLeft } from '@/components/MaterialIcons';
import { formatCurrency, formatDate } from '@/lib/utils';
import Link from 'next/link';
import { isHostelInfoStale } from '@/lib/hostels';
import { HOSTEL_TENANT_TYPE_LABELS } from '@/lib/hostels';
import { getPublicFeaturedHostels } from '@/lib/featured-hostels';
import InquiryForm from './InquiryForm';
import SaveHostelButton from '@/app/browse-hostels/SaveHostelButton';
import type { HostelPaymentDetails, HostelServiceDetails } from '@/types';

const PAYMENT_METHOD_LABELS = {
  mobile_payment: 'Mobile payment',
  pochi_la_biashara: 'Pochi la Biashara',
  paybill: 'Paybill',
  till_number: 'Buy Goods and Services (Till)',
  bank_account: 'Bank account',
  other: 'Other payment method',
} as const;

const SERVICE_LABELS: Record<string, string> = {
  water: 'Water supply',
  security: 'Security',
  padlocks: 'Room padlocks',
  ceiling: 'Ceilings',
  tiles: 'Tiled floors',
  sink: 'Sink',
};

export default async function HostelDetails({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError && authError.name !== 'AuthSessionMissingError') {
    throw new Error(`Unable to verify the current user: ${authError.message}`);
  }

  const { data: hostel, error: hostelError } = await supabase
    .from('hostels')
    .select('*')
    .eq('id', id)
    .maybeSingle();
  if (hostelError) {
    throw new Error(`Unable to load hostel details: ${hostelError.message}`);
  }
  if (!hostel || hostel.status !== 'approved') notFound();

  let viewerRole: string | null = null;
  if (user) {
    const { data: profile, error: profileError } = await supabase
      .from('users')
      .select('role')
      .eq('id', user.id)
      .maybeSingle();
    if (profileError) throw new Error(`Unable to verify the current user's role: ${profileError.message}`);
    viewerRole = profile?.role ?? null;
  }

  const isOwner = user?.id === hostel.owner_id;
  if (!hostel.is_listed && !isOwner && viewerRole !== 'admin') notFound();
  const showContactDetails = hostel.is_listed && !isOwner;
  const serviceDetails = (hostel.service_details ?? {}) as HostelServiceDetails;
  const paymentDetails = (hostel.payment_details ?? {
    cash_accepted: true,
    methods: [],
    method_details: {},
  }) as HostelPaymentDetails;

  if (!user) {
    const featuredHostels = await getPublicFeaturedHostels(supabase);
    if (!featuredHostels.some((featuredHostel) => featuredHostel.id === hostel.id)) {
      return (
        <section className="mx-auto max-w-xl px-5 py-16 text-center sm:px-8">
          <div className="rounded-xl border border-slate-200 bg-white p-7 shadow-sm">
            <h1 className="text-xl font-bold text-slate-900">Create an account to view more hostels</h1>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              The top 10 available hostels are open to everyone. Create an account or log in to view this listing and contact its caretaker.
            </p>
            <div className="mt-5 flex justify-center gap-3">
              <Link href="/register" className="rounded-md bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">
                Create an account
              </Link>
              <Link href="/login" className="rounded-md border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                Log in
              </Link>
            </div>
          </div>
        </section>
      );
    }
  }

  let isSaved = false;
  if (user) {
    const { data: savedRow, error: savedError } = await supabase
      .from('saved_hostels')
      .select('hostel_id')
      .eq('user_id', user.id)
      .eq('hostel_id', hostel.id)
      .maybeSingle();
    if (savedError) throw new Error(`Unable to load saved status for this hostel: ${savedError.message}`);
    isSaved = Boolean(savedRow);
  }

  const { data: alerts } = await supabase
    .from('alerts')
    .select('*')
    .eq('hostel_id', hostel.id)
    .eq('is_active', true)
    .or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`);

  return (
    <div className="mx-auto max-w-6xl px-5 py-7 sm:px-8">
      <p className="mb-4 text-[11px] text-slate-500">
        <Link href="/browse-hostels" className="hover:text-blue-700">Browse hostels</Link>
        <span className="mx-2">/</span>{hostel.name}
      </p>
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex min-h-[112px] items-center justify-between gap-5 bg-[#e7f3ff] px-6 py-5 sm:px-10">
          <div className="flex items-center gap-5">
            {hostel.photos?.[0] ? (
              <img src={hostel.photos[0]} alt={`${hostel.name} exterior`} className="h-16 w-16 rounded-lg object-cover" />
            ) : (
              <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-white text-blue-500">
                <Building2 size={34} />
              </span>
            )}
            <div>
              <p className="mb-1 text-[9px] font-bold uppercase tracking-wide text-blue-700">Accommodation, simplified</p>
              <h1 className="text-xl font-bold leading-tight text-slate-900 sm:text-2xl">Space to study.<br className="sm:hidden" /> Room to belong.</h1>
              <p className="mt-1 text-[10px] text-slate-600">{hostel.name} · {hostel.address}</p>
            </div>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-2">
            {hostel.contact_verified && <span className="hidden items-center gap-1 rounded-full bg-white px-3 py-1.5 text-[10px] font-semibold text-blue-700 sm:inline-flex"><BadgeCheck size={13} /> Admin verified</span>}
            <SaveHostelButton hostelId={hostel.id} saved={isSaved} signedIn={Boolean(user)} />
          </div>
        </div>

        {alerts && alerts.length > 0 && (
          <div className="border-l-4 border-red-500 bg-red-50 p-4">
            <div className="flex items-start">
              <ShieldAlert className="text-red-500 mr-3 mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-bold text-red-800">Active Alerts for This Hostel</p>
                {alerts.map(a => <p key={a.id} className="text-sm text-red-700 mt-1"><strong>{a.title}:</strong> {a.content}</p>)}
              </div>
            </div>
          </div>
        )}

        {isHostelInfoStale(hostel.last_updated) ? (
          <div role="status" className="border-b border-amber-200 bg-amber-50 px-5 py-3 text-xs text-amber-900 sm:px-8">
            {isOwner
              ? 'This listing has not been confirmed in the last 30 days. Update its details to keep prospective tenants informed.'
              : 'This listing has not been confirmed in the last 30 days. Contact the caretaker to confirm prices and availability.'}
          </div>
        ) : (
          <p className="border-b border-slate-100 px-5 py-3 text-[10px] text-slate-500 sm:px-8">
            Listing last updated {formatDate(hostel.last_updated)}.
          </p>
        )}

        <div className="grid gap-8 p-5 sm:p-8 lg:grid-cols-[minmax(0,1fr)_280px]">
          <div className="space-y-7">
            <section>
              <h2 className="text-sm font-bold text-slate-900">About this hostel</h2>
              <p className="mt-2 text-xs leading-5 text-slate-600">{hostel.condition || `${hostel.name} provides accommodation near Kibabii University.`}</p>
            </section>
            <section>
              <h2 className="text-sm font-bold text-slate-900">Services provided</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {Object.entries(hostel.services || {}).filter(([, enabled]) => enabled).map(([key]) => (
                  <span key={key} className="inline-flex items-center gap-1.5 rounded-md bg-slate-50 px-2.5 py-1.5 text-[10px] font-medium capitalize text-slate-700">
                    <CheckCircle2 size={12} className="text-emerald-600" /> {SERVICE_LABELS[key] ?? key.replaceAll('_', ' ')}
                  </span>
                ))}
                {Object.values(hostel.services || {}).every(enabled => !enabled) && <p className="text-xs text-slate-500">Facilities have not been listed yet.</p>}
              </div>
              {hostel.services?.water && (serviceDetails.water_sources ?? []).length > 0 && (
                <p className="mt-2 text-xs text-slate-600">
                  <span className="font-semibold">Water sources: </span>
                  {serviceDetails.water_sources?.map((source) => ({
                    tap: 'Tap water',
                    borehole: 'Borehole water',
                    tank: 'Tank water',
                  }[source])).join(', ')}
                </p>
              )}
              <dl className="mt-4 grid gap-2 border-t border-slate-100 pt-3 text-xs sm:grid-cols-2">
                {serviceDetails.furnishing_level && (
                  <div>
                    <dt className="text-slate-500">Furnishing</dt>
                    <dd className="font-medium text-slate-800">
                      {serviceDetails.furnishing_level === 'full' ? 'Fully furnished' :
                        serviceDetails.furnishing_level === 'partial' ? 'Some furniture provided' : 'No furniture provided'}
                    </dd>
                  </div>
                )}
                {serviceDetails.furnishing_level && serviceDetails.furnishing_level !== 'none' && (
                  <div>
                    <dt className="text-slate-500">Furniture provided</dt>
                    <dd className="font-medium capitalize text-slate-800">
                      {[
                        serviceDetails.chair_material && serviceDetails.chair_material !== 'none'
                          ? `${serviceDetails.chair_material} chair`
                          : null,
                        ...(serviceDetails.tables ?? []).map((table: string) => `${table} table`),
                        serviceDetails.bed_setup === 'bed_only' ? 'bed frame' :
                          serviceDetails.bed_setup === 'with_mattress' ? 'bed with mattress' : null,
                        serviceDetails.bed_sheets ? 'bed sheets' : null,
                        serviceDetails.blanket ? 'blanket' : null,
                        serviceDetails.curtains ? 'curtains' : null,
                        serviceDetails.pillows ? 'pillows' : null,
                        serviceDetails.wardrobe ? 'wardrobe' : null,
                      ].filter(Boolean).join(', ') || 'Details not provided'}
                    </dd>
                  </div>
                )}
                {serviceDetails.toilet_type && (
                  <div>
                    <dt className="text-slate-500">Toilets</dt>
                    <dd className="font-medium text-slate-800">
                      {serviceDetails.toilet_type === 'private' ? 'Each room has its own toilet' : 'Shared toilets'}
                      {hostel.gender_restriction === 'mixed' && serviceDetails.toilet_gender_separation
                        ? serviceDetails.toilet_gender_separation === 'separated' ? ' · Separate facilities for girls and boys' : ' · Shared by all genders'
                        : ''}
                    </dd>
                  </div>
                )}
                {serviceDetails.bathroom_type && (
                  <div>
                    <dt className="text-slate-500">Bathrooms</dt>
                    <dd className="font-medium text-slate-800">
                      {serviceDetails.bathroom_type === 'private' ? 'Each room has its own bathroom' : 'Shared bathrooms'}
                      {hostel.gender_restriction === 'mixed' && serviceDetails.bathroom_gender_separation
                        ? serviceDetails.bathroom_gender_separation === 'separated' ? ' · Separate facilities for girls and boys' : ' · Shared by all genders'
                        : ''}
                    </dd>
                  </div>
                )}
                {serviceDetails.internet_type && (
                  <div>
                    <dt className="text-slate-500">Internet</dt>
                    <dd className="font-medium text-slate-800">
                      {serviceDetails.internet_type === 'free' ? 'Free internet' :
                        serviceDetails.internet_type === 'subscription' ? 'Subscription required' : 'Not provided'}
                    </dd>
                  </div>
                )}
                {serviceDetails.electricity_payment && (
                  <div>
                    <dt className="text-slate-500">Electricity</dt>
                    <dd className="font-medium text-slate-800">
                      {serviceDetails.electricity_payment === 'included' ? 'Included in rent' : 'Paid separately from rent'}
                    </dd>
                  </div>
                )}
              </dl>
              {serviceDetails.furnishing_level === 'full' && serviceDetails.furnished_room_photo_url && (
                <figure className="mt-4">
                  <img
                    src={serviceDetails.furnished_room_photo_url}
                    alt={`${hostel.name} fully furnished room`}
                    className="max-h-80 w-full rounded-lg object-cover"
                  />
                  <figcaption className="mt-1 text-[10px] text-slate-500">Photo of a fully furnished room</figcaption>
                </figure>
              )}
            </section>
            <section>
              <h2 className="text-sm font-bold text-slate-900">Before you move in</h2>
              <dl className="mt-3 divide-y divide-slate-100 border-y border-slate-100 text-xs">
                <div className="py-2.5">
                  <dt className="text-slate-500">Who can rent here?</dt>
                  <dd className="mt-1 font-semibold text-slate-800">
                    {(hostel.tenant_types || ['student']).map((type: keyof typeof HOSTEL_TENANT_TYPE_LABELS) => HOSTEL_TENANT_TYPE_LABELS[type]).join(', ')}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-2.5"><dt className="text-slate-500">Monthly rent</dt><dd className="font-semibold text-slate-800">{formatCurrency(hostel.price_min)} – {formatCurrency(hostel.price_max)}</dd></div>
                <div className="flex justify-between gap-4 py-2.5"><dt className="text-slate-500">Room availability</dt><dd className="font-semibold capitalize text-slate-800">{hostel.vacancy_status === 'available' ? `${hostel.vacancy_count} available` : 'Currently full'}</dd></div>
                <div className="flex justify-between gap-4 py-2.5"><dt className="text-slate-500">Short-holiday security fee</dt><dd className="font-semibold text-slate-800">{hostel.short_holiday_security_fee === null ? 'Not listed' : formatCurrency(hostel.short_holiday_security_fee)}</dd></div>
                <div className="flex justify-between gap-4 py-2.5"><dt className="text-slate-500">Long-holiday security fee</dt><dd className="font-semibold text-slate-800">{hostel.long_holiday_security_fee === null ? 'Not listed' : formatCurrency(hostel.long_holiday_security_fee)}</dd></div>
                <div className="py-2.5">
                  <dt className="text-slate-500">Payment methods</dt>
                  <dd className="mt-1 whitespace-pre-wrap text-slate-800">
                    {paymentDetails.cash_accepted ? 'Cash accepted' : 'Cash not accepted'}
                    {paymentDetails.methods.map((method: keyof typeof PAYMENT_METHOD_LABELS) => (
                      <span key={method} className="mt-1 block">
                        {PAYMENT_METHOD_LABELS[method as keyof typeof PAYMENT_METHOD_LABELS]}: {paymentDetails.method_details[method]}
                      </span>
                    ))}
                  </dd>
                </div>
                <div className="py-2.5"><dt className="text-slate-500">Room rules</dt><dd className="mt-1 whitespace-pre-wrap text-slate-800">{hostel.room_rules || 'No room-specific rules listed.'}</dd></div>
                <div className="py-2.5"><dt className="text-slate-500">Plot / rental rules and regulations</dt><dd className="mt-1 whitespace-pre-wrap text-slate-800">{hostel.rules || 'Confirm plot and rental rules with the caretaker.'}</dd></div>
              </dl>
            </section>
            <section>
              <h2 className="text-sm font-bold text-slate-900">Location &amp; getting there</h2>
              <p className="mt-2 flex items-center gap-2 text-xs text-slate-600"><MapPin size={14} className="text-blue-600" /> {hostel.address}</p>
              <p className="mt-2 text-[10px] leading-4 text-slate-500">
                {isOwner ? 'Confirm the location and directions are accurate for prospective tenants.' : 'Contact the caretaker to confirm directions and arrange a viewing.'}
              </p>
            </section>
          </div>
          <aside className="h-fit rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-[10px] text-slate-500">Starting from</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{formatCurrency(hostel.price_min)}</p>
            <p className="text-[10px] text-slate-500">per {hostel.price_period}</p>
            <p className="mt-3 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-[9px] font-semibold text-emerald-700">
              <CheckCircle2 size={11} /> {hostel.vacancy_status === 'available' ? 'Vacancies available' : 'Currently full'}
            </p>
            <div className="my-4 border-t border-slate-100" />
            {showContactDetails && (
              <>
                <h2 className="text-xs font-bold text-slate-900">Speak directly with the caretaker</h2>
                <p className="mt-1 text-[10px] leading-4 text-slate-500">Ask questions, confirm availability and arrange a viewing.</p>
                {hostel.caretaker_name && <p className="mt-3 flex items-center gap-2 text-xs font-medium text-slate-800"><User size={14} className="text-blue-600" /> {hostel.caretaker_name}</p>}
                {hostel.caretaker_phone && <a href={`tel:${hostel.caretaker_phone}`} className="mt-3 flex w-full items-center justify-center gap-2 rounded-md bg-blue-600 px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-blue-700"><Phone size={14} /> Call caretaker</a>}
                <InquiryForm hostelId={hostel.id} userEmail={user?.email ?? null} />
              </>
            )}
            <Link href="/browse-hostels" className="mt-2 flex w-full items-center justify-center gap-1 rounded-md bg-blue-50 px-3 py-2.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-100"><ArrowLeft size={13} /> Browse other hostels</Link>
          </aside>
        </div>
      </div>
    </div>
  );
}