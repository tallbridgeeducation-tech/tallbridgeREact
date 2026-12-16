import { db } from '../lib/supabase';
import { PRIVACY_VERSION, publicVideoUrl, validateDetails, validateFiles, type OnboardingDetails, type ApplicationFiles } from './model';

export const onboardingEnabled = import.meta.env.VITE_ONBOARDING_ENABLED !== 'false';
export const ONBOARDING_BUCKET = 'onboarding-private';
export type Submission = { id: string; status: string; role: string };

// Documents stay in memory until email verification, then upload to the owner's
// private, pre-authorised slots. Never store applicant information in Web Storage
// or auth metadata, and never generate public object URLs.
export async function submitOnboarding(details: OnboardingDetails, files: ApplicationFiles, onProgress: (count: number, total: number) => void): Promise<Submission> {
  if (!onboardingEnabled) throw new Error('Registration is temporarily unavailable. Please try again later.');
  const errors = { ...validateDetails(details), ...(details.role === 'tutor' ? validateFiles(files) : {}) };
  if (Object.keys(errors).length) throw new Error('Check the highlighted fields before continuing.');
  const { data: { user }, error: authError } = await db.auth.getUser();
  if (authError || !user) throw new Error('Your saved sign-in has expired. Log in again or use another email.');
  if (!user.email_confirmed_at) throw new Error('Verify your email address before submitting.');
  if (user.email?.toLowerCase() !== details.email.trim().toLowerCase()) throw new Error('Use the email address of your signed-in account.');
  const uploads = details.role === 'learner' ? [] : [
    { slot: 'cv', file: files.cv!, document_type: 'CV' },
    { slot: 'identity', file: files.identity!, document_type: details.identityType },
    ...files.certificates.map((certificate, index) => ({ slot: `certificate-${index + 1}`, file: certificate.file!, document_type: certificate.type })),
  ];
  const { data, error } = await db.rpc('prepare_onboarding', {
    profile: {
      role: details.role, contact_name: details.contactName.trim(), phone: details.phone.replace(/[\s()-]/g, ''),
      country: details.country, learner_name: details.role === 'learner' ? details.learnerName.trim() : null,
      learner_age: details.role === 'learner' ? Number(details.learnerAge) : null,
      guardian: details.role === 'learner' && details.registeringFor === 'child',
      guardian_consent: details.role === 'learner' && details.registeringFor === 'child' && details.guardianConsent,
      adult_applicant: details.role === 'tutor' && details.adultApplicant,
      introduction_video_url: details.role === 'tutor' ? publicVideoUrl(details.introductionVideoUrl) : null,
      video_is_public: details.role === 'tutor' && details.videoIsPublic,
      privacy_version: PRIVACY_VERSION, privacy_accepted: details.privacyAccepted,
    },
    documents: uploads.map(({ slot, file, document_type }) => ({ slot, document_type, mime: file.type, bytes: file.size })),
  });
  if (error || !data?.id) throw new Error('Your application could not be prepared. Please try again.');
  if (data.status === 'submitted') return data;
  const plans: { slot: string; path: string }[] = data.uploads || [];
  onProgress(0, uploads.length);
  for (let index = 0; index < uploads.length; index++) {
    const upload = uploads[index];
    const plan = plans.find(item => item.slot === upload.slot);
    if (!plan || !plan.path.startsWith(`${user.id}/${data.id}/`)) throw new Error('Your application could not be prepared. Please try again.');
    const { error: uploadError } = await db.storage.from(ONBOARDING_BUCKET).upload(plan.path, upload.file, { contentType: upload.file.type, upsert: true });
    if (uploadError) throw new Error('The upload did not finish. Your files are still selected; please try again.');
    onProgress(index + 1, uploads.length);
  }
  const finalised = await db.rpc('submit_onboarding', { application_id: data.id });
  if (finalised.error || !finalised.data?.id) throw new Error('Your application was not submitted. Please try again.');
  return finalised.data;
}

// Auth delivers the link to the verified account, with a fixed same-site
// destination. No separate mail-provider key is exposed to the browser.
export function dashboardEmailRedirect(siteOrigin: string): string {
  const origin = siteOrigin === 'https://tallbridgeinstitute.com' ? 'https://www.tallbridgeinstitute.com' : siteOrigin;
  return new URL('/dashboard', origin).href;
}

export async function sendDashboardLink(expectedEmail: string): Promise<void> {
  const { data: { user }, error } = await db.auth.getUser();
  if (error || !user?.email_confirmed_at || !user.email) throw new Error('Verify your email address before submitting.');
  if (user.email.toLowerCase() !== expectedEmail.trim().toLowerCase()) throw new Error('Use the email address of your signed-in account.');
  const sent = await db.auth.signInWithOtp({
    email: user.email,
    options: { shouldCreateUser: false, emailRedirectTo: dashboardEmailRedirect(window.location.origin) },
  });
  if (sent.error) throw new Error('We could not send your dashboard email. Please try again shortly.');
}
