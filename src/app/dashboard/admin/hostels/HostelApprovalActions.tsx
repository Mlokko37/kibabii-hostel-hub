'use client';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import { Check, X } from '@/components/MaterialIcons';

export default function HostelApprovalActions({ hostelId }: { hostelId: string }) {
  const router = useRouter();
  const supabase = createClient();

  const update = async (status: 'approved' | 'rejected') => {
    await supabase.from('hostels').update({ status }).eq('id', hostelId);
    router.refresh();
  };

  return (
    <div className="flex gap-2 mt-4 pt-4 border-t">
      <button onClick={() => update('approved')} className="flex items-center gap-1 bg-green-600 hover:bg-green-700 text-white text-sm px-4 py-2 rounded">
        <Check size={16} /> Approve
      </button>
      <button onClick={() => update('rejected')} className="flex items-center gap-1 bg-red-600 hover:bg-red-700 text-white text-sm px-4 py-2 rounded">
        <X size={16} /> Reject
      </button>
    </div>
  );
}