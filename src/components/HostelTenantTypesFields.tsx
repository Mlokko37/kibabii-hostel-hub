'use client';

import type { HostelTenantType } from '@/types';
import { HOSTEL_TENANT_TYPE_LABELS } from '@/lib/hostels';

const TENANT_TYPES: HostelTenantType[] = ['student', 'lecturer', 'other'];

export default function HostelTenantTypesFields({
  tenantTypes,
  onChange,
}: {
  tenantTypes: HostelTenantType[];
  onChange: (tenantTypes: HostelTenantType[]) => void;
}) {
  const toggleType = (type: HostelTenantType) => {
    onChange(
      tenantTypes.includes(type)
        ? tenantTypes.filter((value) => value !== type)
        : [...tenantTypes, type],
    );
  };

  return (
    <fieldset>
      <legend className="text-[10px] font-semibold text-slate-700">Who can rent here? *</legend>
      <p className="mt-1 text-[10px] text-slate-500">Select every group this hostel accepts.</p>
      <div className="mt-2 flex flex-wrap gap-3">
        {TENANT_TYPES.map((type) => (
          <label key={type} className="inline-flex items-center gap-2 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={tenantTypes.includes(type)}
              onChange={() => toggleType(type)}
              className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            {HOSTEL_TENANT_TYPE_LABELS[type]}
          </label>
        ))}
      </div>
      {tenantTypes.length === 0 && (
        <p role="alert" className="mt-2 text-xs text-rose-700">Select at least one group.</p>
      )}
    </fieldset>
  );
}
