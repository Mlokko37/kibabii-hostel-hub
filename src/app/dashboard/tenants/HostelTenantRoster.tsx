'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Search, User, UserRoundX } from '@/components/MaterialIcons';
import {
  assignTenantToHostel,
  findAssignableTenants,
  removeTenantFromHostel,
} from './actions';

export type HostelTenantSummary = {
  assignment_id: string;
  id: string;
  full_name: string;
  tenant_type: string | null;
  account_status: string;
  assigned_at: string;
};

export default function HostelTenantRoster({
  hostel,
  tenants,
  canManage,
}: {
  hostel: { id: string; name: string; address: string; status: string };
  tenants: HostelTenantSummary[];
  canManage: boolean;
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [matches, setMatches] = useState<Array<{ id: string; full_name: string; tenant_type: string | null }>>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const searchTenants = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage(null);
    startTransition(async () => {
      const result = await findAssignableTenants(hostel.id, searchTerm);
      if ('error' in result) {
        setMessage(result.error ?? 'Unable to search tenant accounts.');
        setMatches([]);
        return;
      }
      setMatches(result.tenants);
      setMessage(result.tenants.length ? null : 'No unassigned active tenant accounts matched that name.');
    });
  };

  const assignTenant = (tenantId: string) => {
    setMessage(null);
    startTransition(async () => {
      const result = await assignTenantToHostel(hostel.id, tenantId);
      if ('error' in result) {
        setMessage(result.error ?? 'Unable to assign this tenant.');
        return;
      }
      setMatches((current) => current.filter((tenant) => tenant.id !== tenantId));
      setMessage('Tenant assigned to this hostel.');
      router.refresh();
    });
  };

  const removeTenant = (assignmentId: string, tenantName: string) => {
    if (!window.confirm(`Remove ${tenantName} from ${hostel.name}?`)) return;
    setMessage(null);
    startTransition(async () => {
      const result = await removeTenantFromHostel(assignmentId);
      if ('error' in result) {
        setMessage(result.error ?? 'Unable to remove this tenant.');
        return;
      }
      setMessage('Tenant removed from this hostel.');
      router.refresh();
    });
  };

  return (
    <article className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 p-4">
        <div>
          <h2 className="text-sm font-bold text-slate-900">{hostel.name}</h2>
          <p className="mt-1 text-xs text-slate-500">{hostel.address}</p>
        </div>
        <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-semibold text-blue-700">
          {tenants.length} {tenants.length === 1 ? 'tenant' : 'tenants'}
        </span>
      </header>

      {tenants.length ? (
        <ul className="divide-y divide-slate-100">
          {tenants.map((tenant) => (
            <li key={tenant.assignment_id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                  <User size={17} />
                </span>
                <div>
                  <p className="text-xs font-semibold text-slate-800">{tenant.full_name}</p>
                  <p className="mt-0.5 text-[10px] capitalize text-slate-500">
                    {tenant.tenant_type === 'lecturer' ? 'Lecturer' : tenant.tenant_type === 'other' ? 'Other tenant' : 'Tenant'}
                    {' · '}Assigned {new Date(tenant.assigned_at).toLocaleDateString()}
                    {tenant.account_status !== 'active' ? ` · Account ${tenant.account_status.replaceAll('_', ' ')}` : ''}
                  </p>
                </div>
              </div>
              {canManage && (
                <button
                  type="button"
                  onClick={() => removeTenant(tenant.assignment_id, tenant.full_name)}
                  disabled={isPending}
                  className="inline-flex items-center gap-1 rounded-md border border-rose-200 px-2.5 py-1.5 text-[10px] font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                >
                  <UserRoundX size={13} /> Remove
                </button>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="px-4 py-4 text-xs text-slate-500">No tenants are assigned to this hostel yet.</p>
      )}

      {canManage && (
        <div className="border-t border-slate-100 bg-slate-50/60 p-4">
          <h3 className="text-xs font-semibold text-slate-800">Assign an existing tenant account</h3>
          <form onSubmit={searchTenants} className="mt-2 flex gap-2">
            <label className="sr-only" htmlFor={`tenant-search-${hostel.id}`}>Search active tenant accounts by name</label>
            <input
              id={`tenant-search-${hostel.id}`}
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              minLength={2}
              maxLength={80}
              placeholder="Search tenant name"
              className="min-w-0 flex-1 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs"
            />
            <button
              type="submit"
              disabled={isPending || searchTerm.trim().length < 2}
              className="inline-flex items-center gap-1 rounded-md bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              <Search size={14} /> Search
            </button>
          </form>

          {matches.length > 0 && (
            <ul className="mt-3 divide-y divide-slate-200 rounded-md border border-slate-200 bg-white">
              {matches.map((tenant) => (
                <li key={tenant.id} className="flex items-center justify-between gap-3 px-3 py-2">
                  <span className="text-xs text-slate-700">
                    {tenant.full_name}
                    <span className="ml-1 text-[10px] text-slate-500">
                      ({tenant.tenant_type === 'lecturer' ? 'Lecturer' : tenant.tenant_type === 'other' ? 'Other tenant' : 'Tenant'} · ID …{tenant.id.slice(-6)})
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => assignTenant(tenant.id)}
                    disabled={isPending}
                    className="shrink-0 rounded-md bg-emerald-600 px-2.5 py-1.5 text-[10px] font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    Assign
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {message && (
        <p role={message.startsWith('Tenant ') ? 'status' : 'alert'} className="border-t border-slate-100 px-4 py-2 text-xs text-slate-600">
          {message}
        </p>
      )}
    </article>
  );
}
