import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const html = readFileSync('dist/index.html', 'utf8').replaceAll('&#39;', "'");
const csp = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/i)?.[1];
assert.ok(csp, 'Falta la política de seguridad en dist');
assert.ok(html.indexOf(csp) < html.indexOf('<script'));
const directives = csp.split(';').map(d => d.trim());
for (const rule of [
  "default-src 'none'", "script-src 'self'", "style-src 'self'", "font-src 'self'",
  "connect-src 'none'", "form-action 'none'", "base-uri 'none'", "object-src 'none'",
]) assert.ok(directives.includes(rule), rule);
assert.doesNotMatch(html, /unsafe-inline|unsafe-eval|<script[^>]*>\s*[^<\s]/i);
assert.match(html, /<meta name="referrer" content="no-referrer"/);
const paths = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map(match => match[1]);
assert.ok(paths.some(path => path.endsWith('.js')));
assert.ok(paths.some(path => path.endsWith('.css')));
for (const path of paths) {
  if (path === 'data:,') continue;
  assert.match(path, /^\/tanque-matematico\/assets\/[\w.-]+$/);
  assert.ok(existsSync(path.replace('/tanque-matematico/', 'dist/')), path);
}
console.log('Pages OK · CSP, referencias locales y recursos de producción');
