export const HOSTEL_INSPECTION_ITEMS = [
  { key: 'water_supply', label: 'Water supply' },
  { key: 'sanitation', label: 'Washrooms and sanitation' },
  { key: 'electrical_safety', label: 'Electrical safety' },
  { key: 'fire_safety', label: 'Fire exits and equipment' },
  { key: 'locks_security', label: 'Doors, locks, and security' },
  { key: 'waste_management', label: 'Waste management' },
] as const;

export type HostelInspectionItemKey = (typeof HOSTEL_INSPECTION_ITEMS)[number]['key'];
export type HostelInspectionResult = 'good' | 'attention' | 'urgent';

export type HostelInspectionChecklist = Record<HostelInspectionItemKey, HostelInspectionResult>;
