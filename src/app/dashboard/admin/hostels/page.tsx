import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import HostelApprovalActions from './HostelApprovalActions';
import { Building2 } from '@/components/MaterialIcons';
import EmptyState from '@/components/EmptyState';
import { formatCurrency } from '@/lib/utils';

export default async function ApproveHostelsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  const { data: profile } = await supabase.from('users').select('role').eq('id', user.id).single();
  if (profile?.role !== 'admin') redirect('/dashboard');

  const { data: hostels } = await supabase
    .from('hostels').select('*').eq('status', 'pending').order('created_at', { ascending: true });

  return (
    <div className="max-w-6xl mx-auto p-6 py-10">
      <h1 className="text-3xl font-bold mb-2">Pending Hostels</h1>
      <p className="text-gray-500 mb-8">Review and approve hostels submitted by caretakers.</p>
      
      {hostels && hostels.length > 0 ? (
        <div className="space-y-4">
          {hostels.map(h => (
            <div key={h.id} className="bg-white p-5 rounded-xl border shadow-sm">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-bold text-lg">{h.name}</h3>
                  <p className="text-sm text-gray-500">{h.address}</p>
                  <p className="text-sm text-gray-500 mt-1">{formatCurrency(h.price_min)} - {formatCurrency(h.price_max)} / {h.price_period}</p>
                  <p className="text-sm text-gray-500">Caretaker: {h.caretaker_name} ({h.caretaker_phone})</p>
                </div>
                <span className="bg-yellow-100 text-yellow-800 text-xs font-bold px-2 py-1 rounded">PENDING</span>
              </div>
              <HostelApprovalActions hostelId={h.id} />
            </div>
          ))}
        </div>
      ) : <EmptyState icon={Building2} title="No pending hostels" description="All listings have been reviewed." />}
    </div>
  );
}