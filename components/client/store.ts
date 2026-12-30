'use client';
import { useEffect, useState, useSyncExternalStore } from 'react';
import type { SiteData, SPub } from '@/lib/sitedata';
import { brightonNow } from '@/lib/open';

// ---- Data (fetched once, when something first needs it) ----
let site: Promise<SiteData> | undefined;
export function loadSite() {
  return (site ??= fetch('/data/site.json')
    .then((r) => {
      if (!r.ok) throw new Error(String(r.status));
      return r.json() as Promise<SiteData>;
    })
    .catch((e) => {
      site = undefined;
      throw e;
    }));
}
export function useSite(when = true) {
  const [data, set] = useState<SiteData | null>(null);
  const [failed, fail] = useState(false);
  useEffect(() => {
    if (!when || data) return;
    let on = true;
    loadSite().then((d) => on && set(d), () => on && fail(true));
    return () => {
      on = false;
    };
  }, [when, data]);
  return { data, failed };
}

// ---- The crawl: a list of pub slugs kept in this browser ----
const KEY = 'bbg-crawl';
const NONE: string[] = [];
let crawl: string[] | undefined;
const subs = new Set<() => void>();
function read(): string[] {
  if (crawl) return crawl;
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '[]');
    crawl = Array.isArray(v) ? v.filter((x) => typeof x === 'string').slice(0, 30) : [];
  } catch {
    crawl = [];
  }
  return crawl;
}
export function setCrawl(next: string[]) {
  crawl = [...new Set(next)].slice(0, 30);
  try {
    localStorage.setItem(KEY, JSON.stringify(crawl));
  } catch {
    /* private browsing: keep it for this visit */
  }
  subs.forEach((f) => f());
}
/** Swap in another crawl (a shared link, or nothing), keeping the visitor's own so they can have it back. */
let before: string[] = [];
export function replaceCrawl(next: string[]) {
  const own = read();
  if (own.join() !== next.join()) before = own;
  setCrawl(next);
}
export const getBefore = () => before;
export const getCrawl = read;
export const toggleCrawl = (slug: string) => {
  const c = read();
  setCrawl(c.includes(slug) ? c.filter((x) => x !== slug) : [...c, slug]);
  return read().includes(slug);
};
export function subscribe(f: () => void) {
  subs.add(f);
  const other = (e: StorageEvent) => {
    if (e.key === KEY) {
      crawl = undefined;
      f();
    }
  };
  window.addEventListener('storage', other);
  return () => {
    subs.delete(f);
    window.removeEventListener('storage', other);
  };
}
export const useCrawl = () => useSyncExternalStore(subscribe, read, () => NONE);

// ---- Brighton time, ticking each minute. null until mounted so the static HTML never guesses. ----
export function useNow() {
  const [now, set] = useState<ReturnType<typeof brightonNow> | null>(null);
  useEffect(() => {
    set(brightonNow());
    const id = setInterval(() => set(brightonNow()), 30000);
    return () => clearInterval(id);
  }, []);
  return now;
}

// ---- Distance and route order ----
export function metres(a: { y: number; x: number }, b: { y: number; x: number }) {
  const r = Math.PI / 180;
  const h = Math.sin(((b.y - a.y) * r) / 2) ** 2 + Math.cos(a.y * r) * Math.cos(b.y * r) * Math.sin(((b.x - a.x) * r) / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(h));
}
export const length = (p: SPub[]) => p.slice(1).reduce((s, q, i) => s + metres(p[i], q), 0);

/** A short walking order: nearest neighbour from every start, then 2-opt. */
export function shortest(p: SPub[]) {
  if (p.length < 3) return p;
  let best = p;
  for (let s = 0; s < p.length; s++) {
    const left = p.slice();
    const r = left.splice(s, 1);
    while (left.length) {
      const last = r[r.length - 1];
      let k = 0;
      for (let i = 1; i < left.length; i++) if (metres(last, left[i]) < metres(last, left[k])) k = i;
      r.push(left.splice(k, 1)[0]);
    }
    for (let changed = true; changed; ) {
      changed = false;
      for (let i = 0; i < r.length - 1; i++)
        for (let j = i + 1; j < r.length; j++) {
          const t = [...r.slice(0, i), ...r.slice(i, j + 1).reverse(), ...r.slice(j + 1)];
          if (length(t) + 0.5 < length(r)) {
            r.splice(0, r.length, ...t);
            changed = true;
          }
        }
    }
    if (length(r) < length(best)) best = r;
  }
  return best;
}
export const km = (m: number) => (m < 950 ? `${Math.max(10, Math.round(m / 10) * 10)} m` : `${(m / 1000).toFixed(1)} km`);
export const walk = (m: number) => Math.max(1, Math.round((m * 1.25) / 80)); // straight line + 25%, at 80 m a minute

export const openSearch = () => window.dispatchEvent(new Event('bbg:search'));
export const openCrawl = () => window.dispatchEvent(new Event('bbg:crawl'));
