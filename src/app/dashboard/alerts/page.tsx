import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import AddAlertForm from './AddAlertForm';
import AlertActions from './AlertActions';
import EmptyState from '@/components/EmptyState';
import { ShieldAlert } from '@/components/MaterialIcons';

export default async function AlertsDashboard() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile } = await supabase.from('users').select('role').eq('id', user.id).single();
  if (profile?.role !== 'security' && profile?.role !== 'admin') redirect('/dashboard');

  const [{ data: alerts, error: alertsError }, { data: hostels, error: hostelsError }] = await Promise.all([
    supabase.from('alerts').select('*').order('published_at', { ascending: false }),
    supabase.from('hostels').select('id, name, address').eq('status', 'approved').eq('is_listed', true).order('name'),
  ]);
  if (alertsError) throw new Error(`Unable to load alerts: ${alertsError.message}`);
  if (hostelsError) throw new Error(`Unable to load approved hostels for alerts: ${hostelsError.message}`);
  const now = new Date().toISOString();

  return (
    <div className="max-w-6xl mx-auto p-6 py-10">
      <h1 className="text-3xl font-bold mb-8">Security Alerts</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="md:col-span-2 space-y-4">
          {alerts && alerts.length > 0 ? alerts.map(alert => (
            <div key={alert.id} className={`bg-white p-4 rounded-lg border-l-4 ${alert.severity === 'critical' ? 'border-red-600' : alert.severity === 'high' ? 'border-orange-500' : 'border-yellow-500'}`}>
              <div className="flex justify-between items-start mb-2">
                <div>
                  <h3 className="font-bold text-lg">{alert.title}</h3>
                  <p className="text-xs text-gray-500">
                    Published {new Date(alert.published_at).toLocaleString()}
                    {alert.expires_at && ` · Expires ${new Date(alert.expires_at).toLocaleString()}`}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-xs font-bold px-2 py-1 rounded uppercase ${
                    alert.expires_at && Date.parse(alert.expires_at) <= Date.parse(now)
                      ? 'bg-amber-100 text-amber-800'
                      : alert.is_active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'
                  }`}>
                    {alert.expires_at && Date.parse(alert.expires_at) <= Date.parse(now)
                      ? 'Expired'
                      : alert.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>
              </div>
              <p className="text-gray-700 text-sm">{alert.content}</p>
              <AlertActions
                alertId={alert.id}
                isActive={alert.is_active}
                isExpired={Boolean(
                  alert.expires_at && Date.parse(alert.expires_at) <= Date.parse(now),
                )}
              />
            </div>
          )) : <EmptyState icon={ShieldAlert} title="No alerts" description="Publish your first security alert to notify students." />}
        </div>
        <div><AddAlertForm hostels={hostels ?? []} /></div>
      </div>
    </div>
  );
}