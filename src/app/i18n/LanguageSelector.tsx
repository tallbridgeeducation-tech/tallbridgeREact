import { useId, useRef, useState } from 'react';
import { languages, useLanguage, type Language } from './LanguageProvider';

export default function LanguageSelector() {
  const { language, setLanguage, t } = useLanguage();
  const id = useId();
  return <label className="site-language" htmlFor={id}><span>{t('Language')}</span>
    <select id={id} aria-label={t('Language')} value={language} onChange={event => setLanguage(event.target.value as Language)}>
      {languages.map(item => <option key={item.code} value={item.code} lang={item.code} translate="no">{item.label}</option>)}
    </select>
  </label>;
}

// Account/checkout screens have their own navigation. Keep a compact language
// menu available there, including after an OAuth or password-recovery callback.
export function AccountLanguageMenu() {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const id = useId();
  return <div className="tb-design account-language-menu" onKeyDown={event => {
    if (event.key === 'Escape') { setOpen(false); trigger.current?.focus(); }
  }}>
    <button ref={trigger} className="language-menu-toggle" aria-label={t('Language menu')} aria-expanded={open} aria-controls={id} onClick={() => setOpen(value => !value)}>
      <span className="hamburger" aria-hidden="true" /><span>{t('Menu')}</span>
    </button>
    <div id={id} className="language-menu-panel" data-open={open}><LanguageSelector /></div>
  </div>;
}
