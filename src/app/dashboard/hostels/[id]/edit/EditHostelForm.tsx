'use client';
import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import { Hostel } from '@/types';
import HostelServicesFields from '@/components/HostelServicesFields';
import HostelTenantTypesFields from '@/components/HostelTenantTypesFields';

export default function EditHostelForm({ hostel }: { hostel: Hostel }) {
  const [loading, setLoading] = useState(false);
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
    condition: hostel.condition || '',
    services: hostel.services || {},
    vacancy_count: String(hostel.vacancy_count),
    vacancy_status: hostel.vacancy_status,
    latitude: hostel.latitude === null ? '' : String(hostel.latitude),
    longitude: hostel.longitude === null ? '' : String(hostel.longitude),
  });
  const router = useRouter();
  const supabase = createClient();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.tenant_types.length === 0) {
      setFormError('Choose at least one group this hostel accepts.');
      return;
    }
    setFormError(null);
    setLoading(true);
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
      condition: form.condition,
      services: form.services,
      vacancy_count: parseInt(form.vacancy_count),
      vacancy_status: form.vacancy_status,
      last_updated: new Date().toISOString(),
    }).eq('id', hostel.id);

    if (error) { alert(error.message); setLoading(false); return; }
    router.push('/dashboard/hostels');
    router.refresh();
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white p-6 rounded-xl border shadow-sm space-y-3">
      <input required placeholder="Name" className="w-full border p-2 rounded text-sm" value={form.name} onChange={e => setForm({...form, name: e.target.value})} />
      <input required placeholder="Address" className="w-full border p-2 rounded text-sm" value={form.address} onChange={e => setForm({...form, address: e.target.value})} />
      <div className="grid grid-cols-2 gap-2">
        <label className="text-xs text-slate-600">Latitude
          <input type="number" step="any" min="-90" max="90" placeholder="e.g. 0.5683" className="mt-1 w-full border p-2 rounded text-sm" value={form.latitude} onChange={e => setForm({...form, latitude: e.target.value})} />
        </label>
        <label className="text-xs text-slate-600">Longitude
          <input type="number" step="any" min="-180" max="180" placeholder="e.g. 34.5573" className="mt-1 w-full border p-2 rounded text-sm" value={form.longitude} onChange={e => setForm({...form, longitude: e.target.value})} />
        </label>
      </div>
      <select className="w-full border p-2 rounded text-sm" value={form.gender_restriction} onChange={e => setForm({...form, gender_restriction: e.target.value as Hostel['gender_restriction']})}>
        <option value="mixed">Mixed</option>
        <option value="male">Male Only</option>
        <option value="female">Female Only</option>
      </select>
      <HostelTenantTypesFields
        tenantTypes={form.tenant_types}
        onChange={(tenant_types) => setForm({ ...form, tenant_types })}
      />
      <div className="flex gap-2">
        <input required type="number" placeholder="Min KES" className="w-full border p-2 rounded text-sm" value={form.price_min} onChange={e => setForm({...form, price_min: e.target.value})} />
        <input required type="number" placeholder="Max KES" className="w-full border p-2 rounded text-sm" value={form.price_max} onChange={e => setForm({...form, price_max: e.target.value})} />
      </div>
      <div className="flex gap-2">
        <input required type="number" placeholder="Vacancies" className="w-full border p-2 rounded text-sm" value={form.vacancy_count} onChange={e => setForm({...form, vacancy_count: e.target.value})} />
        <select className="w-full border p-2 rounded text-sm" value={form.vacancy_status} onChange={e => setForm({...form, vacancy_status: e.target.value as Hostel['vacancy_status']})}>
          <option value="available">Available</option>
          <option value="full">Full</option>
        </select>
      </div>
      <input required placeholder="Caretaker Name" className="w-full border p-2 rounded text-sm" value={form.caretaker_name} onChange={e => setForm({...form, caretaker_name: e.target.value})} />
      <input required placeholder="Caretaker Phone" className="w-full border p-2 rounded text-sm" value={form.caretaker_phone} onChange={e => setForm({...form, caretaker_phone: e.target.value})} />
      <textarea placeholder="Rules..." className="w-full border p-2 rounded text-sm" rows={3} value={form.rules} onChange={e => setForm({...form, rules: e.target.value})} />
      <section className="border-t border-slate-100 pt-4">
        <HostelServicesFields
          services={form.services}
          onChange={(services) => setForm({ ...form, services })}
        />
        <label className="mt-4 block text-xs font-semibold text-slate-600">
          Structural condition
          <textarea
            placeholder="Describe the building and room condition honestly."
            className="mt-1 w-full rounded border p-2 text-sm"
            rows={3}
            value={form.condition}
            onChange={(event) => setForm({ ...form, condition: event.target.value })}
          />
        </label>
      </section>
      {formError && <p role="alert" className="text-sm text-rose-700">{formError}</p>}
      <button type="submit" disabled={loading} className="w-full bg-blue-600 text-white font-bold py-2 rounded hover:bg-blue-700 disabled:opacity-50">
        {loading ? 'Saving...' : 'Save Changes'}
      </button>
    </form>
  );
}