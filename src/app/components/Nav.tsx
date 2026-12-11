import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import Brand from '../design/Brand';

export default function Nav() {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const location = useLocation();
  useEffect(() => { setOpen(false); }, [location.pathname, location.search, location.hash]);
  useEffect(() => {
    const wide = window.matchMedia('(min-width: 1061px)');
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
        <span className="hamburger" aria-hidden="true" /><span>Menu</span>
      </button>
      <nav className="site-menu" id="site-menu" aria-label="Main navigation" onClick={event => {
        if ((event.target as HTMLElement).closest('a')) setOpen(false);
      }}>
        <div className="nav-group">
          <NavLink to="/" end>Home</NavLink>
          <NavLink to="/tutors">Tutors</NavLink>
          <NavLink to="/kids">Kids</NavLink>
          <NavLink to="/business">Business</NavLink>
          <Link to="/#our-formula">Our Formula</Link>
        </div>
        <div className="nav-group nav-actions">
          <Link className="sign-up" to="/auth?mode=signup">Sign up</Link>
          <Link to="/auth?mode=login">Log in</Link>
        </div>
      </nav>
    </header>
  </div>;
}
