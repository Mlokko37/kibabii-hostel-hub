'use client';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import { Trash2, Power } from '@/components/MaterialIcons';

export default function AlertActions({
  alertId,
  isActive,
  isExpired,
}: {
  alertId: string;
  isActive: boolean;
  isExpired: boolean;
}) {
  const router = useRouter();
  const supabase = createClient();

  const toggle = async () => {
    await supabase.from('alerts').update({ is_active: !isActive }).eq('id', alertId);
    router.refresh();
  };

  const del = async () => {
    if (!confirm('Delete this alert?')) return;
    await supabase.from('alerts').delete().eq('id', alertId);
    router.refresh();
  };

  return (
    <div className="flex gap-2 mt-3 pt-3 border-t">
      {isActive ? (
        <button onClick={toggle} className="text-xs flex items-center gap-1 px-3 py-1.5 bg-gray-100 hover:bg-gray-200 rounded">
          <Power size={12} /> Deactivate
        </button>
      ) : (
        <button
          onClick={toggle}
          disabled={isExpired}
          className="text-xs flex items-center gap-1 px-3 py-1.5 bg-gray-100 hover:bg-gray-200 rounded disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Power size={12} /> {isExpired ? 'Expired' : 'Activate'}
        </button>
      )}
      <button onClick={del} className="text-xs flex items-center gap-1 px-3 py-1.5 bg-red-100 text-red-700 hover:bg-red-200 rounded">
        <Trash2 size={12} /> Delete
      </button>
    </div>
  );
}