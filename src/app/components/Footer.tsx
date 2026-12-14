import { useLanguage } from '../i18n/LanguageProvider';
import { Link } from 'react-router';
import Brand from '../design/Brand';

export const supportHref = 'https://wa.me/message/MUXNECAUEGQRH1';
const tutorMessage = 'Hi Tall Bridge Education! I’m interested in joining your team as an English tutor. My name is [Name], and I teach [age groups or levels]. How do I get started?';
const tutorApplicationHref = `https://wa.me/2348164591710?text=${encodeURIComponent(tutorMessage)}`;
export default function Footer() {
  const { t } = useLanguage();
  return <div className="tb-design"><footer className="site-footer">
    <div className="footer-content">
      <Brand />
      <nav aria-labelledby="footer-teachers"><h2 id="footer-teachers">{t("For teachers")}</h2>
        <a href={tutorApplicationHref}>{t("Teach with us")}</a><Link to="/courses">{t("Professional courses")}</Link>
        <Link to="/courses/esl">{t("ESL teacher training")}</Link>
      </nav>
      <nav aria-labelledby="footer-students"><h2 id="footer-students">{t("For students")}</h2>
        <Link to="/tutors">{t("Find a tutor")}</Link><Link to="/kids">{t("English for kids")}</Link>
        <Link to="/auth?mode=login">{t("Student login")}</Link><Link to="/dashboard">{t("My dashboard")}</Link>
      </nav>
      <nav aria-labelledby="footer-support"><h2 id="footer-support">{t("Support")}</h2>
        <a href={supportHref}>{t("Contact us")}</a><Link to="/business">{t("Team training")}</Link>
        <Link to="/privacy">{t("Privacy policy")}</Link>
      </nav>
    </div>
  </footer></div>;
}
