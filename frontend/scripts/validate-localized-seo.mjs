import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { isPageIndexable } from "../src/i18n/contentStatus.js";
import { absoluteUrl, locales, publicRoutes, routeFilePath, siteUrl } from "./seo-routes.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");
const indexableFor = (route) => locales.filter((locale) => isPageIndexable(locale, route.key));
const readTag = (html, expression, label, route, locale) => {
  const match = html.match(expression);
  assert.ok(match, `${locale}${route.path}: missing ${label}`);
  return match[1];
};
const publishedUrls = new Set();
let expectedSitemapCount = 0;

for (const locale of locales) {
  const titleSet = new Set();
  const descriptionSet = new Set();
  for (const route of publicRoutes) {
    const html = await readFile(routeFilePath(dist, locale, route), "utf8");
    const title = readTag(html, /<title>([^<]+)<\/title>/i, "title", route, locale);
    const description = readTag(html, /<meta name="description" content="([^"]+)"\s*\/>/i, "description", route, locale);
    const canonical = readTag(html, /<link rel="canonical" href="([^"]+)"\s*\/>/i, "canonical", route, locale);
    const robots = readTag(html, /<meta name="robots" content="([^"]+)"\s*\/>/i, "robots", route, locale);
    const ogLocale = readTag(html, /<meta property="og:locale" content="([^"]+)"\s*\/>/i, "Open Graph locale", route, locale);
    const imageAlt = readTag(html, /<meta property="og:image:alt" content="([^"]+)"\s*\/>/i, "Open Graph image alt", route, locale);
    const expectedUrl = absoluteUrl(locale, route);
    const isIndexable = indexableFor(route).includes(locale);

    assert.match(html, new RegExp(`<html\\s+lang="${locale}"`, "i"), `${locale}${route.path}: wrong document language`);
    assert.equal(canonical, expectedUrl, `${locale}${route.path}: canonical mismatch`);
    assert.ok(title.trim() && description.trim() && imageAlt.trim(), `${locale}${route.path}: empty localized metadata`);
    assert.ok(ogLocale.startsWith(locale === "zh-CN" ? "zh_" : `${locale}_`), `${locale}${route.path}: wrong Open Graph locale`);
    assert.equal(robots.startsWith("index"), isIndexable, `${locale}${route.path}: indexability and robots disagree`);

    const alternates = [...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"\s*\/>/g)];
    const expectedAlternates = indexableFor(route);
    assert.deepEqual(alternates.map(([, language]) => language), [...expectedAlternates, "x-default"], `${locale}${route.path}: invalid hreflang set`);
    for (const [, language, href] of alternates) {
      const targetLocale = language === "x-default" ? "en" : language;
      assert.equal(href, absoluteUrl(targetLocale, route), `${locale}${route.path}: hreflang URL mismatch`);
      assert.ok(indexableFor(route).includes(targetLocale), `${locale}${route.path}: hreflang points to a non-indexable page`);
    }

    if (isIndexable) {
      assert.ok(!titleSet.has(title), `${locale}: duplicate title ${title}`);
      assert.ok(!descriptionSet.has(description), `${locale}: duplicate description on ${route.path}`);
      titleSet.add(title);
      descriptionSet.add(description);
      publishedUrls.add(expectedUrl);
      expectedSitemapCount += 1;
      const schemaText = readTag(html, /<script type="application\/ld\+json">([^<]+)<\/script>/i, "JSON-LD", route, locale);
      const schema = JSON.parse(schemaText);
      const webpage = schema["@graph"]?.find((item) => item["@type"] === "WebPage");
      const website = schema["@graph"]?.find((item) => item["@type"] === "WebSite");
      assert.ok(webpage && website, `${locale}${route.path}: WebSite/WebPage JSON-LD missing`);
      assert.equal(webpage.inLanguage, locale, `${locale}${route.path}: JSON-LD language mismatch`);
      assert.equal(webpage.url, expectedUrl, `${locale}${route.path}: JSON-LD URL mismatch`);
      assert.equal(website.inLanguage, locale, `${locale}${route.path}: WebSite language mismatch`);
      if (route.path === "/") {
        const app = schema["@graph"].find((item) => item["@type"] === "SoftwareApplication");
        assert.ok(app, `${locale}: SoftwareApplication JSON-LD missing from homepage`);
        assert.equal(app.inLanguage, locale, `${locale}: application language mismatch`);
      }
    }
  }
}

const sitemap = await readFile(path.join(dist, "sitemap.xml"), "utf8");
const sourceSitemap = await readFile(path.join(root, "public", "sitemap.xml"), "utf8");
assert.equal(sourceSitemap, sitemap, "public sitemap is out of sync with the generated sitemap");
const sitemapUrls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => url);
assert.equal(sitemapUrls.length, expectedSitemapCount, "sitemap count does not match published routes");
assert.equal(new Set(sitemapUrls).size, sitemapUrls.length, "sitemap contains duplicate URLs");
assert.deepEqual(new Set(sitemapUrls), publishedUrls, "sitemap contains noncanonical or unpublished URLs");
assert.ok(!/\/(?:chat|login|error)(?:\/|$)/.test(sitemap), "private route found in sitemap");
for (const url of sitemapUrls) {
  assert.ok(url.startsWith(siteUrl), `unexpected sitemap domain: ${url}`);
  const route = publicRoutes.find((candidate) => locales.some((locale) => absoluteUrl(locale, candidate) === url));
  assert.ok(route, `sitemap URL has no configured public route: ${url}`);
  for (const locale of indexableFor(route)) {
    assert.ok(sitemap.includes(`hreflang="${locale}" href="${absoluteUrl(locale, route)}"`), `${url}: missing sitemap alternate ${locale}`);
  }
}
console.log(`Validated localized metadata, hreflang, JSON-LD, robots, and ${sitemapUrls.length} sitemap entries.`);
