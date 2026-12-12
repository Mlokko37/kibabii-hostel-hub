'use client';
import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import { uploadHostelPhoto } from '@/lib/supabase/storage';
import { Upload } from '@/components/MaterialIcons';
import HostelServicesFields from '@/components/HostelServicesFields';
import HostelPaymentFields from '@/components/HostelPaymentFields';
import HostelTenantTypesFields from '@/components/HostelTenantTypesFields';
import type { Hostel, HostelPaymentDetails, HostelServiceDetails, HostelTenantType } from '@/types';

const createEmptyServiceDetails = (): HostelServiceDetails => ({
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
});

const createEmptyPaymentDetails = (): HostelPaymentDetails => ({
  cash_accepted: true,
  methods: [],
  method_details: {},
});

const createEmptyForm = () => ({
  name: '', address: '', gender_restriction: 'mixed' as Hostel['gender_restriction'],
  price_min: '', price_max: '', caretaker_name: '', caretaker_phone: '', rules: '',
  room_rules: '', condition: '', services: {} as Record<string, boolean>,
  service_details: createEmptyServiceDetails(),
  payment_details: createEmptyPaymentDetails(),
  short_holiday_security_fee: '', long_holiday_security_fee: '',
  vacancy_count: '1', latitude: '', longitude: '',
  tenant_types: ['student'] as HostelTenantType[],
});

