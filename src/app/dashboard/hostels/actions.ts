'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function setHostelListingVisibility(hostelId: string, isListed: boolean) {
  if (!UUID_PATTERN.test(hostelId) || typeof isListed !== 'boolean') {
    return { error: 'This hostel listing could not be identified.' };
  }

  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return { error: 'Sign in to manage hostel listings.' };

  const adminClient = createAdminClient();
  const { data: profile, error: profileError } = await adminClient
    .from('users')
    .select('role, account_status')
    .eq('id', user.id)
    .maybeSingle();
  if (profileError) throw new Error(`Unable to verify listing permissions: ${profileError.message}`);
  if (!profile || profile.account_status !== 'active') {
    return { error: 'An active account is required to manage hostel listings.' };
  }
  if (profile.role !== 'caretaker' && profile.role !== 'admin') {
    return { error: 'Only caretakers, landlords, and administrators can manage hostel listings.' };
  }

  const { data: hostel, error: hostelError } = await adminClient
    .from('hostels')
    .select('owner_id, status')
    .eq('id', hostelId)
    .maybeSingle();
  if (hostelError) throw new Error(`Unable to verify hostel ownership: ${hostelError.message}`);
  if (!hostel) return { error: 'This hostel listing could not be found.' };
  if (profile.role !== 'admin' && hostel.owner_id !== user.id) {
    return { error: 'You can only manage listings that you own.' };
  }
  if (isListed && hostel.status !== 'approved') {
    return { error: 'Only approved hostels can be restored to public listings.' };
  }

  const { data: updatedHostel, error: updateError } = await adminClient
    .from('hostels')
    .update({ is_listed: isListed })
    .eq('id', hostelId)
    .select('id')
    .maybeSingle();
  if (updateError) throw new Error(`Unable to update hostel visibility: ${updateError.message}`);
  if (!updatedHostel) return { error: 'This hostel listing could not be updated.' };

  revalidatePath('/dashboard/hostels');
  revalidatePath('/dashboard/admin/hostels');
  revalidatePath('/browse-hostels');
  revalidatePath('/dashboard/saved-hostels');
  revalidatePath('/dashboard/alerts');
  revalidatePath('/report');
  revalidatePath(`/hostels/${hostelId}`);
  return { isListed };
}

export async function confirmHostelListing(hostelId: string) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return { error: 'Sign in to confirm your listing.' };

  const { data: profile, error: profileError } = await supabase
    .from('users')
    .select('role, account_status')
    .eq('id', user.id)
    .maybeSingle();
  if (profileError) return { error: `Unable to verify your account: ${profileError.message}` };
  if (profile?.role !== 'caretaker' || profile.account_status !== 'active') {
    return { error: 'Only active caretakers can confirm listing details.' };
  }

  const { data, error } = await supabase
    .from('hostels')
    .update({ last_updated: new Date().toISOString() })
    .eq('id', hostelId)
    .eq('owner_id', user.id)
    .eq('status', 'approved')
    .select('id')
    .maybeSingle();
  if (error) return { error: `Unable to confirm this listing: ${error.message}` };
  if (!data) return { error: 'This approved listing could not be found under your account.' };

  revalidatePath('/dashboard/hostels');
  revalidatePath('/browse-hostels');
  revalidatePath(`/hostels/${hostelId}`);
  return { success: true };
}
