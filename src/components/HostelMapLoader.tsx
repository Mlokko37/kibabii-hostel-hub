'use client';

import dynamic from 'next/dynamic';
import type { Hostel } from '@/types';

const HostelMap = dynamic(() => import('./HostelMap'), {
  ssr: false,
  loading: () => <div className="h-[420px] animate-pulse rounded-lg bg-slate-100" />,
});

export default function HostelMapLoader({ hostels }: { hostels: Hostel[] }) {
  return <HostelMap hostels={hostels} />;
}
