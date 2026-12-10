'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';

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
