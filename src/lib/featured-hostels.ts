import type { SupabaseClient } from '@supabase/supabase-js';
import type { Hostel } from '@/types';

export const PUBLIC_FEATURED_HOSTEL_LIMIT = 10;

export async function getPublicFeaturedHostels(supabase: SupabaseClient) {
  const { data, error } = await supabase
    .from('hostels')
    .select('*')
    .eq('status', 'approved')
    .eq('is_listed', true)
    .eq('vacancy_status', 'available')
    .order('admin_rating', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false })
    .limit(PUBLIC_FEATURED_HOSTEL_LIMIT);

  if (error) {
    throw new Error(`Unable to load featured hostels: ${error.message}`);
  }

  return (data ?? []) as Hostel[];
}
