export const HOSTEL_SEARCH_AREAS = [
  { value: 'kibabii', label: 'Kibabii University', pattern: 'Kibabii' },
  { value: 'sangalo', label: "Sang'alo", pattern: "Sang'alo" },
  { value: 'bungoma', label: 'Bungoma Town', pattern: 'Bungoma' },
] as const;

export type HostelSearchArea = (typeof HOSTEL_SEARCH_AREAS)[number]['value'];
