'use client';

import type { ChangeEvent } from 'react';
import type { HostelServiceDetails, Hostel } from '@/types';

const SERVICE_CHECKBOXES = [
  { key: 'water', label: 'Water supply' },
  { key: 'security', label: 'Security' },
  { key: 'padlocks', label: 'Room padlocks' },
  { key: 'ceiling', label: 'Rooms have ceilings' },
  { key: 'tiles', label: 'Rooms have tiled floors' },
  { key: 'sink', label: 'Sink provided' },
] as const;

const PAYMENT_OPTIONS = [
  { value: 'mobile_payment', label: 'Mobile payment' },
  { value: 'pochi_la_biashara', label: 'Pochi la Biashara' },
  { value: 'paybill', label: 'Paybill' },
  { value: 'till_number', label: 'Buy Goods and Services (Till)' },
  { value: 'bank_account', label: 'Bank account' },
  { value: 'other', label: 'Other payment method' },
] as const;

export default function HostelServicesFields({
  services,
  serviceDetails,
  genderRestriction,
  furnishedRoomPhoto,
  onServicesChange,
  onServiceDetailsChange,
  onFurnishedRoomPhotoChange,
}: {
  services: Record<string, boolean>;
  serviceDetails: HostelServiceDetails;
  genderRestriction: Hostel['gender_restriction'];
  furnishedRoomPhoto: File | null;
  onServicesChange: (services: Record<string, boolean>) => void;
  onServiceDetailsChange: (details: HostelServiceDetails) => void;
  onFurnishedRoomPhotoChange: (file: File | null) => void;
}) {
  const fieldClass = 'mt-1 w-full rounded-md border border-slate-200 px-3 py-2 text-xs text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100';
  const detailsClass = 'mt-1 w-full rounded-md border border-slate-200 px-3 py-2 text-xs text-slate-800';
  const updateDetails = <K extends keyof HostelServiceDetails>(
    key: K,
    value: HostelServiceDetails[K],
  ) => onServiceDetailsChange({ ...serviceDetails, [key]: value });
  const handlePhotoChange = (event: ChangeEvent<HTMLInputElement>) => {
    onFurnishedRoomPhotoChange(event.target.files?.[0] ?? null);
  };
  const furnishedRoomNeedsPhoto = serviceDetails.furnishing_level === 'full';

  return (
    <div className="space-y-5">
      <fieldset>
        <legend className="mb-2 text-[10px] font-semibold text-slate-700">Services provided</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {SERVICE_CHECKBOXES.map(({ key, label }) => (
            <label key={key} className="flex items-center gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={services[key] === true}
                onChange={(event) => onServicesChange({ ...services, [key]: event.target.checked })}
                className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      {services.water && (
        <fieldset className="rounded-md border border-slate-100 p-3">
          <legend className="px-1 text-[10px] font-semibold text-slate-700">Water sources available</legend>
          <div className="flex flex-wrap gap-4">
            {([
              ['tap', 'Tap water'],
              ['borehole', 'Borehole water'],
              ['tank', 'Tank water'],
            ] as const).map(([source, label]) => (
              <label key={source} className="flex items-center gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={(serviceDetails.water_sources ?? []).includes(source)}
                  onChange={(event) => {
                    const sources = serviceDetails.water_sources ?? [];
                    updateDetails('water_sources', event.target.checked
                      ? [...sources, source]
                      : sources.filter((value) => value !== source));
                  }}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <fieldset className="rounded-md border border-slate-100 p-3">
        <legend className="px-1 text-[10px] font-semibold text-slate-700">Furnished rooms</legend>
        <label className="block text-[10px] font-medium text-slate-600">
          Furnishing level
          <select
            className={fieldClass}
            value={serviceDetails.furnishing_level ?? 'none'}
            onChange={(event) => updateDetails('furnishing_level', event.target.value as HostelServiceDetails['furnishing_level'])}
          >
            <option value="none">No furniture provided</option>
            <option value="partial">Some furniture provided</option>
            <option value="full">Fully furnished room</option>
          </select>
        </label>
        {serviceDetails.furnishing_level && serviceDetails.furnishing_level !== 'none' && (
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="text-[10px] font-medium text-slate-600">
              Chair
              <select
                className={detailsClass}
                value={serviceDetails.chair_material ?? 'none'}
                onChange={(event) => updateDetails('chair_material', event.target.value as HostelServiceDetails['chair_material'])}
              >
                <option value="none">Not provided</option>
                <option value="plastic">Plastic</option>
                <option value="wooden">Wooden</option>
                <option value="metal">Metal</option>
              </select>
            </label>
            <fieldset>
              <legend className="text-[10px] font-medium text-slate-600">Tables provided</legend>
              <div className="mt-2 flex flex-wrap gap-3">
                {([
                  ['cooking', 'Cooking table'],
                  ['study', 'Study table'],
                ] as const).map(([table, label]) => (
                  <label key={table} className="flex items-center gap-1.5 text-xs text-slate-700">
                    <input
                      type="checkbox"
                      checked={(serviceDetails.tables ?? []).includes(table)}
                      onChange={(event) => {
                        const tables = serviceDetails.tables ?? [];
                        updateDetails('tables', event.target.checked
                          ? [...tables, table]
                          : tables.filter((value) => value !== table));
                      }}
                    />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>
            <label className="text-[10px] font-medium text-slate-600">
              Bed
              <select
                className={detailsClass}
                value={serviceDetails.bed_setup ?? 'none'}
                onChange={(event) => updateDetails('bed_setup', event.target.value as HostelServiceDetails['bed_setup'])}
              >
                <option value="none">Not provided</option>
                <option value="bed_only">Bed frame only</option>
                <option value="with_mattress">Bed with mattress</option>
              </select>
            </label>
            <fieldset>
              <legend className="text-[10px] font-medium text-slate-600">Other furnishings</legend>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {([
                  ['bed_sheets', 'Bed sheets'],
                  ['blanket', 'Blanket'],
                  ['curtains', 'Curtains'],
                  ['pillows', 'Pillows'],
                  ['wardrobe', 'Wardrobe'],
                ] as const).map(([key, label]) => (
                  <label key={key} className="flex items-center gap-1.5 text-xs text-slate-700">
                    <input
                      type="checkbox"
                      checked={serviceDetails[key] === true}
                      onChange={(event) => updateDetails(key, event.target.checked)}
                    />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>
          </div>
        )}
        {furnishedRoomNeedsPhoto && (
          <label className="mt-3 block text-[10px] font-medium text-slate-600">
            Photo of the fully furnished room *
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              required={!serviceDetails.furnished_room_photo_url && !furnishedRoomPhoto}
              onChange={handlePhotoChange}
              className="mt-1 block w-full text-xs"
            />
            {serviceDetails.furnished_room_photo_url && !furnishedRoomPhoto && (
              <span className="mt-1 block text-slate-500">A furnished-room photo is already saved.</span>
            )}
          </label>
        )}
      </fieldset>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-[10px] font-medium text-slate-600">
          Toilets
          <select
            className={fieldClass}
            value={serviceDetails.toilet_type ?? 'shared'}
            onChange={(event) => updateDetails('toilet_type', event.target.value as HostelServiceDetails['toilet_type'])}
          >
            <option value="shared">Shared toilets</option>
            <option value="private">Each room has its own toilet</option>
          </select>
        </label>
        <label className="text-[10px] font-medium text-slate-600">
          Bathrooms
          <select
            className={fieldClass}
            value={serviceDetails.bathroom_type ?? 'shared'}
            onChange={(event) => updateDetails('bathroom_type', event.target.value as HostelServiceDetails['bathroom_type'])}
          >
            <option value="shared">Shared bathrooms</option>
            <option value="private">Each room has its own bathroom</option>
          </select>
        </label>
      </div>

      {genderRestriction === 'mixed' && (
        <fieldset className="grid gap-3 sm:grid-cols-2">
          {([
            ['toilet_gender_separation', 'Toilet arrangement'],
            ['bathroom_gender_separation', 'Bathroom arrangement'],
          ] as const).map(([key, label]) => (
            <label key={key} className="text-[10px] font-medium text-slate-600">
              {label} for mixed-gender hostels
              <select
                className={fieldClass}
                value={serviceDetails[key] ?? 'shared'}
                onChange={(event) => updateDetails(key, event.target.value as HostelServiceDetails[typeof key])}
              >
                <option value="shared">Shared by all genders</option>
                <option value="separated">Separate facilities for girls and boys</option>
              </select>
            </label>
          ))}
        </fieldset>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-[10px] font-medium text-slate-600">
          Internet
          <select
            className={fieldClass}
            value={serviceDetails.internet_type ?? 'none'}
            onChange={(event) => updateDetails('internet_type', event.target.value as HostelServiceDetails['internet_type'])}
          >
            <option value="none">Not provided</option>
            <option value="free">Free internet</option>
            <option value="subscription">Subscription required</option>
          </select>
        </label>
        <label className="text-[10px] font-medium text-slate-600">
          Electricity
          <select
            className={fieldClass}
            value={serviceDetails.electricity_payment ?? 'included'}
            onChange={(event) => updateDetails('electricity_payment', event.target.value as HostelServiceDetails['electricity_payment'])}
          >
            <option value="included">Included in rent</option>
            <option value="separate">Paid separately from rent</option>
          </select>
        </label>
      </div>
    </div>
  );
}

export { PAYMENT_OPTIONS };
