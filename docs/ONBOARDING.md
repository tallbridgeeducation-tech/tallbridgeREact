# Learner and tutor onboarding

The standard Sign up link (`/auth?mode=signup`) now opens two icon cards, Learner
and Tutor. `/signup` is also available. The existing professional-course
registration flow (`/auth?mode=signup&course=...`), login, recovery and payment
logic remain available. The Teach with us WhatsApp enquiry link is unchanged.

The forms reuse the site's purple, lime, Newsreader headings, navigation and
responsive hamburger menu. All supported interface languages include the new
copy. Country names use `Intl.DisplayNames`, with stable ISO country values.
Country of residence precedes the phone field and selects the calling code.
The calling-code picker starts at +1 and can be changed independently for a
foreign phone number. The pinned `libphonenumber-js` metadata normalises national
and pasted international numbers before submission; no IP geolocation is used.

## What is collected

| Path | Details | Documents |
| --- | --- | --- |
| Learner | Learner's name and age; adult account holder's name, email, phone and country; parent/guardian permission where relevant | None |
| Tutor | Name, email, phone, country, adult-applicant declaration; introduction-video HTTPS link and Public-sharing declaration | One PDF Resume; zero to three certificates, each with a qualification type; one identity document and identity type |

Certificates include TEFL, TESOL, CELTA, DELTA, TOEFL, IELTS, academic degrees,
teaching licences and another qualification. Identity choices are passport,
national ID, driving licence, residence permit or another government-issued ID.
Documents are PDF/JPG/PNG up to 5 MiB; CVs are PDF only. Applicants provide a video
link instead of uploading a video. The link must use HTTPS and a domain name,
without embedded credentials, a custom port, spaces or markup, and be at most
2,048 characters. Applicants must set sharing to Public, confirm it opens without
signing in, and are asked to test it in a private browser window. These checks
validate URL format and record their declaration; they do not verify availability
or sharing permissions. The server does not fetch or embed submitted links.
The owner-supplied reference is https://youtu.be/mo4vSeuSFwk. Visitors choose to
load its embedded player or open the direct YouTube fallback, keeping their
application form available. The applicant still provides their own video URL.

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
   excluded. Email starts empty and remains editable. A verified saved account
   appears as an optional choice; using another email keeps form details and file
   selections. Background auth events never overwrite typed email. New signup
   signs out only this device's session first; a failed switch blocks signup rather
   than accidentally submitting under the old account. An explicitly chosen
   existing verified account can submit directly. Verification and upload retries
   check the current server-verified account against the pending form's email.
   Existing-account responses offer login/password reset, while delivery failures,
   rate limits and service/network errors show distinct translated messages.
3. Supabase email verification is required before `prepare_onboarding` can create
   the private application record. Files are then uploaded directly to private
   Supabase Storage. Application bytes never pass through a Vercel request body.
4. SQL validates contact fields, country, learner/guardian rules, privacy version,
   document types, size declarations, duplicate slots and the three-certificate
   limit and the video URL/Public declaration for new tutor applications. It gives
   each new tutor at most five bounded document slots under UUID paths. RLS
   denies cross-account reads and updates, and restrictive Storage policies protect
   the bucket even if other buckets have permissive policies.
   Public registration RPCs use `SECURITY INVOKER` wrappers; the implementations
   that need privileged access live in `onboarding_internal`, outside the exposed
   API schema. The private Storage policy helper returns only whether the current
   account owns a planned slot. Anonymous requests always receive false.
5. Final submission checks actual Storage metadata against every declared upload.
   Only then does the form say Received. Failed uploads retain selections in the
   open page; retries reuse the same application and cannot duplicate submissions.
   Submitted documents cannot be overwritten by their owner.
6. A completed tutor application replaces the form with an acknowledgement that
   the documents were sent and the team will respond shortly. This screen is
   shown only after the database accepts the submission.
