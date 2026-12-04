'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';

export default function SystemTelemetry() {
  const pathname = usePathname();

  useEffect(() => {
    let active = true;
    const recordPageLoad = async () => {
      const { data, error } = await createClient().auth.getUser();
      if (!active || error || !data.user) return;

      try {
        await fetch('/api/telemetry', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'page_load', route: pathname }),
          keepalive: true,
        });
      } catch (requestError) {
        console.error('Unable to record page-load telemetry:', requestError);
      }
    };

    void recordPageLoad();
    return () => {
      active = false;
    };
  }, [pathname]);

  return null;
}
