import fs from 'node:fs';
import postcss from 'postcss';

// Regenerate after changing the original course/account/checkout stylesheet.
const source = new URL('../src/app/styles/tallbridge.css', import.meta.url);
const target = new URL('../src/app/styles/legacy-scoped.css', import.meta.url);
const ast = postcss.parse(fs.readFileSync(source, 'utf8'));
ast.walkRules(rule => {
  for (let parent = rule.parent; parent; parent = parent.parent) {
    if (parent.type === 'atrule' && /keyframes/.test(parent.name)) return;
  }
  rule.selectors = rule.selectors.map(selector => {
    if (/^(?:html|body|:root)$/.test(selector.trim())) return '.tb-legacy';
    const scoped = `:where(.tb-legacy) ${selector}`;
    const exclusion = ':not(:where(.tb-design, .tb-design *))';
    const pseudoElement = scoped.indexOf('::');
    return pseudoElement < 0 ? scoped + exclusion : scoped.slice(0, pseudoElement) + exclusion + scoped.slice(pseudoElement);
  });
});
fs.writeFileSync(target, '/* Scoped original styles; authentication and checkout markup/logic are retained. */\n' + ast.toString());
