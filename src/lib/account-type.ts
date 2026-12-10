import type { CaretakerType, TenantType, UserRole } from '@/types';

export function getAccountTypeLabel(
  role: UserRole,
  caretakerType?: CaretakerType | null,
  tenantType?: TenantType | null,
) {
  if (role === 'caretaker') {
    return caretakerType === 'landlord' ? 'Landlord' : 'Caretaker';
  }
  if (role === 'tenant') {
    return tenantType === 'lecturer' ? 'Lecturer' : tenantType === 'other' ? 'Other renter' : 'Tenant';
  }
  if (role === 'admin') return 'Administrator';
  if (role === 'security') return 'Security personnel';
  return 'Student';
}
