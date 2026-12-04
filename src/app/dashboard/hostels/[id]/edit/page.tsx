import { createClient } from '@/lib/supabase/server';
import { redirect, notFound } from 'next/navigation';
import EditHostelForm from './EditHostelForm';

export default async function EditHostelPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: hostel } = await supabase.from('hostels').select('*').eq('id', id).single();
  if (!hostel || hostel.owner_id !== user.id) notFound();

  return (
    <div className="max-w-2xl mx-auto p-6 py-10">
      <h1 className="text-3xl font-bold mb-6">Edit: {hostel.name}</h1>
      <EditHostelForm hostel={hostel} />
    </div>
  );
}