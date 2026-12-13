# Internationalization

## Architecture

The frontend uses `i18next`, `react-i18next`, and the HTTP backend. Resources live under `frontend/public/locales/<locale>/<namespace>.json` and load on demand. English is the source and fallback language. The seven locale identifiers are `en`, `zh-CN`, `ja`, `hi`, `id`, `es`, and `ru`.

The active namespaces are `common`, `navigation`, `authentication`, `chat`, `sidebar`, `docs`, `seo`, `settings`, `about`, `landing`, and `legal`. Only the shared `common` namespace is loaded at startup; feature namespaces load when their components request them. Add a namespace to `src/i18n/index.ts` and provide the matching JSON file for every locale before using it. Keep stable keys and interpolation placeholders identical across locales. Internal route names, API fields, enum values, and model identifiers remain unchanged.

## Routes and preferences

Localized routes use `/<locale>/...`; for example, `/ja/docs` and `/es/chat`. Old unprefixed paths still resolve to a locale route. The root checks an explicit browser selection first, then `navigator.languages`, and falls back to English. It does not use IP location. The language selector preserves the current route, query string, and fragment.

Anonymous selections persist in `localStorage` as `app_locale`. This application uses guest profiles identified by username; their `preferred_language` value is stored in the existing user table and updated through `/api/v1/language/<username>/`. This is a display preference, not an authentication credential.

Use `formatNumber`, `formatDate`, `formatCurrency`, and `formatPercent` from `src/i18n/locales.ts` for locale-sensitive values. User questions, uploaded text, and retrieved document excerpts remain in their original language. Chat answer generation receives the selected locale and asks the model to respond in that language.

## Add a language

1. Add the locale identifier and native display name to `src/i18n/locales.ts`.
2. Add its resource files under `public/locales/<locale>/`, preserving the English namespace and key structure.
3. Add the locale to `backend/router/serializers.py` and `backend/router/consumers.py` so preferences and chat requests accept it.
4. Add a `PAGE_CONTENT_STATUS` entry. Begin each page as `draft`; use `machine-translated` for generated copy. Set `reviewed` after a language-qualified reviewer has checked the page. Indexability is separate: published pages are indexable by default, and `PUBLIC_INDEXING_OVERRIDE` can explicitly enable a complete public route without changing its review status.
5. Add native search phrasing to the SEO resources and review canonical routes, font fallbacks, and the generated sitemap.
6. Run `npm run i18n:check` and `npm run build` from `frontend/`.

## Missing translations and status

Missing resource keys fall back to English so the interface remains usable. Fallback text does not make a page indexable. `src/i18n/contentStatus.js` stores translation review status separately from the indexability override; runtime metadata, hreflang, and the production sitemap follow `isPageIndexable`.

`src/i18n/catalogStatus.js` records the UI dictionary review state by locale. All six target catalogs are `machine-translated`; that status remains unchanged when indexing is enabled. Target landing and legal routes currently have explicit indexing overrides, while About and documentation remain excluded until they are reviewed and approved. Never mark machine-generated copy as reviewed.

## Validation and coverage

`npm run i18n:check` validates JSON, key parity, locale plural categories, empty values, unexpected unchanged English strings, and interpolation placeholders, then updates [frontend/TRANSLATION_COVERAGE.md](frontend/TRANSLATION_COVERAGE.md). The frontend build also checks generated localized SEO and sitemap output; both checks run in the translation GitHub Action. The report measures authored JSON catalog coverage; it does not count strings that remain hardcoded in React components.

When updating a key, update English first and then all locale files. Do not reuse a key whose meaning has changed. Add a new key and retire the old one only after its uses have been removed.
