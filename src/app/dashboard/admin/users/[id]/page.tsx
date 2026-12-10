import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { notFound, redirect } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, UserRound } from '@/components/MaterialIcons';
import type { UserRole } from '@/types';
import { getAccountTypeLabel } from '@/lib/account-type';

type UserProfileDetails = {
  id: string;
  full_name: string;
  phone: string | null;
  role: UserRole;
  caretaker_type: 'caretaker' | 'landlord' | null;
  tenant_type: 'lecturer' | 'other' | null;
  account_status: string;
  created_at: string;
  profile_image_path: string | null;
  student_id_number: string | null;
  gender: string | null;
  course: string | null;
  age: number | null;
  student_id_card_path: string | null;
  student_id_card_back_path: string | null;
  national_id_path: string | null;
  national_id_back_path: string | null;
};

async function signedDocumentUrl(adminClient: ReturnType<typeof createAdminClient>, path: string | null) {
  if (!path) return null;
  const { data, error } = await adminClient.storage
    .from('user-verification-documents')
    .createSignedUrl(path, 60);
  if (error) throw new Error(`Unable to create a private document link: ${error.message}`);
  return data.signedUrl;
}

export default async function AdminUserProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: adminProfile, error: adminProfileError } = await supabase
    .from('users')
    .select('role, account_status')
    .eq('id', user.id)
    .single();
  if (adminProfileError) throw new Error(`Unable to verify administrator access: ${adminProfileError.message}`);
  if (adminProfile.role !== 'admin' || adminProfile.account_status !== 'active') redirect('/dashboard');

  const adminClient = createAdminClient();
  const { data: profile, error: profileError } = await adminClient
    .from('users')
    .select('id, full_name, phone, role, caretaker_type, tenant_type, account_status, created_at, profile_image_path, student_id_number, gender, course, age, student_id_card_path, student_id_card_back_path, national_id_path, national_id_back_path')
    .eq('id', id)
    .maybeSingle();
  if (profileError) throw new Error(`Unable to load user profile: ${profileError.message}`);
  if (!profile || profile.account_status === 'deleted') notFound();

  const details = profile as UserProfileDetails;
  const [
    { data: authData, error: authError },
    profileImageUrl,
    studentIdFrontUrl,
    studentIdBackUrl,
    nationalIdFrontUrl,
    nationalIdBackUrl,
  ] = await Promise.all([
    adminClient.auth.admin.getUserById(id),
    signedDocumentUrl(adminClient, details.profile_image_path),
    signedDocumentUrl(adminClient, details.student_id_card_path),
    signedDocumentUrl(adminClient, details.student_id_card_back_path),
    signedDocumentUrl(adminClient, details.national_id_path),
    signedDocumentUrl(adminClient, details.national_id_back_path),
  ]);
  if (authError) throw new Error(`Unable to load user email: ${authError.message}`);

  const detailRows = [
    ['Email', authData.user.email || 'Not available'],
    ['Phone', details.phone || 'Not provided'],
    ['Role', details.role],
    ...(details.role === 'caretaker' || details.role === 'tenant'
      ? [['Account type', getAccountTypeLabel(details.role, details.caretaker_type, details.tenant_type)]]
      : []),
    ['Account status', details.account_status],
    ['Joined', new Date(details.created_at).toLocaleDateString()],
    ...(details.role === 'student' ? [
      ['Student ID number', details.student_id_number || 'Not provided'],
      ['Gender', details.gender?.replaceAll('_', ' ') || 'Not provided'],
      ['Course', details.course || 'Not provided'],
      ['Age', details.age?.toString() || 'Not provided'],
    ] : []),
  ];

  return (
    <div className="mx-auto max-w-4xl px-5 py-8 sm:px-8 sm:py-10">
      <Link href="/dashboard/admin/users" className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-blue-700 hover:underline">
        <ArrowLeft size={15} /> Back to Manage Users
      </Link>
      <header className="mb-6 flex items-center gap-4 rounded-xl border bg-white p-5">
        {profileImageUrl ? (
          <Image src={profileImageUrl} alt={`${details.full_name} profile`} width={80} height={80} unoptimized className="h-20 w-20 rounded-full object-cover" />
        ) : (
          <span className="flex h-20 w-20 items-center justify-center rounded-full bg-slate-100 text-slate-500">
            <UserRound size={32} />
          </span>
        )}
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{details.full_name}</h1>
          <p className="mt-1 text-sm text-slate-600">{getAccountTypeLabel(details.role, details.caretaker_type, details.tenant_type)} · {details.account_status}</p>
        </div>
      </header>

      <section className="rounded-xl border bg-white p-5">
        <h2 className="text-lg font-bold text-slate-900">Profile details</h2>
        <dl className="mt-4 divide-y divide-slate-100">
          {detailRows.map(([label, value]) => (
            <div key={label} className="grid gap-1 py-3 sm:grid-cols-[180px_1fr]">
              <dt className="text-sm text-slate-500">{label}</dt>
              <dd className="break-words text-sm font-medium capitalize text-slate-900">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mt-5 rounded-xl border bg-white p-5">
        <h2 className="text-lg font-bold text-slate-900">Private verification documents</h2>
        <p className="mt-1 text-xs leading-5 text-slate-500">Links expire after one minute. Documents are available only to administrators and the account owner.</p>
        <div className="mt-4 flex flex-wrap gap-3">
          {studentIdFrontUrl && <a href={studentIdFrontUrl} target="_blank" rel="noreferrer" className="rounded-md bg-blue-50 px-3 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-100">View student ID front</a>}
          {studentIdBackUrl && <a href={studentIdBackUrl} target="_blank" rel="noreferrer" className="rounded-md bg-blue-50 px-3 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-100">View student ID back</a>}
          {nationalIdFrontUrl && <a href={nationalIdFrontUrl} target="_blank" rel="noreferrer" className="rounded-md bg-blue-50 px-3 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-100">View national ID front</a>}
          {nationalIdBackUrl && <a href={nationalIdBackUrl} target="_blank" rel="noreferrer" className="rounded-md bg-blue-50 px-3 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-100">View national ID back</a>}
          {!studentIdFrontUrl && !studentIdBackUrl && !nationalIdFrontUrl && !nationalIdBackUrl && <p className="text-sm text-slate-500">No identity documents uploaded.</p>}
        </div>
      </section>
    </div>
  );
}
