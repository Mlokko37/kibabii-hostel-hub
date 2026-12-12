import type { Hostel, HostelTenantType, PaymentMethod } from '@/types';
import { HOSTEL_SEARCH_AREAS } from '@/lib/hostel-search-areas';

export const HOSTEL_SERVICE_FILTERS = [
  { value: 'security', label: 'Security' },
  { value: 'padlocks', label: 'Room padlocks' },
  { value: 'ceiling', label: 'Ceiling' },
  { value: 'tiles', label: 'Tiled floors' },
  { value: 'sink', label: 'Sink' },
] as const;

export const HOSTEL_WATER_SOURCES = [
  { value: 'tap', label: 'Tap water' },
  { value: 'borehole', label: 'Borehole water' },
  { value: 'tank', label: 'Tank water' },
] as const;

export const HOSTEL_FURNITURE_FILTERS = [
  { value: 'bed_sheets', label: 'Bed sheets' },
  { value: 'blanket', label: 'Blanket' },
  { value: 'curtains', label: 'Curtains' },
  { value: 'pillows', label: 'Pillows' },
  { value: 'wardrobe', label: 'Wardrobe' },
] as const;

const SERVICE_KEYS = HOSTEL_SERVICE_FILTERS.map((item) => item.value);
const WATER_SOURCE_KEYS = HOSTEL_WATER_SOURCES.map((item) => item.value);
const FURNITURE_KEYS = HOSTEL_FURNITURE_FILTERS.map((item) => item.value);
const TENANT_TYPES: HostelTenantType[] = ['student', 'lecturer', 'other'];
const PAYMENT_METHODS: PaymentMethod[] = [
  'mobile_payment',
  'pochi_la_biashara',
  'paybill',
  'till_number',
  'bank_account',
  'other',
];

export type HostelSearchFilters = {
  search: string;
  gender: string;
  area: string;
  maxPrice: string;
  vacancy: string;
  tenant: HostelTenantType | '';
  services: string[];
  waterSource: string;
  furnishing: string;
  chair: string;
  table: string;
  bed: string;
  furniture: string[];
  toilet: string;
  toiletSeparation: string;
  bathroom: string;
  bathroomSeparation: string;
  internet: string;
  electricity: string;
  cash: string;
  paymentMethod: PaymentMethod | '';
  shortHolidayFee: string;
  longHolidayFee: string;
};

type SearchParamsRecord = Record<string, string | string[] | undefined>;
type SearchParamsReader = URLSearchParams | SearchParamsRecord;

function firstValue(params: SearchParamsReader, key: string): string {
  if (params instanceof URLSearchParams) return params.get(key) ?? '';
  const value = params[key];
  return Array.isArray(value) ? value[0] ?? '' : value ?? '';
}

function allValues(params: SearchParamsReader, key: string): string[] {
  if (params instanceof URLSearchParams) return params.getAll(key);
  const value = params[key];
  return Array.isArray(value) ? value : value ? [value] : [];
}

function allowedValues<T extends string>(values: string[], allowed: readonly T[]): T[] {
  return values.filter((value): value is T => allowed.includes(value as T));
}

