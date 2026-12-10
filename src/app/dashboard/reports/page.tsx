import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import ReportActions from './ReportActions';
import EmptyState from '@/components/EmptyState';
import { FileText, MapPin } from '@/components/MaterialIcons';
import type { Report } from '@/types';

type ReportWithRelations = Report & {
  hostels: { name: string } | null;
  users: { full_name: string | null } | null;
};

export default async function ReportsDashboard() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  const { data: profile } = await supabase.from('users').select('role').eq('id', user.id).single();
  if (profile?.role !== 'security' && profile?.role !== 'admin') redirect('/dashboard');

  const { data: reports } = await supabase
    .from('reports')
    .select('*, hostels(name), users:reporter_id(full_name)')
    .order('created_at', { ascending: false });

  return (
    <div className="max-w-6xl mx-auto p-6 py-10">
      <h1 className="text-3xl font-bold mb-2">Student Reports</h1>
      <p className="text-gray-500 mb-8">Review and resolve hazards reported by students.</p>

      {reports && reports.length > 0 ? (
        <div className="space-y-3">
          {reports.map((r: ReportWithRelations) => (
            <div key={r.id} className="bg-white p-5 rounded-xl border shadow-sm">
              <div className="flex justify-between items-start mb-3">
                <div>
                  <span className="text-xs font-bold uppercase bg-gray-100 px-2 py-1 rounded">{r.type.replace('_', ' ')}</span>
                  <p className="text-[10px] text-gray-500 mt-2 break-all">Reference: HH-{r.id.replaceAll('-', '').toUpperCase()}</p>
                  <p className="text-xs text-gray-500 mt-2">By {r.users?.full_name || 'Unknown'}</p>
                  {r.hostels?.name && <p className="text-xs text-gray-500 flex items-center"><MapPin size={12} className="mr-1" /> {r.hostels.name}</p>}
                </div>
                <span className={`text-xs font-bold px-2 py-1 rounded ${
                  r.status === 'resolved' ? 'bg-green-100 text-green-800' : 
                  r.status === 'in_progress' ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800'
                }`}>
                  {r.status.replace('_', ' ').toUpperCase()}
                </span>
              </div>
              <p className="text-gray-700 text-sm mb-3">{r.description}</p>
              {r.photo_url && (
                <a href={r.photo_url} target="_blank" rel="noreferrer" className="mb-3 inline-block">
                  <img src={r.photo_url} alt="Photo attached to this report" className="max-h-64 max-w-full rounded-lg object-cover" />
                  <span className="mt-1 block text-xs text-blue-700">View attached photo</span>
                </a>
              )}
              <ReportActions reportId={r.id} status={r.status} userId={user.id} />
            </div>
          ))}
        </div>
      ) : <EmptyState icon={FileText} title="No reports yet" description="Students haven't submitted any reports." />}
    </div>
  );
}