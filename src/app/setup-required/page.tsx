import Link from 'next/link';
import { AlertTriangle } from '@/components/MaterialIcons';

export default function SetupRequiredPage() {
  return (
    <main className="mx-auto max-w-2xl px-5 py-16">
      <section className="rounded-xl border border-amber-200 bg-amber-50 p-6 sm:p-8">
        <AlertTriangle size={28} className="text-amber-700" />
        <h1 className="mt-4 text-2xl font-bold text-slate-900">Database setup required</h1>
        <p className="mt-3 text-sm leading-6 text-slate-700">
          This app version needs profile, identity-verification, and monitoring
          schema that is not present in the connected Supabase database yet.
        </p>
        <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm leading-6 text-slate-700">
          <li>Open the Supabase SQL Editor for this project.</li>
          <li>
            First run the complete profile migration{' '}
            <code className="rounded bg-white px-1 py-0.5 text-xs">
              supabase/migrations/20261204100000_user_verification_and_hostel_tenant_types.sql
            </code>
            .
          </li>
          <li>
            Run the identity document sides migration{' '}
            <code className="rounded bg-white px-1 py-0.5 text-xs">
              supabase/migrations/20261208191300_add_identity_document_back_paths.sql
            </code>
            .
          </li>
          <li>
            Then run the complete monitoring migration{' '}
            <code className="rounded bg-white px-1 py-0.5 text-xs">
              supabase/migrations/20261204150000_system_health_monitoring.sql
            </code>
            .
          </li>
          <li>
            To enable the Hostel Health inspection dashboard, also run{' '}
            <code className="rounded bg-white px-1 py-0.5 text-xs">
              supabase/migrations/20261204170000_hostel_inspections.sql
            </code>
            .
          </li>
          <li>Reload this page after the migration succeeds.</li>
        </ol>
        <p className="mt-4 text-xs leading-5 text-slate-600">
          The profile migration creates the private document bucket and its access
          policies. Run both profile migrations so the required front and back
          document paths are available.
        </p>
      </section>
      <p className="mt-5 text-sm text-slate-600">
        Need help? Return to the <Link href="/" className="font-semibold text-blue-700 underline">home page</Link> or contact your project administrator.
      </p>
    </main>
  );
}
