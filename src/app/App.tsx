import { useEffect, type ReactNode } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router';
import '../styles/fonts.css';
import './styles/legacy-scoped.css';
import './styles/education.css';
import './styles/visual-refresh.css';
import { injectSpeedInsights } from '@vercel/speed-insights';
import HomePage from './pages/HomePage';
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

function Legacy({ children }: { children: ReactNode }) { return <div className="tb-legacy">{children}</div>; }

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

function NotFound() { return <div className="tb-design"><Nav /><main className="tutor-main"><h1>Page not found</h1><p>Use the menu to explore Tall Bridge.</p></main><Footer /></div>; }

export default function App() {
  useEffect(() => { injectSpeedInsights(); }, []);
  return <BrowserRouter><RouteEffects /><Routes>
    <Route path="/" element={<HomePage />} />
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
    <Route path="/auth" element={<Legacy><AuthPage /></Legacy>} />
    <Route path="/forgot-password" element={<Legacy><ForgotPasswordPage /></Legacy>} />
    <Route path="/reset-password" element={<Legacy><ResetPasswordPage /></Legacy>} />
    <Route path="/payment" element={<Legacy><PaymentPage /></Legacy>} />
    <Route path="/dashboard" element={<Legacy><DashboardPage /></Legacy>} />
    {['index', 'kids', 'business', 'tutors', 'kids-tutors', 'account', 'student'].map(page => <Route key={page} path={`/${page}.html`} element={<DesignLinkRedirect />} />)}
    <Route path="*" element={<NotFound />} />
  </Routes><Lizzy /></BrowserRouter>;
}
