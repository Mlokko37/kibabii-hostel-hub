'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function setSavedHostel(hostelId: string, shouldSave: boolean) {
  if (!UUID_PATTERN.test(hostelId)) {
    return { error: 'This hostel could not be identified.' };
  }

  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return { error: 'Sign in to save hostels.' };

  const { data: profile, error: profileError } = await supabase
    .from('users')
    .select('account_status')
    .eq('id', user.id)
    .maybeSingle();
  if (profileError) return { error: `Unable to verify your account: ${profileError.message}` };
  if (profile?.account_status !== 'active') return { error: 'An active account is required to save hostels.' };

  if (shouldSave) {
    const { data: hostel, error: hostelError } = await supabase
      .from('hostels')
      .select('id')
      .eq('id', hostelId)
      .eq('status', 'approved')
      .eq('is_listed', true)
      .maybeSingle();
    if (hostelError) return { error: `Unable to verify this listing: ${hostelError.message}` };
    if (!hostel) return { error: 'Only approved hostels can be saved.' };

    const { error } = await supabase
      .from('saved_hostels')
      .upsert({ user_id: user.id, hostel_id: hostelId }, { onConflict: 'user_id,hostel_id', ignoreDuplicates: true });
    if (error) return { error: `Unable to save this hostel: ${error.message}` };
  } else {
    const { error } = await supabase
      .from('saved_hostels')
      .delete()
      .eq('user_id', user.id)
      .eq('hostel_id', hostelId);
    if (error) return { error: `Unable to remove this saved hostel: ${error.message}` };
  }

  revalidatePath('/browse-hostels');
  revalidatePath('/dashboard/saved-hostels');
  revalidatePath(`/hostels/${hostelId}`);
  return { saved: shouldSave };
}
