import assert from 'node:assert/strict';
import { mkdtemp, rm, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { JSDOM } from 'jsdom';

const rootDir = process.cwd();
const scratch = await mkdtemp(path.join(tmpdir(), 'tallbridge-language-'));
// Vite owns esbuild; resolve through Vite for compatibility with pnpm.
const { build } = createRequire(import.meta.resolve('vite'))('esbuild');
await build({
  stdin: { contents: `export {default as App} from './src/app/App';
    export * from './src/app/i18n/LanguageProvider';
    export * as React from 'react'; export {createRoot} from 'react-dom/client';
    export {BrowserRouter} from 'react-router';
    export {normaliseQuestion} from './src/app/design/Lizzy';`, resolveDir: rootDir, loader: 'tsx' },
  bundle: true, jsx: 'automatic', format: 'esm', platform: 'browser', outfile: path.join(scratch, 'app.mjs'),
  loader: { '.css': 'empty', '.png': 'dataurl' },
  alias: { '@supabase/supabase-js': path.join(rootDir, 'tests/fixtures/supabase.mjs'), '@vercel/speed-insights': path.join(rootDir, 'tests/fixtures/speed-insights.mjs') },
  define: { 'import.meta.env': '{}', 'process.env.NODE_ENV': '"development"' },
});
const dom = new JSDOM('<html><head><title>Test</title></head><body><div id="root"></div></body></html>', {
  url: 'https://tallbridge.test/', pretendToBeVisual: true,
});
for (const key of ['window', 'document', 'navigator', 'HTMLElement', 'HTMLDialogElement', 'Node', 'localStorage', 'MutationObserver']) {
  Object.defineProperty(globalThis, key, { value: dom.window[key], configurable: true });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
// Use timers for React's scheduler so Node's MessagePorts do not keep the CLI open.
globalThis.MessageChannel = class {
  port1 = { onmessage: null };
  port2 = { postMessage: () => setTimeout(() => this.port1.onmessage?.(), 0) };
};
globalThis.requestAnimationFrame = dom.window.requestAnimationFrame.bind(dom.window);
globalThis.cancelAnimationFrame = dom.window.cancelAnimationFrame.bind(dom.window);
window.matchMedia = query => ({ matches: query.includes('min-width'), addEventListener() {}, removeEventListener() {} });
window.scrollTo = () => {};
window.HTMLMediaElement.prototype.play = () => Promise.resolve();
window.HTMLMediaElement.prototype.pause = () => {};
HTMLElement.prototype.scrollIntoView = () => {};
HTMLDialogElement.prototype.showModal = function () { this.open = true; };
HTMLDialogElement.prototype.close = function () { this.open = false; };
const app = await import(pathToFileURL(path.join(scratch, 'app.mjs')));
const { React, createRoot, App, LanguageProvider, BrowserRouter, dictionaries, createTranslator, normaliseQuestion } = app;
const { act } = React;
let root;
let checks = 0;
const check = (value, message) => { assert.ok(value, message); checks++; };
async function mount(url, { clear = true, session = null, stored = null } = {}) {
  if (root) await act(async () => root.unmount());
  globalThis.__testSession = session;
  window.history.replaceState({ test: 'retained' }, '', url);
  if (clear) localStorage.clear();
  if (stored) localStorage.setItem('tall-bridge-language', stored);
  root = createRoot(document.getElementById('root'));
  await act(async () => {
    const tree = React.createElement(BrowserRouter, null, React.createElement(LanguageProvider, null, React.createElement(App)));
    root.render(React.createElement(React.StrictMode, null, tree));
  });
}
async function selectLanguage(value) {
  const select = document.querySelector('.site-language select');
  assert.ok(select, 'Language selector is available on this screen');
  await act(async () => { select.value = value; select.dispatchEvent(new window.Event('change', { bubbles: true })); });
}
async function click(element) {
  assert.ok(element, 'Expected interactive element');
  await act(async () => element.click());
}
async function type(input, value) {
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
  await act(async () => { setter.call(input, value); input.dispatchEvent(new window.Event('input', { bubbles: true })); });
}
async function submit(form) {
  await act(async () => form.dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true })));
}
function missingText() {
  const dictionary = dictionaries.es;
  const templates = Object.keys(dictionary).filter(s => s.includes('[[X]]')).map(s => new RegExp('^' + s.split('[[X]]').map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('(.+?)') + '$'));
  const names = new Set(['Tall Bridge', 'Tall Bridge Institute', 'Institute', 'EDUCATION', 'Lizzy',
    'Nina Bello','Eli Santos','Amina Okafor','Leo Reid','Mia Tan','Sam Peters','Aya James','Rory Chen','Zuri Green',
    'Maya Bennett','Sofia Rivera','Daniel Okoro','Alex Morgan','Marcus Lee','Chisom A.','Emmanuel G.','Aderonke P.',
    'TEFL','TESOL','CELTA','DELTA','TOEFL','IELTS','Ada','Okafor','curious','brave','giggle','wonder','cheerful','patient','imagine','UTC']);
  const missing = new Set();
  function inspect(value) {
    const key = value.trim().replace(/\s+/g, ' ');
    if (!/[A-Za-z]/.test(key) || names.has(key) || dictionary[key] || templates.some(r => r.test(key))) return;
    // Literal URL examples (such as https://...) are protocol syntax.
    if (/^https?:\/\/[^\s]+$/.test(key)) return;
    if (/^[\w./+-]+@[\w.-]+$/.test(key) || /^you@example.com$/.test(key) || /^US\$\d/.test(key) || /^[A-Za-z_]+\/[A-Za-z_]+$/.test(key) || /^[A-Z]{1,3}$/.test(key)) return;
    if (/^\d/.test(key) && !/[a-z]{3}/.test(key)) return;
    if (/^(January|February|March|April|May|June|July|August|September|October|November|December) (?:\d{1,2}, )?\d{4}$/.test(key)) return;
    missing.add(key);
  }
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (!node.parentElement?.closest('script,style,[translate="no"],.lizzy-user,#country,#phoneCountry')) inspect(node.textContent);
  }
  for (const element of document.querySelectorAll('[aria-label],[placeholder],[alt],[title]')) {
    if (element.closest('[translate="no"]')) continue;
    for (const attr of ['aria-label', 'placeholder', 'alt', 'title']) inspect(element.getAttribute(attr) || '');
  }
  return [...missing];
}
// JSDOM implements a DOM, not browser layout or native modal focus.
Object.defineProperty(globalThis, 'NodeFilter', { value: window.NodeFilter, configurable: true });
try {
  const expectedKeys = Object.keys(dictionaries.es).sort();
  for (const [language, dictionary] of Object.entries(dictionaries)) {
    assert.deepEqual(Object.keys(dictionary).sort(), expectedKeys); checks++;
    for (const [key, value] of Object.entries(dictionary)) {
      assert.ok(value.trim(), `${language}: empty translation for ${key}`);
      assert.equal((key.match(/\[\[X\]\]/g) || []).length, (value.match(/\[\[X\]\]/g) || []).length, `${language}: template ${key}`);
    }
    const t = createTranslator(language);
    check(t('Today’s word is curious. It means wanting to know or learn more. I was curious about how birds find their way home.') !== 'Today’s word is curious. It means wanting to know or learn more. I was curious about how birds find their way home.', `${language}: dynamic word reply translates`);
    check(!t('curious: wanting to know or learn more. Example: I was curious about how birds find their way home.').includes('Example:'), `${language}: example template translates`);
    check(t('  Language  ').startsWith('  '), 'Surrounding spacing is retained');
    check(t('<img src=x onerror=alert(1)>') === '<img src=x onerror=alert(1)>', 'Unknown content remains plain text');
  }
  const routes = ['/signup', '/signup?role=learner', '/signup?role=tutor', '/', '/kids', '/business', '/tutors', '/kids/tutors', '/tutors/maya', '/kids/tutors/nina',
    '/courses', '/courses/esl', '/courses/voiceover', '/courses/pm', '/auth?mode=login', '/auth?mode=signup',
    '/forgot-password', '/reset-password', '/privacy', '/does-not-exist'];
  const coverage = {};
  for (const route of routes) {
    await mount(route);
    const missing = missingText();
    if (missing.length) coverage[route] = missing;
    const initialRoot = document.querySelector('main') || document.querySelector('.auth-page');
    for (const language of ['es', 'fr', 'de', 'ar', 'zh-CN', 'en']) {
      await selectLanguage(language);
      check(document.documentElement.lang === language, `${route}: language ${language}`);
      check(document.documentElement.dir === (language === 'ar' ? 'rtl' : 'ltr'), `${route}: direction`);
      check(document.querySelector('.site-language select').value === language, `${route}: selected language`);
      if (initialRoot) check(initialRoot.isConnected, `${route}: switching does not remount the page`);
    }
  }
  const session = { user: { id: 'offline-user', email: 'learner@example.test', created_at: '2026-06-12T12:00:00Z', user_metadata: { first_name: 'Test' } } };
  for (const route of ['/dashboard', '/payment?course=esl']) {
    await mount(route, { session });
    const missing = missingText().filter(s => s !== 'Test' && !s.includes('Jun'));
    if (missing.length) coverage[route] = missing;
    await selectLanguage('es');
    check(document.documentElement.lang === 'es', `${route}: authenticated text translates`);
  }
  check(Object.keys(coverage).length === 0, `All rendered copy has translations: ${JSON.stringify(coverage)}`);
  await mount('/tutors?audience=Adults+%26+business&industry=Technology&lang=es#main-content');
  await selectLanguage('fr');
  check(window.location.search.includes('lang=fr') && window.location.search.includes('industry=Technology'), 'Switch retains filters');
  check(window.location.hash === '#main-content', 'Switch retains hash');
  const filters = document.querySelectorAll('.filters select');
  await act(async () => { filters[2].value = 'Books'; filters[2].dispatchEvent(new window.Event('change', { bubbles: true })); });
  check(window.location.search.includes('lang=fr'), 'Filtering retains the newly selected locale');
  check(document.querySelectorAll('.tutor-card').length === 1, 'Translated filters retain canonical option values');
  await click(document.querySelector('.nav-group a[href="/kids"]'));
  check(document.documentElement.lang === 'fr', 'Language survives SPA navigation without a lang parameter');
  await mount('/?lang=ar');
  await click(document.querySelector('.menu-toggle'));
  check(document.querySelector('.menu-toggle').getAttribute('aria-expanded') === 'true', 'Mobile menu opens');
  check(document.querySelector('#site-menu .site-language'), 'Language selector is inside the hamburger menu');
  await selectLanguage('es');
  // Open the menu again if the URL change closed it, then check Escape focus.
  if (document.querySelector('.menu-toggle').getAttribute('aria-expanded') !== 'true') await click(document.querySelector('.menu-toggle'));
  await act(async () => document.querySelector('.site-language select').dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })));
  check(document.activeElement === document.querySelector('.menu-toggle'), 'Escape returns focus to the menu button');
  await click(document.querySelector('.lizzy-launch'));
  const input = document.querySelector('#lizzy-message');
  await type(input, 'hola'); await submit(document.querySelector('.lizzy-form'));
  check(document.querySelectorAll('.lizzy-log p').length === 3, 'Local-language greeting receives a reply');
  const userText = document.querySelector('.lizzy-user span').textContent;
  const spanishReply = document.querySelector('.lizzy-log p:last-child').textContent;
  await selectLanguage('fr');
  check(document.querySelector('.lizzy-dialog').open, 'Chat remains open during a language switch');
  check(document.querySelectorAll('.lizzy-log p').length === 3, 'Chat history is retained');
  check(document.querySelector('.lizzy-user span').textContent === userText, 'Visitor message is not rewritten');
  check(document.querySelector('.lizzy-log p:last-child').textContent !== spanishReply, 'Existing Lizzy reply is retranslated');
  await type(input, 'mot du jour'); await submit(document.querySelector('.lizzy-form'));
  check(document.querySelector('.lizzy-log p:last-child').textContent.includes('Le mot du jour'), 'French word-of-day prompt translates the reply');
  for (const value of ['hola', 'bonjour', 'hallo', 'مرحبا', '你好']) check(normaliseQuestion(value) === 'hello', 'Localized greeting intent');
  for (const value of ['pago', 'paiement', 'zahlung', 'دفع', '付款']) check(normaliseQuestion(value) === 'payment problem', 'Localized payment intent');
  await mount('/auth?mode=login&course=esl&lang=es');
  await type(document.querySelector('input[type=email]'), 'learner@example.test');
  await selectLanguage('de');
  check(document.querySelector('input[type=email]').value === 'learner@example.test', 'Entered form data survives language switching');
  await submit(document.querySelector('.auth-form'));
  check(document.querySelector('.field-error')?.textContent.includes('Passwort'), 'Validation message is localized');
  check(window.location.search.includes('course=esl'), 'Enrolment parameter remains intact');
  await click(document.querySelector('.language-menu-toggle'));
  check(document.querySelector('.language-menu-panel').dataset.open === 'true', 'Account language hamburger opens');
  await mount('/?lang=invalid', { stored: 'fr' });
  check(document.documentElement.lang === 'fr', 'Invalid URL locale falls back to a saved supported locale');
  await mount('/?lang=es', { stored: 'fr' });
  check(document.documentElement.lang === 'es', 'Supported URL locale takes precedence');
  await selectLanguage('de');
  await mount('/', { clear: false });
  check(document.documentElement.lang === 'de', 'Selected language survives a reload');
  console.log(`Passed ${checks} language, state, routing, coverage and interaction checks.`);
} finally {
  if (root) await act(async () => root.unmount());
  dom.window.close();
  await rm(scratch, { recursive: true, force: true });
}
