import Link from 'next/link';
import { ShieldCheck } from '@/components/MaterialIcons';

export default function PrivacyNoticePage() {
  return (
    <article className="mx-auto max-w-3xl px-5 py-10 sm:px-8 sm:py-14">
      <p className="mb-2 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-blue-700">
        <ShieldCheck size={15} /> Kibabii Hostel Hub
      </p>
      <h1 className="text-3xl font-bold tracking-tight text-slate-900">Privacy Notice</h1>
      <p className="mt-2 text-xs text-slate-500">Version 2026-12-10 · For the pilot project</p>

      <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
        This is a project privacy notice for the pilot, not legal advice or a claim of
        regulatory compliance. Before public launch, the project owner must confirm
        the responsible organization, contact details, retention periods, and applicable
        data-protection obligations with the university or a qualified adviser.
      </div>

      <div className="mt-8 space-y-7 text-sm leading-6 text-slate-700">
        <section>
          <h2 className="font-bold text-slate-900">Information we collect</h2>
          <p className="mt-2">
            When you register, the platform collects your name, email address, phone
            number, account role, and whether an accommodation provider is a caretaker
            or landlord or a tenant is a lecturer or other renter. Student accounts
            also collect age, gender, course,
            student ID number, and the front and back of a required student ID card.
            Students may optionally upload both sides of a national ID; non-student
            accounts must upload both sides. You may add an
            optional profile image. Caretaker listings may include hostel addresses,
            prices, facilities, rules, photos, and caretaker contact details. Reports
            may include a description, selected hostel, and an optional photo. For
            signed-in users, basic page-load and selected hostel-area events are
            recorded. Application error type and route are logged without request
            contents or error messages. Hostel condition inspections record
            structured checks for water, sanitation, electrical and fire safety,
            locks, and waste management.
            If you send a hostel inquiry, your name, email address, and message
            are sent to that hostel&apos;s caretaker. If you
            opt in, your email address is used for optional platform announcements.
            Saved hostel listings are associated with your account so you can
            compare them later. If you separately opt in to alert emails, your
            selected alert categories and areas are used to match optional email
            notifications.
            Incoming messages sent to the dedicated project email alias may be
            imported into a private administrator inbox.
          </p>
        </section>

        <section>
          <h2 className="font-bold text-slate-900">How information is used</h2>
          <p className="mt-2">
            Information supports account access, hostel discovery, listing review,
            identity checks, security communications, and the handling of reports.
            Usage and error events support service-health monitoring and are retained
            according to the administrator-configured log-retention period.
            Inspection records help administrators and caretakers track visible
            accommodation conditions; they are not official safety certifications.
            Hostel inquiries are emailed to the listing owner. Optional announcements
            are sent only to active users who confirmed their email and opted in;
            this preference can be changed in your profile. Incoming project emails
            are stored as plain text and visible to active administrators. The
            integration reads only messages under its configured Gmail label and
            does not import the rest of the mailbox.
            Alert email notices are sent only to active users with confirmed email
            addresses who separately opted in and selected a matching category and
            area. App alerts remain visible independently of email preferences.
            The wellbeing page is informational and does not collect health details
            or support requests.
            Identity documents are stored privately and are available to the account
            owner and authorized administrators for review. Uploading a document does
            not itself confirm authenticity. Do not include passwords, identity-
            document numbers, medical details, or other sensitive information in a
            report or unrelated photo.
          </p>
        </section>

        <section>
          <h2 className="font-bold text-slate-900">Who can see it</h2>
          <p className="mt-2">
            Approved hostel details, photos, and caretaker contact information are
            displayed to visitors so prospective tenants can evaluate and contact a
            hostel. Administrators can view all non-deleted user profiles and the
            identity documents submitted for review.
            Administrators and caretakers can view inspection records for hostels
            available to their accounts.
            Reports are intended for the reporting user and authorized security or
            administrator accounts. Access depends on the platform’s database
            permissions being correctly configured. Incoming project email and
            announcement delivery records are available to active administrators.
          </p>
        </section>

        <section>
          <h2 className="font-bold text-slate-900">Service providers and location data</h2>
          <p className="mt-2">
            The project is built to use Supabase for authentication, database, and
            file storage, and OpenStreetMap tiles for maps. When deployed, these
            providers may process information needed to deliver their services.
            Hostel coordinates are shown on the public directory map when provided.
          </p>
        </section>

        <section>
          <h2 className="font-bold text-slate-900">Retention and requests</h2>
          <p className="mt-2">
            Information should be retained only as long as needed for the pilot and
            its safety and administration purposes. Account deletion may anonymize a
            profile while restricted audit records are retained for accountability.
            To ask about, correct, or request deletion of your information, contact
            the project administrator through the official project or university
            contact channel. The project owner must publish a specific contact
            address before public launch.
          </p>
        </section>

        <section>
          <h2 className="font-bold text-slate-900">Your choices and safety</h2>
          <p className="mt-2">
            You may choose not to provide optional report photos. Do not rely on this
            platform for emergency response; contact campus security or emergency
            services directly when someone is in immediate danger.
          </p>
        </section>
      </div>

      <p className="mt-8 border-t border-slate-200 pt-5 text-sm text-slate-600">
        Return to <Link href="/" className="font-semibold text-blue-700 underline">Kibabii Hostel Hub</Link>.
      </p>
    </article>
  );
}
