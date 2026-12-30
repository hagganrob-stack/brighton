'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowDown, ArrowUp, Check, Footprints, Link2, MapPinned, Menu, Route, Search, Trash2, X } from 'lucide-react';
import type { SLink, SPub } from '@/lib/sitedata';
import { FEATURE_NAME } from '@/lib/sitedata';
import { statusAt, statusText } from '@/lib/open';
import { Mat } from '../Mat';
import { PubMap } from './PubMap';
import { km, length, metres, openCrawl, openSearch, getBefore, replaceCrawl, setCrawl, shortest, useCrawl, useNow, useSite, walk } from './store';

// ---- Header buttons ----------------------------------------------------------------------------
export function HeaderTools() {
  const n = useCrawl().length;
  return (
    <div className="flex items-center gap-1.5">
      <button type="button" onClick={openSearch} className="flex h-11 items-center gap-2 rounded-full bg-canvas px-3.5 font-semibold text-navy hover:bg-yellow lg:pr-3" aria-label="Search pubs and guides">
        <Search aria-hidden="true" className="h-5 w-5" />
        <span className="hidden sm:inline">Search</span>
        <kbd className="hidden rounded-md bg-white px-1.5 py-0.5 font-sans text-xs text-muted lg:inline">/</kbd>
      </button>
      <button type="button" onClick={openCrawl} className="hidden h-11 items-center gap-2 rounded-full bg-blue px-4 font-semibold text-white hover:bg-blue-deep sm:flex">
        <Footprints aria-hidden="true" className="h-5 w-5" />
        My crawl
        {n > 0 && <span className="grid h-6 min-w-6 place-items-center rounded-full bg-yellow px-1.5 text-sm text-navy">{n}</span>}
      </button>
    </div>
  );
}

/** App-style bar on phones. */
export function BottomBar() {
  const n = useCrawl().length;
  const path = usePathname();
  const item = 'relative flex flex-1 flex-col items-center gap-0.5 py-2 text-[13px] font-semibold';
  return (
    <nav aria-label="Quick actions" className="fixed inset-x-0 bottom-0 z-40 flex border-t border-line bg-white pb-[env(safe-area-inset-bottom)] text-navy lg:hidden">
      <Link href="/pub-finder" className={`${item} ${path === '/pub-finder' ? 'text-blue' : ''}`}>
        <MapPinned aria-hidden="true" className="h-6 w-6" />
        Finder
      </Link>
      <button type="button" onClick={openSearch} className={item}>
        <Search aria-hidden="true" className="h-6 w-6" />
        Search
      </button>
      <button type="button" onClick={openCrawl} className={item}>
        <Footprints aria-hidden="true" className="h-6 w-6" />
        My crawl
        {n > 0 && <span className="absolute left-1/2 top-1 ml-2 grid h-5 min-w-5 place-items-center rounded-full bg-yellow px-1 text-xs text-navy">{n}</span>}
      </button>
      <button type="button" onClick={() => window.dispatchEvent(new Event('bbg:menu'))} className={item}>
        <Menu aria-hidden="true" className="h-6 w-6" />
        Menu
      </button>
    </nav>
  );
}

// ---- Dialog plumbing ----------------------------------------------------------------------------
function useDialog(event: string) {
  const ref = useRef<HTMLDialogElement>(null);
  const [open, set] = useState(false);
  const path = usePathname();
  useEffect(() => {
    const show = () => {
      if (!ref.current?.open) ref.current?.showModal();
      set(true);
    };
    window.addEventListener(event, show);
    return () => window.removeEventListener(event, show);
  }, [event]);
  useEffect(() => ref.current?.close(), [path]);
  const props = {
    ref,
    onClose: () => set(false),
    // A click on the dialog element itself is a click on the backdrop.
    onClick: (e: React.MouseEvent) => {
      if (e.target === ref.current) ref.current?.close();
    },
  };
  return { props, open, close: () => ref.current?.close() };
}
function Close({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label="Close" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-canvas text-navy hover:bg-yellow">
      <X aria-hidden="true" className="h-5 w-5" />
    </button>
  );
}

