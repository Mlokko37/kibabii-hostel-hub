import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Settings2 } from '@/components/MaterialIcons';
import SystemSettingsForm, { type AdminSystemSettings } from './SystemSettingsForm';

export default async function AdminSystemSettingsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  const { data: profile, error: profileError } = await supabase
    .from('users')
    .select('role, account_status')
    .eq('id', user.id)
    .single();
  if (profileError) throw new Error(`Unable to verify administrator access: ${profileError.message}`);
  if (profile.role !== 'admin' || profile.account_status !== 'active') redirect('/dashboard');

  const adminClient = createAdminClient();
  const { data: settings, error } = await adminClient
    .from('system_settings')
    .select('maintenance_mode, registration_enabled, log_retention_days, error_threshold_per_100_loads, monitor_interval_minutes, monitor_token_hash')
    .eq('id', 1)
    .single();
  if (error) throw new Error(`Unable to load system settings: ${error.message}`);

  const initialSettings: AdminSystemSettings = {
    maintenance_mode: settings.maintenance_mode,
    registration_enabled: settings.registration_enabled,
    log_retention_days: settings.log_retention_days,
    error_threshold_per_100_loads: Number(settings.error_threshold_per_100_loads),
    monitor_interval_minutes: settings.monitor_interval_minutes,
  };

  return (
    <div className="mx-auto max-w-5xl px-5 py-8 sm:px-8 sm:py-10">
      <Link href="/dashboard/admin/health" className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-blue-700 hover:underline">
        <ArrowLeft size={15} /> Back to System Health
      </Link>
      <header className="mb-6">
        <p className="mb-1 inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.12em] text-blue-700">
          <Settings2 size={13} /> Platform administration
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">System settings</h1>
        <p className="mt-2 text-sm text-slate-600">Control availability, telemetry retention, error thresholds, and external uptime checks.</p>
      </header>
      <SystemSettingsForm initialSettings={initialSettings} monitorConfigured={Boolean(settings.monitor_token_hash)} />
    </div>
  );
}
