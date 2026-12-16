# Tutor reference and application emails

The owner's reference is https://youtu.be/mo4vSeuSFwk. The tutor form loads its
YouTube player only after a visitor chooses to watch and includes a direct link
as fallback. Mobile players have a minimum height of 200px. The applicant still
provides their own public introduction-video URL.

## Email and documents

The verified applicant email is already saved in
`public.onboarding_submissions.email`, separate from uploaded Storage objects.
A live aggregate check confirmed that the submitted tutor and learner records
both have saved email addresses. The tutor receipt now displays the contact email.

The owner authorised **tallbridgeeducation@gmail.com** as the recruitment inbox
and requested applicant details, email, document attachments and download links.
The server fixes that recipient; browser and webhook payloads cannot replace it.
Reply-To and the displayed email come from the saved, verified account address.

Every notification contains the tutor's name, email, phone, residence, adult
declaration, identity type, qualifications, introduction-video URL, Public-sharing
declaration, WAT submission time, privacy version and application reference.
Resume, identity and certificates are attached, and all documents receive private
download links valid for 24 hours. Anyone holding a link can access its document
until expiry; staff should keep these links within the recruitment team.

Brevo limits transactional messages to 20 MB including content and attachments.
The worker groups original file bytes into batches of at most 10 MiB, leaving room
for encoding. Five maximum-size documents become three numbered emails. Every
part includes the full details and all links. A large video uploaded by a cached
older form remains link-only when it exceeds the attachment budget.

The notice uses `onboarding-2026-12-16-notifications` and explains staff email
copies. The three-month retention period after an unsuccessful decision applies
to those copies too. Staff must delete inbox attachments and downloaded files;
database cleanup cannot remove Gmail messages, provider backups or downloaded
copies. Expiring a link does not revoke an attachment already received.

## Private delivery queue

Finalised tutor submissions queue one job in the private
`onboarding_internal.notification_jobs` table. Drafts and learner registrations
do not create tutor emails. A best-effort database webhook carries only the
application reference to `/api/onboarding-notify`, protected by a shared secret
held in Vault and the server environment.

The worker uses service-only RPCs, a five-minute lease and per-part checkpoints.
It fetches saved details, creates temporary Storage links and lets Brevo fetch
attachments through those links. File bytes never pass through a Vercel request
or response body. Retries resume the next unsent part. Stable provider idempotency
keys reduce duplicates inside Brevo's deduplication window; exactly-once delivery
is not guaranteed after an ambiguous failure beyond that window.

Supabase Cron retries pending jobs every five minutes, with a bounded fallback
in the existing daily maintenance endpoint. Missing sender configuration leaves
jobs pending. A provider outage does not undo a submitted application. Failures
store short error categories, without applicant details, secrets or signed URLs.
Reviewed or withdrawn applications are excluded. Application deletion cascades
to its job. The migration does not backfill older submissions automatically.

## Deployment

The owner approved the pull request and database migration. Dispatch remains
disabled until hosting credentials are configured and the worker is deployed.
The connected Vercel account lacked Tall Bridge team access, and the browser
fallback reached a sign-in page. Use the account that owns the Tall Bridge team.

1. The notification migration `20261216211134_tutor_application_notifications.sql`
   is applied. Its hosted synthetic queue check passed and rolled back all
   fixtures. Existing open forms remain supported. Do not rerun that version.
2. Set server-only `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `BREVO_API_KEY`,
   `ONBOARDING_WEBHOOK_SECRET` and the existing `CRON_SECRET` in Vercel.
   The sender defaults to `support@tallbridgeinstitute.com`; optionally override
   with `ONBOARDING_NOTIFICATION_FROM`. Never use `VITE_` prefixes for secrets.
   The Brevo API key is separate from the SMTP key used by Supabase Auth. Enter it
   directly into platform secret settings, never into chat or repository files.
3. Store the same strong random webhook secret in Vault under
   `onboarding_notification_webhook` and the server's `ONBOARDING_WEBHOOK_SECRET`.
4. Deploy the worker and run `supabase/setup/tutor-notification-dispatch.sql` as
   an administrator to enable the fixed production endpoint and five-minute
   retry job. The project's Vault, pg_net and pg_cron extensions are installed.
5. Send a clearly labelled synthetic test to the authorised recruitment inbox.
   Verify inbox arrival, attachments, Reply-To, multipart delivery, link expiry
   and retries. Use synthetic documents rather than real identification.

`scripts/onboarding-notification-hosted-smoke.sql` verifies queue permissions,
leases, checkpoints and retention in one rolled-back synthetic transaction,
before dispatch is enabled. It does not send mail or test physical file delivery.
`scripts/onboarding-hosted-smoke.sql` separately covers onboarding behaviour.

## Verification and limits

The recovered implementation is rechecked with the form/service tests, disposable
PostgreSQL tests, mocked email/webhook tests, language checks and production build.
Local PostgreSQL fixtures do not execute Vault, pg_net or Cron. Hosted setup still
needs its own verification. Provider acceptance is distinct from inbox arrival.
The preview uses synthetic data and no working document links.

## Later admin dashboard

This remains a separate phase: each admitted teacher has a profile linked to shared
student, enrolment and class records. Those records can support assigned students,
class history and totals. Staff roles, admission decisions and activity definitions
need their own design. This change grants no tutor or administrator role.

References: https://supabase.com/docs/guides/functions/schedule-functions ;
https://supabase.com/docs/reference/javascript/storage-from-createsignedurl ;
https://developers.brevo.com/reference/send-transac-email ;
https://help.brevo.com/hc/en-us/articles/4402811730962-Add-an-attachment-to-a-transactional-email ;
https://developers.google.com/youtube/player_parameters

The recovered checks passed: 109 form/service, 103 local PostgreSQL, 27 email/handler,
and 515 language checks (754 total), plus the production build. The extra
PostgreSQL check exercises the hosted notification smoke script locally.

## Applied database verification

The notification migration was approved and applied on 16 December 2026.
The hosted smoke check verified draft exclusion, server-only claims, verified
email and manifest retrieval, leases, per-part progress, backoff and retention
cascade. All synthetic rows were rolled back. Security, performance and health
checks completed with no new findings. The existing leaked-password, payments
RLS performance and pg_net placement warnings are outside this change.
No real applicant information, email or physical file API was used in the smoke
check. Dispatch remains disabled pending hosting credentials, deployment and
setup; no notifications have been sent by this revision.
