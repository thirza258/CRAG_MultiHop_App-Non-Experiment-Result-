import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const localeRoot = path.join(root, "public", "locales");
const locales = ["en", "zh-CN", "ja", "hi", "id", "es", "ru"];
const pluralSuffixes = new Set(["zero", "one", "two", "few", "many", "other"]);
const errors = [];
// Product terminology commonly shared with English, retained intentionally.
const allowedEnglishPassThrough = new Set([
  "authentication.email",
  "navigation.chat",
  "sidebar.chat",
  "settings.wikipedia",
]);

function flatten(value, prefix = "", out = {}) {
  for (const [key, child] of Object.entries(value)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (child && typeof child === "object" && !Array.isArray(child)) flatten(child, fullKey, out);
    else if (typeof child === "string") out[fullKey] = child;
    else errors.push(`${fullKey}: expected a string translation value`);
  }
  return out;
}

function placeholders(value) {
  return [...value.matchAll(/{{\s*([\w.-]+)\s*}}/g)].map((match) => match[1]).sort();
}

function pluralGroups(keys) {
  const groups = new Map();
  for (const key of keys) {
    const lastDot = key.lastIndexOf(".");
    const parent = lastDot < 0 ? "" : key.slice(0, lastDot + 1);
    const leaf = lastDot < 0 ? key : key.slice(lastDot + 1);
    const match = leaf.match(/^(.*)_(zero|one|two|few|many|other)$/);
    if (!match) continue;
    const groupKey = parent + match[1];
    groups.set(groupKey, [...(groups.get(groupKey) ?? []), { key, category: match[2] }]);
  }
  return groups;
}

const namespaceNames = (await readdir(path.join(localeRoot, "en")))
  .filter((file) => file.endsWith(".json"))
  .map((file) => file.slice(0, -5))
  .sort();
const coverage = {};

for (const locale of locales) {
  coverage[locale] = {};
  for (const namespace of namespaceNames) {
    const sourcePath = path.join(localeRoot, "en", `${namespace}.json`);
    const targetPath = path.join(localeRoot, locale, `${namespace}.json`);
    let source;
    try {
      source = flatten(JSON.parse(await readFile(sourcePath, "utf8")));
    } catch (error) {
      errors.push(`en/${namespace}.json: ${error.message}`);
      continue;
    }

    let target;
    try {
      target = flatten(JSON.parse(await readFile(targetPath, "utf8")));
    } catch (error) {
      errors.push(`${locale}/${namespace}.json: ${error.message}`);
      coverage[locale][namespace] = { sourceKeys: Object.keys(source).length, translatedKeys: 0, coverage: 0 };
      continue;
    }

    const sourceGroups = pluralGroups(Object.keys(source));
    const targetGroups = pluralGroups(Object.keys(target));
    const pluralMembers = new Set([...sourceGroups.values()].flat().map(({ key }) => key));
    const missing = [];
    const localeCategories = new Intl.PluralRules(locale).resolvedOptions().pluralCategories;
    const targetPluralKeysAllowed = new Set([...sourceGroups.keys()].flatMap((group) =>
      localeCategories.map((category) => `${group}_${category}`),
    ));
    const extra = Object.keys(target).filter((key) => !source[key] && !targetPluralKeysAllowed.has(key));

    for (const key of Object.keys(source)) {
      if (pluralMembers.has(key)) continue;
      if (!(key in target)) missing.push(key);
    }
    for (const key of extra) errors.push(`${locale}/${namespace}.json: unexpected key ${key}`);

    for (const [group, sourceVariants] of sourceGroups) {
      const requiredCategories = localeCategories;
      const targetVariants = new Set((targetGroups.get(group) ?? []).map(({ category }) => category));
      for (const category of requiredCategories) {
        if (!targetVariants.has(category)) missing.push(`${group}_${category}`);
      }
      const sourcePlaceholders = [...new Set(sourceVariants.flatMap(({ key }) => placeholders(source[key])))].sort();
      for (const { key } of targetGroups.get(group) ?? []) {
        if (JSON.stringify(placeholders(target[key])) !== JSON.stringify(sourcePlaceholders)) {
          errors.push(`${locale}/${namespace}.json: interpolation mismatch for ${key}`);
        }
      }
    }

    for (const [key, translation] of Object.entries(target)) {
      if (!translation.trim()) errors.push(`${locale}/${namespace}.json: empty translation for ${key}`);
      if (source[key] && JSON.stringify(placeholders(source[key])) !== JSON.stringify(placeholders(translation))) {
        errors.push(`${locale}/${namespace}.json: interpolation mismatch for ${key}`);
      }
      if (locale !== "en" && translation === source[key] && !allowedEnglishPassThrough.has(`${namespace}.${key}`)) {
        errors.push(`${locale}/${namespace}.json: unchanged English text for ${key}`);
      }
    }

    for (const key of missing) errors.push(`${locale}/${namespace}.json: missing key ${key}`);
    const total = Object.keys(source).filter((key) => !pluralMembers.has(key)).length + sourceGroups.size;
    const translated = total - missing.length;
    coverage[locale][namespace] = {
      sourceKeys: total,
      translatedKeys: Math.max(0, translated),
      coverage: total ? Math.max(0, translated) / total : 1,
    };
  }
}

const rows = locales.map((locale) => {
  const values = Object.values(coverage[locale]);
  const total = values.reduce((sum, entry) => sum + entry.sourceKeys, 0);
  const translated = values.reduce((sum, entry) => sum + entry.translatedKeys, 0);
  return `| ${locale} | ${translated}/${total} | ${total ? `${(100 * translated / total).toFixed(1)}%` : "n/a"} |`;
});
const markdown = [
  "# Translation catalog coverage",
  "",
  "This report covers keys present in the English JSON catalogs only. It does not count hardcoded strings or claim that every application page has been localized.",
  "",
  "| Locale | Catalog entries translated | Coverage |",
  "|---|---:|---:|",
  ...rows,
  "",
  "## By namespace",
  "",
  ...namespaceNames.flatMap((namespace) => [
    `### ${namespace}`,
    "",
    "| Locale | Translated | Coverage |",
    "|---|---:|---:|",
    ...locales.map((locale) => {
      const entry = coverage[locale][namespace];
      return `| ${locale} | ${entry.translatedKeys}/${entry.sourceKeys} | ${(100 * entry.coverage).toFixed(1)}% |`;
    }),
    "",
  ]),
].join("\n");

await writeFile(path.join(root, "TRANSLATION_COVERAGE.md"), markdown);
if (errors.length) {
  console.error(errors.join("\n"));
  process.exitCode = 1;
} else {
  console.log(`Validated ${namespaceNames.length} namespaces across ${locales.length} locales.`);
}
