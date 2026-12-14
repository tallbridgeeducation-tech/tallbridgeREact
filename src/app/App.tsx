import { useLanguage } from './i18n/LanguageProvider';
import { useEffect, type ReactNode } from 'react';
import { Routes, Route, Navigate, useLocation, useSearchParams } from 'react-router';
import '../styles/fonts.css';
import './styles/legacy-scoped.css';
import './styles/education.css';
import './styles/visual-refresh.css';
import { injectSpeedInsights } from '@vercel/speed-insights';
import HomePage from './pages/HomePage';
import SignupPage from './onboarding/SignupPage';
import PrivacyPage from './pages/PrivacyPage';
import CoursesPage from './pages/CoursesPage';
import ESLPage from './pages/ESLPage';
import VoiceoverPage from './pages/VoiceoverPage';
import PMPage from './pages/PMPage';
import AuthPage from './pages/AuthPage';
import PaymentPage from './pages/PaymentPage';
import DashboardPage from './pages/DashboardPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import KidsPage from './pages/KidsPage';
import BusinessPage from './pages/BusinessPage';
import TutorsPage from './pages/TutorsPage';
import RouteEffects from './design/RouteEffects';
import Lizzy from './design/Lizzy';
import Nav from './components/Nav';
import Footer from './components/Footer';
import { AccountLanguageMenu } from './i18n/LanguageSelector';

function Legacy({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  return <div className="tb-legacy">{['/auth', '/forgot-password', '/reset-password', '/payment', '/dashboard'].includes(pathname) && <AccountLanguageMenu />}{children}</div>;
}

// Keep source-design links working through the original SPA router.
function DesignLinkRedirect() {
  const { pathname, search, hash } = useLocation();
  const params = new URLSearchParams(search);
  const pages: Record<string, string> = { '/index.html': '/', '/kids.html': '/kids', '/business.html': '/business', '/tutors.html': '/tutors', '/kids-tutors.html': '/kids/tutors', '/student.html': '/dashboard' };
  let target = pages[pathname] || '/';
  if (pathname === '/account.html') {
    const view = params.get('view'); params.delete('view');
    target = view === 'reset' ? '/forgot-password' : '/auth';
    if (view !== 'reset') params.set('mode', view === 'login' ? 'login' : 'signup');
  }
  const tutor = params.get('tutor');
  if (tutor && (target === '/tutors' || target === '/kids/tutors')) { target += '/' + encodeURIComponent(tutor); params.delete('tutor'); }
  return <Navigate replace to={`${target}${params.size ? '?' + params : ''}${hash}`} />;
}

function NotFound() {
  const { t } = useLanguage(); return <div className="tb-design"><Nav /><main className="tutor-main"><h1>{t("Page not found")}</h1><p>{t("Use the menu to explore Tall Bridge.")}</p></main><Footer /></div>; }

function AuthEntry() {
  const [params] = useSearchParams();
  return params.get('mode') === 'signup' && !params.get('course') ? <SignupPage /> : <Legacy><AuthPage /></Legacy>;
}

export default function App() {
  useEffect(() => { injectSpeedInsights(); }, []);
  return <><RouteEffects /><Routes>
    <Route path="/" element={<HomePage />} />
    <Route path="/privacy" element={<PrivacyPage />} />
    <Route path="/privacy.html" element={<PrivacyPage />} />
    <Route path="/kids" element={<KidsPage />} />
    <Route path="/business" element={<BusinessPage />} />
    <Route path="/tutors" element={<TutorsPage />} />
    <Route path="/tutors/:tutorId" element={<TutorsPage />} />
    <Route path="/kids/tutors" element={<TutorsPage kids />} />
    <Route path="/kids/tutors/:tutorId" element={<TutorsPage kids />} />
    <Route path="/courses" element={<Legacy><CoursesPage /></Legacy>} />
    <Route path="/courses/esl" element={<Legacy><ESLPage /></Legacy>} />
    <Route path="/courses/voiceover" element={<Legacy><VoiceoverPage /></Legacy>} />
    <Route path="/courses/pm" element={<Legacy><PMPage /></Legacy>} />
    <Route path="/organisation" element={<BusinessPage />} />
    <Route path="/about" element={<Navigate to="/#about" replace />} />
    <Route path="/auth" element={<AuthEntry />} />
    <Route path="/signup" element={<SignupPage />} />
    <Route path="/forgot-password" element={<Legacy><ForgotPasswordPage /></Legacy>} />
    <Route path="/reset-password" element={<Legacy><ResetPasswordPage /></Legacy>} />
    <Route path="/payment" element={<Legacy><PaymentPage /></Legacy>} />
    <Route path="/dashboard" element={<Legacy><DashboardPage /></Legacy>} />
    {['index', 'kids', 'business', 'tutors', 'kids-tutors', 'account', 'student'].map(page => <Route key={page} path={`/${page}.html`} element={<DesignLinkRedirect />} />)}
    <Route path="*" element={<NotFound />} />
  </Routes><Lizzy /></>;
}
