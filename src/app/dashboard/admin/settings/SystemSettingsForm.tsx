'use client';

import { useState } from 'react';
import { Check, Copy, RotateCw, Save } from '@/components/MaterialIcons';
import Link from 'next/link';

export type AdminSystemSettings = {
  maintenance_mode: boolean;
  registration_enabled: boolean;
  log_retention_days: number;
  error_threshold_per_100_loads: number;
  monitor_interval_minutes: number;
};

export default function SystemSettingsForm({
  initialSettings,
  monitorConfigured,
}: {
  initialSettings: AdminSystemSettings;
  monitorConfigured: boolean;
}) {
  const [settings, setSettings] = useState(initialSettings);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [monitorToken, setMonitorToken] = useState<string | null>(null);
  const [isMonitorConfigured, setIsMonitorConfigured] = useState(monitorConfigured);

  const saveSettings = async () => {
    if (!window.confirm(
      'Save these settings? This also permanently removes telemetry older than the selected retention period.',
    )) return;
    setLoading(true);
    setError(null);
    setNotice(null);

    try {
      const response = await fetch('/api/admin/system-settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });
      const result = await response.json() as { error?: string; warning?: string | null; prunedEvents?: number };
      if (!response.ok) throw new Error(result.error || 'Unable to save system settings.');
      setNotice(result.warning || `Settings saved. ${result.prunedEvents || 0} expired event logs removed.`);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to save system settings.');
    } finally {
      setLoading(false);
    }
  };

  const rotateMonitorToken = async () => {
    if (!window.confirm('Rotate the monitor token? Any configured external monitor will stop working until updated with the new token.')) return;
    setLoading(true);
    setError(null);
    setNotice(null);
    setMonitorToken(null);

    try {
      const response = await fetch('/api/admin/system-settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rotate_monitor_token: true }),
      });
      const result = await response.json() as { error?: string; monitorToken?: string | null };
      if (!response.ok || !result.monitorToken) throw new Error(result.error || 'Unable to rotate monitor token.');
      setMonitorToken(result.monitorToken);
      setIsMonitorConfigured(true);
      setNotice('Copy the new token now. It will not be shown again.');
    } catch (rotateError) {
      setError(rotateError instanceof Error ? rotateError.message : 'Unable to rotate monitor token.');
    } finally {
      setLoading(false);
    }
  };

  const copyMonitorToken = async () => {
    if (!monitorToken) return;
    try {
      await navigator.clipboard.writeText(monitorToken);
      setNotice('Monitor token copied.');
    } catch (copyError) {
      setError(copyError instanceof Error ? copyError.message : 'Unable to copy the monitor token.');
    }
  };

  const fieldClass = 'mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900';

  return (
    <div className="space-y-5">
      {error && <div role="alert" className="rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}
      {notice && <div role="status" className="rounded-md border border-blue-200 bg-blue-50 p-3 text-sm text-blue-800">{notice}</div>}

      <div className="grid gap-4 xl:grid-cols-2">
        <SettingsSection number="01" title="General configuration" description="Application identity and environment.">
          <div className="rounded-lg bg-slate-50 p-3">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">Application</p>
            <p className="mt-1 text-sm font-bold text-slate-900">Kibabii Hostel Hub</p>
            <p className="mt-1 text-[10px] leading-4 text-slate-500">Secret keys and deployment environment are managed outside this dashboard.</p>
          </div>
        </SettingsSection>

        <SettingsSection number="02" title="Access & security" description="Manage who can create a public account.">
          <SettingToggle
            label="Public registration"
            description="Pausing this redirects visitors from the app registration page. It does not disable direct Supabase Auth signup."
            checked={settings.registration_enabled}
            onChange={(checked) => setSettings((current) => ({ ...current, registration_enabled: checked }))}
          />
          <Link href="/dashboard/admin/users" className="mt-3 inline-block text-[10px] font-semibold text-blue-700 hover:underline">Manage account roles →</Link>
        </SettingsSection>

        <SettingsSection number="03" title="Monitoring thresholds" description="Set the alert rate and expected heartbeat cadence.">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-semibold text-slate-700">
              Error threshold (per 100 loads)
              <input type="number" min={0} max={100} step={0.1} value={settings.error_threshold_per_100_loads} onChange={(event) => setSettings((current) => ({ ...current, error_threshold_per_100_loads: Number(event.target.value) }))} className={fieldClass} />
              <span className="mt-1 block font-normal leading-4 text-slate-500">Highlights the dashboard when the seven-day rate exceeds this value.</span>
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Monitor interval (minutes)
              <input type="number" min={1} max={60} value={settings.monitor_interval_minutes} onChange={(event) => setSettings((current) => ({ ...current, monitor_interval_minutes: Number(event.target.value) }))} className={fieldClass} />
              <span className="mt-1 block font-normal leading-4 text-slate-500">Match this to the heartbeat schedule in your external monitor.</span>
            </label>
          </div>
        </SettingsSection>

        <SettingsSection number="04" title="Log & retention" description="Set how long system telemetry is kept.">
          <label className="block max-w-xs text-xs font-semibold text-slate-700">
            Retention period (days)
            <input type="number" min={1} max={365} value={settings.log_retention_days} onChange={(event) => setSettings((current) => ({ ...current, log_retention_days: Number(event.target.value) }))} className={fieldClass} />
          </label>
          <p className="mt-2 text-[10px] leading-4 text-amber-800">Saving settings permanently removes telemetry older than this period.</p>
        </SettingsSection>

        <SettingsSection number="05" title="Communications" description="Current notification delivery status.">
          <div className="space-y-3">
            <StatusRow label="In-app security alerts" value="Available" tone="good" />
            <StatusRow label="Email or SMS delivery" value="Not connected" tone="neutral" />
            <p className="text-[10px] leading-4 text-slate-500">This deployment does not send outbound email or text notifications.</p>
          </div>
        </SettingsSection>

        <SettingsSection number="06" title="Maintenance & recovery" description="Control access during maintenance and configure uptime probes.">
          <SettingToggle
            label="Maintenance mode"
            description="Blocks non-admin app pages and APIs. Admin access and monitor heartbeats remain available."
            checked={settings.maintenance_mode}
            onChange={(checked) => setSettings((current) => ({ ...current, maintenance_mode: checked }))}
          />
          <div className="mt-4 border-t border-slate-100 pt-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-slate-800">External uptime monitor</p>
                <p className="mt-1 text-[10px] leading-4 text-slate-500">
                  POST to <code>/api/monitor/heartbeat</code> every {settings.monitor_interval_minutes} min with an <code>Authorization: Bearer &lt;token&gt;</code> header.
                </p>
                <p className="mt-2 text-[10px] font-semibold text-slate-700">Token: {isMonitorConfigured ? 'Configured' : 'Not configured'}</p>
              </div>
              <button type="button" onClick={rotateMonitorToken} disabled={loading} className="inline-flex items-center gap-2 rounded-md border border-slate-200 px-3 py-2 text-[10px] font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
                <RotateCw size={12} /> {isMonitorConfigured ? 'Rotate token' : 'Generate token'}
              </button>
            </div>
            {monitorToken && (
              <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3">
                <p className="text-[10px] font-semibold text-amber-900">Copy this token now. It will not be shown again.</p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <code className="min-w-0 flex-1 break-all rounded bg-white p-2 text-[10px] text-slate-800">{monitorToken}</code>
                  <button type="button" onClick={copyMonitorToken} className="inline-flex items-center gap-1 rounded border border-amber-300 bg-white px-3 py-2 text-[10px] font-semibold text-amber-900"><Copy size={12} /> Copy</button>
                </div>
              </div>
            )}
            {isMonitorConfigured && <p className="mt-2 inline-flex items-center gap-1 text-[10px] text-emerald-700"><Check size={12} /> Only a token hash is stored.</p>}
          </div>
        </SettingsSection>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <p className="text-[10px] leading-4 text-slate-500">Review changes before saving. Log deletion cannot be undone.</p>
        <button type="button" onClick={saveSettings} disabled={loading} className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">
          <Save size={15} /> {loading ? 'Saving...' : 'Save configuration'}
        </button>
      </div>
    </div>
  );
}

function SettingsSection({
  number,
  title,
  description,
  children,
}: {
  number: string;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
      <div className="mb-4 flex items-start gap-3">
        <span className="rounded-md bg-blue-50 px-2 py-1 text-[10px] font-bold text-blue-700">{number}</span>
        <div>
          <h2 className="text-sm font-bold text-slate-900">{title}</h2>
          <p className="mt-1 text-[10px] leading-4 text-slate-500">{description}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

function SettingToggle({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex items-start justify-between gap-4 rounded-lg border border-slate-100 p-3">
      <span>
        <span className="block text-xs font-semibold text-slate-800">{label}</span>
        <span className="mt-1 block max-w-xl text-[10px] leading-4 text-slate-500">{description}</span>
      </span>
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-blue-600 focus:ring-blue-500" />
    </label>
  );
}

function StatusRow({ label, value, tone }: { label: string; value: string; tone: 'good' | 'neutral' }) {
  return (
    <div className="flex items-center justify-between gap-3 text-xs">
      <span className="text-slate-600">{label}</span>
      <span className={`rounded-full px-2 py-1 text-[9px] font-bold ${tone === 'good' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{value}</span>
    </div>
  );
}
