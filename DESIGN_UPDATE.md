# Tall Bridge visual integration

The visual system and assets come from `tallbridgeeducation-tech/tallbridge-new` at commit `4861886ea447a0de28c1a53789ebab4efe49d5ea`. The application remains the original React 18 / TypeScript / React Router project.

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Video homepage, learning pathways, introduction and Our Formula |
| `/kids` | Kids landing page and accessible skill tabs |
| `/business` | Team training and interactive industry scenarios |
| `/tutors` | General tutor directory, including Kids filters |
| `/kids/tutors` | Dedicated Kids tutor directory |
| `/tutors/:tutorId`, `/kids/tutors/:tutorId` | Sample profiles and trial calendar |
| `/courses` and existing course detail routes | Existing professional training |
| `/auth`, `/signup`, `/forgot-password`, `/reset-password` | Supabase account flows and learner/tutor registration |
| `/payment`, `/dashboard` | Existing payment and course-access flows |

The source design's `.html` URLs redirect to the SPA routes and retain relevant query parameters. The original `/organisation` route shows the new Business page. `/about` opens the homepage introduction. Our Formula links to `/#our-formula`.

## Existing infrastructure

`AuthPage.tsx`, `ForgotPasswordPage.tsx`, `ResetPasswordPage.tsx`, `PaymentPage.tsx` and `DashboardPage.tsx` retain their account/payment logic while localizing displayed copy. `lib/supabase.ts` is unchanged. New signup/login links use `/auth?mode=signup` and `/auth?mode=login`. Existing course enrolment parameters and checkout behaviour are retained. The original visual integration did not change the database schema, payment amounts, credentials or backend endpoints. The later onboarding work below adds isolated tables and a retention endpoint. Language regression checks add a development-only test dependency.

The new account preview is intentionally not substituted for the real forms. The new source's sample student records are not mixed into the authenticated dashboard; that dashboard receives surface styling while continuing to show its existing course/account data.

## Preview boundaries

Tutor fixtures are isolated in `src/app/data/`. Profiles, availability and the US$10 trial fee are illustrative. Confirming a demo trial only stores a record with `status: 'demo'` in localStorage; it never takes payment, reserves live inventory, notifies a tutor or writes to Supabase. Connecting live tutors/lessons to the existing infrastructure is a later integration.

Lizzy remains a scripted assistant. Account and course replies point to the existing real routes; booking replies identify the preview. No model service or training is introduced. The new design's language switching is integrated as described under Site languages below.

## Styling

- `education.css`: scoped visual styles adapted from the new repository.
- `legacy-scoped.css`: scoped copy of the original stylesheet, excluding the new shared shell.
- `visual-refresh.css`: matching colours, fonts, rounded cards and controls for the old screens.
- `public/media/`: new source assets, including the Newsreader font and its licence.

After editing `tallbridge.css`, run `node scripts/scope-legacy-styles.mjs` to regenerate its scoped copy. Shared navigation and footer are React components, including a hamburger menu on every public page. Menu state resets on navigation and breakpoint changes; Escape closes it and restores focus. Tabs support arrows, Home and End. New interactions use React state and native dialogs rather than unmanaged document-wide handlers.

## Validation

- Production build passed with the existing dependency manifest.
- Original account, recovery, payment and dashboard logic retained while localizing displayed text; Supabase client unchanged.
- DOM interaction checks passed under React StrictMode: menu toggle/close/focus across nine routes, desktop breakpoint reset, Kids keyboard tabs, Business scenarios, tutor filters, profile/demo booking, scripted assistant links, original signup/login validation, unauthenticated payment redirect with course retention, source-design URL redirects and missing tutor state.
- These DOM checks do not verify pixel layout, video playback or browser-native dialog focus behaviour. Rendered desktop/mobile review remains pending because the available browser could not reach the local development server. No live account, payment transaction or production data was used.

Before merging, review desktop/mobile layouts in the hosting preview and check the original authentication and checkout with the deployment's existing configuration.

## Learner and tutor registration

Standard signup now opens learner/tutor icon cards and purpose-specific forms.
The learner path distinguishes the adult account holder from a child. The tutor
path includes a CV, up to three typed certificates, one ID and an introduction
video, with a clearly marked reference placeholder. The existing site colors,
responsive shell and six interface languages are reused.

