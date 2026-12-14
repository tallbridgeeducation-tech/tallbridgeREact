import Nav from '../components/Nav';
import PrivacyNotice from '../onboarding/PrivacyNotice';
import Footer from '../components/Footer';
import { useLanguage } from '../i18n/LanguageProvider';

// Course-account privacy information and the dedicated onboarding notice.
export default function PrivacyPage() {
  const { t, language } = useLanguage();
  return <div className="tb-design"><Nav /><main className="tutor-main privacy-notice">
    <h1>{t('Privacy Policy')}</h1>
    <p><strong>{t('Last updated:')}</strong> {new Intl.DateTimeFormat(language, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date('2026-12-14T12:00:00Z'))}</p>
    <h2>{t('1. Information We Collect')}</h2>
    <p>{t('We collect your name, email address, and payment information when you register for courses on Tall Bridge Institute.')}</p>
    <h2>{t('2. How We Use Your Information')}</h2>
    <p>{t('We use your information to provide educational services, process payments through Paystack, and communicate with you about your courses and account.')}</p>
    <h2>{t('3. Google Authentication')}</h2>
    <p>{t('When you sign in with Google, we receive your name, email address, and profile picture. We only use this data to create and manage your account. We do not share this information with third parties.')}</p>
    <h2>{t('4. Data Storage')}</h2>
    <p>{t('Your data is stored securely using Supabase. We take reasonable measures to protect your personal information.')}</p>
    <h2>{t('5. Your Rights')}</h2>
    <p>{t('You can request to view, update, or delete your personal data by contacting us.')}</p>
    <div id="onboarding"><PrivacyNotice expanded /></div>
    <h2>{t('6. Contact Us')}</h2>
    <p>{t('Email:')} <a href="mailto:support@tallbridgeinstitute.com">support@tallbridgeinstitute.com</a></p>
    <p>{t('Website:')} <a href="https://tallbridgeinstitute.com">Tall Bridge Institute</a></p>
  </main><Footer /></div>;
}
