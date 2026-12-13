import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const source = fs.readFileSync(new URL('../src/i18n/locales.ts', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;

function loadLocaleModule({ saved, languages = ['en-US'], pathname = '/' } = {}) {
  const exports = {};
  const localStorage = {
    getItem: (key) => key === 'app_locale' ? saved ?? null : null,
  };
  const env = {
    exports,
    require: (name) => {
      assert.equal(name, 'react-router-dom');
      return { useParams: () => ({ locale: 'es' }) };
    },
    window: { localStorage, navigator: { languages, language: languages[0] ?? 'en-US' }, location: { pathname } },
    Intl,
  };
  vm.runInNewContext(compiled, env);
  return exports;
}

test('browser language preferences map to supported locale identifiers', () => {
  const locales = loadLocaleModule();
  assert.equal(locales.matchLocale('es-MX'), 'es');
  assert.equal(locales.matchLocale('zh-TW'), 'zh-CN');
  assert.equal(locales.matchLocale('fr-FR'), undefined);
  assert.equal(locales.preferredLocale(), 'en');
});

test('an explicit saved choice wins over browser preferences', () => {
  const locales = loadLocaleModule({ saved: 'ru', languages: ['ja-JP', 'en-US'] });
  assert.equal(locales.preferredLocale(), 'ru');
});

test('a locale in a direct URL initializes that language before rendering', () => {
  const locales = loadLocaleModule({ saved: 'ru', pathname: '/es/docs' });
  assert.equal(locales.initialLocale(), 'es');
});

test('legacy localized paths retain their path, query and fragment', () => {
  const locales = loadLocaleModule();
  assert.equal(locales.localizedPath('/ja/docs?step=2#image', 'es'), '/es/docs?step=2#image');
  assert.equal(locales.localizedPath('/about', 'hi'), '/hi/about');
});

test('formatters use locale-specific number and date conventions', () => {
  const locales = loadLocaleModule();
  assert.equal(locales.formatNumber(1234.5, 'es'), '1234,5');
  assert.match(locales.formatDate(new Date('2026-01-02T00:00:00Z'), 'ja'), /2026/);
});