The privacy notice names Tall Bridge Education and uses the owner's three-month
retention period for unsuccessful tutor applications. The signup refinement
enables registration by default, removes the preview banner, adds a selectable
phone calling code and a tutor document receipt, and requests a dashboard-link
email after learner registration. An operational pause remains available. The private Supabase
setup has been applied and verified; function grants account for Supabase's
default API-role privileges. See [ONBOARDING.md](docs/ONBOARDING.md) for setup,
testing and limits.

Signup now leaves email editable and offers a saved account as an explicit choice.
Using a different email preserves the form, signs out only the current device
before account creation, and verifies the new address before submission. Tutors
provide a Public HTTPS introduction-video link instead of uploading a video;
Resume, identity and up to three certificate documents remain private uploads.
The placeholder reference video stays in place. All new copy is translated.
The new privacy notice records version `onboarding-2026-12-16` and explains how
the applicant controls video sharing. The matching migration is applied and its
hosted synthetic checks passed. Production signup delivery also requires the owner to
correct Brevo's rejected SMTP login; frontend changes do not repair that setting.
See `docs/ONBOARDING.md` for the evidence, setup and verification limits.

## Site languages

The language selector now supports English, Simplified Chinese, Arabic, Spanish,
German and French. It uses the original `tallbridge-new` translations plus local
translations for the React account, course, tutor, checkout, privacy and scripted
Lizzy interfaces. There is no translation service, API key or per-visitor network
request. Translation catalogs are in `src/app/i18n/locales/`.

`LanguageProvider` sits inside the shared router. A supported `?lang=` wins over
`localStorage['tall-bridge-language']`; otherwise English is the default. Changing
language updates the current URL with a router replacement, keeping the pathname,
other query parameters, hash and history state. It does not reload or remount the
page. The choice persists when links omit `lang`, on reload, and through browser
history. If browser storage is blocked, language selection still works in-session.
Arabic sets `lang="ar"` and `dir="rtl"`; dates and time labels use the chosen locale.

At widths up to 1280px the selector is inside the hamburger menu. Account and
checkout screens have an equivalent compact language menu. Native language names
remain readable regardless of the current language. Filters keep their original
option values, so translating a label never changes the underlying filter.

All React-owned displayed copy and accessibility labels use `useLanguage().t`.
The translator uses exact catalog entries and `[[X]]` templates; unrecognised copy
falls back to English. Add new interface copy to all five catalogs together.
Names, email addresses, visitors' chat messages, prices, time-zone identifiers and
English vocabulary being taught are preserved. External payment/OAuth screens,
video/audio speech and separate sites are outside this frontend's translation
boundary. New backend error messages need catalog entries if displayed verbatim.
The old `/privacy.html` link redirects to the translated privacy notice, preserving
its search and hash. The policy wording is retained.

Lizzy remains scripted. Her greeting, interface, existing and new replies, reply
links and word-of-the-day definitions/examples follow the selected language. Topic
matching accepts common greetings, account, payment, support, course, tutor, kids
and booking terms in the supported languages. This does not introduce a generative
chat service or promise unrestricted multilingual conversation.

Validation: `pnpm run test:language` runs offline React StrictMode/DOM checks with
mocked accounts and telemetry. It covers dictionary/template consistency, rendered
copy coverage, language switching on public/account/checkout routes, direction,
retained page/form/chat state, filters, navigation, stored preferences, menu and
Escape interactions, and translated dynamic replies. `pnpm run build` checks the
production bundle. DOM checks do not establish pixel layout or native modal focus;
a real desktop/mobile visual review is still required before release. The only
new dependency is the development-only DOM test runner `jsdom`.

## Tutor reference and notifications

The supplied YouTube reference replaces the placeholder, and tutor receipts show
the contact email. A private queue and server worker deliver saved application
details, verified email/Reply-To, attachments and 24-hour document links to the
authorised recruitment inbox. Large applications use numbered emails. Email-copy
retention remains a staff responsibility. The full admin dashboard is a later
phase. See [APPLICATION_EMAILS.md](docs/APPLICATION_EMAILS.md) for deployment setup.
