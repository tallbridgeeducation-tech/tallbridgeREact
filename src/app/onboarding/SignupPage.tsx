import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router';
import { BookOpenCheck, GraduationCap, ArrowRight, ArrowLeft, CheckCircle2, Plus, ShieldCheck, Trash2, UploadCloud } from 'lucide-react';
import Nav from '../components/Nav';
import Footer from '../components/Footer';
import { db } from '../lib/supabase';
import { useLanguage } from '../i18n/LanguageProvider';
import { COUNTRY_CODES, CERTIFICATE_TYPES, ID_TYPES, emptyDetails, emptyFiles, fileError, validateDetails, validateFiles, type OnboardingDetails, type ApplicationFiles, type SignupRole } from './model';
import { onboardingEnabled, submitOnboarding, sendDashboardLink } from './service';
import { authMessage, createOnboardingAccount } from './auth';
import { PHONE_COUNTRIES, hasCallingCode, callingCode, internationalPhone, pastedPhone, type CountryCode } from './phone';
import PrivacyNotice from './PrivacyNotice';
import '../styles/onboarding.css';

function Field({ id, label, error, children }: { id: string; label: string; error?: string; children: ReactNode }) {
  const { t } = useLanguage();
  return <div className="onboarding-field"><label htmlFor={id}>{t(label)}</label>{children}
    {error && <p id={`${id}-error`} className="onboarding-error">{t(error)}</p>}
  </div>;
}
function FileField({ id, label, kind, value, error, onChange }: {
  id: string; label: string; kind: 'cv' | 'document'; value: File | null; error?: string;
  onChange: (file: File | null, error?: string) => void;
}) {
  const { t } = useLanguage();
  const input = useRef<HTMLInputElement>(null);
  return <Field id={id} label={label} error={error}><div className="onboarding-upload">
    <UploadCloud size={22} aria-hidden="true" />
    <input ref={input} type="file" id={id} name={id} aria-describedby={`${id}-help${error ? ` ${id}-error` : ''}`} aria-invalid={!!error}
      accept={kind === 'cv' ? '.pdf' : '.pdf,.jpg,.jpeg,.png'}
      onChange={event => {
        const file = event.target.files?.[0] || null;
        const issue = file ? fileError(file, kind) : null;
        if (issue) { event.target.value = ''; onChange(null, issue); } else onChange(file);
      }} />
    <p id={`${id}-help`}>{t(kind === 'cv' ? 'PDF · up to 5 MB' : 'PDF, JPG or PNG · up to 5 MB')}</p>
    {value && <div className="onboarding-selected-file"><span dir="auto" translate="no">{value.name}</span>
      <button type="button" onClick={() => { if (input.current) input.current.value = ''; onChange(null); }} aria-label={t('Remove selected file')}><Trash2 size={17} aria-hidden="true" /></button></div>}
  </div></Field>;
}
function CountryField({ value, onChange, error }: { value: string; onChange: (value: string) => void; error?: string }) {
  const { t, language } = useLanguage();
  const countries = useMemo(() => {
    const names = new Intl.DisplayNames([language], { type: 'region' });
    return COUNTRY_CODES.map(code => ({ code, name: names.of(code) || code })).sort((a, b) => a.name.localeCompare(b.name, language));
  }, [language]);
  return <Field id="country" label="Country of residence" error={error}><select id="country" name="country" autoComplete="country" required value={value} onChange={event => onChange(event.target.value)} aria-invalid={!!error} aria-describedby={error ? 'country-error' : undefined}>
    <option value="">{t('Choose a country')}</option>{countries.map(item => <option key={item.code} value={item.code}>{item.name}</option>)}
  </select></Field>;
}

