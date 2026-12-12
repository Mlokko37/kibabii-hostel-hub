# Kibabii Hostel Hub

A mobile-first Next.js application for discovering student hostels around
Kibabii University and sharing community safety information.

## Current MVP

- Browse admin-approved hostel listings, search and filter, and view a map.
- View prices, vacancies, facilities, rules, caretaker contacts, photos, and
  condition notes.
- See when a hostel listing has not been updated in 30 days.
- Save approved hostels and compare rent, vacancies, tenant types, facilities,
  ratings, and listing freshness from the dashboard.
- Let caretakers reconfirm approved listing details when the 30-day freshness
  reminder appears.
- Publish security and community alerts with a fixed validity period.
- Let users opt in to email alerts by category and supported area; notifications
  share the configured daily email safety limit.
- Submit facility or safety reports, optionally with a photo.
- Track report progress using a private report reference and status description.
- Use student, lecturer/other tenant, caretaker, security, and administrator
  accounts. Student and tenant accounts are activated on registration unless
  their identity matches a permanently deleted account; caretaker and security
  registrations require administrator approval. Administrator accounts are
  assigned by an administrator.
- Let tenants identify as a lecturer or other renter, and accommodation
  providers identify as a caretaker or landlord. These subtypes are stored
  separately from permission roles.
- Require student ID cards for students and national ID uploads for non-students;
  admins can review user profiles and private verification documents.
- Require unique email addresses, phone numbers, student registration numbers,
  and complete first/middle/surname combinations for accounts.
- Let caretakers state whether each hostel welcomes students, lecturers, and/or
  other renters.
- Review hostel submissions and manage user accounts as an administrator,
  including timed suspensions and approvals for re-registrations matching a
  permanently deleted account by email, phone, or name.
- Let security personnel view a limited, read-only user directory. Record
  structured hostel-condition checks as an administrator or caretaker; all
  active users can view hostel health.

The directory map uses Leaflet with OpenStreetMap tiles. It does not require a
Google Maps API key. Listings without coordinates remain visible in search but
do not have a map marker.

## Requirements

- Node.js 20.9.0 or later (Node.js 22 LTS recommended)
- npm 9 or later

## Local setup

1. Install dependencies with `npm install`.
2. Set the Supabase environment variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` for administrator role/account actions
3. Configure the Supabase project with the application’s existing tables,
   authentication setup, storage buckets, and Row-Level Security policies.
4. Apply the repository migrations in timestamp order. In particular, apply
   `20261130120000_protect_privileged_signup_roles.sql` and
   `20261130130000_add_alert_expiration.sql`, followed by
   `20261204100000_user_verification_and_hostel_tenant_types.sql` and
   `20261204150000_system_health_monitoring.sql`,
   `20261204170000_hostel_inspections.sql`, and
   `20261204190000_unique_registration_identity.sql`, and
   `20261205100000_add_admin_hostel_ratings.sql`, and
   `20261206100000_add_email_messaging.sql`, and
   `20261208191300_add_identity_document_back_paths.sql`,
   `20261210010000_add_saved_hostels.sql`, and
   `20261210020000_add_alert_notification_logs.sql`, and
   `20261210030000_add_account_subtypes.sql`,
   `20261210040000_account_approvals_and_timed_suspensions.sql`,
   `20261211010000_add_hostel_listing_visibility.sql`,
   `20261211020000_add_hostel_rental_details.sql`,
   `20261211100000_add_hostel_tenant_assignments.sql`, and
   `20261212100000_admin_notifications_and_user_flags.sql`, before deploying
   this version.
5. After the role-protection migration is applied, bootstrap the first
   administrator by promoting a trusted account in the Supabase SQL editor.
   The migration intentionally downgrades privileged roles on new account
   insertion. For example:

   ```sql
   update public.users
   set role = 'admin'
   where id = '<trusted-account-uuid>';
   ```

6. Start the development server with `npm run dev` and open
   `http://localhost:3000`.
   To test from a phone on the same Wi-Fi, run
   `npm run dev -- --hostname 0.0.0.0`, find the computer's IPv4 address with
   `ipconfig`, and open `http://<computer-ip>:3000` on the phone. `localhost`
   on the phone refers to the phone itself, not the development computer. Keep
   this development server on a trusted network and allow it through Windows
   Firewall only on a private network.

The repository contains incremental migrations, not a complete initial schema
or a full set of Row-Level Security policies. Verify the deployed Supabase
policies before onboarding real users; application role checks alone are not a
security boundary.

## Supabase migrations

- `20261126100000_add_report_photo_url.sql` adds hostel coordinates and report
  photo links. Report photos use the existing `hostel-photos` Storage bucket.
- `20261126140000_admin_user_account_controls.sql` adds account status and the
  restricted account-action audit log.
- `20261130120000_protect_privileged_signup_roles.sql` prevents public signup
  from assigning administrator roles and restricts role changes to trusted
  service-role operations. Security registrations are handled as pending by the
  account approval migration.
- `20261130130000_add_alert_expiration.sql` sets a seven-day default for alerts
  and assigns existing alerts a seven-day validity period from publication.
- `20261204100000_user_verification_and_hostel_tenant_types.sql` adds private
  profile and identity-document fields, restricts verification uploads to each
  account owner, supports lecturer/other tenant accounts, and records the
  tenant types accepted by each hostel.
- `20261204150000_system_health_monitoring.sql` adds privacy-minimized system
  telemetry, administrator settings, and a public-safe configuration view for
  maintenance and registration state.
- `20261204170000_hostel_inspections.sql` adds restricted condition inspection
  records for hostels. Apply it in the Supabase SQL Editor to enable the Hostel
  Health dashboard and inspection form.
