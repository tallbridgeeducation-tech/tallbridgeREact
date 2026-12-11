import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import es from './locales/es.json';
import fr from './locales/fr.json';
import de from './locales/de.json';
import ar from './locales/ar.json';
import zh from './locales/zh-CN.json';
import { useLocation, useNavigate } from 'react-router';

export const languages = [
  { code: 'en', label: 'English' }, { code: 'zh-CN', label: '中文' },
  { code: 'ar', label: 'العربية' }, { code: 'es', label: 'Español' },
  { code: 'de', label: 'Deutsch' }, { code: 'fr', label: 'Français' },
] as const;
export type Language = typeof languages[number]['code'];
export type Dictionary = Record<string, string>;
export const dictionaries: Record<Exclude<Language, 'en'>, Dictionary> = { es, fr, de, ar, 'zh-CN': zh };
const storageKey = 'tall-bridge-language';
const valid = (value: string | null): value is Language => languages.some(item => item.code === value);
const normalise = (value: string) => value.trim().replace(/\s+/g, ' ');
const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Templates preserve names, amounts and other interpolated values. Translation is
// rendered by React; no DOM rewriting, third-party scripts or user-data requests.
export function createTranslator(language: Language) {
  const dictionary: Dictionary = language === 'en' ? {} : dictionaries[language];
  const patterns = Object.entries(dictionary).filter(([key]) => key.includes('[[X]]')).map(([key, value]) => ({
    expression: new RegExp('^' + key.split('[[X]]').map(escape).join('(.+?)') + '$'), value,
  }));
  function text(value: string, depth = 0): string {
    const key = normalise(value);
    if (!key || language === 'en') return value;
    let translated = Object.prototype.hasOwnProperty.call(dictionary, key) ? dictionary[key] : undefined;
    if (!translated && depth < 3) {
      for (const pattern of patterns) {
        const match = key.match(pattern.expression);
        if (match) {
          let index = 0;
          translated = pattern.value.replace(/\[\[X\]\]/g, () => text(match[++index] || '', depth + 1));
          break;
        }
      }
    }
    return translated ? value.replace(value.trim(), translated) : value;
  }
  return function t<T>(value: T): T {
    if (typeof value === 'string') return text(value) as T;
    if (Array.isArray(value)) return value.map(item => t(item)) as T;
    return value;
  };
}
type Translator = ReturnType<typeof createTranslator>;
const LanguageContext = createContext<{ language: Language; setLanguage: (value: Language) => void; t: Translator } | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [language, updateLanguage] = useState<Language>(() => {
    const requested = new URLSearchParams(location.search).get('lang');
    if (valid(requested)) return requested;
    try { const stored = localStorage.getItem(storageKey); if (valid(stored)) return stored; } catch { /* Private browsing. */ }
    return 'en';
  });
  const setLanguage = useCallback((value: Language) => {
    if (!valid(value)) return;
    const params = new URLSearchParams(location.search);
    params.set('lang', value);
    // Keep the router in sync, retaining filters, enrolment and callback hashes.
    navigate({ pathname: location.pathname, search: '?' + params, hash: location.hash }, {
      replace: true, state: location.state, preventScrollReset: true,
    });
    updateLanguage(value);
  }, [location.pathname, location.search, location.hash, location.state, navigate]);
  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    try { localStorage.setItem(storageKey, language); } catch { /* Selection still works for this session. */ }
  }, [language]);
  useEffect(() => {
    const requested = new URLSearchParams(location.search).get('lang');
    if (valid(requested)) updateLanguage(requested);
  }, [location.search]);
  const t = useMemo(() => createTranslator(language), [language]);
  const value = useMemo(() => ({ language, setLanguage, t }), [language, setLanguage, t]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}
export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('useLanguage must be inside LanguageProvider');
  return context;
}
