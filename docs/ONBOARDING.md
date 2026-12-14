# Learner and tutor onboarding

The standard Sign up link (`/auth?mode=signup`) now opens two icon cards, Learner
and Tutor. `/signup` is also available. The existing professional-course
registration flow (`/auth?mode=signup&course=...`), login, recovery and payment
logic remain available. The Teach with us WhatsApp enquiry link is unchanged.

The forms reuse the site's purple, lime, Newsreader headings, navigation and
responsive hamburger menu. All supported interface languages include the new
copy. Country names use `Intl.DisplayNames`, with stable ISO country values.

## What is collected

| Path | Details | Documents |
| --- | --- | --- |
| Learner | Learner's name and age; adult account holder's name, email, phone and country; parent/guardian permission where relevant | None |
| Tutor | Name, email, phone, country, adult-applicant declaration | One PDF CV; zero to three certificates, each with a qualification type; one identity document and identity type; one introduction video |

Certificates include TEFL, TESOL, CELTA, DELTA, TOEFL, IELTS, academic degrees,
teaching licences and another qualification. Identity choices are passport,
national ID, driving licence, residence permit or another government-issued ID.
Documents are PDF/JPG/PNG up to 5 MiB; CVs are PDF only. Videos are MP4/WebM/MOV up
to 50 MiB. The on-page sample is a real three-second placeholder title card, not
an example of an approved teacher. Replace its source/poster in `SignupPage.tsx`
when the owner supplies the reference. Nothing is fetched from an external video
platform until a deliberate integration replaces the placeholder.

The signed-in account owns the application; selecting Tutor is an application
intent and never grants staff access or a paid-course entitlement. Under-18
learners must use the guardian path. The adult supplies their own contact details
and makes a separate permission declaration. Staff must verify the guardian's
legal authority before activating a child's enrolment; a checkbox or email
verification alone is not proof of guardianship. The app records the declaration
and policy version and leaves every application pending review.

## Storage and submission

1. Selection and personal details remain in React memory while the form is filled.
   They are not written to localStorage/sessionStorage. Only the existing language
   preference and ordinary authentication session follow their existing policies.
2. Email/password signup uses Supabase Auth. Only the adult account holder's name
   is added to authentication metadata; a child's details and all documents are
   excluded. An existing verified account can submit directly.
3. Supabase email verification is required before `prepare_onboarding` can create
   the private application record. Files are then uploaded directly to private
   Supabase Storage. Application bytes never pass through a Vercel request body.
4. SQL validates contact fields, country, learner/guardian rules, privacy version,
   document types, size declarations, duplicate slots and the three-certificate
   limit. It gives each owner six bounded document slots under UUID paths. RLS
   denies cross-account reads and updates, and restrictive Storage policies protect
   the bucket even if other buckets have permissive policies.
5. Final submission checks actual Storage metadata against every declared upload.
   Only then does the form say Received. Failed uploads retain selections in the
   open page; retries reuse the same application and cannot duplicate submissions.
   Submitted documents cannot be overwritten by their owner.

Files are untrusted uploads. Type/extension/size checks and Storage metadata checks
are not malware scanning or document authenticity verification. Before launch,
provide a staff-only review procedure: malware-scan files before opening them,
verify qualifications/identity through the appropriate process, and never expose
raw documents through public URLs. No public profiles, advertising consent, AI
training, automatic candidate decisions or payment changes are introduced here.

Leaving the page or following an external email-verification link clears the
in-memory form and file selection. The user is told to sign in and fill the form
again. This intentionally avoids persisting identity documents on a shared device.

## Privacy and retention

The controller named by the owner is **Tall Bridge Education**. Privacy requests
go to **support@tallbridgeinstitute.com**. The notice restricts use to registration,
recruitment, appropriate checks and onboarding communications. Privacy
acknowledgement and guardian permission are separate, unchecked controls.

