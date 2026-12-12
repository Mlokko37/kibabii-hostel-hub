'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { Search, X } from '@/components/MaterialIcons';
import { HOSTEL_SEARCH_AREAS } from '@/lib/hostel-search-areas';
import {
  HOSTEL_FURNITURE_FILTERS,
  HOSTEL_SERVICE_FILTERS,
  HOSTEL_WATER_SOURCES,
  parseHostelSearchFilters,
  type HostelSearchFilters,
} from '@/lib/hostel-search-filters';
import { HOSTEL_TENANT_TYPE_LABELS } from '@/lib/hostels';

type SelectOption = { value: string; label: string };

function SelectField({
  id,
  label,
  value,
  onChange,
  options,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
}) {
  return (
    <label htmlFor={id} className="block text-xs font-medium text-slate-700">
      {label}
      <select
        id={id}
        className="mt-1 w-full rounded-md border border-slate-200 bg-white p-2 text-xs"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </select>
    </label>
  );
}

function CheckboxGroup({
  label,
  options,
  selected,
  onChange,
}: {
  label: string;
  options: readonly { value: string; label: string }[];
  selected: string[];
  onChange: (value: string, checked: boolean) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-xs font-medium text-slate-700">{label}</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {options.map((option) => (
          <label key={option.value} className="flex items-center gap-2 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={selected.includes(option.value)}
              onChange={(event) => onChange(option.value, event.target.checked)}
              className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

const EMPTY_FILTERS: HostelSearchFilters = {
  search: '',
  gender: '',
  area: '',
  maxPrice: '',
  vacancy: '',
  tenant: '',
  services: [],
  waterSource: '',
  furnishing: '',
  chair: '',
  table: '',
  bed: '',
  furniture: [],
  toilet: '',
  toiletSeparation: '',
  bathroom: '',
  bathroomSeparation: '',
  internet: '',
  electricity: '',
  cash: '',
  paymentMethod: '',
  shortHolidayFee: '',
  longHolidayFee: '',
};

const PAYMENT_OPTIONS: SelectOption[] = [
  { value: '', label: 'Any payment method' },
  { value: 'mobile_payment', label: 'Mobile payment' },
  { value: 'pochi_la_biashara', label: 'Pochi la Biashara' },
  { value: 'paybill', label: 'Paybill' },
  { value: 'till_number', label: 'Buy Goods and Services (Till)' },
  { value: 'bank_account', label: 'Bank account' },
  { value: 'other', label: 'Other method' },
];

export default function SearchFilters() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryKey = searchParams.toString();
  const [filters, setFilters] = useState(() => ({
    ...parseHostelSearchFilters(new URLSearchParams(queryKey)),
    queryKey,
  }));
  if (filters.queryKey !== queryKey) {
    setFilters({ ...parseHostelSearchFilters(new URLSearchParams(queryKey)), queryKey });
  }

  const update = <K extends keyof HostelSearchFilters>(key: K, value: HostelSearchFilters[K]) => {
    setFilters((current) => ({ ...current, [key]: value }));
  };
  const updateSelection = (key: 'services' | 'furniture', value: string, checked: boolean) => {
    const selected = filters[key];
    update(key, checked
      ? [...selected, value]
      : selected.filter((item) => item !== value));
  };

  const applyFilters = () => {
    const params = new URLSearchParams();
    const singleValues: Array<[string, string]> = [
      ['q', filters.search],
      ['gender', filters.gender],
      ['area', filters.area],
      ['max', filters.maxPrice],
      ['vacancy', filters.vacancy],
      ['tenant', filters.tenant],
      ['water', filters.waterSource],
      ['furnishing', filters.furnishing],
      ['chair', filters.chair],
      ['table', filters.table],
      ['bed', filters.bed],
      ['toilet', filters.toilet],
      ['toiletSeparation', filters.toiletSeparation],
      ['bathroom', filters.bathroom],
      ['bathroomSeparation', filters.bathroomSeparation],
      ['internet', filters.internet],
      ['electricity', filters.electricity],
      ['cash', filters.cash],
      ['payment', filters.paymentMethod],
      ['shortFee', filters.shortHolidayFee],
      ['longFee', filters.longHolidayFee],
    ];
    for (const [key, value] of singleValues) {
      if (value) params.set(key, value);
    }
    filters.services.forEach((value) => params.append('service', value));
    filters.furniture.forEach((value) => params.append('furniture', value));
    router.push(`/browse-hostels?${params.toString()}`);
  };

  const clearFilters = () => {
    setFilters({ ...EMPTY_FILTERS, queryKey: '' });
    router.push('/browse-hostels');
  };
  const hasFilters = Object.entries(filters).some(([key, value]) => (
    key !== 'queryKey' && (Array.isArray(value) ? value.length > 0 : Boolean(value))
  ));

  return (
    <aside className="rounded-lg border border-slate-200 bg-white p-4">
      <h2 className="mb-4 text-sm font-semibold text-slate-900">Refine your search</h2>
      <div className="space-y-4">
        <div>
          <label htmlFor="hostel-search" className="mb-1.5 block text-xs font-medium text-slate-700">Search</label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
            <input
              id="hostel-search"
              type="search"
              placeholder="Hostel name"
              className="w-full rounded-md border border-slate-200 py-2 pl-9 pr-3 text-xs focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
              value={filters.search}
              onChange={(event) => update('search', event.target.value)}
              onKeyDown={(event) => event.key === 'Enter' && applyFilters()}
            />
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <SelectField
            id="hostel-area"
            label="Area"
            value={filters.area}
            onChange={(value) => update('area', value)}
            options={[{ value: '', label: 'All areas' }, ...HOSTEL_SEARCH_AREAS]}
          />
          <SelectField
            id="hostel-gender"
            label="Gender policy"
            value={filters.gender}
            onChange={(value) => update('gender', value)}
            options={[
              { value: '', label: 'All hostels' },
              { value: 'male', label: 'Male only' },
              { value: 'female', label: 'Female only' },
              { value: 'mixed', label: 'Mixed' },
            ]}
          />
          <label htmlFor="hostel-price" className="block text-xs font-medium text-slate-700">
            Maximum rent (KES)
            <input
              id="hostel-price"
              type="number"
              min="0"
              placeholder="Any price"
              className="mt-1 w-full rounded-md border border-slate-200 p-2 text-xs"
              value={filters.maxPrice}
              onChange={(event) => update('maxPrice', event.target.value)}
            />
          </label>
          <SelectField
            id="hostel-vacancy"
            label="Availability"
            value={filters.vacancy}
            onChange={(value) => update('vacancy', value)}
            options={[
              { value: '', label: 'All rooms' },
              { value: 'available', label: 'Vacancies available' },
            ]}
          />
        </div>

        <details className="rounded-md border border-slate-100 p-3">
          <summary className="cursor-pointer text-xs font-semibold text-slate-800">Who can rent and services</summary>
          <div className="mt-3 space-y-4">
            <SelectField
              id="hostel-tenant-type"
              label="Accepted renter type"
              value={filters.tenant}
              onChange={(value) => update('tenant', value as HostelSearchFilters['tenant'])}
              options={[
                { value: '', label: 'Any renter type' },
                { value: 'student', label: HOSTEL_TENANT_TYPE_LABELS.student },
                { value: 'lecturer', label: HOSTEL_TENANT_TYPE_LABELS.lecturer },
                { value: 'other', label: HOSTEL_TENANT_TYPE_LABELS.other },
              ]}
            />
            <CheckboxGroup
              label="Services and facilities"
              options={HOSTEL_SERVICE_FILTERS}
              selected={filters.services}
              onChange={(value, checked) => updateSelection('services', value, checked)}
            />
            <SelectField
              id="hostel-water-source"
              label="Water source"
              value={filters.waterSource}
              onChange={(value) => update('waterSource', value)}
              options={[{ value: '', label: 'Any / not specified' }, ...HOSTEL_WATER_SOURCES]}
            />
          </div>
        </details>

        <details className="rounded-md border border-slate-100 p-3">
          <summary className="cursor-pointer text-xs font-semibold text-slate-800">Room furnishings</summary>
          <div className="mt-3 space-y-4">
            <SelectField
              id="hostel-furnishing-level"
              label="Furnishing level"
              value={filters.furnishing}
              onChange={(value) => update('furnishing', value)}
              options={[
                { value: '', label: 'Any furnishing level' },
                { value: 'none', label: 'No furniture provided' },
                { value: 'partial', label: 'Some furniture provided' },
                { value: 'full', label: 'Fully furnished room' },
              ]}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <SelectField
                id="hostel-chair"
                label="Chair"
                value={filters.chair}
                onChange={(value) => update('chair', value)}
                options={[
                  { value: '', label: 'Any chair' },
                  { value: 'plastic', label: 'Plastic' },
                  { value: 'wooden', label: 'Wooden' },
                  { value: 'metal', label: 'Metal' },
                ]}
              />
              <SelectField
                id="hostel-table"
                label="Table"
                value={filters.table}
                onChange={(value) => update('table', value)}
                options={[
                  { value: '', label: 'Any table' },
                  { value: 'cooking', label: 'Cooking table' },
                  { value: 'study', label: 'Study table' },
                ]}
              />
              <SelectField
                id="hostel-bed"
                label="Bed"
                value={filters.bed}
                onChange={(value) => update('bed', value)}
                options={[
                  { value: '', label: 'Any bed setup' },
                  { value: 'bed_only', label: 'Bed frame only' },
                  { value: 'with_mattress', label: 'Bed with mattress' },
                ]}
              />
            </div>
            <CheckboxGroup
              label="Other furniture and bedding"
              options={HOSTEL_FURNITURE_FILTERS}
              selected={filters.furniture}
              onChange={(value, checked) => updateSelection('furniture', value, checked)}
            />
          </div>
        </details>

        <details className="rounded-md border border-slate-100 p-3">
          <summary className="cursor-pointer text-xs font-semibold text-slate-800">Toilets, bathrooms and utilities</summary>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <SelectField
              id="hostel-toilet"
              label="Toilet arrangement"
              value={filters.toilet}
              onChange={(value) => update('toilet', value)}
              options={[
                { value: '', label: 'Any toilet arrangement' },
                { value: 'shared', label: 'Shared toilets' },
                { value: 'private', label: 'Private toilet per room' },
              ]}
            />
            <SelectField
              id="hostel-toilet-separation"
              label="Gender separation for toilets"
              value={filters.toiletSeparation}
              onChange={(value) => update('toiletSeparation', value)}
              options={[
                { value: '', label: 'Any arrangement' },
                { value: 'shared', label: 'Shared by all genders' },
                { value: 'separated', label: 'Separate facilities' },
              ]}
            />
            <SelectField
              id="hostel-bathroom"
              label="Bathroom arrangement"
              value={filters.bathroom}
              onChange={(value) => update('bathroom', value)}
              options={[
                { value: '', label: 'Any bathroom arrangement' },
                { value: 'shared', label: 'Shared bathrooms' },
                { value: 'private', label: 'Private bathroom per room' },
              ]}
            />
            <SelectField
              id="hostel-bathroom-separation"
              label="Gender separation for bathrooms"
              value={filters.bathroomSeparation}
              onChange={(value) => update('bathroomSeparation', value)}
              options={[
                { value: '', label: 'Any arrangement' },
                { value: 'shared', label: 'Shared by all genders' },
                { value: 'separated', label: 'Separate facilities' },
              ]}
            />
            <SelectField
              id="hostel-internet"
              label="Internet"
              value={filters.internet}
              onChange={(value) => update('internet', value)}
              options={[
                { value: '', label: 'Any internet arrangement' },
                { value: 'none', label: 'No internet provided' },
                { value: 'free', label: 'Free internet' },
                { value: 'subscription', label: 'Subscription required' },
              ]}
            />
            <SelectField
              id="hostel-electricity"
              label="Electricity"
              value={filters.electricity}
              onChange={(value) => update('electricity', value)}
              options={[
                { value: '', label: 'Any electricity arrangement' },
                { value: 'included', label: 'Included in rent' },
                { value: 'separate', label: 'Paid separately' },
              ]}
            />
          </div>
        </details>

        <details className="rounded-md border border-slate-100 p-3">
          <summary className="cursor-pointer text-xs font-semibold text-slate-800">Payment and holiday charges</summary>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <SelectField
              id="hostel-cash"
              label="Cash"
              value={filters.cash}
              onChange={(value) => update('cash', value)}
              options={[
                { value: '', label: 'Any cash policy' },
                { value: 'accepted', label: 'Cash accepted' },
                { value: 'not_accepted', label: 'Cash not accepted' },
              ]}
            />
            <SelectField
              id="hostel-payment-method"
              label="Non-cash payment method"
              value={filters.paymentMethod}
              onChange={(value) => update('paymentMethod', value as HostelSearchFilters['paymentMethod'])}
              options={PAYMENT_OPTIONS}
            />
            <SelectField
              id="hostel-short-holiday-fee"
              label="Short-holiday security fee"
              value={filters.shortHolidayFee}
              onChange={(value) => update('shortHolidayFee', value)}
              options={[
                { value: '', label: 'Any fee status' },
                { value: 'listed', label: 'Fee is listed' },
                { value: 'none', label: 'No fee listed' },
              ]}
            />
            <SelectField
              id="hostel-long-holiday-fee"
              label="Long-holiday security fee"
              value={filters.longHolidayFee}
              onChange={(value) => update('longHolidayFee', value)}
              options={[
                { value: '', label: 'Any fee status' },
                { value: 'listed', label: 'Fee is listed' },
                { value: 'none', label: 'No fee listed' },
              ]}
            />
          </div>
        </details>

        <button
          type="button"
          onClick={applyFilters}
          className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-blue-600 px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-blue-700"
        >
          <Search size={14} /> Apply filters
        </button>
        {hasFilters && (
          <button type="button" onClick={clearFilters} className="flex items-center gap-1 text-xs text-slate-500 hover:text-blue-600">
            <X size={13} /> Clear filters
          </button>
        )}
      </div>
    </aside>
  );
}
