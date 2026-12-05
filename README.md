# Kibabii Hostel Hub

A mobile-first Next.js application for discovering student hostels around
Kibabii University and sharing community safety information.

## Current MVP

- Browse admin-approved hostel listings, search and filter, and view a map.
- View prices, vacancies, facilities, rules, caretaker contacts, photos, and
  condition notes.
- See when a hostel listing has not been updated in 30 days.
- Publish security and community alerts with a fixed validity period.
- Submit facility or safety reports, optionally with a photo.
- Use student, lecturer/other tenant, caretaker, security, and administrator
  accounts. Security and administrator roles are not available through public
  registration.
- Require student ID cards for students and national ID uploads for non-students;
  admins can review user profiles and private verification documents.
- Require unique email addresses, phone numbers, student registration numbers,
  and complete first/middle/surname combinations for accounts.
- Let caretakers state whether each hostel welcomes students, lecturers, and/or
  other renters.
- Review hostel submissions and manage user accounts as an administrator.
- Record structured hostel-condition checks as an administrator or caretaker,
  and share general student wellbeing guidance without collecting health requests.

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
   `20261205100000_add_admin_hostel_ratings.sql`, before deploying this version.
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
  from assigning security/admin roles and restricts role changes to trusted
  service-role operations.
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

## Privacy and deployment

Registration links to the pilot privacy notice and requires users to
acknowledge it. Student accounts must provide undergraduate details and a
student ID card; non-student accounts must provide a national ID document.
Identity documents use the private `user-verification-documents` bucket and
administrators receive short-lived links to review them. The notice still
requires project-owner review and a real contact address before public launch.
Confirm the responsible organization,
retention practices, data-subject request process, and applicable Kenyan data
protection obligations before collecting real user information.

Keep `SUPABASE_SERVICE_ROLE_KEY` server-side and never expose it with a
`NEXT_PUBLIC_` prefix. Do not rely on the app for emergency response.

The admin System Health page records signed-in page loads, selected hostel-area
searches, and application errors starting after the monitoring migration is
applied. Uptime/downtime remains unavailable until an external monitor is
configured to POST to `/api/monitor/heartbeat` with the generated bearer token.

## Checks

- `npm run lint`
- `npm run build`
