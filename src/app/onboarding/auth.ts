import { db } from '../lib/supabase';
import { dashboardEmailRedirect } from './service';
import type { OnboardingDetails } from './model';

type AuthIssue = { code?: string; status?: number; name?: string; message?: string };

export function authMessage(issue: AuthIssue, phase: 'signup' | 'verify' | 'resend' = 'signup'): string {
  if (issue.code === 'weak_password') return 'Choose a stronger password with uppercase and lowercase letters, a number, and a symbol.';
  if (['email_address_invalid', 'validation_failed'].includes(issue.code || '')) return 'Check your email address and password, then try again.';
  if (['user_already_exists', 'email_exists'].includes(issue.code || '')) return 'If you already have an account with this email, log in or reset your password to continue.';
  if (issue.status === 429 || ['over_email_send_rate_limit', 'over_request_rate_limit'].includes(issue.code || '')) return 'Too many email requests. Please wait before requesting another code.';
  if (['signup_disabled', 'email_provider_disabled'].includes(issue.code || '')) return 'Account signup is temporarily unavailable. Please contact support.';
  if (/sending.*(?:confirmation|email)|confirmation email/i.test(issue.message || '')) return 'We could not send your verification email. Please try again later or contact support.';
  if ((issue.status || 0) >= 500) return 'The sign-in service is temporarily unavailable. Please try again later or contact support.';
  if (issue.name === 'AuthRetryableFetchError' || /failed to fetch|network request failed/i.test(issue.message || '')) return 'We could not connect. Check your internet connection and try again.';
  if (phase === 'verify') return 'The verification code is invalid or expired. Please request a new one.';
  if (phase === 'resend') return 'The code could not be sent. Please try again later.';
  return 'Account creation is temporarily unavailable. Please try again later or contact support.';
}

export async function createOnboardingAccount(details: OnboardingDetails, password: string) {
  // Limit sign-out to this browser session; other devices and applicant files
  // remain unaffected. Supabase also clears expired/deleted sessions on 401/403.
  const signedOut = await db.auth.signOut({ scope: 'local' });
  if (signedOut.error) {
    const current = await db.auth.getSession();
    if (current.error || current.data.session) throw new Error('We could not switch accounts. Please refresh this page and try again.');
  }
  const origin = new URL(dashboardEmailRedirect(window.location.origin)).origin;
  const result = await db.auth.signUp({ email: details.email.trim(), password,
    options: { data: { full_name: details.contactName.trim() }, emailRedirectTo: `${origin}/signup?role=${details.role}` },
  });
  if (result.error) throw new Error(authMessage(result.error));
  if (!result.data.user || (Array.isArray(result.data.user.identities) && !result.data.user.identities.length && !result.data.session)) {
    throw new Error('If you already have an account with this email, log in or reset your password to continue.');
  }
  return result.data;
}
