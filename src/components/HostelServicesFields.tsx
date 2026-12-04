import { HOSTEL_SERVICES } from '@/lib/hostels';

export default function HostelServicesFields({
  services,
  onChange,
}: {
  services: Record<string, boolean>;
  onChange: (services: Record<string, boolean>) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-[10px] font-semibold text-slate-700">
        Services and facilities
      </legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {HOSTEL_SERVICES.map(({ key, label }) => (
          <label key={key} className="flex items-center gap-2 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={services[key] === true}
              onChange={(event) => onChange({ ...services, [key]: event.target.checked })}
              className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
