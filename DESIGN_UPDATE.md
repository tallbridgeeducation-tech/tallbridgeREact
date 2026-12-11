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
| `/auth`, `/forgot-password`, `/reset-password` | Existing Supabase account flows |
| `/payment`, `/dashboard` | Existing payment and course-access flows |

The source design's `.html` URLs redirect to the SPA routes and retain relevant query parameters. The original `/organisation` route shows the new Business page. `/about` opens the homepage introduction. Our Formula links to `/#our-formula`.

## Existing infrastructure

`AuthPage.tsx`, `ForgotPasswordPage.tsx`, `ResetPasswordPage.tsx`, `PaymentPage.tsx`, `DashboardPage.tsx`, and `lib/supabase.ts` retain their original implementation. New signup/login links use `/auth?mode=signup` and `/auth?mode=login`. Existing course enrolment parameters and checkout behaviour are retained. No database schema, payment amount, credential, backend endpoint, or dependency manifest changes are included.

The new account preview is intentionally not substituted for the real forms. The new source's sample student records are not mixed into the authenticated dashboard; that dashboard receives surface styling while continuing to show its existing course/account data.

## Preview boundaries

Tutor fixtures are isolated in `src/app/data/`. Profiles, availability and the US$10 trial fee are illustrative. Confirming a demo trial only stores a record with `status: 'demo'` in localStorage; it never takes payment, reserves live inventory, notifies a tutor or writes to Supabase. Connecting live tutors/lessons to the existing infrastructure is a later integration.

Lizzy remains a scripted assistant. Account and course replies point to the existing real routes; booking replies identify the preview. No model service or training is introduced. The new design's language switching is not part of this first visual integration.

## Styling

- `education.css`: scoped visual styles adapted from the new repository.
- `legacy-scoped.css`: scoped copy of the original stylesheet, excluding the new shared shell.
- `visual-refresh.css`: matching colours, fonts, rounded cards and controls for the old screens.
- `public/media/`: new source assets, including the Newsreader font and its licence.

After editing `tallbridge.css`, run `node scripts/scope-legacy-styles.mjs` to regenerate its scoped copy. Shared navigation and footer are React components, including a hamburger menu on every public page. Menu state resets on navigation and breakpoint changes; Escape closes it and restores focus. Tabs support arrows, Home and End. New interactions use React state and native dialogs rather than unmanaged document-wide handlers.

## Validation

- Production build passed with the existing dependency manifest.
- Original account, recovery, Supabase, payment and dashboard modules verified unchanged.
- DOM interaction checks passed under React StrictMode: menu toggle/close/focus across nine routes, desktop breakpoint reset, Kids keyboard tabs, Business scenarios, tutor filters, profile/demo booking, scripted assistant links, original signup/login validation, unauthenticated payment redirect with course retention, source-design URL redirects and missing tutor state.
- These DOM checks do not verify pixel layout, video playback or browser-native dialog focus behaviour. Rendered desktop/mobile review remains pending because the available browser could not reach the local development server. No live account, payment transaction or production data was used.

Before merging, review desktop/mobile layouts in the hosting preview and check the original authentication and checkout with the deployment's existing configuration.
