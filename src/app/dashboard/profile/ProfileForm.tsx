'use client';

import { useState } from 'react';
import Image from 'next/image';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import { Profile } from '@/types';
import { removeUserDocuments, uploadUserDocument } from '@/lib/supabase/storage';
import { isValidStudentRegistrationNumber } from '@/lib/student-registration';
import type { CaretakerType, TenantType } from '@/types';

type ProfileDetails = Profile & {
  gender: string | null;
  course: string | null;
  age: number | null;
  student_id_number: string | null;
  profile_image_path: string | null;
  student_id_card_path: string | null;
  student_id_card_back_path: string | null;
  national_id_path: string | null;
  national_id_back_path: string | null;
};

export default function ProfileForm({
  profile,
  email,
  profileImageUrl,
  userMetadata,
}: {
  profile: ProfileDetails;
  email: string;
  profileImageUrl: string | null;
  userMetadata: Record<string, unknown>;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [profileImage, setProfileImage] = useState<File | null>(null);
  const [studentIdCardFront, setStudentIdCardFront] = useState<File | null>(null);
  const [studentIdCardBack, setStudentIdCardBack] = useState<File | null>(null);
  const [nationalIdFront, setNationalIdFront] = useState<File | null>(null);
  const [nationalIdBack, setNationalIdBack] = useState<File | null>(null);
  const [caretakerType, setCaretakerType] = useState<CaretakerType | ''>(
    profile.caretaker_type ||
      (userMetadata.caretaker_type === 'caretaker' || userMetadata.caretaker_type === 'landlord'
        ? userMetadata.caretaker_type
        : ''),
  );
  const [tenantType, setTenantType] = useState<TenantType | ''>(
    profile.tenant_type ||
      (userMetadata.tenant_type === 'lecturer' || userMetadata.tenant_type === 'other'
        ? userMetadata.tenant_type
        : ''),
  );
  const [form, setForm] = useState({
    full_name: profile.full_name,
    phone: profile.phone || '',
    gender: profile.gender || String(userMetadata.gender || ''),
    course: profile.course || String(userMetadata.course || ''),
    age: String(profile.age ?? userMetadata.age ?? ''),
    student_id_number: profile.student_id_number || String(userMetadata.student_id_number || ''),
  });
  const router = useRouter();
  const supabase = createClient();
  const isStudent = profile.role === 'student';
  const nationalIdRequired = !isStudent || Boolean(
    profile.national_id_path ||
    profile.national_id_back_path ||
    nationalIdFront ||
    nationalIdBack
  );
  const fieldClass = 'w-full rounded-md border border-slate-200 px-3 py-2 text-sm text-slate-900';

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const normalizedName = form.full_name.trim().replace(/\s+/g, ' ');
    const formattedStudentIdNumber = form.student_id_number.trim().toUpperCase();
    if (
      normalizedName.split(' ').length < 3 ||
      !form.phone.trim() ||
      (isStudent && (
        !form.gender ||
        !form.course.trim() ||
        !isValidStudentRegistrationNumber(formattedStudentIdNumber) ||
        !Number.isInteger(Number(form.age)) ||
        Number(form.age) < 1 ||
        Number(form.age) > 120
      )) ||
      (profile.role === 'caretaker' && !caretakerType) ||
      (profile.role === 'tenant' && !tenantType)
    ) {
      setError('Provide your first name, middle name, surname, phone number, account type, and valid profile details. Student registration numbers must use 1–5 capital letters / 4–5 registration digits / a 2- or 4-digit year, such as BIT/0045/21.');
      return;
    }
    if (
      isStudent &&
      ((!profile.student_id_card_path && !studentIdCardFront) ||
        (!profile.student_id_card_back_path && !studentIdCardBack))
    ) {
      setError('Upload both the front and back of your student ID card.');
      return;
    }
    if (
      nationalIdRequired &&
      ((!profile.national_id_path && !nationalIdFront) ||
        (!profile.national_id_back_path && !nationalIdBack))
    ) {
      setError('Upload both the front and back of your national ID.');
      return;
    }
    setLoading(true);
    setError(null);
    setNotice(null);

    const uploadedPaths: string[] = [];
    let profileSaved = false;
    try {
      const profileImagePath = profileImage
        ? await uploadUserDocument(profileImage, profile.id, 'profile-image')
        : profile.profile_image_path;
      if (profileImage && profileImagePath) uploadedPaths.push(profileImagePath);

      const studentIdCardPath = studentIdCardFront
        ? await uploadUserDocument(studentIdCardFront, profile.id, 'student-id')
        : profile.student_id_card_path;
      if (studentIdCardFront && studentIdCardPath) uploadedPaths.push(studentIdCardPath);

      const studentIdCardBackPath = studentIdCardBack
        ? await uploadUserDocument(studentIdCardBack, profile.id, 'student-id-back')
        : profile.student_id_card_back_path;
      if (studentIdCardBack && studentIdCardBackPath) uploadedPaths.push(studentIdCardBackPath);

      const nationalIdPath = nationalIdFront
        ? await uploadUserDocument(nationalIdFront, profile.id, 'national-id')
        : profile.national_id_path;
      if (nationalIdFront && nationalIdPath) uploadedPaths.push(nationalIdPath);

      const nationalIdBackPath = nationalIdBack
        ? await uploadUserDocument(nationalIdBack, profile.id, 'national-id-back')
        : profile.national_id_back_path;
      if (nationalIdBack && nationalIdBackPath) uploadedPaths.push(nationalIdBackPath);

      const { error: updateError } = await supabase.from('users').update({
        caretaker_type: profile.role === 'caretaker' ? caretakerType : null,
        tenant_type: profile.role === 'tenant' ? tenantType : null,
        full_name: normalizedName,
        phone: form.phone.trim(),
        gender: isStudent ? form.gender : null,
        course: isStudent ? form.course.trim() : null,
        age: isStudent ? Number(form.age) : null,
        student_id_number: isStudent ? formattedStudentIdNumber : null,
        profile_image_path: profileImagePath,
        student_id_card_path: studentIdCardPath,
        student_id_card_back_path: studentIdCardBackPath,
        national_id_path: nationalIdPath,
        national_id_back_path: nationalIdBackPath,
      }).eq('id', profile.id);

      if (updateError?.code === '23505') {
        throw new Error('That full name, phone number, or student registration number is already associated with another account.');
      }
      if (updateError) throw new Error(`Unable to update profile: ${updateError.message}`);
      profileSaved = true;

      const replacedPaths = [
        profileImage && profile.profile_image_path,
        studentIdCardFront && profile.student_id_card_path,
        studentIdCardBack && profile.student_id_card_back_path,
        nationalIdFront && profile.national_id_path,
        nationalIdBack && profile.national_id_back_path,
      ].filter((path): path is string => Boolean(path));

      try {
        await removeUserDocuments(replacedPaths);
      } catch (cleanupError) {
        setNotice(`Profile updated, but an older document could not be removed: ${cleanupError instanceof Error ? cleanupError.message : 'unknown storage error'}`);
      }

      if (!replacedPaths.length) {
        setNotice('Profile updated.');
      }
      router.refresh();
    } catch (submitError) {
      let message = submitError instanceof Error ? submitError.message : 'Unable to update your profile.';
      if (!profileSaved) {
        try {
          await removeUserDocuments(uploadedPaths);
        } catch (cleanupError) {
          message += ` Newly uploaded files could not be removed: ${cleanupError instanceof Error ? cleanupError.message : 'unknown storage error'}`;
        }
      }
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5 rounded-xl border bg-white p-6 shadow-sm">
      {error && <div role="alert" className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      {notice && <div role="status" className="rounded-md border border-blue-200 bg-blue-50 p-3 text-sm text-blue-800">{notice}</div>}
      <div className="flex items-center gap-4">
        {profileImageUrl ? (
          <Image src={profileImageUrl} alt="Your profile" width={64} height={64} unoptimized className="h-16 w-16 rounded-full object-cover" />
        ) : (
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-500">
            No photo
          </div>
        )}
        <label className="flex-1 text-sm font-medium text-slate-700">
          Profile image (optional)
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(event) => setProfileImage(event.target.files?.[0] || null)}
            className="mt-1 block w-full text-xs"
          />
          <span className="mt-1 block text-xs font-normal text-slate-500">JPEG, PNG, or WebP; maximum 5 MB.</span>
        </label>
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium text-gray-700">Email (read-only)</label>
        <input disabled value={email} className={`${fieldClass} bg-gray-100 text-gray-500`} />
      </div>
      <div>
        <label htmlFor="profile-name" className="mb-1 block text-sm font-medium text-gray-700">Full name (first, middle, surname)</label>
        <input id="profile-name" required value={form.full_name} onChange={(event) => setForm({ ...form, full_name: event.target.value })} className={fieldClass} />
      </div>
      <div>
        <label htmlFor="profile-phone" className="mb-1 block text-sm font-medium text-gray-700">Phone</label>
        <input id="profile-phone" required value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} className={fieldClass} />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium text-gray-700">Role (read-only)</label>
        <input disabled value={profile.role === 'caretaker' ? 'CARETAKER / LANDLORD' : profile.role === 'tenant' ? 'LECTURER / OTHER RENTER' : profile.role.toUpperCase()} className={`${fieldClass} bg-gray-100 font-bold text-gray-500`} />
      </div>

      {profile.role === 'caretaker' && (
        <fieldset className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-4">
          <legend className="px-1 text-sm font-semibold text-slate-700">Account type</legend>
          <div className="grid grid-cols-2 gap-2">
            {([
              ['caretaker', 'Caretaker'],
              ['landlord', 'Landlord'],
            ] as const).map(([value, label]) => (
              <label key={value} className={`cursor-pointer rounded-md border px-3 py-2 text-center text-sm font-semibold ${caretakerType === value ? 'border-emerald-500 bg-white text-emerald-800' : 'border-slate-200 bg-white text-slate-600'}`}>
                <input type="radio" name="profile-caretaker-type" required className="sr-only" checked={caretakerType === value} onChange={() => setCaretakerType(value)} />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {profile.role === 'tenant' && (
        <fieldset className="rounded-lg border border-blue-200 bg-blue-50/50 p-4">
          <legend className="px-1 text-sm font-semibold text-slate-700">Account type</legend>
          <div className="grid grid-cols-2 gap-2">
            {([
              ['lecturer', 'Lecturer'],
              ['other', 'Other renter'],
            ] as const).map(([value, label]) => (
              <label key={value} className={`cursor-pointer rounded-md border px-3 py-2 text-center text-sm font-semibold ${tenantType === value ? 'border-blue-500 bg-white text-blue-800' : 'border-slate-200 bg-white text-slate-600'}`}>
                <input type="radio" name="profile-tenant-type" required className="sr-only" checked={tenantType === value} onChange={() => setTenantType(value)} />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {isStudent ? (
        <section className="space-y-3 rounded-lg border border-blue-100 bg-blue-50/50 p-4">
          <h2 className="text-sm font-bold text-slate-800">Student details and verification</h2>
          <label className="block text-sm font-medium text-slate-700">
            Gender
            <select required value={form.gender} onChange={(event) => setForm({ ...form, gender: event.target.value })} className={`${fieldClass} mt-1 bg-white`}>
              <option value="">Select gender</option>
              <option value="female">Female</option>
              <option value="male">Male</option>
              <option value="other">Other</option>
              <option value="prefer_not_to_say">Prefer not to say</option>
            </select>
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Course
            <input required maxLength={120} value={form.course} onChange={(event) => setForm({ ...form, course: event.target.value })} className={`${fieldClass} mt-1`} />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Age
            <input required type="number" min={1} max={120} value={form.age} onChange={(event) => setForm({ ...form, age: event.target.value })} className={`${fieldClass} mt-1`} />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Student ID number
            <input required maxLength={16} autoComplete="off" placeholder="BIT/0045/21" pattern="[A-Z]{1,5}/[0-9]{4,5}/([0-9]{2}|[0-9]{4})" value={form.student_id_number} onChange={(event) => setForm({ ...form, student_id_number: event.target.value.toUpperCase() })} className={`${fieldClass} mt-1`} />
            <span className="mt-1 block text-xs text-slate-500">Format: 1–5 capital letters / 4–5 digits / 2- or 4-digit year.</span>
          </label>
          <div className="space-y-2">
            <p className="block text-sm font-medium text-slate-700">
              Student ID card <span className="text-rose-700">front and back required</span>
            </p>
            <label htmlFor="student-id-card-front" className="block text-xs font-medium text-slate-600">Front</label>
            <input
              id="student-id-card-front"
              type="file"
              required={!profile.student_id_card_path}
              accept="image/jpeg,image/png,image/webp,application/pdf"
              onChange={(event) => setStudentIdCardFront(event.target.files?.[0] || null)}
              className="mt-1 block w-full text-xs"
            />
            <span className="block text-xs font-normal text-slate-500">
              {profile.student_id_card_path ? 'Front already on file; select a new file to replace it.' : 'Required. JPEG, PNG, WebP, or PDF; up to 10 MB.'}
            </span>
            <label htmlFor="student-id-card-back" className="block text-xs font-medium text-slate-600">Back</label>
            <input
              id="student-id-card-back"
              type="file"
              required={!profile.student_id_card_back_path}
              accept="image/jpeg,image/png,image/webp,application/pdf"
              onChange={(event) => setStudentIdCardBack(event.target.files?.[0] || null)}
              className="mt-1 block w-full text-xs"
            />
            <span className="block text-xs font-normal text-slate-500">
              {profile.student_id_card_back_path ? 'Back already on file; select a new file to replace it.' : 'Required. JPEG, PNG, WebP, or PDF; up to 10 MB.'}
            </span>
          </div>
          <div className="space-y-2">
            <p className="block text-sm font-medium text-slate-700">
              National ID document {isStudent ? '(optional; upload both sides)' : <span className="text-rose-700">front and back required</span>}
            </p>
            <label htmlFor="national-id-front" className="block text-xs font-medium text-slate-600">Front</label>
            <input
              id="national-id-front"
              type="file"
              required={nationalIdRequired && !profile.national_id_path}
              accept="image/jpeg,image/png,image/webp,application/pdf"
              onChange={(event) => setNationalIdFront(event.target.files?.[0] || null)}
              className="mt-1 block w-full text-xs"
            />
            <span className="block text-xs font-normal text-slate-500">
              {profile.national_id_path ? 'Front already on file; select a new file to replace it.' : 'JPEG, PNG, WebP, or PDF; up to 10 MB.'}
            </span>
            <label htmlFor="national-id-back" className="block text-xs font-medium text-slate-600">Back</label>
            <input
              id="national-id-back"
              type="file"
              required={nationalIdRequired && !profile.national_id_back_path}
              accept="image/jpeg,image/png,image/webp,application/pdf"
              onChange={(event) => setNationalIdBack(event.target.files?.[0] || null)}
              className="mt-1 block w-full text-xs"
            />
            <span className="block text-xs font-normal text-slate-500">
              {profile.national_id_back_path ? 'Back already on file; select a new file to replace it.' : 'JPEG, PNG, WebP, or PDF; up to 10 MB.'}
            </span>
          </div>
        </section>
      ) : (
        <section className="rounded-lg border border-amber-200 bg-amber-50 p-4">
          <div className="space-y-2">
            <p className="block text-sm font-medium text-slate-700">
              National ID document <span className="text-rose-700">front and back required</span>
            </p>
            <label htmlFor="national-id-front" className="block text-xs font-medium text-slate-600">Front</label>
            <input
              id="national-id-front"
              type="file"
              required={nationalIdRequired && !profile.national_id_path}
              accept="image/jpeg,image/png,image/webp,application/pdf"
              onChange={(event) => setNationalIdFront(event.target.files?.[0] || null)}
              className="mt-1 block w-full text-xs"
            />
            <span className="block text-xs font-normal text-slate-600">
              {profile.national_id_path ? 'Front already on file; select a new file to replace it.' : 'Required. JPEG, PNG, WebP, or PDF; up to 10 MB.'}
            </span>
            <label htmlFor="national-id-back" className="block text-xs font-medium text-slate-600">Back</label>
            <input
              id="national-id-back"
              type="file"
              required={nationalIdRequired && !profile.national_id_back_path}
              accept="image/jpeg,image/png,image/webp,application/pdf"
              onChange={(event) => setNationalIdBack(event.target.files?.[0] || null)}
              className="mt-1 block w-full text-xs"
            />
            <span className="block text-xs font-normal text-slate-600">
              {profile.national_id_back_path ? 'Back already on file; select a new file to replace it.' : 'Required. JPEG, PNG, WebP, or PDF; up to 10 MB.'}
            </span>
          </div>
        </section>
      )}

      <p className="text-xs leading-5 text-slate-500">
        Identity documents are private and available to administrators for review. Uploading a document does not itself confirm authenticity.
      </p>
      <button disabled={loading} className="w-full rounded bg-blue-600 py-2 font-bold text-white hover:bg-blue-700 disabled:opacity-50">
        {loading ? 'Saving...' : 'Save Changes'}
      </button>
    </form>
  );
}
