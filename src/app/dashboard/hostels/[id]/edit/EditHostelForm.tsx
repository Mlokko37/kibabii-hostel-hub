'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import { uploadHostelPhoto } from '@/lib/supabase/storage';
import type { Hostel, HostelPaymentDetails, HostelServiceDetails } from '@/types';
import HostelServicesFields from '@/components/HostelServicesFields';
import HostelPaymentFields from '@/components/HostelPaymentFields';
import HostelTenantTypesFields from '@/components/HostelTenantTypesFields';

const EMPTY_SERVICE_DETAILS: HostelServiceDetails = {
  water_sources: [],
  furnishing_level: 'none',
  chair_material: 'none',
  tables: [],
  bed_setup: 'none',
  bed_sheets: false,
  blanket: false,
  curtains: false,
  pillows: false,
  wardrobe: false,
  furnished_room_photo_url: null,
  toilet_type: 'shared',
  toilet_gender_separation: 'shared',
  bathroom_type: 'shared',
  bathroom_gender_separation: 'shared',
  internet_type: 'none',
  electricity_payment: 'included',
};

const EMPTY_PAYMENT_DETAILS: HostelPaymentDetails = {
  cash_accepted: true,
  methods: [],
  method_details: {},
};

export default function EditHostelForm({ hostel }: { hostel: Hostel }) {
  const [loading, setLoading] = useState(false);
  const [furnishedRoomPhoto, setFurnishedRoomPhoto] = useState<File | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: hostel.name,
    address: hostel.address,
    gender_restriction: hostel.gender_restriction,
    tenant_types: hostel.tenant_types || ['student'],
    price_min: String(hostel.price_min),
    price_max: String(hostel.price_max),
    caretaker_name: hostel.caretaker_name || '',
    caretaker_phone: hostel.caretaker_phone || '',
    rules: hostel.rules || '',
    room_rules: hostel.room_rules || '',
    condition: hostel.condition || '',
    services: hostel.services || {},
    service_details: { ...EMPTY_SERVICE_DETAILS, ...hostel.service_details },
    payment_details: {
      ...EMPTY_PAYMENT_DETAILS,
      ...hostel.payment_details,
      method_details: {
        ...EMPTY_PAYMENT_DETAILS.method_details,
        ...hostel.payment_details?.method_details,
      },
    },
    short_holiday_security_fee: hostel.short_holiday_security_fee === null
      ? ''
      : String(hostel.short_holiday_security_fee),
    long_holiday_security_fee: hostel.long_holiday_security_fee === null
      ? ''
      : String(hostel.long_holiday_security_fee),
    vacancy_count: String(hostel.vacancy_count),
    vacancy_status: hostel.vacancy_status,
    latitude: hostel.latitude === null ? '' : String(hostel.latitude),
    longitude: hostel.longitude === null ? '' : String(hostel.longitude),
  });
  const router = useRouter();
  const supabase = createClient();
  const fieldClass = 'mt-1 w-full rounded-md border border-slate-200 px-3 py-2 text-xs text-slate-800';

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (form.tenant_types.length === 0) {
      setFormError('Choose at least one group this hostel accepts.');
      return;
    }
    if (form.services.water && (form.service_details.water_sources ?? []).length === 0) {
      setFormError('Choose at least one water source or turn off the water service.');
      return;
    }
    if (!form.payment_details.cash_accepted && form.payment_details.methods.length === 0) {
      setFormError('Select at least one non-cash payment method.');
      return;
    }
    if (
      form.service_details.furnishing_level === 'full' &&
      !form.service_details.furnished_room_photo_url &&
      !furnishedRoomPhoto
    ) {
      setFormError('Upload a photo of the fully furnished room.');
      return;
    }

    setFormError(null);
    setLoading(true);
    try {
      const serviceDetails = furnishedRoomPhoto
        ? {
            ...form.service_details,
            furnished_room_photo_url: await uploadHostelPhoto(furnishedRoomPhoto, hostel.id),
          }
        : form.service_details;
      const { error } = await supabase.from('hostels').update({
        name: form.name,
        address: form.address,
        latitude: form.latitude ? Number(form.latitude) : null,
        longitude: form.longitude ? Number(form.longitude) : null,
        gender_restriction: form.gender_restriction,
        tenant_types: form.tenant_types,
        price_min: parseInt(form.price_min),
        price_max: parseInt(form.price_max),
        caretaker_name: form.caretaker_name,
        caretaker_phone: form.caretaker_phone,
        rules: form.rules,
        room_rules: form.room_rules,
        condition: form.condition,
        services: form.services,
        service_details: serviceDetails,
        payment_details: form.payment_details,
        short_holiday_security_fee: form.short_holiday_security_fee
          ? Number(form.short_holiday_security_fee)
          : null,
        long_holiday_security_fee: form.long_holiday_security_fee
          ? Number(form.long_holiday_security_fee)
          : null,
        vacancy_count: parseInt(form.vacancy_count),
        vacancy_status: form.vacancy_status,
        last_updated: new Date().toISOString(),
      }).eq('id', hostel.id);

      if (error) throw new Error(error.message);
      router.push('/dashboard/hostels');
      router.refresh();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Unable to save hostel details.');
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5 rounded-xl border bg-white p-6 shadow-sm">
      <section>
        <h2 className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-900">Hostel details</h2>
        <input required placeholder="Hostel name" className={fieldClass} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
        <input required placeholder="Address" className={`${fieldClass} mt-2`} value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} />
        <div className="mt-2 grid grid-cols-2 gap-2">
          <label className="text-xs text-slate-600">Latitude
            <input type="number" step="any" min="-90" max="90" placeholder="e.g. 0.5683" className={fieldClass} value={form.latitude} onChange={(event) => setForm({ ...form, latitude: event.target.value })} />
          </label>
          <label className="text-xs text-slate-600">Longitude
            <input type="number" step="any" min="-180" max="180" placeholder="e.g. 34.5573" className={fieldClass} value={form.longitude} onChange={(event) => setForm({ ...form, longitude: event.target.value })} />
          </label>
        </div>
        <select className={`${fieldClass} mt-2`} value={form.gender_restriction} onChange={(event) => setForm({ ...form, gender_restriction: event.target.value as Hostel['gender_restriction'] })}>
          <option value="mixed">Mixed</option>
          <option value="male">Male only</option>
          <option value="female">Female only</option>
        </select>
        <div className="mt-3">
          <HostelTenantTypesFields tenantTypes={form.tenant_types} onChange={(tenant_types) => setForm({ ...form, tenant_types })} />
        </div>
      </section>

      <section className="border-t pt-4">
        <h2 className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-900">Rooms and pricing</h2>
        <div className="grid grid-cols-2 gap-2">
          <input required min="0" type="number" placeholder="Min KES" className={fieldClass} value={form.price_min} onChange={(event) => setForm({ ...form, price_min: event.target.value })} />
          <input required min="0" type="number" placeholder="Max KES" className={fieldClass} value={form.price_max} onChange={(event) => setForm({ ...form, price_max: event.target.value })} />
          <input required min="0" type="number" placeholder="Available rooms" className={fieldClass} value={form.vacancy_count} onChange={(event) => setForm({ ...form, vacancy_count: event.target.value })} />
          <select className={fieldClass} value={form.vacancy_status} onChange={(event) => setForm({ ...form, vacancy_status: event.target.value as Hostel['vacancy_status'] })}>
            <option value="available">Available</option>
            <option value="full">Full</option>
          </select>
          <label className="text-xs text-slate-600">Short-holiday security fee (KES)
            <input min="0" type="number" step="0.01" placeholder="Leave blank if none" className={fieldClass} value={form.short_holiday_security_fee} onChange={(event) => setForm({ ...form, short_holiday_security_fee: event.target.value })} />
          </label>
          <label className="text-xs text-slate-600">Long-holiday security fee (KES)
            <input min="0" type="number" step="0.01" placeholder="Leave blank if none" className={fieldClass} value={form.long_holiday_security_fee} onChange={(event) => setForm({ ...form, long_holiday_security_fee: event.target.value })} />
          </label>
        </div>
      </section>

      <section className="border-t pt-4">
        <h2 className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-900">Payment methods</h2>
        <HostelPaymentFields
          paymentDetails={form.payment_details}
          onChange={(payment_details) => setForm({ ...form, payment_details })}
        />
      </section>

      <section className="border-t pt-4">
        <h2 className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-900">Services provided</h2>
        <HostelServicesFields
          services={form.services}
          serviceDetails={form.service_details}
          genderRestriction={form.gender_restriction}
          furnishedRoomPhoto={furnishedRoomPhoto}
          onServicesChange={(services) => setForm({ ...form, services })}
          onServiceDetailsChange={(service_details) => setForm({ ...form, service_details })}
          onFurnishedRoomPhotoChange={setFurnishedRoomPhoto}
        />
      </section>

      <section className="border-t pt-4">
        <h2 className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-900">Room and plot rules</h2>
        <label className="block text-xs text-slate-600">Room rules
          <textarea rows={3} placeholder="Rules that apply inside rooms..." className={fieldClass} value={form.room_rules} onChange={(event) => setForm({ ...form, room_rules: event.target.value })} />
        </label>
        <label className="mt-3 block text-xs text-slate-600">Plot / rental rules and regulations
          <textarea rows={3} placeholder="Quiet hours, visitor policy, rent due dates..." className={fieldClass} value={form.rules} onChange={(event) => setForm({ ...form, rules: event.target.value })} />
        </label>
      </section>

      <section className="border-t pt-4">
        <h2 className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-900">Caretaker contact</h2>
        <input required placeholder="Caretaker name" className={fieldClass} value={form.caretaker_name} onChange={(event) => setForm({ ...form, caretaker_name: event.target.value })} />
        <input required placeholder="Caretaker phone" className={`${fieldClass} mt-2`} value={form.caretaker_phone} onChange={(event) => setForm({ ...form, caretaker_phone: event.target.value })} />
      </section>

      {formError && <p role="alert" className="text-sm text-rose-700">{formError}</p>}
      <button type="submit" disabled={loading} className="w-full rounded bg-blue-600 py-2 font-bold text-white hover:bg-blue-700 disabled:opacity-50">
        {loading ? 'Saving…' : 'Save Changes'}
      </button>
    </form>
  );
}
