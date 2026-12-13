import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { isPageIndexable } from "../src/i18n/contentStatus.js";
import { absoluteUrl, docsSlugs, locales, publicRoutes, siteUrl } from "./seo-routes.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");
const localeRoot = path.join(root, "public", "locales");
const indexableLocales = (route) => locales.filter((locale) => isPageIndexable(locale, route.key));

const htmlEscape = (value) => value
  .replaceAll("&", "&amp;")
  .replaceAll("\"", "&quot;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;");
const xmlEscape = (value) => value
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;")
  .replaceAll("\"", "&quot;")
  .replaceAll("'", "&apos;");

function setTag(html, selector, create, replacement) {
  const expression = new RegExp(selector, "i");
  return expression.test(html) ? html.replace(expression, replacement) : html.replace("</head>", `${create}\n  </head>`);
}

function pageMetadata(locale, route, seo, docs) {
  if (route.slug) {
    const step = docs.steps[route.slug];
    const title = `${step.title} — ${docs.stepLabel} ${docsSlugs.indexOf(route.slug) + 1} | CRAG MultiHop RAG Docs`;
    return {
      title,
      description: docs.seoStepDescription.replace("{{number}}", String(docsSlugs.indexOf(route.slug) + 1)).replace("{{title}}", step.title),
      keywords: seo.pages.docs.keywords,
    };
  }
  const page = seo.pages[route.key];
  return { title: page.title, description: page.description, keywords: page.keywords };
}

function renderHead(template, locale, route, alternates, seo, docs) {
  const { title, description, keywords } = pageMetadata(locale, route, seo, docs);
  const url = absoluteUrl(locale, route);
  const isIndexable = indexableLocales(route).includes(locale);
  const robots = isIndexable ? "index, follow, max-image-preview:large" : "noindex, nofollow";
  let html = template.replace(/<html\s+lang="[^"]*"/i, `<html lang="${locale}"`);
  html = html.replace(/<title>[^<]*<\/title>/i, `<title>${htmlEscape(title)}</title>`);

  const metas = [
    ["name", "description", description], ["name", "keywords", keywords],
    ["name", "robots", robots], ["property", "og:type", "website"],
    ["property", "og:site_name", "CRAG MultiHop RAG"], ["property", "og:title", title],
    ["property", "og:description", description], ["property", "og:url", url],
    ["property", "og:image", `${siteUrl}/og-image.png`],
    ["property", "og:image:alt", seo.imageAlt], ["property", "og:locale", seo.openGraphLocale],
    ["name", "twitter:card", "summary_large_image"], ["name", "twitter:title", title],
    ["name", "twitter:description", description], ["name", "twitter:image", `${siteUrl}/og-image.png`],
  ];
  for (const [attr, key, value] of metas) {
    const selector = `<meta\\s+${attr}="${key}"\\s+content="[^"]*"\\s*\\/>`;
    const tag = `<meta ${attr}="${key}" content="${htmlEscape(value)}" />`;
    html = setTag(html, selector, tag, tag);
  }
  html = setTag(html, '<link\\s+rel="canonical"\\s+href="[^"]*"\\s*\\/>',
    `<link rel="canonical" href="${url}" />`, `<link rel="canonical" href="${url}" />`);

  html = html.replace(/\s*<link\s+rel="alternate"\s+hreflang="[^"]*"\s+href="[^"]*"\s*\/>/gi, "");
  const hreflangTags = alternates.map(({ language, href }) =>
    `<link rel="alternate" hreflang="${language}" href="${href}" />`,
  ).join("\n  ");
  if (hreflangTags) html = html.replace("</head>", `  ${hreflangTags}\n  </head>`);

  // Keep the static WebSite/Organization graph localized. Private or
  // untranslated pages receive no structured data and remain noindex.
  html = html.replace(/\s*<script\s+type="application\/ld\+json">[\s\S]*?<\/script>/i, "");
  if (isIndexable) {
    const websiteUrl = `${siteUrl}/${locale}/`;
    const schema = {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "WebSite",
          "@id": `${websiteUrl}#website`,
          "url": websiteUrl,
          "name": "CRAG MultiHop RAG",
          "description": seo.pages.home.description,
          "inLanguage": locale,
        },
        {
          "@type": "WebPage",
          "@id": `${url}#webpage`,
          "url": url,
          "name": title,
          "description": description,
          "inLanguage": locale,
          "isPartOf": { "@id": `${websiteUrl}#website` },
        },
        ...(route.path === "/" ? [{
          "@type": "SoftwareApplication",
          "@id": `${url}#software`,
          "name": title,
          "description": description,
          "url": url,
          "applicationCategory": "WebApplication",
          "operatingSystem": "Web browser",
          "inLanguage": locale,
          "isPartOf": { "@id": `${websiteUrl}#website` },
        }] : []),
      ],
    };
    const script = `<script type="application/ld+json">${JSON.stringify(schema)}</script>`;
    html = html.replace("</head>", `  ${script}\n  </head>`);
  }
  return html;
}

const template = await readFile(path.join(dist, "index.html"), "utf8");
const sitemapUrls = new Map();
for (const locale of locales) {
  const [seo, docs] = await Promise.all([
    readFile(path.join(localeRoot, locale, "seo.json"), "utf8").then(JSON.parse),
    readFile(path.join(localeRoot, locale, "docs.json"), "utf8").then(JSON.parse),
  ]);
  for (const route of publicRoutes) {
    const equivalents = indexableLocales(route).map((language) => ({
      language,
      href: absoluteUrl(language, route),
    }));
    equivalents.push({ language: "x-default", href: absoluteUrl("en", route) });
    const url = absoluteUrl(locale, route);
    const fileRoute = route.path === "/" ? "" : route.path.slice(1);
    const destination = path.join(dist, locale, fileRoute, "index.html");
    await mkdir(path.dirname(destination), { recursive: true });
    await writeFile(destination, renderHead(template, locale, route, equivalents, seo, docs));
    if (indexableLocales(route).includes(locale)) sitemapUrls.set(url, equivalents);
  }
}

// The unprefixed root stays as a compatibility entry point; its canonical
// destination is the English route and the SPA may select browser locale.
const englishSeo = await readFile(path.join(localeRoot, "en", "seo.json"), "utf8").then(JSON.parse);
const englishDocs = await readFile(path.join(localeRoot, "en", "docs.json"), "utf8").then(JSON.parse);
await writeFile(path.join(dist, "index.html"), renderHead(template, "en", { path: "/", key: "home" }, [
  { language: "en", href: absoluteUrl("en", { path: "/" }) },
  { language: "x-default", href: absoluteUrl("en", { path: "/" }) },
], englishSeo, englishDocs));

const sitemap = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
  ...[...sitemapUrls].map(([url, alternates]) => [
    "  <url>",
    `    <loc>${xmlEscape(url)}</loc>`,
    ...alternates.map(({ language, href }) => `    <xhtml:link rel="alternate" hreflang="${language}" href="${xmlEscape(href)}" />`),
    "  </url>",
  ].join("\n")),
  "</urlset>",
].join("\n");
await writeFile(path.join(dist, "sitemap.xml"), `${sitemap}\n`);
await writeFile(path.join(root, "public", "sitemap.xml"), `${sitemap}\n`);
console.log(`Generated localized route heads and sitemap entries for ${sitemapUrls.size} indexable pages.`);
