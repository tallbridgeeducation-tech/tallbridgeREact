import { useEffect } from 'react';
import { useLocation } from 'react-router';
import { useLanguage } from '../i18n/LanguageProvider';

export default function RouteEffects() {
  const { t } = useLanguage();
  const { pathname, hash } = useLocation();
  useEffect(() => {
    const titles: Record<string, string> = {
      '/': 'English that fits your world', '/kids': 'English for Kids',
      '/business': 'English for customer support', '/tutors': 'Our Tutors',
      '/kids/tutors': 'Kids Tutors', '/courses': 'Professional courses',
      '/courses/esl': 'ESL Online Teaching', '/courses/voiceover': 'Professional Voiceover',
      '/courses/pm': 'Project Management for Beginners', '/organisation': 'Team training',
      '/auth': 'Log in', '/forgot-password': 'Forgot your password?',
      '/reset-password': 'New password', '/payment': 'Secure Checkout',
      '/dashboard': 'My Dashboard', '/privacy': 'Privacy Policy', '/privacy.html': 'Privacy Policy',
    };
    if (titles[pathname]) document.title = `${t(titles[pathname])} | Tall Bridge Education`;
  }, [pathname, t]);
  useEffect(() => {
    // Account callbacks own their hash (including OAuth/recovery tokens).
    if (['/auth', '/reset-password', '/forgot-password', '/payment'].includes(pathname)) return;
    const frame = requestAnimationFrame(() => {
      if (hash) {
        const target = document.getElementById(hash.slice(1));
        target?.scrollIntoView();
        target?.focus({ preventScroll: true });
      } else window.scrollTo(0, 0);
    });
    return () => cancelAnimationFrame(frame);
  }, [pathname, hash]);
  return null;
}