7. After a learner registration is finalised, Supabase Auth is asked to email a
   dashboard sign-in link to the verified adult account. `shouldCreateUser=false`
   prevents this request creating another account. The destination is fixed to
   the current site's `/dashboard` (the production apex domain uses the canonical
   `www` domain). A caller cannot supply an arbitrary URL or recipient. An email
   failure preserves the saved registration and shows a
   direct dashboard link and a resend option with a 60-second cooldown.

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
The current notice version is `onboarding-2026-12-16-notifications`. It explains that applicants control
their video on their chosen hosting service. Removing an application removes the
stored link; it does not remove the source video from that external service.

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
- [Supabase passwordless email sign-in](https://supabase.com/docs/guides/auth/auth-email-passwordless)
- [libphonenumber-js API and metadata](https://github.com/catamphetamine/libphonenumber-js)
- [Vercel cron jobs](https://vercel.com/docs/cron-jobs)

## Before publishing this revision

Registration is enabled by default in this revision, and the review-only banner
has been removed. `VITE_ONBOARDING_ENABLED=false` remains an optional operational
pause; attempted submissions then show a temporary-unavailability error.
Email verification is retained; only the explanatory sentence below the account
heading was removed, as requested by the owner.

1. Review the five files in `supabase/migrations/` against the intended Supabase
   project and apply missing migrations in order using the normal migration
   process. All five migrations are now applied, including the notification
   migration required by the new notice. The fourth,
   `20261216140647_tutor_public_video_links.sql`, accepts the new notice version
   and URL flow while allowing
   cached clients with the previous notice version to finish their video uploads.
   Existing video objects and the bucket's 50 MiB legacy limit are preserved.
   New applications cannot request a video upload slot. Function privileges remain
   explicit and privileged implementations remain private.
   These migrations do not alter the payments table or auth configuration. Use an
   authorised migration role, never an anonymous/browser credential. All five
   versions match Supabase's applied history; do not rerun an applied version.
2. Keep Supabase email confirmation enabled. Allow the site's production and
   approved preview `/signup` and `/dashboard` redirect URLs. The Confirm sign up
   template must still include the six-digit `{{ .Token }}` code. The separate
   Magic link or OTP template must include `{{ .ConfirmationURL }}` to send an
   actual dashboard link rather than just a code. An optional branded template is
   prepared in `supabase/templates/dashboard-link.html`, with suggested subject
   **Your Tall Bridge dashboard**. If using it, apply only that template and the narrow
   dashboard redirect; retain existing login/recovery settings. Configure a
   production SMTP sender where needed. Repair the Brevo authentication failure
   documented below before expecting signup emails to succeed. Supabase's email
   limits still apply;
   validate delivery and opening the link using an owned test mailbox.
3. Provision the staff review process and test isolation with two synthetic users
   in the real staging project. Review service-role access and scan/private
   download procedures. Apply appropriate account/upload abuse controls and
   storage quotas for the deployment before opening public document collection.
4. Set server-only `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and a strong
   `CRON_SECRET` in the hosting project's environment. Never put the service key
   or cron secret in a `VITE_` variable. `vercel.json` schedules the daily cleanup
   and excludes `/api/` from the SPA rewrite. Check the hosting plan supports the
   configured cron and confirm the function route works in its deployment.
5. Review the policy and the actual processor/retention arrangements, then publish
   the revision after the hosting and email checks. Use the pause variable if
   collection needs to be stopped operationally.
6. Test with synthetic data: learner, guardian, tutor with zero/three certificates,
   incomplete/invalid uploads, verified-email callbacks, a retry after network
   failure, reviewer access and the retention job. No real IDs are needed for
   these tests.

## Hosted setup status — 15 December 2026

The three onboarding migrations have been applied to project
`zpcbdutzazgfylxkjjag`. The private bucket, table RLS, function permissions and
three-calendar-month expiry rules were verified on that database. Hosted
functional checks passed using synthetic Auth/application rows inside a single
rolled-back transaction; no test accounts, application records, emails or files
were retained or sent. `scripts/onboarding-hosted-smoke.sql` now checks the new video-link flow;
an authorised administrator can run it as a whole file after the fourth migration.

Live verification found that the project's default privileges grant function
execution directly to `anon`, `authenticated` and `service_role`. Revoking only
`PUBLIC` did not remove those grants. The follow-up migrations explicitly revoke
all four sources before granting the intended callers. Cleanup is server-only;
registration wrappers are authenticated-only; privileged implementations are in
the private schema. Local tests now reproduce these broad default privileges.
The new function-access advisor findings cleared after the fix. The two
pre-existing warnings (leaked-password protection disabled and `pg_net` in
`public`) were left outside this onboarding change.

Read-only review of the live Supabase dashboard confirmed custom SMTP is enabled,
the Confirm sign up template contains `{{ .Token }}`, the Magic link or OTP
template contains `{{ .ConfirmationURL }}`, and the main site's
`https://www.tallbridgeinstitute.com/**` redirect rule covers the dashboard.
Those settings support the new mail request without disabling verification. The
prepared branded template has not been applied. Actual mailbox delivery has not
been tested.

The currently deployed build still uses the previous default-off setting. The
refinement branch removes the banner, enables registration by default, adds the
country-code picker, updates the tutor receipt and requests learner dashboard
emails. Hosting secrets, the scheduled cleanup job, and real email/file-API
staging checks remain pending.
Vercel API access to the hosting team was unavailable at the last check; hosting
configuration still needs verification. Desktop/mobile visual review is pending
because the connected browser could not reach the local development server.

## Local verification

- `pnpm run test:language`: 515 React/DOM language, route, state and copy checks.
- `pnpm run test:onboarding`: form/auth/file/retry checks plus local PostgreSQL
  migration, RLS, manifest, verification and retention checks (109 form/service
  checks, 103 PostgreSQL checks and 27 notification checks).
- `pnpm run build`: production build.

The PostgreSQL tests run all migrations on a disposable PGlite database with small
fixtures for Supabase's auth and storage schemas. They verify SQL behaviour but
are not a test of the hosted Supabase API, delivery of real emails, physical file
storage, malware scanning, real-world guardian authority or actual hosting cron.
DOM tests do not prove browser-native focus handling or desktop/mobile pixel layout.

## Signup investigation — 16 December 2026

The previous frontend copied a remembered account into the email input and made
the input read-only. This revision removes both behaviours, provides an explicit
saved-account choice and safely switches this device before creating a new account.

Recent production Auth logs show four failed confirmation-email requests and one
failed recovery-email request with SMTP `535 5.7.8 Authentication failed`. Edge
logs also show HTTP 500 responses from `/auth/v1/signup`. A read-only dashboard
check confirmed custom SMTP is enabled with `smtp-relay.brevo.com` on port `587`.
This is an email-provider login rejection; changing frontend validation cannot
repair it. No credentials were read, replaced or placed in source control.

An account owner must verify the SMTP **Login** and use a valid Brevo **SMTP key**
in Supabase's SMTP Username/Password fields, then save. Brevo distinguishes the
SMTP key from an account password or API key; do not paste any key into chat or
source files. Follow [Brevo's SMTP authentication guidance](https://help.brevo.com/hc/en-us/articles/115000188150-Troubleshooting-Issues-with-Brevo-SMTP).
Email confirmation remains enabled. After the owner updates the sender login,
test one learner and tutor signup with an owned mailbox and check verification
delivery, completed submission and the learner dashboard email. Do not claim
delivery is fixed until those hosted checks succeed.

The owner approved publishing the fixes and applying the database update on
16 December 2026. The video-link migration has now been applied to project
`zpcbdutzazgfylxkjjag` as version `20261216140647`; the local filename matches
that applied history. The hosted synthetic smoke script passed and rolled back
all its fixtures, and authenticated-only function privileges were verified.
Security, performance and health advisor checks completed with no new findings;
the pre-existing leaked-password, payments RLS performance and `pg_net` warnings
remain outside this revision. No email or physical file API was called by the
smoke script. The frontend still needs its pull request merged and deployed,
and Brevo SMTP credentials and real mailbox delivery still need verification.

## Tutor notification revision

The contact email is saved separately from Storage in `onboarding_submissions.email`
and is now visible on the tutor receipt. The approved notification revision sends
application details, verified email/Reply-To, attachments and 24-hour document links
to the owner-selected recruitment inbox. Large applications use numbered parts.
All five migrations are applied, including notification version
`20261216211134`. Its hosted queue check passed with all fixtures rolled back. Dispatch also needs hosting secrets and
its deployment setup. See [APPLICATION_EMAILS.md](APPLICATION_EMAILS.md).

Supabase Auth SMTP was separately repaired: an authorised password-reset test
arrived in an owned inbox. PR #6 is merged and deployed. Full new-account signup
remains a separate production end-to-end check.
