import { Link } from 'react-router';
import { useLanguage } from '../i18n/LanguageProvider';

export default function PrivacyNotice({ expanded = false }: { expanded?: boolean }) {
  const { t } = useLanguage();
  return <section className="onboarding-privacy" aria-labelledby={expanded ? 'onboarding-privacy-title' : undefined}>
    {expanded && <h2 id="onboarding-privacy-title">{t('Learner and tutor application privacy notice')}</h2>}
    <p>{t('Tall Bridge Education uses these details and documents only for learner registration, tutor recruitment, identity and qualification checks, and related onboarding communications.')}</p>
    <p>{t('We do not sell application data, publish identity documents or introduction videos, use them for AI training, or add applicants to marketing lists.')}</p>
    <p>{t('Your introduction video is hosted on the service you choose. You control its Public sharing settings. Deleting your application removes our saved link, not the video from that service.')}</p>
    <p>{t('For tutor recruitment, authorised staff receive your application details and documents by email, together with temporary download links. The same retention period applies to recruitment email copies and attachments.')}</p>
    {expanded ? <PrivacyDetails /> : <details><summary>{t('How we protect and use your information')}</summary><PrivacyDetails /></details>}
    {!expanded && <p><Link to="/privacy#onboarding" target="_blank" rel="noopener noreferrer">{t('Read the full privacy policy')}</Link></p>}
  </section>;
}
function PrivacyDetails() {
  const { t } = useLanguage();
  return <>
    <p><strong>{t('Children and parents')}</strong> — {t('For a learner under 18, a parent or legal guardian must register, provide their own contact details, and give permission. We review guardian authority before activating a child’s enrolment. We ask for age, not date of birth.')}</p>
    <p><strong>{t('Access and storage')}</strong> — {t('Access is limited to authorised admissions or recruitment staff and service providers acting on our instructions. Documents are held in private storage. Providers and any international transfers must have appropriate safeguards before collection is enabled.')}</p>
    <p><strong>{t('Why processing is needed')}</strong> — {t('We use the necessary details to take steps you request before enrolment or a tutor engagement. Where consent is required, including for children’s information, we obtain and record it separately. A privacy acknowledgement is not consent to marketing.')}</p>
    <p><strong>{t('How long we keep it')}</strong> — {t('Unsuccessful tutor applications and their documents are deleted three months after the recruitment decision. Unfinished upload drafts expire after seven days. Successful applicants receive an onboarding notice before any additional use or retention. Learner details are kept while registration is being arranged and then under the relevant enrolment notice.')}</p>
    <p><strong>{t('Your choices and rights')}</strong> — {t('You can ask to access, correct, or delete your information, withdraw consent where it applies, or object to or restrict processing where the law permits. Some records may need to be kept to meet a legal obligation. You can also complain to the Nigeria Data Protection Commission or your relevant local regulator.')}</p>
    <p>{t('For privacy requests, contact')} <a href="mailto:support@tallbridgeinstitute.com">support@tallbridgeinstitute.com</a>.</p>
  </>;
}