Unsuccessful tutor applications are retained for **three calendar months after
the decision**, as selected by the owner. Draft upload records expire after seven
days. A protected daily retention route deletes the Storage objects through the
Storage API first, then removes the application and document metadata. A failed
Storage deletion keeps the row for a retry; logs omit applicant data. Withdrawing
an application can be actioned by authorised staff by setting `status='withdrawn'`
and `withdrawn_at`. Account deletion and backup-expiry handling are separate
operational processes and must be included in privacy-request handling.

Staff must record a rejection with `status='rejected'` and `decision_at`; otherwise
the three-month clock cannot start. The job does not delete undecided or accepted
applications automatically. Staff need a documented review cadence for pending
applications and a separate enrolment/onboarding retention notice for successful
applicants. This is a draft notice and technical implementation, not a legal
certification. Before collecting real data, review the lawful basis for each field,
children's consent verification, controller contact details, processor contracts,
storage region, international transfers, candidate vetting, data rights, backups
and any required impact assessment with the responsible privacy adviser.

Primary sources consulted:

- [Nigeria Data Protection Act 2023, especially sections 24, 25, 27 and 31](https://ndpc.gov.ng/wp-content/uploads/2024/03/Nigeria_Data_Protection_Act_2023.pdf)
- [NDPC General Application and Implementation Directive 2025](https://ndpc.gov.ng/wp-content/uploads/2025/03/NDP-ACT-GAID-2025-MARCH-20TH.pdf)
- [ICO: pre-employment vetting](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/employment/recruitment-and-selection/pre-employment-vetting-of-candidates/) (UK guidance applies only where relevant; does not replace local legal review)
- [Supabase Storage access control](https://supabase.com/docs/guides/storage/security/access-control)
- [Vercel cron jobs](https://vercel.com/docs/cron-jobs)

## Before enabling live collection

Collection is **off by default**. The preview explains that no details or files
will be sent. Existing accounts/payment paths are independent of this gate.

1. Review `supabase/migrations/202612140001_onboarding.sql` against the intended
   Supabase project and apply it using the normal migration process. It creates
   new onboarding tables/functions and a private bucket and does not alter the
   existing payments table or auth configuration. It must run with an authorised
   migration role, never an anonymous/browser credential. Existing migrations and
   policies must be inspected in the actual project before applying.
2. Keep Supabase email confirmation enabled. Allow the site's production and
   approved preview `/signup` redirect URLs. Confirm the email template's code or
   confirmation-link behaviour with synthetic accounts.
3. Provision the staff review process and test isolation with two synthetic users
   in the real staging project. Review service-role access and scan/private
   download procedures. Apply appropriate account/upload abuse controls and
   storage quotas for the deployment before opening public document collection.
4. Set server-only `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and a strong
   `CRON_SECRET` in the hosting project's environment. Never put the service key
   or cron secret in a `VITE_` variable. `vercel.json` schedules the daily cleanup
   and excludes `/api/` from the SPA rewrite. Check the hosting plan supports the
   configured cron and confirm the function route works in its deployment.
5. Review the policy and the actual processor/retention arrangements. Enable
   `VITE_ONBOARDING_ENABLED=true` only after those checks, then rebuild/deploy.
6. Test with synthetic data: learner, guardian, tutor with zero/three certificates,
   incomplete/invalid uploads, verified-email callbacks, a retry after network
   failure, reviewer access and the retention job. No real IDs are needed for
   these tests.

This session has not applied the migration, configured production secrets,
collected documents or deployed the feature. A connected Supabase administrator
is needed for the database setup. Browser visual review is pending: the available
browser could not reach the development server.

## Local verification

- `pnpm run test:language`: 515 React/DOM language, route, state and copy checks.
- `pnpm run test:onboarding`: form/auth/file/retry checks plus local PostgreSQL
  migration, RLS, manifest, verification and retention checks.
- `pnpm run build`: production build.

The PostgreSQL tests run the migration on a disposable PGlite database with small
fixtures for Supabase's auth and storage schemas. They verify SQL behaviour but
are not a test of the hosted Supabase API, delivery of real emails, physical file
storage, malware scanning, real-world guardian authority or actual hosting cron.
DOM tests do not prove browser-native focus handling or desktop/mobile pixel layout.
