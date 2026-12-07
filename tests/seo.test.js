import test from "node:test";
import assert from "node:assert/strict";
import { access, cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { JSDOM } from "jsdom";
import { generateSite } from "../scripts/configure-seo.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const languages = ["en", "es", "pt", "de", "fr"];
const sitemapUrls = async dir => {
  const dom = new JSDOM(await readFile(join(dir, "sitemap.xml"), "utf8"), { contentType: "application/xml" });
  const urls = [...dom.window.document.querySelectorAll("url > loc")].map(el => el.textContent);
  dom.window.close();
  return urls;
};

test("the published sitemap is crawlable without JavaScript in all five languages", async () => {
  const base = `https://${(await readFile(join(root, "CNAME"), "utf8")).trim()}/`;
  const urls = await sitemapUrls(root);
  const tours = JSON.parse(await readFile(join(root, "data", "tours.json"), "utf8")).filter(item => item.published);
  assert.equal(new Set(urls).size, (6 + tours.length) * languages.length);
  assert.equal(urls.length, new Set(urls).size);
  assert.ok((await readFile(join(root, "robots.txt"), "utf8")).includes(`Sitemap: ${base}sitemap.xml`));
  const llms = await readFile(join(root, "llms.txt"), "utf8");
  assert.ok(llms.includes(`## Sitemap\n\n- [XML sitemap](${base}sitemap.xml)`));
  for (const tour of tours) {
    assert.ok(llms.includes(`[${tour.title.en}](${base}experience/${tour.slug}/)`));
  }
  const paths = new Set(urls.map(url => new URL(url).pathname));
  const titles = new Set();
  const descriptions = new Set();
  for (const url of urls) {
    assert.ok(url.startsWith(base));
    const { pathname, search } = new URL(url);
    assert.equal(search, "");
    const dom = new JSDOM(await readFile(join(root, pathname, "index.html"), "utf8"), { url });
    const doc = dom.window.document;
    const lang = doc.documentElement.lang;
    const path = lang === "en" ? pathname.slice(1) : pathname.slice(`/${lang}/`.length);
    assert.equal(doc.querySelectorAll("h1").length, 1, url);
    assert.equal(doc.querySelector("link[rel=canonical]").href, url);
    assert.equal(doc.querySelector('meta[property="og:url"]').content, url);
    assert.doesNotMatch(doc.querySelector('meta[name=robots]').content, /noindex/);
    const description = doc.querySelector('meta[name=description]').content;
    assert.ok(doc.title.trim() && !titles.has(doc.title), `Duplicate or missing title: ${url}`);
    assert.ok(description.trim() && !descriptions.has(description), `Duplicate or missing description: ${url}`);
    titles.add(doc.title);
    descriptions.add(description);
    for (const code of [...languages, "x-default"]) {
      const alt = doc.querySelector(`link[rel=alternate][hreflang="${code}"]`).href;
      assert.equal(alt, base + (code === "en" || code === "x-default" ? "" : `${code}/`) + path);
      assert.ok(urls.includes(alt));
    }
    for (const a of doc.querySelectorAll("a[href]")) {
      const target = new URL(a.href);
      if (target.origin === new URL(base).origin) assert.ok(paths.has(target.pathname), `Broken internal link ${a.href} on ${url}`);
    }
    const graph = JSON.parse(doc.querySelector('script[type="application/ld+json"]').textContent)["@graph"];
    if (path.startsWith("experience/")) {
      const trip = tours.find(tour => path === `experience/${tour.slug}/`);
      assert.equal(doc.querySelector("h1").textContent, trip.title[lang]);
      assert.ok(doc.querySelector(".booking-panel").textContent.includes(`${trip.capacity}`));
      assert.equal(graph.find(node => node["@type"] === "TouristTrip").name, trip.title[lang]);
      assert.equal(graph.find(node => node["@type"] === "BreadcrumbList").itemListElement.at(-1).item, url);
    } else if (path === "experiences/") {
      assert.deepEqual([...doc.querySelectorAll("#catalog-results h3 a")].map(el => el.textContent), tours.map(tour => tour.title[lang]));
    }
    dom.window.close();
  }
});

test("generation supports subpaths, excludes drafts and removes withdrawn tour pages", async (context) => {
  const fixture = await mkdtemp(join(tmpdir(), "tigre-seo-"));
  context.after(() => rm(fixture, { recursive: true, force: true }));
  await cp(join(root, "data"), join(fixture, "data"), { recursive: true });
  const file = join(fixture, "data", "tours.json");
  const [tour, draft] = JSON.parse(await readFile(file, "utf8"));
  tour.title.en = "River & island </script> tour";
  draft.published = false;
  await writeFile(file, JSON.stringify([tour, draft]));
  const base = "https://test.invalid/site/";
  await generateSite(fixture, base);
  const urls = await sitemapUrls(fixture);
  const llms = await readFile(join(fixture, "llms.txt"), "utf8");
  assert.equal(urls.length, 7 * languages.length);
  assert.ok(urls.every(url => url.startsWith(base) && !url.includes(draft.slug)));
  assert.ok(llms.includes(`${base}experience/${tour.slug}/`));
  assert.ok(!llms.includes(draft.slug));
  const detail = join(fixture, "experience", tour.slug, "index.html");
  const { window } = new JSDOM(await readFile(detail, "utf8"));
  assert.equal(window.document.querySelector("h1").textContent, tour.title.en);
  const graph = JSON.parse(window.document.querySelector('script[type="application/ld+json"]').textContent)["@graph"];
  assert.equal(graph.find(node => node["@type"] === "TouristTrip").name, tour.title.en);
  assert.equal(window.document.querySelector("#primary-navigation a").getAttribute("href"), "/site/");
  window.close();
  const legacy = await readFile(join(fixture, "experience", "index.html"), "utf8");
  assert.match(legacy, /noindex,follow/);
  assert.ok(legacy.includes(`href="./${tour.slug}/"`));
  await assert.rejects(generateSite(fixture, "https://example.com"), /public HTTPS site URL/);
  assert.deepEqual(await sitemapUrls(fixture), urls);
  tour.published = false;
  await writeFile(file, JSON.stringify([tour, draft]));
  await generateSite(fixture, base);
  assert.equal((await sitemapUrls(fixture)).length, 6 * languages.length);
  for (const lang of languages) {
    await assert.rejects(access(join(fixture, lang === "en" ? "" : lang, "experience", tour.slug, "index.html")), { code: "ENOENT" });
  }
});
