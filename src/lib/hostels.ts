import type { HostelTenantType } from '@/types';
export { HOSTEL_SEARCH_AREAS } from './hostel-search-areas';
export type { HostelSearchArea } from './hostel-search-areas';

export const HOSTEL_SERVICES = [
  { key: 'water', label: 'Water' },
  { key: 'electricity', label: 'Electricity' },
  { key: 'internet', label: 'Internet' },
  { key: 'security', label: 'Security' },
  { key: 'toilets', label: 'Shared toilets' },
  { key: 'furnished', label: 'Furnished rooms' },
] as const;

export const HOSTEL_TENANT_TYPE_LABELS: Record<HostelTenantType, string> = {
  student: 'Kibabii students',
  lecturer: 'Lecturers',
  other: 'Other renters (non-students)',
};

const STALE_LISTING_MS = 30 * 24 * 60 * 60 * 1000;

export function isHostelInfoStale(
  lastUpdated: string | null | undefined,
  now = Date.now(),
) {
  if (!lastUpdated) return true;

  const updatedAt = Date.parse(lastUpdated);
  return !Number.isFinite(updatedAt) || now - updatedAt >= STALE_LISTING_MS;
}