- `20261204190000_unique_registration_identity.sql` enforces unique normalized
  names, phone numbers, and student registration numbers. Supabase Auth enforces
  unique email addresses. The migration stops with an explanation if existing
  user records already conflict; resolve those profiles, then rerun it.
- `20261205100000_add_admin_hostel_ratings.sql` adds five admin-scored hostel
  criteria and their equal-weight average, used to rank the public top 10
  available hostels.
- `20261206100000_add_email_messaging.sql` creates the administrator-only
  incoming email inbox, public hostel inquiry rate-limit records, and
  administrator announcement audit history.
- `20261208191300_add_identity_document_back_paths.sql` adds private storage
  path columns for the back of student and national ID documents. Existing
  document path columns continue to represent the front.
- `20261210010000_add_saved_hostels.sql` adds a per-user saved-hostel list with
  row-level policies so users can only view and manage their own saved entries.
- `20261210020000_add_alert_notification_logs.sql` adds a restricted audit log
  for opted-in alert email notifications.
- `20261210030000_add_account_subtypes.sql` adds separate caretaker/landlord
  and lecturer/other-renter account subtype fields to user profiles.
- `20261210040000_account_approvals_and_timed_suspensions.sql` adds pending
  registration approval, flags re-registrations matching deleted-account audit
  records, protects account status fields, and supports timed suspensions from
  one hour to 30 days.
- `20261211010000_add_hostel_listing_visibility.sql` adds owner-controlled
  listing visibility.
- `20261211020000_add_hostel_rental_details.sql` adds structured rental,
  payment, furnishing, and service details to hostel listings.
- `20261211100000_add_hostel_tenant_assignments.sql` links tenant accounts to
  caretaker-owned rentals.
- `20261212100000_admin_notifications_and_user_flags.sql` adds admin-managed
  user notices and user-case flags.

## Gmail setup

The app can send hostel inquiries and opted-in announcements through Gmail SMTP.
Supabase Auth confirmation and password-reset emails use the same Gmail SMTP
account, configured separately in the Supabase Dashboard under Authentication
SMTP settings. Consumer Gmail has daily sending limits and is intended for a
small pilot, not bulk campaigns.

1. Enable IMAP and two-step verification in the Gmail account, then create a
   Google App Password. For local development, put these server-side values in
   the ignored `.env.local` file; set them in the hosting provider's secret
   environment for deployment. Never commit or share the values:
   - `GMAIL_USER=your-gmail-address@gmail.com`
   - `GMAIL_APP_PASSWORD` (the App Password; not the regular Gmail password)
   - `GMAIL_INBOUND_ADDRESS=your-gmail-address+hostelhub@gmail.com`
   - `GMAIL_IMAP_FOLDER=Hostel Hub`
   - `EMAIL_SYNC_TOKEN` (a long random secret)
2. In Gmail, create the `Hostel Hub` label and a filter matching messages
   addressed to your `+hostelhub` alias, with “Apply the label” set to
   `Hostel Hub`. The app imports only new messages under this label and
   addressed to the alias; it never reads the whole personal inbox. Message
   bodies over 1 MB and attachments are not imported.
3. Configure Supabase Auth custom SMTP with `smtp.gmail.com`, port `465`, SSL,
   the Gmail address as username/sender, and the same App Password.
4. On the VPS, configure a scheduler to POST every five minutes to
   `/api/email/inbound/sync` with `Authorization: Bearer <EMAIL_SYNC_TOKEN>`.
   Store the token in the scheduler's protected environment, not in source
   control or a public script.
5. Apply the email migration, configure `GMAIL_USER` and
   `GMAIL_APP_PASSWORD`, deploy, and open **Dashboard → Admin → Email**.
   Hostel inquiry and account-approval emails also require those two settings.
   If they are absent, inquiries show a safe administrator-contact message,
   while account approval still succeeds and its in-app notice remains
   available.
   The page contains the private inbound inbox and announcement form. Hostel
   detail pages let guests inquire about public featured hostels and signed-in
   users inquire about any approved hostel; messages go to the hostel owner's
   account email. Announcements go only to active users with confirmed
   addresses who explicitly opted in; users can change that choice in their
   profile. Bulk announcements are capped at 400 recipients per rolling day to
   leave room under consumer Gmail sending limits.

## Privacy and deployment

Registration links to the pilot privacy notice and requires users to
acknowledge it. Student accounts must provide undergraduate details and both
sides of a student ID card; students may optionally provide both sides of a
national ID. Non-student accounts must provide both sides of a national ID.
Users can separately opt in to email alerts and choose categories and areas;
the application sends matching notifications only to active accounts with
confirmed email addresses. Notification sending shares a 400-recipient rolling
day safety cap with optional announcements.
Identity documents use the private `user-verification-documents` bucket and
administrators receive short-lived links to review them. The notice still
requires project-owner review and a real contact address before public launch.
Confirm the responsible organization,
retention practices, data-subject request process, and applicable Kenyan data
protection obligations before collecting real user information.

Keep `SUPABASE_SERVICE_ROLE_KEY` server-side and never expose it with a
`NEXT_PUBLIC_` prefix. Do not rely on the app for emergency response.

The app exposes a web manifest and icon for browser installation on supported
devices. It does not currently include an offline service worker or promise
offline access.

The admin System Health page records signed-in page loads, selected hostel-area
searches, and application errors starting after the monitoring migration is
applied. Uptime/downtime remains unavailable until an external monitor is
configured to POST to `/api/monitor/heartbeat` with the generated bearer token.

## Checks

- `npm run lint`
- `npm run build`
