'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { Search, X } from '@/components/MaterialIcons';
import { HOSTEL_SEARCH_AREAS } from '@/lib/hostel-search-areas';
import { createClient } from '@/lib/supabase/client';

export default function SearchFilters() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const queryKey = searchParams.toString();
  const [filters, setFilters] = useState(() => ({
    queryKey,
    search: searchParams.get('q') || '',
    gender: searchParams.get('gender') || '',
    area: searchParams.get('area') || '',
    maxPrice: searchParams.get('max') || '',
    vacancy: searchParams.get('vacancy') || '',
  }));
  if (filters.queryKey !== queryKey) {
    setFilters({
      queryKey,
      search: searchParams.get('q') || '',
      gender: searchParams.get('gender') || '',
      area: searchParams.get('area') || '',
      maxPrice: searchParams.get('max') || '',
      vacancy: searchParams.get('vacancy') || '',
    });
  }
  const { search, gender, area, maxPrice, vacancy } = filters;
  const [supabase] = useState(() => createClient());
  const applyFilters = () => {
    const params = new URLSearchParams();
    if (search) params.set('q', search);
    if (gender) params.set('gender', gender);
    if (area) params.set('area', area);
    if (maxPrice) params.set('max', maxPrice);
    if (vacancy) params.set('vacancy', vacancy);
    if (area) {
      void supabase.auth.getUser().then(({ data, error }) => {
        if (error) {
          console.error('Unable to verify search analytics session:', error.message);
          return;
        }
        if (!data.user) return;
        void fetch('/api/telemetry', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'search', area }),
          keepalive: true,
        }).catch((requestError: unknown) => {
          console.error('Unable to record hostel area search:', requestError);
        });
      });
    }
    router.push(`/browse-hostels?${params.toString()}`);
  };

  const clearFilters = () => {
    setFilters((current) => ({ ...current, search: '', gender: '', area: '', maxPrice: '', vacancy: '' }));
    router.push('/browse-hostels');
  };

  const hasFilters = search || gender || area || maxPrice || vacancy;

  return (
    <aside className="rounded-lg border border-slate-200 bg-white p-4">
      <h2 className="mb-4 text-sm font-semibold text-slate-900">Refine your search</h2>
      <div className="space-y-4">
        <div>
          <label htmlFor="hostel-search" className="mb-1.5 block text-xs font-medium text-slate-700">Search</label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
            <input
              id="hostel-search"
              type="search"
              placeholder="Hostel or area"
              className="w-full rounded-md border border-slate-200 py-2 pl-9 pr-3 text-xs focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
              value={search}
              onChange={e => setFilters(current => ({ ...current, search: e.target.value }))}
              onKeyDown={e => e.key === 'Enter' && applyFilters()}
            />
          </div>
        </div>
        <div>
          <label htmlFor="hostel-area" className="mb-1.5 block text-xs font-medium text-slate-700">Area</label>
          <select
            id="hostel-area"
            className="w-full rounded-md border border-slate-200 bg-white p-2 text-xs"
            value={area}
            onChange={(event) => setFilters((current) => ({ ...current, area: event.target.value }))}
          >
            <option value="">All areas</option>
            {HOSTEL_SEARCH_AREAS.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="hostel-gender" className="mb-1.5 block text-xs font-medium text-slate-700">Gender</label>
          <select
            id="hostel-gender"
            className="w-full rounded-md border border-slate-200 bg-white p-2 text-xs"
            value={gender}
            onChange={e => setFilters(current => ({ ...current, gender: e.target.value }))}
          >
            <option value="">All hostels</option>
            <option value="male">Male only</option>
            <option value="female">Female only</option>
            <option value="mixed">Mixed</option>
          </select>
        </div>
        <div>
          <label htmlFor="hostel-price" className="mb-1.5 block text-xs font-medium text-slate-700">Max price (KES)</label>
          <input
            id="hostel-price"
            type="number"
            min="0"
            placeholder="Any price"
            className="w-full rounded-md border border-slate-200 p-2 text-xs"
            value={maxPrice}
            onChange={e => setFilters(current => ({ ...current, maxPrice: e.target.value }))}
          />
        </div>
        <div>
          <label htmlFor="hostel-vacancy" className="mb-1.5 block text-xs font-medium text-slate-700">Availability</label>
          <select
            id="hostel-vacancy"
            className="w-full rounded-md border border-slate-200 bg-white p-2 text-xs"
            value={vacancy}
            onChange={e => setFilters(current => ({ ...current, vacancy: e.target.value }))}
          >
            <option value="">All rooms</option>
            <option value="available">Vacancies available</option>
          </select>
        </div>
        <button
          type="button"
          onClick={applyFilters}
          className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-blue-600 px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-blue-700"
        >
          <Search size={14} /> Apply filters
        </button>
        {hasFilters && (
          <button type="button" onClick={clearFilters} className="flex items-center gap-1 text-xs text-slate-500 hover:text-blue-600">
            <X size={13} /> Clear filters
          </button>
        )}
      </div>
    </aside>
  );
}