// ---- Menu (phones) -------------------------------------------------------------------------------
export function MenuSheet({ groups }: { groups: { heading: string; items: { href: string; label: string }[] }[] }) {
  const { props, close } = useDialog('bbg:menu');
  return (
    <dialog {...props} aria-label="Menu" className="sheet">
      <div className="flex items-center justify-between">
        <p className="font-display text-2xl text-navy">Menu</p>
        <Close onClick={close} />
      </div>
      {groups.map((g) => (
        <div key={g.heading} className="mt-5">
          <p className="font-semibold text-muted">{g.heading}</p>
          <ul className="mt-1">
            {g.items.map((i) => (
              <li key={i.href}>
                <Link href={i.href} prefetch={false} onClick={close} className="block border-b border-line py-2.5 font-semibold text-navy">
                  {i.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </dialog>
  );
}

// ---- Search ---------------------------------------------------------------------------------------
const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’]/g, '').replace(/&/g, 'and');
type Hit = { key: string; href: string; pub?: SPub; link?: SLink; score: number };

function find(q: string, pubs: SPub[], links: SLink[]): Hit[] {
  const words = fold(q).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const score = (name: string, rest: string) => {
    const a = fold(name);
    const b = fold(rest);
    let s = a.startsWith(words.join(' ')) ? 60 : 0;
    for (const w of words) {
      if (a.startsWith(w)) s += 30;
      else if (a.includes(` ${w}`)) s += 24;
      else if (a.includes(w)) s += 12;
      else if (b.includes(w)) s += 6;
      else return 0;
    }
    return s;
  };
  const hits: Hit[] = [
    ...pubs.map((p) => ({ key: p.s, href: `/pubs/${p.s}`, pub: p, score: score(p.n, `${p.st} ${p.p} ${p.f.map((i) => FEATURE_NAME[i]).join(' ')}`) * 1.05 - (p.k || 250) / 500 })),
    ...links.map((l) => ({ key: l.u, href: l.u, link: l, score: score(l.t, l.k) - (l.k === 'Blog' ? 3 : 0) })),
  ];
  return hits.filter((h) => h.score > 1).sort((a, b) => b.score - a.score).slice(0, 12);
}

export function SearchDialog() {
  const { props, open, close } = useDialog('bbg:search');
  const [warm, setWarm] = useState(false);
  const { data, failed } = useSite(open || warm);
  const [q, setQ] = useState('');
  const [at, setAt] = useState(0);
  const router = useRouter();
  const now = useNow();
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (open) {
      setWarm(true);
      input.current?.select();
    }
  }, [open]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable;
      if ((e.key === '/' && !typing && !e.ctrlKey && !e.metaKey) || (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey))) {
        e.preventDefault();
        openSearch();
      }
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, []);
  const hits = useMemo(() => (data ? find(q, data.pubs, data.links) : []), [q, data]);
  useEffect(() => setAt(0), [q]);
  const starters: SLink[] = [
    { t: 'Open now', u: '/pub-finder?open=now', k: 'Page' },
    { t: 'Sunday roasts', u: '/sunday-roast-brighton', k: 'Guide' },
    { t: 'Pub quizzes', u: '/pub-quiz-brighton', k: 'Guide' },
    { t: 'Dog friendly pubs', u: '/dog-friendly-pubs-brighton', k: 'Guide' },
    { t: 'Pubs near the station', u: '/pubs-near-brighton-station', k: 'Guide' },
  ];
  const go = (href: string) => {
    close();
    router.push(href);
  };
  return (
    <dialog {...props} aria-label="Search" className="pop">
      <div className="flex items-center gap-2 border-b border-line p-3">
        <Search aria-hidden="true" className="ml-2 h-5 w-5 shrink-0 text-blue" />
        <input
          ref={input}
          id="site-search"
          type="search"
          autoComplete="off"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault();
              setAt((i) => (hits.length ? (i + (e.key === 'ArrowDown' ? 1 : hits.length - 1)) % hits.length : 0));
            }
            if (e.key === 'Enter' && hits[at]) go(hits[at].href);
          }}
          role="combobox"
          aria-expanded={hits.length > 0}
          aria-controls="search-hits"
          aria-activedescendant={hits[at] ? `hit-${at}` : undefined}
          aria-label="Search pubs, streets, areas and guides"
          placeholder="Pub, street, area or guide"
          className="h-12 w-full bg-transparent text-lg text-navy outline-none placeholder:text-muted"
        />
        <Close onClick={close} />
      </div>
      <div className="max-h-[min(60vh,32rem)] overflow-y-auto p-2">
        {!q && (
          <ul>
            {starters.map((l) => (
              <li key={l.u}>
                <Link href={l.u} prefetch={false} onClick={close} className="block rounded-xl px-3 py-2.5 font-semibold text-navy hover:bg-canvas">
                  {l.t}
                </Link>
              </li>
            ))}
          </ul>
        )}
        <ul id="search-hits" role="listbox" aria-label="Results">
          {hits.map((h, i) => (
            <li key={h.key} id={`hit-${i}`} role="option" aria-selected={i === at} onMouseMove={() => setAt(i)} onClick={() => go(h.href)} className={`flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2 ${i === at ? 'bg-canvas' : ''}`}>
              {h.pub ? (
                <>
                  <Mat slug={h.pub.s} name={h.pub.n} className="h-11 w-11 shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-navy">{h.pub.n}</span>
                    <span className="block text-sm text-muted">
                      {h.pub.st}, {h.pub.p}
                    </span>
                  </span>
                  {now && <span className="hidden text-sm font-medium text-ink sm:block">{statusText(statusAt(h.pub.h, now.week), now.week)}</span>}
                </>
              ) : (
                <>
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-blue-soft text-blue">
                    <Search aria-hidden="true" className="h-5 w-5" />
                  </span>
                  <span className="flex-1 font-semibold text-navy">{h.link!.t}</span>
                  <span className="text-sm text-muted">{h.link!.k}</span>
                </>
              )}
            </li>
          ))}
        </ul>
        <p role="status" className={q && !hits.length ? 'p-4 text-ink' : 'sr-only'}>
          {!q ? '' : failed ? 'Search could not load. Check your connection and try again.' : !data ? 'Loading…' : hits.length ? `${hits.length} results` : `Nothing in the guide matches “${q}”.`}
        </p>
      </div>
    </dialog>
  );
}

