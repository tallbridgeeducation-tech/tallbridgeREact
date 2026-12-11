import { useLanguage } from '../i18n/LanguageProvider';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import Brand from '../design/Brand';
import LanguageSelector from '../i18n/LanguageSelector';

export default function Nav() {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const location = useLocation();
  const routeParams = new URLSearchParams(location.search);
  routeParams.delete('lang');
  const routeKey = `${location.pathname}?${routeParams}${location.hash}`;
  useEffect(() => { setOpen(false); }, [routeKey]);
  useEffect(() => {
    const wide = window.matchMedia('(min-width: 1281px)');
    const close = () => setOpen(false);
    wide.addEventListener('change', close);
    return () => wide.removeEventListener('change', close);
  }, []);
  return <div className="tb-design">
    <header className="header tb-header" onKeyDown={event => {
      if (event.key === 'Escape' && open) { setOpen(false); trigger.current?.focus(); }
    }}>
      <Brand />
      <button ref={trigger} className="menu-toggle" type="button" aria-expanded={open} aria-controls="site-menu" onClick={() => setOpen(value => !value)}>
        <span className="hamburger" aria-hidden="true" /><span>{t("Menu")}</span>
      </button>
      <nav className="site-menu" id="site-menu" aria-label={t("Main navigation")} onClick={event => {
        if ((event.target as HTMLElement).closest('a')) setOpen(false);
      }}>
        <div className="nav-group">
          <NavLink to="/" end>{t("Home")}</NavLink>
          <NavLink to="/tutors">{t("Tutors")}</NavLink>
          <NavLink to="/kids">{t("Kids")}</NavLink>
          <NavLink to="/business">{t("Business")}</NavLink>
          <Link to="/#our-formula">{t("Our Formula")}</Link>
        </div>
        <div className="nav-group nav-actions">
          <LanguageSelector />
          <Link className="sign-up" to="/auth?mode=signup">{t("Sign up")}</Link>
          <Link to="/auth?mode=login">{t("Log in")}</Link>
        </div>
      </nav>
    </header>
  </div>;
}