export default function AddHostelForm({ ownerId }: { ownerId: string }) {
  const [loading, setLoading] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [furnishedRoomPhoto, setFurnishedRoomPhoto] = useState<File | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [form, setForm] = useState(createEmptyForm);
  const router = useRouter();
  const supabase = createClient();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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
    if (form.service_details.furnishing_level === 'full' && !furnishedRoomPhoto) {
      setFormError('Upload a photo of the fully furnished room.');
      return;
    }
    setFormError(null);
    setLoading(true);

    const { data: hostel, error } = await supabase.from('hostels').insert({
      owner_id: ownerId,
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
      service_details: form.service_details,
      payment_details: form.payment_details,
      short_holiday_security_fee: form.short_holiday_security_fee ? Number(form.short_holiday_security_fee) : null,
      long_holiday_security_fee: form.long_holiday_security_fee ? Number(form.long_holiday_security_fee) : null,
      vacancy_count: parseInt(form.vacancy_count),
      last_updated: new Date().toISOString(),
      status: 'pending',
    }).select().single();

    if (error) { alert(error.message); setLoading(false); return; }

    if (hostel && (file || furnishedRoomPhoto)) {
      try {
        const updates: {
          photos?: string[];
          service_details?: HostelServiceDetails;
        } = {};
        if (file) {
          updates.photos = [await uploadHostelPhoto(file, hostel.id)];
        }
        if (furnishedRoomPhoto) {
          updates.service_details = {
            ...form.service_details,
            furnished_room_photo_url: await uploadHostelPhoto(furnishedRoomPhoto, hostel.id),
          };
        }
        const { error: photoUpdateError } = await supabase
          .from('hostels')
          .update(updates)
          .eq('id', hostel.id);
        if (photoUpdateError) throw new Error(photoUpdateError.message);
      } catch (photoError) {
        setFormError(
          `The listing was submitted, but a photo could not be saved: ${
            photoError instanceof Error ? photoError.message : 'Unknown upload error.'
          } Edit the listing to try again.`,
        );
        setLoading(false);
        router.refresh();
        return;
      }
    }

    router.refresh();
    setForm(createEmptyForm());
    setFile(null);
    setFurnishedRoomPhoto(null);
    setLoading(false);
    alert(`✅ Hostel submitted! Awaiting admin approval.`);
  };

  const fieldClass = 'mt-1 w-full rounded-md border border-slate-200 px-3 py-2 text-xs text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100';

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-5 sm:p-6">
      <form onSubmit={handleSubmit} className="space-y-6">
        <section>
          <h2 className="mb-4 text-xs font-bold uppercase tracking-wide text-slate-900">01 &nbsp; Hostel details</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-[10px] font-semibold text-slate-700 sm:col-span-2">Hostel name *
              <input required placeholder="e.g. Comrades Residence" className={fieldClass} value={form.name} onChange={e => setForm({...form, name: e.target.value})} />
            </label>
            <label className="text-[10px] font-semibold text-slate-700">Gender policy *
              <select
                className={fieldClass}
                value={form.gender_restriction}
                onChange={e => setForm({ ...form, gender_restriction: e.target.value as Hostel['gender_restriction'] })}
              >
                <option value="mixed">Mixed</option>
                <option value="male">Male only</option>
                <option value="female">Female only</option>
              </select>
            </label>
            <label className="text-[10px] font-semibold text-slate-700">Location / address *
              <input required placeholder="Near Kibabii University, Sang'alo" className={fieldClass} value={form.address} onChange={e => setForm({...form, address: e.target.value})} />
            </label>
            <div className="sm:col-span-2">
              <HostelTenantTypesFields
                tenantTypes={form.tenant_types}
                onChange={(tenant_types) => setForm({ ...form, tenant_types })}
              />
            </div>
            <label className="text-[10px] font-semibold text-slate-700">Latitude
              <input type="number" step="any" min="-90" max="90" placeholder="e.g. 0.5683" className={fieldClass} value={form.latitude} onChange={e => setForm({...form, latitude: e.target.value})} />
            </label>
            <label className="text-[10px] font-semibold text-slate-700">Longitude
              <input type="number" step="any" min="-180" max="180" placeholder="e.g. 34.5573" className={fieldClass} value={form.longitude} onChange={e => setForm({...form, longitude: e.target.value})} />
            </label>
          </div>
        </section>

        <section className="border-t border-slate-100 pt-5">
          <h2 className="mb-4 text-xs font-bold uppercase tracking-wide text-slate-900">02 &nbsp; Rooms &amp; pricing</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-[10px] font-semibold text-slate-700">Minimum price (KES) *
              <input required min="0" type="number" placeholder="e.g. 6500" className={fieldClass} value={form.price_min} onChange={e => setForm({...form, price_min: e.target.value})} />
            </label>
            <label className="text-[10px] font-semibold text-slate-700">Maximum price (KES) *
              <input required min="0" type="number" placeholder="e.g. 9000" className={fieldClass} value={form.price_max} onChange={e => setForm({...form, price_max: e.target.value})} />
            </label>
            <label className="text-[10px] font-semibold text-slate-700">Available rooms *
              <input required min="0" type="number" placeholder="e.g. 4" className={fieldClass} value={form.vacancy_count} onChange={e => setForm({...form, vacancy_count: e.target.value})} />
            </label>
            <label className="text-[10px] font-semibold text-slate-700">Short-holiday security fee (KES)
              <input min="0" type="number" step="0.01" placeholder="Leave blank if none" className={fieldClass} value={form.short_holiday_security_fee} onChange={e => setForm({...form, short_holiday_security_fee: e.target.value})} />
            </label>
            <label className="text-[10px] font-semibold text-slate-700">Long-holiday security fee (KES)
              <input min="0" type="number" step="0.01" placeholder="Leave blank if none" className={fieldClass} value={form.long_holiday_security_fee} onChange={e => setForm({...form, long_holiday_security_fee: e.target.value})} />
            </label>
          </div>
        </section>

        <section className="border-t border-slate-100 pt-5">
          <h2 className="mb-4 text-xs font-bold uppercase tracking-wide text-slate-900">03 &nbsp; Payment methods</h2>
          <HostelPaymentFields
            paymentDetails={form.payment_details}
            onChange={(payment_details) => setForm({ ...form, payment_details })}
          />
        </section>

        <section className="border-t border-slate-100 pt-5">
          <h2 className="mb-4 text-xs font-bold uppercase tracking-wide text-slate-900">04 &nbsp; Services provided</h2>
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

        <section className="border-t border-slate-100 pt-5">
          <h2 className="mb-4 text-xs font-bold uppercase tracking-wide text-slate-900">05 &nbsp; Room and plot rules</h2>
          <label className="block text-[10px] font-semibold text-slate-700">
            Room rules
            <textarea rows={3} placeholder="Rules that apply inside rooms..." className={fieldClass} value={form.room_rules} onChange={e => setForm({...form, room_rules: e.target.value})} />
          </label>
          <label className="mt-3 block text-[10px] font-semibold text-slate-700">
            Plot / rental rules and regulations
            <textarea rows={3} placeholder="Quiet hours, visitor policy, rent due dates..." className={fieldClass} value={form.rules} onChange={e => setForm({...form, rules: e.target.value})} />
          </label>
        </section>

        <section className="border-t border-slate-100 pt-5">
          <h2 className="mb-4 text-xs font-bold uppercase tracking-wide text-slate-900">06 &nbsp; Caretaker contact</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-[10px] font-semibold text-slate-700">Full name *
              <input required autoComplete="name" placeholder="Caretaker's full name" className={fieldClass} value={form.caretaker_name} onChange={e => setForm({...form, caretaker_name: e.target.value})} />
            </label>
            <label className="text-[10px] font-semibold text-slate-700">Phone number *
              <input required type="tel" autoComplete="tel" placeholder="+254 7XX XXX XXX" className={fieldClass} value={form.caretaker_phone} onChange={e => setForm({...form, caretaker_phone: e.target.value})} />
            </label>
          </div>
        </section>

        <section className="border-t border-slate-100 pt-5">
          <h2 className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-900">07 &nbsp; Hostel photos</h2>
          <div className="rounded-md border border-dashed border-slate-300 bg-slate-50 p-4 text-center">
            <input type="file" accept="image/*" onChange={e => setFile(e.target.files?.[0] || null)} className="sr-only" id="hostel-file" />
            <label htmlFor="hostel-file" className="flex cursor-pointer flex-col items-center gap-1 text-slate-500">
              <Upload size={18} className="text-blue-600" />
              <span className="text-[10px] font-semibold">{file ? file.name : 'Click to upload or drag photos here'}</span>
              <span className="text-[9px]">A clear photo helps students know what to expect.</span>
            </label>
          </div>
        </section>

        {formError && <p role="alert" className="text-xs text-rose-700">{formError}</p>}
        <p className="text-[9px] leading-4 text-slate-500">Your listing will be reviewed by an admin before it appears in search results.</p>
        <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-between">
          <button type="button" onClick={() => { setForm(createEmptyForm()); setFile(null); setFurnishedRoomPhoto(null); }}
            className="rounded-md border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50">Clear form</button>
          <button type="submit" disabled={loading} className="rounded-md bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50">
            {loading ? 'Submitting...' : 'Submit for review'}
          </button>
        </div>
      </form>
    </div>
  );
}