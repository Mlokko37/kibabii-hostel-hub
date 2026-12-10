import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import ProfileForm from './ProfileForm';
import EmailAnnouncementPreference from './EmailAnnouncementPreference';
import AlertPreferences from './AlertPreferences';

export default async function ProfilePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  const { data: profile, error } = await supabase.from('users').select('*').eq('id', user.id).single();
  if (error) throw new Error(`Unable to load your profile: ${error.message}`);
  if (!profile) redirect('/login');

  let profileImageUrl: string | null = null;
  if (profile.profile_image_path) {
    const { data, error: imageError } = await supabase.storage
      .from('user-verification-documents')
      .createSignedUrl(profile.profile_image_path, 3600);
    if (imageError) throw new Error(`Unable to load your profile image: ${imageError.message}`);
    profileImageUrl = data.signedUrl;
  }

  return (
    <div className="max-w-2xl mx-auto p-6 py-10">
      <h1 className="text-3xl font-bold mb-6">My Profile</h1>
      <ProfileForm
        profile={profile}
        email={user.email || ''}
        profileImageUrl={profileImageUrl}
        userMetadata={user.user_metadata || {}}
      />
      <EmailAnnouncementPreference
        initialValue={user.user_metadata?.email_announcements_opt_in === true}
      />
      <AlertPreferences
        initialEnabled={user.user_metadata?.alert_notifications_opt_in === true}
        initialCategories={Array.isArray(user.user_metadata?.alert_categories)
          ? user.user_metadata.alert_categories.filter((item: unknown): item is string => typeof item === 'string')
          : []}
        initialAreas={Array.isArray(user.user_metadata?.alert_areas)
          ? user.user_metadata.alert_areas.filter((item: unknown): item is string => typeof item === 'string')
          : []}
      />
    </div>
  );
}