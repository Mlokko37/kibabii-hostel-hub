'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { HOSTEL_SEARCH_AREAS } from '@/lib/hostel-search-areas';

const CATEGORIES = [
  { value: 'security', label: 'Security' },
  { value: 'vacancy', label: 'Vacancy' },
  { value: 'maintenance', label: 'Maintenance' },
  { value: 'rule_change', label: 'Rule changes' },
] as const;

export default function AlertPreferences({
  initialEnabled,
  initialCategories,
  initialAreas,
}: {
  initialEnabled: boolean;
  initialCategories: string[];
  initialAreas: string[];
}) {
  const [enabled, setEnabled] = useState(initialEnabled);
  const [categories, setCategories] = useState<string[]>(initialCategories);
  const [areas, setAreas] = useState<string[]>(initialAreas);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const supabase = createClient();

  const toggle = (values: string[], value: string) => (
    values.includes(value) ? values.filter((item) => item !== value) : [...values, value]
  );

  const save = async () => {
    if (enabled && categories.length === 0) {
      setErrorMessage('Select at least one alert category or turn off alert emails.');
      return;
    }
    if (enabled && areas.length === 0) {
      setErrorMessage('Select at least one area or turn off alert emails.');
      return;
    }
    setIsSaving(true);
    setMessage(null);
    setErrorMessage(null);
    const { error } = await supabase.auth.updateUser({
      data: {
        alert_notifications_opt_in: enabled,
        alert_categories: categories,
        alert_areas: areas,
      },
    });
    setIsSaving(false);
    if (error) {
      setErrorMessage(`Unable to save alert preferences: ${error.message}`);
      return;
    }
    setMessage(enabled
      ? 'Alert email preferences saved. Notifications are sent only for your selected categories and areas.'
      : 'Alert email notifications are off.');
  };

  return (
    <section className="mt-6 rounded-lg border border-slate-200 bg-white p-5">
      <h2 className="text-sm font-bold text-slate-900">Alert email preferences</h2>
      <p className="mt-1 text-xs leading-5 text-slate-600">
        Choose whether to receive optional emails when a matching alert is published. Active alerts remain available in the app regardless of these settings.
      </p>
      <label className="mt-4 flex items-center gap-2 text-xs font-medium text-slate-700">
        <input
          type="checkbox"
          checked={enabled}
          disabled={isSaving}
          onChange={(event) => setEnabled(event.target.checked)}
          className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
        />
        Email me about selected alerts
      </label>
      <fieldset disabled={!enabled || isSaving} className="mt-4 grid gap-4 sm:grid-cols-2 disabled:opacity-60">
        <legend className="sr-only">Alert email filters</legend>
        <div>
          <p className="mb-2 text-xs font-semibold text-slate-700">Categories</p>
          <div className="space-y-2">
            {CATEGORIES.map((category) => (
              <label key={category.value} className="flex items-center gap-2 text-xs text-slate-600">
                <input
                  type="checkbox"
                  checked={categories.includes(category.value)}
                  onChange={() => setCategories((current) => toggle(current, category.value))}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                {category.label}
              </label>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-2 text-xs font-semibold text-slate-700">Areas</p>
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-xs text-slate-600">
              <input
                type="checkbox"
                checked={areas.includes('all')}
                onChange={() => setAreas((current) => toggle(current, 'all'))}
                className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              All areas
            </label>
            {HOSTEL_SEARCH_AREAS.map((area) => (
              <label key={area.value} className="flex items-center gap-2 text-xs text-slate-600">
                <input
                  type="checkbox"
                  checked={areas.includes(area.value)}
                  onChange={() => setAreas((current) => toggle(current, area.value))}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                {area.label}
              </label>
            ))}
          </div>
        </div>
      </fieldset>
      <button
        type="button"
        onClick={() => void save()}
        disabled={isSaving}
        className="mt-4 rounded-md bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
      >
        {isSaving ? 'Saving…' : 'Save alert preferences'}
      </button>
      {message && <p role="status" className="mt-3 text-xs text-emerald-700">{message}</p>}
      {errorMessage && <p role="alert" className="mt-3 text-xs text-rose-700">{errorMessage}</p>}
    </section>
  );
}
