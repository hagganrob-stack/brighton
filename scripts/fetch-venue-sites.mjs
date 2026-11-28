// Fetch a venue's own website (home page plus a few internal pages) and cache the text, like enrich.mjs does for pubs.
// Usage: node scripts/fetch-venue-sites.mjs slug=url [slug=url ...]
import fs from 'node:fs/promises';
const OUT = 'data/raw/venue-sites';
const text = (html) =>
  html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&rsquo;/g, "'").replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
async function get(u) {
  try {
    const r = await fetch(u, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; BrightonBeerGuide/1.0)' }, redirect: 'follow', signal: AbortSignal.timeout(20000) });
    if (!r.ok) return null;
    return { url: r.url, html: await r.text() };
  } catch {
    return null;
  }
}
for (const arg of process.argv.slice(2)) {
  const [slug, url] = arg.split(/=(.*)/s);
  const home = await get(url);
  if (!home) { console.log(`${slug}: could not fetch ${url}`); continue; }
  const origin = new URL(home.url).origin;
  const links = [...new Set([...home.html.matchAll(/href="([^"#]+)"/g)].map((m) => { try { return new URL(m[1], home.url).href; } catch { return null; } }).filter((h) => h && h.startsWith(origin) && /about|faq|visit|find|games|menu|events|whats|what-s|story|book|info/i.test(h)))].slice(0, 6);
  const pages = [{ url: home.url, text: text(home.html) }];
  for (const l of links) { const p = await get(l); if (p) pages.push({ url: p.url, text: text(p.html) }); }
  await fs.writeFile(`${OUT}/${slug}.json`, JSON.stringify({ website: url, fetchedAt: new Date().toISOString(), pages }, null, 1));
  console.log(`${slug}: ${pages.length} pages`);
}
