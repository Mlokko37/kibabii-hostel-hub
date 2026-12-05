'use server';

import { revalidatePath } from 'next/cache';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';

type HostelRatings = {
  admin_safety_rating: number;
  admin_facilities_rating: number;
  admin_condition_rating: number;
  admin_value_rating: number;
  admin_freshness_rating: number;
};

export async function saveHostelRating(hostelId: string, ratings: HostelRatings) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError) {
    throw new Error(`Unable to verify the current user: ${authError.message}`);
  }
  if (!user) {
    return { error: 'Log in with an administrator account to save ratings.' };
  }

  const { data: profile, error: profileError } = await supabase
    .from('users')
    .select('role')
    .eq('id', user.id)
    .maybeSingle();
  if (profileError) {
    throw new Error(`Unable to verify administrator access: ${profileError.message}`);
  }
  if (profile?.role !== 'admin') {
    return { error: 'Only administrators can rate hostels.' };
  }

  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(hostelId)) {
    return { error: 'The hostel ID is invalid.' };
  }

  if (Object.values(ratings).some((rating) => !Number.isInteger(rating) || rating < 1 || rating > 5)) {
    return { error: 'Each rating must be a whole number from 1 to 5.' };
  }

  const adminClient = createAdminClient();
  const { data: updatedHostel, error: updateError } = await adminClient
    .from('hostels')
    .update(ratings)
    .eq('id', hostelId)
    .eq('status', 'approved')
    .select('id')
    .maybeSingle();

  if (updateError) {
    throw new Error(`Unable to save hostel rating: ${updateError.message}`);
  }
  if (!updatedHostel) {
    return { error: 'This approved hostel could not be found.' };
  }

  revalidatePath('/browse-hostels');
  revalidatePath(`/hostels/${hostelId}`);
  revalidatePath('/dashboard/admin/hostels');
  return { error: null };
}