export default function SignupPage() {
  const { t, language } = useLanguage();
  const [params, setParams] = useSearchParams();
  const selected = params.get('role');
  const role: SignupRole | null = selected === 'learner' || selected === 'tutor' ? selected : null;
  const [details, setDetails] = useState(() => emptyDetails(role || 'learner'));
  const [files, setFiles] = useState<ApplicationFiles>(emptyFiles);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [account, setAccount] = useState<{ email: string } | null>(null);
  const [savedAccountEmail, setSavedAccountEmail] = useState<string | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [view, setView] = useState<'form' | 'verify' | 'received'>('form');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<[number, number]>([0, 0]);
  const [resendAfter, setResendAfter] = useState(0);
  const [phoneCountry, setPhoneCountry] = useState<CountryCode>('US');
  const [phoneInput, setPhoneInput] = useState('');
  const [dashboardEmail, setDashboardEmail] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle');
  const [dashboardResendAfter, setDashboardResendAfter] = useState(0);
  const emailBusy = useRef(false);
  const submittedEmail = useRef<string | null>(null);
  const phoneCountries = useMemo(() => {
    const names = new Intl.DisplayNames([language], { type: 'region' });
    return PHONE_COUNTRIES.map(code => ({ code, name: names.of(code) || code })).sort((a, b) => a.name.localeCompare(b.name, language));
  }, [language]);
  const busyRef = useRef(false);
  const title = useRef<HTMLHeadingElement>(null);
  const pending = useRef<{ details: OnboardingDetails; files: ApplicationFiles } | null>(null);
  const usingSavedAccount = !!account && savedAccountEmail?.toLowerCase() === account.email.toLowerCase() && account.email.toLowerCase() === details.email.trim().toLowerCase();
  useEffect(() => {
    let active = true;
    const update = (user: { email?: string; email_confirmed_at?: string } | undefined | null) => {
      if (!active) return;
      setAccount(user?.email && user.email_confirmed_at ? { email: user.email } : null);
      if (!user?.email_confirmed_at) setSavedAccountEmail(null);
      setAuthReady(true);
    };
    db.auth.getUser().then(({ data, error }) => update(error ? null : data.user)).catch(() => update(null));
    const { data: { subscription } } = db.auth.onAuthStateChange((event, session) => {
      // Initial cached sessions are not a choice of applicant. A server lookup
      // supplies the optional saved-account choice without changing form input.
      if (event === 'INITIAL_SESSION') { if (active) setAuthReady(true); return; }
      update(session?.user);
    });
    return () => { active = false; subscription.unsubscribe(); };
  }, []);
  useEffect(() => {
    setDetails(emptyDetails(role || 'learner')); setFiles(emptyFiles());
    setSavedAccountEmail(null);
    setView('form'); setErrors({}); setError(''); pending.current = null;
    setPhoneCountry('US'); setPhoneInput(''); setDashboardEmail('idle'); setDashboardResendAfter(0);
    submittedEmail.current = null;
  }, [role]);
  useEffect(() => {
    if (!resendAfter) return;
    const timer = window.setTimeout(() => setResendAfter(value => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [resendAfter]);
  useEffect(() => {
    if (!dashboardResendAfter) return;
    const timer = window.setTimeout(() => setDashboardResendAfter(value => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [dashboardResendAfter]);
  function change<K extends keyof OnboardingDetails>(key: K, value: OnboardingDetails[K]) {
    setDetails(current => ({ ...current, [key]: value })); setErrors(current => ({ ...current, [key]: '' }));
  }
  function setFile(key: 'cv' | 'identity', value: File | null, issue = '') {
    setFiles(current => ({ ...current, [key]: value })); setErrors(current => ({ ...current, [key]: issue }));
  }
  function updatePhone(value: string, country = phoneCountry) {
    const pasted = pastedPhone(value);
    setPhoneCountry(pasted?.country || country);
    setPhoneInput(pasted?.national || value);
    change('phone', pasted?.international || internationalPhone(value, country));
  }
  async function emailDashboard() {
    if (emailBusy.current || !submittedEmail.current) return;
    emailBusy.current = true; setDashboardEmail('sending'); setDashboardResendAfter(60);
    try { await sendDashboardLink(submittedEmail.current); setDashboardEmail('sent'); }
    catch { setDashboardEmail('failed'); }
    finally { emailBusy.current = false; }
  }
  async function finish() {
    if (!pending.current) throw new Error('Complete the form again to finish registration.');
    const submittedRole = pending.current.details.role;
    const applicationEmail = pending.current.details.email;
    await submitOnboarding(pending.current.details, pending.current.files, (done, total) => setProgress([done, total]));
    pending.current = null; setFiles(emptyFiles()); setPassword(''); setConfirm(''); setCode('');
    if (submittedRole === 'learner') { submittedEmail.current = applicationEmail; await emailDashboard(); }
    setView('received'); requestAnimationFrame(() => title.current?.focus());
  }
  async function submit(event: React.FormEvent) {
    event.preventDefault(); if (busyRef.current) return;
    setError('');
    if (!onboardingEnabled) { setError('Registration is temporarily unavailable. Please try again later.'); return; }
    const issues = { ...validateDetails(details), ...(role === 'tutor' ? validateFiles(files) : {}) };
    if (!usingSavedAccount) {
      if (password.length < 8 || password.length > 128) issues.password = 'Use a password between 8 and 128 characters.';
      if (password !== confirm) issues.confirm = 'Passwords do not match.';
    }
    setErrors(issues);
    if (Object.keys(issues).length) { requestAnimationFrame(() => document.getElementById('onboarding-error-summary')?.focus()); return; }
    busyRef.current = true; setBusy(true);
    pending.current = { details: { ...details }, files: { ...files, certificates: [...files.certificates] } };
    try {
      if (usingSavedAccount) { await finish(); return; }
      const result = await createOnboardingAccount(details, password);
      setPassword(''); setConfirm('');
      if (result.session?.user.email_confirmed_at) { await finish(); return; }
      setCode(''); setView('verify'); setResendAfter(60);
    } catch (issue) { setError(issue instanceof Error ? issue.message : 'Something went wrong. Please try again.'); }
    finally { busyRef.current = false; setBusy(false); }
  }
  async function verify(event: React.FormEvent) {
    event.preventDefault(); if (busyRef.current) return;
    if (!/^\d{6}$/.test(code)) { setError('Please enter the full 6-digit code.'); return; }
    busyRef.current = true; setBusy(true); setError('');
    try {
      const expectedEmail = pending.current?.details.email || details.email;
      const current = await db.auth.getUser();
      if (!current.error && current.data.user?.email_confirmed_at && current.data.user.email?.toLowerCase() === expectedEmail.trim().toLowerCase()) { await finish(); return; }
      const result = await db.auth.verifyOtp({ email: expectedEmail, token: code, type: 'signup' });
      if (result.error) throw new Error(authMessage(result.error, 'verify'));
      await finish();
    } catch (issue) { setError(issue instanceof Error ? issue.message : 'Something went wrong. Please try again.'); }
    finally { busyRef.current = false; setBusy(false); }
  }
  const inputProps = (key: string) => ({ 'aria-invalid': !!errors[key], 'aria-describedby': errors[key] ? `${key}-error` : undefined });
  const changeRole = (next: SignupRole | null) => { const query = new URLSearchParams(params); if (next) query.set('role', next); else query.delete('role'); setParams(query); };
  return <div className="tb-design onboarding-page"><Nav /><main className="onboarding-main">
    {!role ? <>
      <div className="onboarding-heading"><p className="onboarding-eyebrow">{t('Join Tall Bridge')}</p><h1>{t('Your next chapter starts here.')}</h1><p>{t('Choose how you would like to join us.')}</p></div>
      <div className="onboarding-roles">
        <button className="onboarding-role" onClick={() => changeRole('learner')}><span className="onboarding-role-icon"><GraduationCap size={42} aria-hidden="true" /></span><h2>{t('I’m a learner')}</h2><p>{t('Register yourself or your child for English learning.')}</p><span className="onboarding-role-action">{t('Join as a learner')} <ArrowRight size={18} aria-hidden="true" /></span></button>
        <button className="onboarding-role" onClick={() => changeRole('tutor')}><span className="onboarding-role-icon"><BookOpenCheck size={42} aria-hidden="true" /></span><h2>{t('I’m a tutor')}</h2><p>{t('Apply to teach and help learners find their voice.')}</p><span className="onboarding-role-action">{t('Apply as a tutor')} <ArrowRight size={18} aria-hidden="true" /></span></button>
      </div><p className="onboarding-login">{t('Already have an account?')} <Link to="/auth?mode=login">{t('Log in')}</Link></p>
    </> : <div className="onboarding-layout">
      <aside className="onboarding-aside"><span className="onboarding-role-icon">{role === 'learner' ? <GraduationCap size={40} aria-hidden="true" /> : <BookOpenCheck size={40} aria-hidden="true" />}</span>
        <h2>{t(role === 'learner' ? 'English for your next chapter.' : 'Make a difference. Teach with us.')}</h2>
        <p>{t(role === 'learner' ? 'Tell us about the learner and the adult we should contact.' : 'Introduce yourself, share your qualifications, and show us how you teach.')}</p>
        <p className="onboarding-aside-note"><ShieldCheck size={22} aria-hidden="true" />{t('Your information is for this application and onboarding only.')}</p>
      </aside>
      <section className="onboarding-card" aria-busy={busy}>
        {view === 'received' ? <div className="onboarding-received"><CheckCircle2 size={52} aria-hidden="true" /><h1 ref={title} tabIndex={-1}>{t(role === 'learner' ? 'Registration received' : 'Application received')}</h1>
          {role === 'tutor' ? <><p>{t('Your application, documents and video link have been sent successfully. The Tall Bridge Education team will review them and get back to you shortly.')}</p><Link className="cta" to="/">{t('Go to homepage')}</Link></> : <>
            <p>{t('Your learner registration is complete. You can open your dashboard below.')}</p>
            <p role="status">{t(dashboardEmail === 'sent' ? 'We’ve sent a link to your email so you can open your dashboard.' : dashboardEmail === 'failed' ? 'Your registration is saved, but we could not send the dashboard email yet. You can open your dashboard now or try sending the email again.' : 'Sending your dashboard link...')}</p>
            <Link className="cta" to="/dashboard">{t('Go to dashboard')}</Link>
            <button className="onboarding-text-button onboarding-email-again" type="button" disabled={dashboardEmail === 'sending' || dashboardResendAfter > 0} onClick={emailDashboard}>{dashboardResendAfter ? `${t('Resend in')} ${dashboardResendAfter}s` : t('Email me a dashboard link')}</button>
          </>}
        </div> : <>
          <button className="onboarding-back" type="button" disabled={busy} onClick={() => changeRole(null)}><ArrowLeft size={17} aria-hidden="true" />{t('Choose a different role')}</button>
          <h1 ref={title} tabIndex={-1}>{t(view === 'verify' ? 'Verify your email' : role === 'learner' ? 'Learner registration' : 'Tutor application')}</h1>
          {view === 'verify' ? <form className="onboarding-form" onSubmit={verify} noValidate>
            <p>{t(role === 'learner' ? 'Enter the six-digit code sent to your email to finish registration.' : 'Enter the six-digit code sent to your email. Your documents will be uploaded only after your email is verified.')}</p>
            <Field id="verification-code" label="Verification code"><input id="verification-code" inputMode="numeric" autoComplete="one-time-code" value={code} maxLength={6} onChange={event => setCode(event.target.value.replace(/\D/g, ''))} /></Field>
            <button type="submit" className="cta" disabled={busy}>{t(busy ? 'Submitting...' : 'Verify and submit')}</button>
            <button className="onboarding-text-button" type="button" disabled={busy || resendAfter > 0} onClick={async () => {
              setError(''); setResendAfter(60);
              try { const result = await db.auth.resend({ email: pending.current?.details.email.trim() || details.email.trim(), type: 'signup' }); if (result.error) setError(authMessage(result.error, 'resend')); }
              catch { setError('The code could not be sent. Please try again later.'); }
            }}>{resendAfter ? `${t('Resend in')} ${resendAfter}s` : t('Resend code')}</button>
            <p className="onboarding-help">{t('If you follow an email verification link or leave this page, sign in and complete the form again. File selections are not saved on your device.')}</p>
          </form> : <form className="onboarding-form" onSubmit={submit} noValidate>
            {Object.values(errors).some(Boolean) && <div className="onboarding-error-summary" id="onboarding-error-summary" tabIndex={-1} role="alert"><strong>{t('Check the highlighted fields before continuing.')}</strong><ul>{Object.entries(errors).filter(([, value]) => value).map(([key, value]) => <li key={key}><a href={`#${key}`}>{t(value)}</a></li>)}</ul></div>}
            {account && <div className="onboarding-account-choice"><p>{t('A saved sign-in was found on this device. Choose an account for this registration.')}</p><p dir="auto" translate="no">{account.email}</p><div>
              <button id="useSavedAccount" className="onboarding-add" type="button" disabled={busy} onClick={() => { change('email', account.email); setSavedAccountEmail(account.email); setPassword(''); setConfirm(''); }}>{t('Use this account')}</button>
              <button id="useAnotherEmail" className="onboarding-text-button" type="button" disabled={busy} onClick={() => { change('email', ''); setSavedAccountEmail(null); setPassword(''); setConfirm(''); document.getElementById('email')?.focus(); }}>{t('Use another email')}</button>
            </div></div>}
            {role === 'learner' && <>
              <fieldset id="registeringFor" className="onboarding-choice"><legend>{t('Who are you registering?')}</legend>
                <label><input type="radio" name="registeringFor" value="self" checked={details.registeringFor === 'self'} onChange={() => change('registeringFor', 'self')} />{t('Myself')}</label>
                <label><input type="radio" name="registeringFor" value="child" checked={details.registeringFor === 'child'} onChange={() => { change('registeringFor', 'child'); change('contactName', ''); }} />{t('My child / a child in my legal care')}</label>
                {errors.registeringFor && <p id="registeringFor-error" className="onboarding-error">{t(errors.registeringFor)}</p>}
              </fieldset>
              <div className="onboarding-row"><Field id="learnerName" label="Learner’s full name" error={errors.learnerName}><input id="learnerName" name="learnerName" required maxLength={120} value={details.learnerName} onChange={event => { change('learnerName', event.target.value); if (details.registeringFor === 'self') change('contactName', event.target.value); }} {...inputProps('learnerName')} /></Field>
                <Field id="learnerAge" label="Learner’s age" error={errors.learnerAge}><input id="learnerAge" name="learnerAge" type="number" min={1} max={120} step={1} inputMode="numeric" required value={details.learnerAge} onChange={event => { change('learnerAge', event.target.value); if (event.target.value && Number(event.target.value) < 18 && details.registeringFor === 'self') { change('registeringFor', 'child'); change('contactName', ''); } }} {...inputProps('learnerAge')} /></Field></div>
            </>}
            <Field id="contactName" label={role === 'learner' && details.registeringFor === 'child' ? 'Parent / legal guardian’s full name' : 'Full name'} error={errors.contactName}><input id="contactName" name="contactName" required maxLength={120} autoComplete="name" value={details.contactName} onChange={event => change('contactName', event.target.value)} {...inputProps('contactName')} /></Field>
            {role === 'learner' && details.registeringFor === 'child' && <p className="onboarding-help">{t('Use the parent or guardian’s email and phone number below, not the child’s.')}</p>}
            <Field id="email" label="Email address" error={errors.email}><input id="email" name="email" type="email" autoComplete="email" required maxLength={254} value={details.email} onChange={event => { setSavedAccountEmail(null); change('email', event.target.value); }} {...inputProps('email')} /></Field>
            <CountryField value={details.country} onChange={value => { change('country', value); if (hasCallingCode(value)) updatePhone(phoneInput, value); }} error={errors.country} />
            <Field id="phone" label="Phone number" error={errors.phone}><div className="onboarding-phone" dir="ltr">
              <select id="phoneCountry" aria-label={t('Phone country code')} value={phoneCountry} onChange={event => updatePhone(phoneInput, event.target.value as CountryCode)}>
                {phoneCountries.map(item => <option key={item.code} value={item.code}>{callingCode(item.code)} · {item.name}</option>)}
              </select>
              <input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel-national" placeholder={t('Phone number')} required maxLength={25} value={phoneInput} onChange={event => updatePhone(event.target.value)} {...inputProps('phone')} />
            </div><p className="onboarding-help">{t('You can choose a different country code for your phone number.')}</p></Field>
            {role === 'tutor' && <>
              <hr /><h2>{t('Your documents')}</h2><p className="onboarding-help">{t('Upload your resume, up to three certificates and one identity document, then add a public link to your introduction video. Uploaded documents stay private.')}</p>
              <FileField id="cv" label="Resume" kind="cv" value={files.cv} error={errors.cv} onChange={(file, issue) => setFile('cv', file, issue)} />
              <fieldset id="certificates" className="onboarding-certificates"><legend>{t('Qualifications and certificates')}</legend><p className="onboarding-help">{t('Optional · up to three certificates. Choose a qualification, then attach its certificate.')}</p>
                {files.certificates.map((certificate, index) => <div className="onboarding-certificate" key={certificate.id}><div className="onboarding-certificate-heading"><h3>{t('Certificate')} {index + 1}</h3><button type="button" className="onboarding-text-button" aria-label={`${t('Remove certificate')} ${index + 1}`} onClick={() => { setFiles(current => ({ ...current, certificates: current.certificates.filter(item => item.id !== certificate.id) })); setErrors(current => { const next = { ...current }; delete next[`certificate-${certificate.id}`]; return next; }); }}><Trash2 size={16} aria-hidden="true" />{t('Remove')}</button></div>
                  <Field id={`certificate-${certificate.id}`} label="Qualification type" error={errors[`certificate-${certificate.id}`]}><select id={`certificate-${certificate.id}`} value={certificate.type} onChange={event => setFiles(current => ({ ...current, certificates: current.certificates.map(item => item.id === certificate.id ? { ...item, type: event.target.value } : item) }))}>
                    <option value="">{t('Choose a qualification')}</option>{CERTIFICATE_TYPES.map(value => <option key={value} value={value}>{t(value)}</option>)}
                  </select></Field>
                  {certificate.type && <FileField id={`certificate-file-${certificate.id}`} label="Certificate document" kind="document" value={certificate.file} onChange={(file, issue) => { setFiles(current => ({ ...current, certificates: current.certificates.map(item => item.id === certificate.id ? { ...item, file } : item) })); setErrors(current => ({ ...current, [`certificate-${certificate.id}`]: issue || '' })); }} />}
                </div>)}
                <button className="onboarding-add" type="button" disabled={files.certificates.length >= 3} onClick={() => setFiles(current => current.certificates.length >= 3 ? current : { ...current, certificates: [...current.certificates, { id: crypto.randomUUID(), type: '', file: null }] })}><Plus size={17} aria-hidden="true" />{t('Add a certificate')} ({files.certificates.length}/3)</button>
              </fieldset>
              <Field id="identityType" label="Means of identification" error={errors.identityType}><select id="identityType" required value={details.identityType} onChange={event => change('identityType', event.target.value)} {...inputProps('identityType')}><option value="">{t('Choose one type of identification')}</option>{ID_TYPES.map(value => <option key={value} value={value}>{t(value)}</option>)}</select></Field>
              <FileField id="identity" label="Identity document — one file only" kind="document" value={files.identity} error={errors.identity} onChange={(file, issue) => setFile('identity', file, issue)} />
              <section className="onboarding-video-guide"><h2>{t('Your introduction video')}</h2><p>{t('Introduce yourself, share who you teach, and demonstrate a short, friendly teaching moment. Aim for one to two minutes. Do not show identity documents or personal contact details in the video.')}</p>
                <video controls playsInline preload="none" poster="/media/tutor-video-reference.svg" aria-label={t('Placeholder introduction video reference')}><source src="/media/tutor-video-reference.mp4" type="video/mp4" /></video>
                <p className="onboarding-help">{t('Placeholder only. The introduction-video reference will be added here.')}</p>
              </section>
              <Field id="introductionVideoUrl" label="Introduction video link" error={errors.introductionVideoUrl}><input id="introductionVideoUrl" name="introductionVideoUrl" type="url" inputMode="url" required maxLength={2048} dir="ltr" placeholder="https://..." value={details.introductionVideoUrl} onChange={event => change('introductionVideoUrl', event.target.value)} aria-describedby={`introductionVideoUrl-help${errors.introductionVideoUrl ? ' introductionVideoUrl-error' : ''}`} aria-invalid={!!errors.introductionVideoUrl} /></Field>
              <p id="introductionVideoUrl-help" className="onboarding-help">{t('Set your video sharing to Public so anyone with the link can watch without signing in. Test it in a private browser window before submitting.')}</p>
              <label className="onboarding-check"><input id="videoIsPublic" type="checkbox" checked={details.videoIsPublic} onChange={event => change('videoIsPublic', event.target.checked)} {...inputProps('videoIsPublic')} />{t('I have set this video to Public, and the link opens without signing in.')}</label>
              {errors.videoIsPublic && <p id="videoIsPublic-error" className="onboarding-error">{t(errors.videoIsPublic)}</p>}
            </>}
            <hr /><PrivacyNotice />
            <label className="onboarding-check"><input id="privacyAccepted" type="checkbox" checked={details.privacyAccepted} onChange={event => change('privacyAccepted', event.target.checked)} {...inputProps('privacyAccepted')} />{t('I have read the privacy notice and understand how my information will be used.')}</label>
            {errors.privacyAccepted && <p id="privacyAccepted-error" className="onboarding-error">{t(errors.privacyAccepted)}</p>}
            {role === 'learner' && details.registeringFor === 'child' && <><label className="onboarding-check"><input id="guardianConsent" type="checkbox" checked={details.guardianConsent} onChange={event => change('guardianConsent', event.target.checked)} {...inputProps('guardianConsent')} />{t('I am this learner’s parent or legal guardian, am at least 18, and give permission to process their information for registration and onboarding.')}</label>{errors.guardianConsent && <p id="guardianConsent-error" className="onboarding-error">{t(errors.guardianConsent)}</p>}</>}
            {role === 'tutor' && <><label className="onboarding-check"><input id="adultApplicant" type="checkbox" checked={details.adultApplicant} onChange={event => change('adultApplicant', event.target.checked)} {...inputProps('adultApplicant')} />{t('I confirm that I am at least 18 and the information and documents belong to me.')}</label>{errors.adultApplicant && <p id="adultApplicant-error" className="onboarding-error">{t(errors.adultApplicant)}</p>}</>}
            {usingSavedAccount ? <p className="onboarding-help">{t('Your email is verified. You can submit this form using your existing account.')}</p> : <><hr /><h2>{t('Create your account')}</h2>
              <div className="onboarding-row"><Field id="password" label="Password" error={errors.password}><input id="password" type="password" autoComplete="new-password" minLength={8} maxLength={128} value={password} onChange={event => setPassword(event.target.value)} {...inputProps('password')} /></Field>
                <Field id="confirm" label="Confirm password" error={errors.confirm}><input id="confirm" type="password" autoComplete="new-password" maxLength={128} value={confirm} onChange={event => setConfirm(event.target.value)} {...inputProps('confirm')} /></Field></div></>}
            <button type="submit" className="cta onboarding-submit" disabled={busy || !authReady}>{t(busy ? 'Submitting...' : usingSavedAccount ? role === 'tutor' ? 'Submit application' : 'Submit registration' : 'Create account and continue')}<ArrowRight size={18} aria-hidden="true" /></button>
            {!usingSavedAccount && <p className="onboarding-login">{t('Already have an account?')} <Link to={`/auth?mode=login&onboarding=${role}`}>{t('Log in')}</Link> · <Link to="/forgot-password">{t('Forgot your password?')}</Link></p>}
          </form>}
          {busy && progress[1] > 0 && <p role="status">{t('Uploading files')} {progress[0]}/{progress[1]}</p>}
          {error && <p className="onboarding-error-summary" role="alert">{t(error)}</p>}
        </>}
      </section>
    </div>}
  </main><Footer /></div>;
}
