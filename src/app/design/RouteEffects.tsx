import { useEffect } from 'react';
import { useLocation } from 'react-router';

export default function RouteEffects() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    // Account callbacks own their hash (including OAuth/recovery tokens).
    if (['/auth', '/reset-password', '/forgot-password', '/payment'].includes(pathname)) return;
    const titles: Record<string, string> = {
      '/': 'English that fits your world', '/kids': 'English for Kids',
      '/business': 'English for customer support', '/tutors': 'Our Tutors',
      '/kids/tutors': 'Kids Tutors', '/courses': 'Professional courses',
    };
    if (titles[pathname]) document.title = `${titles[pathname]} | Tall Bridge Education`;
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