export function parseHostelSearchFilters(params: SearchParamsReader): HostelSearchFilters {
  const tenant = firstValue(params, 'tenant');
  const paymentMethod = firstValue(params, 'payment');
  return {
    search: firstValue(params, 'q'),
    gender: firstValue(params, 'gender'),
    area: firstValue(params, 'area'),
    maxPrice: firstValue(params, 'max'),
    vacancy: firstValue(params, 'vacancy'),
    tenant: TENANT_TYPES.includes(tenant as HostelTenantType) ? tenant as HostelTenantType : '',
    services: allowedValues(allValues(params, 'service'), SERVICE_KEYS),
    waterSource: allowedValues([firstValue(params, 'water')], WATER_SOURCE_KEYS)[0] ?? '',
    furnishing: allowedValues([firstValue(params, 'furnishing')], ['none', 'partial', 'full'])[0] ?? '',
    chair: allowedValues([firstValue(params, 'chair')], ['plastic', 'wooden', 'metal'])[0] ?? '',
    table: allowedValues([firstValue(params, 'table')], ['cooking', 'study'])[0] ?? '',
    bed: allowedValues([firstValue(params, 'bed')], ['bed_only', 'with_mattress'])[0] ?? '',
    furniture: allowedValues(allValues(params, 'furniture'), FURNITURE_KEYS),
    toilet: allowedValues([firstValue(params, 'toilet')], ['shared', 'private'])[0] ?? '',
    toiletSeparation: allowedValues([firstValue(params, 'toiletSeparation')], ['shared', 'separated'])[0] ?? '',
    bathroom: allowedValues([firstValue(params, 'bathroom')], ['shared', 'private'])[0] ?? '',
    bathroomSeparation: allowedValues([firstValue(params, 'bathroomSeparation')], ['shared', 'separated'])[0] ?? '',
    internet: allowedValues([firstValue(params, 'internet')], ['none', 'free', 'subscription'])[0] ?? '',
    electricity: allowedValues([firstValue(params, 'electricity')], ['included', 'separate'])[0] ?? '',
    cash: allowedValues([firstValue(params, 'cash')], ['accepted', 'not_accepted'])[0] ?? '',
    paymentMethod: PAYMENT_METHODS.includes(paymentMethod as PaymentMethod) ? paymentMethod as PaymentMethod : '',
    shortHolidayFee: allowedValues([firstValue(params, 'shortFee')], ['listed', 'none'])[0] ?? '',
    longHolidayFee: allowedValues([firstValue(params, 'longFee')], ['listed', 'none'])[0] ?? '',
  };
}

export function matchesHostelFilters(hostel: Hostel, filters: HostelSearchFilters) {
  const details = hostel.service_details ?? {};
  const payment = hostel.payment_details;
  const searchArea = HOSTEL_SEARCH_AREAS.find((item) => item.value === filters.area);

  if (filters.search && !hostel.name.toLocaleLowerCase().includes(filters.search.toLocaleLowerCase())) return false;
  if (searchArea && !hostel.address.toLocaleLowerCase().includes(searchArea.pattern.toLocaleLowerCase())) return false;
  if (filters.gender && hostel.gender_restriction !== filters.gender) return false;
  if (filters.maxPrice && Number.isFinite(Number(filters.maxPrice)) && hostel.price_min > Number(filters.maxPrice)) return false;
  if (filters.vacancy === 'available' && hostel.vacancy_status !== 'available') return false;
  if (filters.tenant && !(hostel.tenant_types ?? []).includes(filters.tenant)) return false;
  if (filters.services.some((service) => hostel.services?.[service] !== true)) return false;
  if (filters.waterSource && (
    hostel.services?.water !== true ||
    !(details.water_sources ?? []).includes(filters.waterSource as NonNullable<typeof details.water_sources>[number])
  )) return false;
  if (filters.furnishing && details.furnishing_level !== filters.furnishing) return false;
  if (filters.chair && details.chair_material !== filters.chair) return false;
  if (filters.table && !(details.tables ?? []).includes(filters.table as NonNullable<typeof details.tables>[number])) return false;
  if (filters.bed && details.bed_setup !== filters.bed) return false;
  if (filters.furniture.some((item) => details[item as keyof typeof details] !== true)) return false;
  if (filters.toilet && details.toilet_type !== filters.toilet) return false;
  if (filters.toiletSeparation && details.toilet_gender_separation !== filters.toiletSeparation) return false;
  if (filters.bathroom && details.bathroom_type !== filters.bathroom) return false;
  if (filters.bathroomSeparation && details.bathroom_gender_separation !== filters.bathroomSeparation) return false;
  if (filters.internet && details.internet_type !== filters.internet) return false;
  if (filters.electricity && details.electricity_payment !== filters.electricity) return false;
  if (filters.cash && payment?.cash_accepted !== (filters.cash === 'accepted')) return false;
  if (filters.paymentMethod && !(payment?.methods ?? []).includes(filters.paymentMethod)) return false;
  if (filters.shortHolidayFee && (filters.shortHolidayFee === 'listed') !== (hostel.short_holiday_security_fee !== null)) return false;
  if (filters.longHolidayFee && (filters.longHolidayFee === 'listed') !== (hostel.long_holiday_security_fee !== null)) return false;
  return true;
}