// ---- My crawl --------------------------------------------------------------------------------------
export function CrawlDrawer() {
  const { props, open, close } = useDialog('bbg:crawl');
  const crawl = useCrawl();
  const before = getBefore();
  const { data, failed } = useSite(open);
  const now = useNow();
  const [note, setNote] = useState('');
  const pubs = useMemo(() => {
    const by = new Map(data?.pubs.map((p) => [p.s, p]));
    return crawl.map((s) => by.get(s)).filter((p): p is SPub => !!p);
  }, [crawl, data]);
  const total = length(pubs);
  const move = (i: number, d: number) => {
    const n = pubs.map((p) => p.s);
    [n[i], n[i + d]] = [n[i + d], n[i]];
    setCrawl(n);
  };
  const share = async () => {
    const url = `${location.origin}/pub-finder?crawl=${crawl.join(',')}`;
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ title: 'My Brighton pub crawl', url });
      else {
        await navigator.clipboard.writeText(url);
        setNote('Link copied');
      }
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setNote(url);
    }
  };
  const at = (p: SPub) => `${p.y},${p.x}`;
  const stops = pubs.slice(0, 10);
  const directions =
    stops.length > 1
      ? `https://www.google.com/maps/dir/?api=1&travelmode=walking&origin=${at(stops[0])}&destination=${at(stops[stops.length - 1])}${stops.length > 2 ? `&waypoints=${encodeURIComponent(stops.slice(1, -1).map(at).join('|'))}` : ''}`
      : null;
  return (
    <dialog {...props} aria-labelledby="crawl-h" className="sheet">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="crawl-h" className="text-3xl">
            My crawl
          </h2>
          <p className="text-muted">
            {pubs.length > 1 ? `${pubs.length} pubs, ${km(total)} in a straight line, about ${walk(total)} minutes on foot` : 'Saved in this browser only'}
          </p>
        </div>
        <Close onClick={close} />
      </div>
      {before.length > 0 && before.join() !== crawl.join() && (
        <button type="button" className="btn btn-line btn-sm mt-3" onClick={() => replaceCrawl(before)}>
          Bring back my last crawl ({before.length} {before.length === 1 ? 'pub' : 'pubs'})
        </button>
      )}
      {open && pubs.length > 0 && <PubMap key="crawl" pubs={pubs} route fitKey={crawl.join()} label="Map of your crawl" className="mt-4 h-56 rounded-2xl" />}
      {!crawl.length && (
        <div className="mt-6 rounded-2xl bg-canvas p-6 text-center">
          <div className="mx-auto flex w-fit -space-x-4">
            {['the-lion-and-lobster', 'hand-in-hand', 'the-basketmakers-arms'].map((s) => (
              <Mat key={s} slug={s} name="" className="h-16 w-16" />
            ))}
          </div>
          <p className="mt-4 text-lg font-semibold text-navy">No pubs yet</p>
          <p className="mt-1">Press the plus on any pub to add it. We work out a sensible walking order for you.</p>
          <Link href="/pub-finder" onClick={close} className="btn btn-blue mt-4">
            Find some pubs
          </Link>
        </div>
      )}
      {crawl.length > 0 && !data && <p className="mt-6">{failed ? 'Your crawl could not load. Check your connection and try again.' : 'Loading your crawl…'}</p>}
      <ol className="mt-4">
        {pubs.map((p, i) => (
          <li key={p.s} className="flex items-center gap-3 border-b border-line py-3">
            <Mat slug={p.s} name={p.n} className="h-12 w-12 shrink-0" />
            <div className="min-w-0 flex-1">
              <Link href={`/pubs/${p.s}`} prefetch={false} onClick={close} className="font-semibold text-navy hover:text-blue">
                {i + 1}. {p.n}
              </Link>
              <p className="text-sm text-muted">
                {now ? statusText(statusAt(p.h, now.week), now.week) : p.p}
                {i > 0 && ` · ${km(metres(pubs[i - 1], p))} on`}
              </p>
            </div>
            <div className="flex">
              {(
                [
                  [`Move ${p.n} up`, ArrowUp, () => move(i, -1), i === 0],
                  [`Move ${p.n} down`, ArrowDown, () => move(i, 1), i === pubs.length - 1],
                  [`Remove ${p.n}`, X, () => setCrawl(crawl.filter((s) => s !== p.s)), false],
                ] as const
              ).map(([t, Icon, f, off]) => (
                <button key={t} type="button" aria-label={t} onClick={f} disabled={off} className="grid h-10 w-9 place-items-center rounded-lg text-navy hover:bg-canvas disabled:opacity-25">
                  <Icon aria-hidden="true" className="h-4 w-4" />
                </button>
              ))}
            </div>
          </li>
        ))}
      </ol>
      {pubs.length > 0 && (
        <div className="mt-5 flex flex-wrap gap-2">
          {pubs.length > 2 && (
            <button type="button" className="btn btn-yellow" onClick={() => setCrawl(shortest(pubs).map((p) => p.s))}>
              <Route aria-hidden="true" className="h-4 w-4" /> Shortest route
            </button>
          )}
          {directions && (
            <a className="btn btn-blue" href={directions} rel="noopener" target="_blank">
              <Footprints aria-hidden="true" className="h-4 w-4" /> Walk it
            </a>
          )}
          <button type="button" className="btn btn-line" onClick={share}>
            {note === 'Link copied' ? <Check aria-hidden="true" className="h-4 w-4" /> : <Link2 aria-hidden="true" className="h-4 w-4" />} Share
          </button>
          <button type="button" className="btn btn-line" onClick={() => replaceCrawl([])}>
            <Trash2 aria-hidden="true" className="h-4 w-4" /> Clear
          </button>
        </div>
      )}
      <p role="status" className="mt-2 break-all text-sm">
        {note}
      </p>
      {pubs.length > 10 && <p className="mt-2 text-sm">Google Maps takes ten stops at most, so “Walk it” covers the first ten.</p>}
      {pubs.length > 1 && <p className="mt-3 text-sm text-muted">Hours come from Google listings and can change. Pace yourself, and have a plan for getting home.</p>}
    </dialog>
  );
}
