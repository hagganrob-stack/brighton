// Checks every post in content/blog against the blog brief. Run after `next build` to also check that
// internal links resolve in out/. Usage: node scripts/check-blog.mjs
import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';

const pubs = JSON.parse(fs.readFileSync('data/pubs.json', 'utf8'));
const venues = JSON.parse(fs.readFileSync('data/venues.json', 'utf8')).venues;
const bySlug = Object.fromEntries([...pubs, ...venues].map((p) => [p.slug, p]));
const isVenue = new Set(venues.map((v) => v.slug));
// Same weighting as lib/data.ts score(): rating shrunk towards the mean with a 50-review prior.
const downs = new Set(JSON.parse(fs.readFileSync('data/areas.json', 'utf8')).filter((a) => a.region === 'downs').map((a) => a.slug));
// lib/data.ts averages over city pubs only.
const rated = pubs.filter((p) => p.rating != null && !downs.has(p.area));
const mean = rated.reduce((s, p) => s + p.rating, 0) / rated.length;
const score = (p) => {
  if (p.rating == null) return 0;
  const v = p.reviewCount ?? 0;
  return (v / (v + 50)) * p.rating + (50 / (v + 50)) * mean;
};

const STOP = '(?:in|near|with|the|and|of|a|for|on|to|at|&)';
const tokenRe = (t) => (t.endsWith('y') ? `${t.slice(0, -1)}(?:y|ies)` : `${t}(?:s|es)?`);
const keywordRe = (kw) => new RegExp(kw.toLowerCase().split(/\s+/).map(tokenRe).join(`\\W+(?:${STOP}\\W+)*`), 'i');
const plain = (s) => s.replace(/<[^>]+\/>/g, ' ').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[#*_>`]/g, ' ').replace(/\s+/g, ' ').trim();
const BANNED = /\bnestled\b|hidden gem|\bvibrant\b|look no further|festive cheer|\bmagical\b/i;
const VISIT = /\b(I|we|I've|we've|I'd|I have|we have)\s+(visited|been to|went to|popped (in|into)|stayed (at|in)|ate (at|in)|drank (at|in)|tried|sampled|spoke to|met)\b/i;

const outDir = fs.existsSync('out') ? 'out' : null;
const resolves = (href) => {
  const p = href.split('#')[0].replace(/\/$/, '') || '/';
  if (!outDir) return true;
  return p === '/' ? fs.existsSync(`${outDir}/index.html`) : fs.existsSync(`${outDir}${p}.html`) || fs.existsSync(`${outDir}${p}/index.html`);
};

let failures = 0;
const fail = (slug, msg) => {
  failures++;
  console.log(`  ✗ ${slug}: ${msg}`);
};

const dir = 'content/blog';
for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.mdx')).sort()) {
  const src = fs.readFileSync(path.join(dir, file), 'utf8');
  const m = src.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  const slug = file.replace(/\.mdx$/, '');
  if (!m) {
    fail(slug, 'no frontmatter');
    continue;
  }
  const fm = parse(m[1]);
  const body = m[2];
  for (const k of ['title', 'description', 'slug', 'date', 'keyword']) if (!fm[k]) fail(slug, `missing ${k}`);
  if (fm.slug !== slug) fail(slug, 'slug does not match file name');
  const kw = keywordRe(fm.keyword);
  if (fm.title.length > 60) fail(slug, `title ${fm.title.length} chars`);
  if (!kw.test(fm.title)) fail(slug, 'keyword not in title');
  const h1 = fm.h1 ?? fm.title;
  if (!kw.test(h1)) fail(slug, 'keyword not in H1');
  if (h1 === fm.title) fail(slug, 'H1 is identical to the title tag');
  if (fm.description.length > 155) fail(slug, `description ${fm.description.length} chars`);
  if (!fm.keyword.split(/\s+/).every((t) => slug.includes(t.replace(/y$/, '')))) fail(slug, 'keyword not in slug');
  const words = plain(body).split(' ');
  if (!kw.test(words.slice(0, 100).join(' '))) fail(slug, 'keyword not in first 100 words');
  const h2s = [...body.matchAll(/^## (.+)$/gm)].map((x) => x[1]);
  if (!h2s.some((h) => kw.test(h))) fail(slug, 'keyword not in any H2');
  if (words.length < 780 || words.length > 1050) fail(slug, `${words.length} words`);
  if (BANNED.test(body)) fail(slug, `banned phrase: ${body.match(BANNED)[0]}`);
  if (VISIT.test(body) || VISIT.test(JSON.stringify(fm.faqs))) fail(slug, `visit claim: "${(body.match(VISIT) || JSON.stringify(fm.faqs).match(VISIT))[0]}"`);
  if (!Array.isArray(fm.faqs) || fm.faqs.length !== 3) fail(slug, 'needs exactly 3 FAQs');

  // Pubs: 5–8, known, ordered by score within each H2 section, each with an outside source link.
  const sections = body.split(/^## /m);
  const all = [];
  for (const sec of sections) {
    const list = [...sec.matchAll(/<(?:Pub|Venue) slug="([^"]+)"\s*\/>/g)].map((x) => x[1]);
    for (const s of list) if (!bySlug[s]) fail(slug, `unknown pub ${s}`);
    const scores = list.filter((s) => bySlug[s]).map((s) => score(bySlug[s]));
    for (let i = 1; i < scores.length; i++) if (scores[i] > scores[i - 1] + 1e-9) fail(slug, `pubs out of ranking order in section "${sec.split('\n')[0]}" (${list[i - 1]} before ${list[i]})`);
    all.push(...list);
    // Each pub's paragraph(s) run until the next <Pub/> or the end of the section.
    const parts = sec.split(/<(?:Pub|Venue) slug="[^"]+"\s*\/>/).slice(1);
    parts.forEach((txt, i) => {
      if (!/\]\(https?:\/\//.test(txt) && !/\]\(\/pubs\//.test(txt)) fail(slug, `no source link for ${list[i]}`);
    });
  }
  if (all.length < 5 || all.length > 8) fail(slug, `${all.length} pubs (need 5–8)`);
  if (new Set(all).size !== all.length) fail(slug, 'a pub appears twice');

  const internal = [...body.matchAll(/\]\((\/[^)\s]*)\)/g)].map((x) => x[1]);
  const guideLinks = new Set(internal.filter((h) => !h.startsWith('/pubs/')));
  if (guideLinks.size < 3) fail(slug, `only ${guideLinks.size} internal guide/area links`);
  for (const h of [...internal, ...all.filter((s) => !isVenue.has(s)).map((s) => `/pubs/${s}`)]) if (!resolves(h)) fail(slug, `broken internal link ${h}`);

  console.log(`${failures ? '' : '✓'} ${slug}: ${words.length} words, ${all.length} pubs, ${guideLinks.size} guide links, title ${fm.title.length}, desc ${fm.description.length}`);
}
console.log(failures ? `\n${failures} problem(s)` : '\nAll posts pass');
process.exit(failures ? 1 : 0);
