'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { CheckCircle2, ShieldCheck } from '@/components/MaterialIcons'
import { removeUserDocuments, uploadUserDocument } from '@/lib/supabase/storage'
import { isValidStudentRegistrationNumber } from '@/lib/student-registration'

const PRIVACY_NOTICE_VERSION = '2026-12-08'

export default function RegisterPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [firstName, setFirstName] = useState('')
  const [middleName, setMiddleName] = useState('')
  const [surname, setSurname] = useState('')
  const [phone, setPhone] = useState('')
  const [role, setRole] = useState('student')
  const [caretakerType, setCaretakerType] = useState<'caretaker' | 'landlord' | ''>('')
  const [tenantType, setTenantType] = useState<'lecturer' | 'other' | ''>('')
  const [gender, setGender] = useState('')
  const [course, setCourse] = useState('')
  const [age, setAge] = useState('')
  const [studentIdNumber, setStudentIdNumber] = useState('')
  const [profileImage, setProfileImage] = useState<File | null>(null)
  const [studentIdCardFront, setStudentIdCardFront] = useState<File | null>(null)
  const [studentIdCardBack, setStudentIdCardBack] = useState<File | null>(null)
  const [nationalIdFront, setNationalIdFront] = useState<File | null>(null)
  const [nationalIdBack, setNationalIdBack] = useState<File | null>(null)
  const [privacyAcknowledged, setPrivacyAcknowledged] = useState(false)
  const [emailAnnouncementsOptIn, setEmailAnnouncementsOptIn] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    const nameParts = [firstName, middleName, surname].map((part) => part.trim().replace(/\s+/g, ' '))
    if (
      nameParts.some((part) => !part) ||
      !phone.trim() ||
      (role === 'student' && !course.trim()) ||
      (role === 'caretaker' && !caretakerType) ||
      (role === 'tenant' && !tenantType)
    ) {
      setError('Complete all required name, phone, account type, and student details before continuing.')
      return
    }
    const formattedStudentIdNumber = studentIdNumber.trim().toUpperCase()
    if (role === 'student' && !isValidStudentRegistrationNumber(formattedStudentIdNumber)) {
      setError('Use the format BIT/0045/21: 1–5 capital letters, 4–5 registration digits, and a 2- or 4-digit year, separated by slashes.')
      return
    }
    if (role === 'student' && (!studentIdCardFront || !studentIdCardBack)) {
      setError('Upload both the front and back of your student ID card.')
      return
    }
    if (
      (role !== 'student' || Boolean(nationalIdFront) || Boolean(nationalIdBack)) &&
      (!nationalIdFront || !nationalIdBack)
    ) {
      setError('Upload both the front and back of your national ID.')
      return
    }
    const fullName = nameParts.join(' ')
    setLoading(true)
    setError(null)
    setNotice(null)

    const { data, error: signUpError } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: {
        data: {
          full_name: fullName,
          phone: phone.trim(),
          role,
          caretaker_type: role === 'caretaker' ? caretakerType : null,
          tenant_type: role === 'tenant' ? tenantType : null,
          gender: role === 'student' ? gender : null,
          course: role === 'student' ? course : null,
          age: role === 'student' ? Number(age) : null,
          student_id_number: role === 'student' ? formattedStudentIdNumber : null,
          privacy_notice_version: PRIVACY_NOTICE_VERSION,
          privacy_notice_acknowledged_at: new Date().toISOString(),
          email_announcements_opt_in: emailAnnouncementsOptIn,
        },
      },
    })

    if (signUpError) {
      const errorMessage = signUpError.message.toLowerCase()
      const duplicateIdentity = errorMessage.includes('duplicate key')
        || errorMessage.includes('unique constraint')
        || errorMessage.includes('already registered')
        || errorMessage.includes('already exists')
      setError(duplicateIdentity
        ? 'One or more details are already registered. Use a unique email, phone number, student registration number, and full name.'
        : signUpError.message)
      setLoading(false)
      return
    }

    if (!data.user) {
      setError('Account setup did not return a user record. Please try again or contact support.')
      setLoading(false)
      return
    }

    if (!data.session) {
      setNotice(
        role === 'caretaker' || role === 'security'
          ? 'Your registration was created. Verify your email; an administrator must approve your account before you can access the system. We will email you when a decision is made.'
          : 'Your account was created. Verify your email, then sign in and complete your required profile details and document uploads.',
      )
      setLoading(false)
      return
    }

    const uploadedPaths: string[] = []
    try {
      const profileImagePath = profileImage
        ? await uploadUserDocument(profileImage, data.user.id, 'profile-image')
        : null
      if (profileImagePath) uploadedPaths.push(profileImagePath)
      const studentIdCardPath = studentIdCardFront
        ? await uploadUserDocument(studentIdCardFront, data.user.id, 'student-id')
        : null
      if (studentIdCardPath) uploadedPaths.push(studentIdCardPath)
      const studentIdCardBackPath = studentIdCardBack
        ? await uploadUserDocument(studentIdCardBack, data.user.id, 'student-id-back')
        : null
      if (studentIdCardBackPath) uploadedPaths.push(studentIdCardBackPath)
      const nationalIdPath = nationalIdFront
        ? await uploadUserDocument(nationalIdFront, data.user.id, 'national-id')
        : null
      if (nationalIdPath) uploadedPaths.push(nationalIdPath)
      const nationalIdBackPath = nationalIdBack
        ? await uploadUserDocument(nationalIdBack, data.user.id, 'national-id-back')
        : null
      if (nationalIdBackPath) uploadedPaths.push(nationalIdBackPath)

      const { error: profileError } = await supabase.from('users').update({
        caretaker_type: role === 'caretaker' ? caretakerType : null,
        tenant_type: role === 'tenant' ? tenantType : null,
        gender: role === 'student' ? gender : null,
        course: role === 'student' ? course : null,
        age: role === 'student' ? Number(age) : null,
        student_id_number: role === 'student' ? formattedStudentIdNumber : null,
        profile_image_path: profileImagePath,
        student_id_card_path: studentIdCardPath,
        student_id_card_back_path: studentIdCardBackPath,
        national_id_path: nationalIdPath,
        national_id_back_path: nationalIdBackPath,
      }).eq('id', data.user.id)

      if (profileError) throw new Error(`Account created, but profile details could not be saved: ${profileError.message}`)
    } catch (uploadError) {
      let message = uploadError instanceof Error ? uploadError.message : 'Account created, but profile documents could not be saved.'
      try {
        await removeUserDocuments(uploadedPaths)
      } catch (cleanupError) {
        message += ` Uploaded files could not be removed: ${cleanupError instanceof Error ? cleanupError.message : 'unknown storage error'}`
      }
      setError(message)
      setNotice('Use the My Profile page to complete the required details and uploads.')
      setLoading(false)
      return
    }

    setLoading(false)
    router.push(role === 'caretaker' || role === 'security' ? '/account-pending' : '/dashboard')
    router.refresh()
  }

  return (
    <section className="mx-auto grid min-h-[58vh] max-w-6xl items-center gap-8 px-5 py-10 sm:px-8 lg:grid-cols-2 lg:gap-16">
      <aside className="rounded-xl bg-[#edf6ff] p-7 sm:p-9">
        <p className="mb-5 inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-[10px] font-semibold uppercase tracking-wide text-blue-700">
          <ShieldCheck size={13} /> Your next chapter
        </p>
        <h1 className="max-w-sm text-2xl font-bold leading-tight tracking-tight text-slate-900 sm:text-3xl">
          Your next chapter starts here.
        </h1>
        <p className="mt-3 max-w-md text-sm leading-6 text-slate-600">
          Verified spaces. Clear information. A more confident move.
        </p>
        <ul className="mt-6 space-y-4 text-xs text-slate-700">
          <li className="flex gap-3"><CheckCircle2 size={16} className="shrink-0 text-blue-600" /><span><strong>Find your space</strong><br />Browse verified hostels near campus.</span></li>
          <li className="flex gap-3"><CheckCircle2 size={16} className="shrink-0 text-blue-600" /><span><strong>Compare directly</strong><br />See prices and vacancies before you visit.</span></li>
          <li className="flex gap-3"><CheckCircle2 size={16} className="shrink-0 text-blue-600" /><span><strong>Stay informed</strong><br />Get community safety updates.</span></li>
        </ul>
      </aside>

      <div className="mx-auto w-full max-w-lg py-3">
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">Create your free account</h2>
        <p className="mt-2 text-sm text-slate-600">Find your space or manage your hostel listings.</p>

        <form className="mt-5 space-y-3" onSubmit={handleRegister}>
          {error && <div role="alert" className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
          <fieldset>
            <legend className="mb-1.5 text-xs font-semibold text-slate-700">I am a</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                ['student', 'Student'],
                ['tenant', 'Lecturer / other renter'],
                ['caretaker', 'Caretaker / landlord'],
                ['security', 'Security personnel'],
              ].map(([value, label]) => (
                <label key={value} className={`cursor-pointer rounded-md border px-2 py-2 text-center text-[11px] font-semibold transition ${role === value ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-slate-200 text-slate-600 hover:border-blue-200'}`}>
                  <input type="radio" name="role" value={value} className="sr-only" checked={role === value} onChange={(e) => {
                    setRole(e.target.value)
                    setCaretakerType('')
                    setTenantType('')
                    setStudentIdCardFront(null)
                    setStudentIdCardBack(null)
                    setNationalIdFront(null)
                    setNationalIdBack(null)
                  }} />
                  {label}
                </label>
              ))}
            </div>
            <p className="mt-2 text-[10px] leading-4 text-slate-500">
              Caretaker/landlord and security registrations require administrator approval. Administrator access is assigned by an administrator.
            </p>
          </fieldset>
          {role === 'caretaker' && (
            <fieldset className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-4">
              <legend className="px-1 text-xs font-semibold text-slate-700">Choose your account type</legend>
              <div className="grid grid-cols-2 gap-2">
                {([
                  ['caretaker', 'Caretaker'],
                  ['landlord', 'Landlord'],
                ] as const).map(([value, label]) => (
                  <label key={value} className={`cursor-pointer rounded-md border px-3 py-2 text-center text-xs font-semibold transition ${caretakerType === value ? 'border-emerald-500 bg-white text-emerald-800' : 'border-slate-200 bg-white text-slate-600 hover:border-emerald-200'}`}>
                    <input
                      type="radio"
                      name="caretaker-type"
                      value={value}
                      required
                      className="sr-only"
                      checked={caretakerType === value}
                      onChange={() => setCaretakerType(value)}
                    />
                    {label}
                  </label>
                ))}
              </div>
              <p className="mt-2 text-[10px] leading-4 text-slate-500">This identifies whether you manage a hostel as its caretaker or as the landlord.</p>
            </fieldset>
          )}
          {role === 'tenant' && (
            <fieldset className="rounded-lg border border-blue-200 bg-blue-50/50 p-4">
              <legend className="px-1 text-xs font-semibold text-slate-700">Choose your account type</legend>
              <div className="grid grid-cols-2 gap-2">
                {([
                  ['lecturer', 'Lecturer'],
                  ['other', 'Other renter'],
                ] as const).map(([value, label]) => (
                  <label key={value} className={`cursor-pointer rounded-md border px-3 py-2 text-center text-xs font-semibold transition ${tenantType === value ? 'border-blue-500 bg-white text-blue-800' : 'border-slate-200 bg-white text-slate-600 hover:border-blue-200'}`}>
                    <input
                      type="radio"
                      name="tenant-type"
                      value={value}
                      required
                      className="sr-only"
                      checked={tenantType === value}
                      onChange={() => setTenantType(value)}
                    />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="register-first-name" className="mb-1 block text-xs font-semibold text-slate-700">First name</label>
              <input id="register-first-name" type="text" autoComplete="given-name" required maxLength={80} placeholder="First name"
                className="block w-full rounded-md border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                value={firstName} onChange={(e) => setFirstName(e.target.value)} />
            </div>
            <div>
              <label htmlFor="register-middle-name" className="mb-1 block text-xs font-semibold text-slate-700">Middle name</label>
              <input id="register-middle-name" type="text" autoComplete="additional-name" required maxLength={80} placeholder="Middle name"
                className="block w-full rounded-md border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                value={middleName} onChange={(e) => setMiddleName(e.target.value)} />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="register-surname" className="mb-1 block text-xs font-semibold text-slate-700">Surname</label>
              <input id="register-surname" type="text" autoComplete="family-name" required maxLength={80} placeholder="Surname"
                className="block w-full rounded-md border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                value={surname} onChange={(e) => setSurname(e.target.value)} />
            </div>
          </div>
          <p className="text-[10px] leading-4 text-slate-500">
            Your complete name must be unique. Matching ignores capitalization, extra spaces, and punctuation.
          </p>
          <div>
            <label htmlFor="register-phone" className="mb-1 block text-xs font-semibold text-slate-700">Phone number</label>
            <input id="register-phone" type="tel" autoComplete="tel" required placeholder="+254 7XX XXX XXX"
              className="block w-full rounded-md border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          {role === 'student' ? (
            <section className="space-y-3 rounded-lg border border-blue-100 bg-blue-50/50 p-4">
              <h3 className="text-sm font-bold text-slate-800">Undergraduate student details</h3>
              <div>
                <label htmlFor="register-gender" className="mb-1 block text-xs font-semibold text-slate-700">Gender</label>
                <select id="register-gender" required value={gender} onChange={(event) => setGender(event.target.value)}
                  className="block w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900">
                  <option value="">Select gender</option>
                  <option value="female">Female</option>
                  <option value="male">Male</option>
                  <option value="other">Other</option>
                  <option value="prefer_not_to_say">Prefer not to say</option>
                </select>
              </div>
              <div>
                <label htmlFor="register-course" className="mb-1 block text-xs font-semibold text-slate-700">Course</label>
                <input id="register-course" required maxLength={120} placeholder="e.g. Bachelor of Science in ..."
                  className="block w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
                  value={course} onChange={(event) => setCourse(event.target.value)} />
              </div>
              <div>
                <label htmlFor="register-age" className="mb-1 block text-xs font-semibold text-slate-700">Age</label>
                <input id="register-age" type="number" required min={1} max={120}
                  className="block w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
                  value={age} onChange={(event) => setAge(event.target.value)} />
              </div>
              <div>
                <label htmlFor="student-reg-number" className="mb-1 block text-xs font-semibold text-slate-700">Reg number</label>
                <input id="student-reg-number" required maxLength={16} autoComplete="off" placeholder="BIT/0045/21"
                  pattern="[A-Z]{1,5}/[0-9]{4,5}/([0-9]{2}|[0-9]{4})"
                  className="block w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
                  value={studentIdNumber} onChange={(event) => setStudentIdNumber(event.target.value.toUpperCase())} />
                <p className="mt-1 text-[10px] text-slate-500">Format: 1–5 capital letters / 4–5 digits / 2- or 4-digit year.</p>
              </div>
              <div>
                <p className="mb-1 block text-xs font-semibold text-slate-700">Student ID card <span className="text-rose-700">front and back required</span></p>
                <label htmlFor="student-id-card-front" className="mb-1 block text-[11px] font-medium text-slate-600">Front</label>
                <input id="student-id-card-front" type="file" required accept="image/jpeg,image/png,image/webp,application/pdf"
                  onChange={(event) => setStudentIdCardFront(event.target.files?.[0] || null)}
                  className="block w-full rounded-md border border-slate-200 bg-white p-2 text-xs" />
                <label htmlFor="student-id-card-back" className="mb-1 mt-2 block text-[11px] font-medium text-slate-600">Back</label>
                <input id="student-id-card-back" type="file" required accept="image/jpeg,image/png,image/webp,application/pdf"
                  onChange={(event) => setStudentIdCardBack(event.target.files?.[0] || null)}
                  className="block w-full rounded-md border border-slate-200 bg-white p-2 text-xs" />
                <p className="mt-1 text-[10px] text-slate-500">Upload clear photos or PDFs of both sides (up to 10 MB each).</p>
              </div>
            </section>
          ) : (
            <section className="rounded-lg border border-amber-200 bg-amber-50 p-4">
              <p className="mb-1 block text-xs font-semibold text-slate-700">National ID document <span className="text-rose-700">front and back required</span></p>
              <label htmlFor="national-id-front" className="mb-1 block text-[11px] font-medium text-slate-600">Front</label>
              <input id="national-id-front" type="file" required accept="image/jpeg,image/png,image/webp,application/pdf"
                onChange={(event) => setNationalIdFront(event.target.files?.[0] || null)}
                className="block w-full rounded-md border border-slate-200 bg-white p-2 text-xs" />
              <label htmlFor="national-id-back" className="mb-1 mt-2 block text-[11px] font-medium text-slate-600">Back</label>
              <input id="national-id-back" type="file" required accept="image/jpeg,image/png,image/webp,application/pdf"
                onChange={(event) => setNationalIdBack(event.target.files?.[0] || null)}
                className="block w-full rounded-md border border-slate-200 bg-white p-2 text-xs" />
              <p className="mt-1 text-[10px] leading-4 text-slate-600">Required for non-student accounts. Students may optionally add both sides of a national ID in their profile.</p>
            </section>
          )}
          {role === 'student' && (
            <div>
              <p className="mb-1 block text-xs font-semibold text-slate-700">National ID document (optional for students)</p>
              <label htmlFor="national-id-optional-front" className="mb-1 block text-[11px] font-medium text-slate-600">Front</label>
              <input id="national-id-optional-front" type="file" accept="image/jpeg,image/png,image/webp,application/pdf"
                required={Boolean(nationalIdFront || nationalIdBack)}
                onChange={(event) => setNationalIdFront(event.target.files?.[0] || null)}
                className="block w-full rounded-md border border-slate-200 bg-white p-2 text-xs" />
              <label htmlFor="national-id-optional-back" className="mb-1 mt-2 block text-[11px] font-medium text-slate-600">Back</label>
              <input id="national-id-optional-back" type="file" accept="image/jpeg,image/png,image/webp,application/pdf"
                required={Boolean(nationalIdFront || nationalIdBack)}
                onChange={(event) => setNationalIdBack(event.target.files?.[0] || null)}
                className="block w-full rounded-md border border-slate-200 bg-white p-2 text-xs" />
              <p className="mt-1 text-[10px] text-slate-500">If you provide a national ID, upload both sides. Each file may be up to 10 MB.</p>
            </div>
          )}
          <div>
            <label htmlFor="profile-image" className="mb-1 block text-xs font-semibold text-slate-700">Profile image (optional)</label>
            <input id="profile-image" type="file" accept="image/jpeg,image/png,image/webp"
              onChange={(event) => setProfileImage(event.target.files?.[0] || null)}
              className="block w-full rounded-md border border-slate-200 bg-white p-2 text-xs" />
          </div>
          <div>
            <label htmlFor="register-email" className="mb-1 block text-xs font-semibold text-slate-700">Email address</label>
            <input id="register-email" type="email" autoComplete="email" required placeholder="you@example.com"
              className="block w-full rounded-md border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <label htmlFor="register-password" className="mb-1 block text-xs font-semibold text-slate-700">Password</label>
            <input id="register-password" type="password" autoComplete="new-password" required minLength={6} placeholder="Create a strong password"
              className="block w-full rounded-md border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <label className="flex items-start gap-2 text-xs leading-5 text-slate-600">
            <input
              type="checkbox"
              required
              checked={privacyAcknowledged}
              onChange={(event) => setPrivacyAcknowledged(event.target.checked)}
              className="mt-1 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            <span>
              I have read the <Link href="/privacy" target="_blank" className="font-semibold text-blue-700 underline">Privacy Notice</Link> and understand how my information is used.
            </span>
          </label>
          <label className="flex items-start gap-2 text-xs leading-5 text-slate-600">
            <input
              type="checkbox"
              checked={emailAnnouncementsOptIn}
              onChange={(event) => setEmailAnnouncementsOptIn(event.target.checked)}
              className="mt-1 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            <span>
              I agree to receive optional Hostel Hub announcements by email. I can change this preference in my profile.
            </span>
          </label>
          <p className="text-[10px] leading-4 text-slate-500">
            Identity documents are stored privately and can be reviewed by administrators for verification. Uploading a document does not itself confirm authenticity.
          </p>
          {notice && <div role="status" className="rounded-md border border-blue-200 bg-blue-50 p-3 text-sm text-blue-800">{notice}</div>}
          <button type="submit" disabled={loading}
            className="w-full rounded-md bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50">
            {loading ? 'Creating account...' : 'Create account'}
          </button>
        </form>
        <p className="mt-4 text-center text-xs text-slate-500">
          Already have an account?{' '}
          <Link href="/login" className="font-semibold text-blue-700 hover:underline">Log in</Link>
        </p>
      </div>
    </section>
  )
}