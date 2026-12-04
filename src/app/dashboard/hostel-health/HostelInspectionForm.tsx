'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { CheckCircle2, ClipboardCheck } from '@/components/MaterialIcons';
import {
  HOSTEL_INSPECTION_ITEMS,
  type HostelInspectionItemKey,
  type HostelInspectionResult,
} from '@/lib/hostel-inspections';

type HostelOption = {
  id: string;
  name: string;
  address: string;
};

type InspectionFormChecklist = Record<HostelInspectionItemKey, HostelInspectionResult | ''>;

const EMPTY_CHECKLIST: InspectionFormChecklist = {
  water_supply: '',
  sanitation: '',
  electrical_safety: '',
  fire_safety: '',
  locks_security: '',
  waste_management: '',
};

function isInspectionResult(value: string): value is HostelInspectionResult {
  return value === 'good' || value === 'attention' || value === 'urgent';
}

export default function HostelInspectionForm({ hostels }: { hostels: HostelOption[] }) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [hostelId, setHostelId] = useState(hostels[0]?.id || '');
  const [checklist, setChecklist] = useState(EMPTY_CHECKLIST);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const updateResult = (key: HostelInspectionItemKey, value: HostelInspectionResult) => {
    setChecklist((current) => ({ ...current, [key]: value }));
  };

  const submitInspection = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!hostelId) {
      setError('Choose a hostel before recording an inspection.');
      return;
    }
    const missingCheck = HOSTEL_INSPECTION_ITEMS.find((item) => !checklist[item.key]);
    if (missingCheck) {
      setError(`Select a status for ${missingCheck.label.toLowerCase()}.`);
      return;
    }

    setIsSaving(true);
    setError(null);
    setSuccess(false);
    try {
      const response = await fetch('/api/hostel-inspections', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hostelId, checklist }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || 'Unable to save the inspection.');
      setSuccess(true);
      setChecklist(EMPTY_CHECKLIST);
      router.refresh();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Unable to save the inspection.');
    } finally {
      setIsSaving(false);
    }
  };

  if (hostels.length === 0) {
    return (
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-sm font-bold text-slate-900">Small checks. Safer living.</h2>
        <p className="mt-2 text-xs leading-5 text-slate-600">Add a hostel listing before recording its first condition inspection.</p>
      </section>
    );
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="mb-1 inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-blue-700">
            <ClipboardCheck size={13} /> Inspection checklist
          </p>
          <h2 className="text-sm font-bold text-slate-900">Small checks. Safer living.</h2>
          <p className="mt-1 text-xs leading-5 text-slate-500">Record visible accommodation conditions. Never include residents&apos; names or personal details.</p>
        </div>
        <button
          type="button"
          onClick={() => setIsOpen((open) => !open)}
          className="shrink-0 rounded-md bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          aria-expanded={isOpen}
        >
          {isOpen ? 'Close' : 'New check'}
        </button>
      </div>

      {success && (
        <p role="status" className="mt-4 flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
          <CheckCircle2 size={15} /> Inspection saved and added to the condition register.
        </p>
      )}
      {isOpen && (
        <form onSubmit={submitInspection} className="mt-5 border-t border-slate-100 pt-4">
          {error && <p role="alert" className="mb-4 rounded-md border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">{error}</p>}
          <label htmlFor="inspection-hostel" className="block text-xs font-semibold text-slate-700">Hostel</label>
          <select
            id="inspection-hostel"
            value={hostelId}
            onChange={(event) => setHostelId(event.target.value)}
            required
            className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-xs"
          >
            {hostels.map((hostel) => <option key={hostel.id} value={hostel.id}>{hostel.name} · {hostel.address}</option>)}
          </select>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {HOSTEL_INSPECTION_ITEMS.map((item) => (
              <label key={item.key} className="text-xs font-medium text-slate-700">
                {item.label}
                <select
                  value={checklist[item.key]}
                  onChange={(event) => {
                    if (isInspectionResult(event.target.value)) updateResult(item.key, event.target.value);
                  }}
                  required
                  className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2"
                >
                  <option value="" disabled>Select status</option>
                  <option value="good">Good</option>
                  <option value="attention">Needs attention</option>
                  <option value="urgent">Urgent</option>
                </select>
              </label>
            ))}
          </div>
          <button type="submit" disabled={isSaving} className="mt-5 w-full rounded-md bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60">
            {isSaving ? 'Saving inspection…' : 'Save inspection'}
          </button>
        </form>
      )}
    </section>
  );
}
