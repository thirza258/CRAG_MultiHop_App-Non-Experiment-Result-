# Multilingual SEO

## URLs, metadata, and build output

English remains the canonical source. Localized routes use `/en/...`, `/zh-CN/...`, `/ja/...`, `/hi/...`, `/id/...`, `/es/...`, and `/ru/...`. The frontend still uses an SPA shell, so the production build creates a static HTML shell for each public route with its locale-specific title, description, canonical, robots policy, Open Graph locale, Twitter metadata, document language, and eligible hreflang links. Google can also update metadata after React loads.

`npm run build` runs `scripts/generate-localized-seo.mjs`. It creates route directories in `dist/` and generates `dist/sitemap.xml` from page indexability. It writes the same generated XML to `public/sitemap.xml` so the checked-in sitemap stays current; the SEO validator checks that both copies match. Private chat, login, error, and API routes are excluded. The sitemap omits `lastmod` because the repository does not track reliable per-page translation dates.

The static route shells have an empty React root and rely on JavaScript for page copy. Social crawlers that do not execute JavaScript receive the correct metadata, while a crawler that requires fully rendered page text still needs server-side rendering or prerendered content. The current build does not provide that.

## Translation status and indexability

Pages marked `published` in `frontend/src/i18n/contentStatus.js` are indexable by default. A separate `PUBLIC_INDEXING_OVERRIDE` can opt complete public routes into indexing without changing the translation review state. English public pages are published. Landing sections, privacy, and terms have localized titles, descriptions, and page copy in all six additional locales; those translations remain marked `machine-translated`, while their routes are explicitly indexable and included in reciprocal hreflang and sitemap output. About and walkthrough remain `noindex` until reviewed and approved.

Indexability is a technical publication setting, not a translation-quality claim. The target landing and legal routes were explicitly enabled at the user's request. Review their translations and legal wording with fluent, qualified reviewers before relying on them as authoritative copy.

Do not change a page to `published` until its full visible content is translated and reviewed, its internal links and image descriptions are correct, and the alternate route works directly. Hreflang output must stay reciprocal and must point only at published pages.

## Localized keyword direction

On 2026-12-13, a small public search-results wording review informed the primary search-intent phrases in the localized metadata. Examples of observed native phrasing include [与 PDF 对话](https://pocketnote.app/zh/tools/chat-with-pdf) / 向 PDF 提问 in Chinese, [PDF・文書に質問](https://localrag.app/ja) in Japanese, [PDF से सवाल पूछें](https://asaandesk.com/hi/tools/chat-pdf) in Hindi, [Tanya Dokumen PDF](https://help.kakak.ai/how-to/tanya-dokumen) and [Tanya Jawab Isi Dokumen PDF](https://mail.kaopdf.com/chat-pdf) in Indonesian, [Pregúntale a tus PDF](https://www.aulafy.net/cursos/ia-local/pdf) in Spanish, and [ИИ-поиск по документам](https://odalabs.ru/poisk-po-dokumentam/) in Russian.

These are observed wording examples, not keyword-volume research or ranking claims. No Google Ads Keyword Planner, Search Console, regional query data, or trusted volume dataset was available in this repository. Do not add search-volume estimates or describe the work as complete keyword research without that evidence. The localized metadata uses a mix of the document-question intent and the product's specific multi-hop retrieval features.

## Structured data

Published static routes receive localized `WebSite` and `WebPage` JSON-LD with `inLanguage`, canonical URL, title, and description. The homepage also describes the web app as `SoftwareApplication`, without unsupported pricing, rating, or review claims. The React-rendered walkthrough adds a localized `BreadcrumbList`; the FAQ page adds FAQ structured data after hydration. Do not add ratings, reviews, course claims, or other structured data that is not supported by visible page content.

## Validation

Run `npm run build` and inspect the generated route head and `dist/sitemap.xml`. Confirm every sitemap URL is canonical, each hreflang target returns an indexable route, private routes are absent, metadata is unique, and structured data uses the page's locale. For live crawlers and social previews, validate the deployed HTML response; a local Vite dev page does not prove production head output.
