'use client';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';

export default function ReportActions({ reportId, status, userId }: { reportId: string; status: string; userId: string }) {
  const router = useRouter();
  const supabase = createClient();

  const updateStatus = async (newStatus: string) => {
    await supabase.from('reports').update({
      status: newStatus,
      resolved_by: newStatus === 'resolved' ? userId : null,
      resolved_at: newStatus === 'resolved' ? new Date().toISOString() : null,
    }).eq('id', reportId);
    router.refresh();
  };

  if (status === 'resolved') return <p className="text-xs text-green-600 font-semibold">✓ Resolved</p>;

  return (
    <div className="flex gap-2 pt-3 border-t">
      {status === 'open' && (
        <button onClick={() => updateStatus('in_progress')} className="text-xs px-3 py-1.5 bg-yellow-500 text-white rounded hover:bg-yellow-600">
          Mark In Progress
        </button>
      )}
      <button onClick={() => updateStatus('resolved')} className="text-xs px-3 py-1.5 bg-green-600 text-white rounded hover:bg-green-700">
        Mark Resolved
      </button>
    </div>
  );
}