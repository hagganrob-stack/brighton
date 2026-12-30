'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { List, LocateFixed, Map as MapIcon, Search, Star, X } from 'lucide-react';
import { FEATURE_NAME, type SPub } from '@/lib/sitedata';
import { clock, statusAt, statusText } from '@/lib/open';
import { Mat } from '../Mat';
import { CrawlButton } from './CrawlButton';
import { PubMap } from './PubMap';
import { km, metres, openCrawl, replaceCrawl, useNow, useSite } from './store';

const SHOW = [4, 0, 1, 2, 3, 6, 7, 10, 5, 9, 11, 8, 12];
const fold = (s: string) => s.toLowerCase().replace(/['’]/g, '');

export function Finder({ areas }: { areas: { s: string; n: string; y: number; x: number }[] }) {
  const { data, failed } = useSite();
  const now = useNow();
  const [q, setQ] = useState('');
  const [area, setArea] = useState('');
  const [feats, setFeats] = useState<number[]>([]);
  const [open, setOpen] = useState<'' | 'now' | number>('');
  const [sort, setSort] = useState<'top' | 'near' | 'az'>('top');
  const [me, setMe] = useState<{ y: number; x: number } | null>(null);
  const [note, setNote] = useState('');
  const [active, setActive] = useState<string | null>(null);
  const [view, setView] = useState<'list' | 'map'>('list');
  const [limit, setLimit] = useState(30);
  const ready = useRef(false);

  // Filters live in the URL, so any search can be shared or bookmarked.
  useEffect(() => {
    const u = new URLSearchParams(location.search);
    setQ(u.get('q') ?? '');
    setArea(areas.some((a) => a.s === u.get('area')) ? u.get('area')! : '');
    setFeats((u.get('with') ?? '').split(',').map((n) => FEATURE_NAME.findIndex((f) => f.toLowerCase().replace(/\W+/g, '-') === n)).filter((i) => i >= 0));
    const o = u.get('open');
    setOpen(o === 'now' ? 'now' : o && /^\d{1,4}$/.test(o) && +o < 1440 ? +o : '');
    const c = u.get('crawl');
    if (c) {
      replaceCrawl(c.split(',').filter((s) => /^[a-z0-9-]+$/.test(s)));
      setTimeout(openCrawl, 50);
    }
    ready.current = true;
  }, [areas]);
  useEffect(() => {
    if (!ready.current) return;
    const u = new URLSearchParams();
    if (q) u.set('q', q);
    if (area) u.set('area', area);
    if (feats.length) u.set('with', feats.map((i) => FEATURE_NAME[i].toLowerCase().replace(/\W+/g, '-')).join(','));
    if (open !== '') u.set('open', String(open));
    const s = u.toString().replace(/%2C/g, ',');
    history.replaceState(history.state, '', s ? `?${s}` : location.pathname);
    setLimit(30);
  }, [q, area, feats, open]);

  const week = now ? (typeof open === 'number' ? now.day * 1440 + open : now.week) : null;
  const list = useMemo(() => {
    if (!data) return [];
    const words = fold(q).split(/\s+/).filter(Boolean);
    const l = data.pubs.filter(
      (p) =>
        p.k &&
        (!area || p.a === area) &&
        feats.every((i) => p.f.includes(i)) &&
        (open === '' || (week != null && statusAt(p.h, week).open)) &&
        words.every((w) => fold(`${p.n} ${p.st} ${p.p}`).includes(w)),
    );
    const by: Record<typeof sort, (a: SPub, b: SPub) => number> = {
      top: (a, b) => a.k - b.k,
      near: (a, b) => (me ? metres(me, a) - metres(me, b) : a.k - b.k),
      az: (a, b) => a.n.localeCompare(b.n),
    };
    return l.sort(by[sort]);
  }, [data, q, area, feats, open, week, sort, me]);

  const locate = () => {
    if (!navigator.geolocation) return setNote('This browser can’t share your location.');
    setNote('Finding you…');
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const at = { y: p.coords.latitude, x: p.coords.longitude };
        if (metres(at, { y: 50.8225, x: -0.137 }) > 15000) return setNote('You’re a long walk from Brighton, so distances won’t help. Try an area instead.');
        setMe(at);
        setSort('near');
        setNote('Nearest first. Your location stays on this device.');
      },
      () => setNote('Location is off or blocked. You can pick an area instead.'),
      { timeout: 10000, maximumAge: 60000 },
    );
  };
  const n = feats.length + +!!area + +(open !== '') + +!!q;
  const clear = () => {
    setQ('');
    setArea('');
    setFeats([]);
    setOpen('');
  };
  const pick = (s: string | null) => {
    setActive(s);
    if (s) document.getElementById(`f-${s}`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };

  return (
    <div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_auto]">
        <label className="field">
          <Search aria-hidden="true" className="h-5 w-5 shrink-0 text-blue" />
          <span className="sr-only">Pub or street</span>
          <input id="f-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Pub or street" />
        </label>
        <label className="field">
          <span className="sr-only">Area</span>
          <select id="f-area" value={area} onChange={(e) => setArea(e.target.value)}>
            <option value="">All areas</option>
            {areas.map((a) => (
              <option key={a.s} value={a.s}>
                {a.n}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="sr-only">Opening time</span>
          <select id="f-open" value={String(open)} onChange={(e) => setOpen(e.target.value === '' ? '' : e.target.value === 'now' ? 'now' : +e.target.value)}>
            <option value="">Open any time</option>
            <option value="now">Open now</option>
            {typeof open === 'number' && ![660, 780, 1020, 1200, 1350, 1410, 30, 90].includes(open) && <option value={open}>Open today at {clock(open)}</option>}
            {[660, 780, 1020, 1200, 1350, 1410].map((m) => (
              <option key={m} value={m}>
                Open today at {clock(m)}
              </option>
            ))}
          </select>
        </label>
        <button type="button" onClick={locate} className="btn btn-yellow justify-center">
          <LocateFixed aria-hidden="true" className="h-5 w-5" /> Near me
        </button>
      </div>
      <div className="no-bar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 lg:flex-wrap" role="group" aria-label="Facilities">
        {SHOW.map((i) => (
          <button key={i} type="button" className="chip shrink-0" aria-pressed={feats.includes(i)} onClick={() => setFeats(feats.includes(i) ? feats.filter((x) => x !== i) : [...feats, i])}>
            {FEATURE_NAME[i]}
          </button>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p role="status" className="text-lg">
          {data ? (
            <>
              <strong className="font-display text-2xl font-normal text-navy">{list.length}</strong> {list.length === 1 ? 'pub' : 'pubs'}
              {open === 'now' ? ' open now' : typeof open === 'number' ? ` open today at ${clock(open)}` : ''}
            </>
          ) : failed ? (
            'The pub list could not load. Check your connection and reload the page.'
          ) : (
            'Loading pubs…'
          )}
          {n > 0 && (
            <button type="button" onClick={clear} className="ml-3 inline-flex items-center gap-1 text-base font-semibold text-blue underline underline-offset-4">
              <X aria-hidden="true" className="h-4 w-4" /> Clear filters
            </button>
          )}
        </p>
        <div className="flex items-center gap-2">
          <label className="field h-11!">
            <span className="sr-only">Order</span>
            <select
              id="f-sort"
              value={sort}
              onChange={(e) => {
                const v = e.target.value as typeof sort;
                if (v === 'near' && !me) locate();
                else setSort(v);
              }}
            >
              <option value="top">Highest rated</option>
              <option value="near">Nearest</option>
              <option value="az">A to Z</option>
            </select>
          </label>
          <button type="button" onClick={() => setView(view === 'list' ? 'map' : 'list')} className="btn btn-line lg:hidden">
            {view === 'list' ? <MapIcon aria-hidden="true" className="h-5 w-5" /> : <List aria-hidden="true" className="h-5 w-5" />}
            {view === 'list' ? 'Map' : 'List'}
          </button>
        </div>
      </div>
      <p role="status" className="min-h-6 text-sm">
        {note}
      </p>
      <div className="mt-2 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <div className={view === 'map' ? 'hidden lg:block' : ''}>
          <ul className="grid gap-3">
            {list.slice(0, limit).map((p) => {
              const s = week != null ? statusAt(p.h, week) : null;
              return (
                <li key={p.s} id={`f-${p.s}`} onMouseEnter={() => matchMedia('(hover: hover)').matches && setActive(p.s)} className={`flex scroll-mt-28 items-start gap-4 rounded-2xl border-2 bg-white p-4 ${active === p.s ? 'border-blue' : 'border-line'}`}>
                  <Mat slug={p.s} name={p.n} className="h-16 w-16 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <Link href={`/pubs/${p.s}`} prefetch={false} className="font-display text-xl leading-tight text-navy hover:text-blue">
                      {p.n}
                    </Link>
                    <p className="text-muted">
                      {p.st}, {p.p}
                      {me && ` · ${km(metres(me, p))}`}
                    </p>
                    <p className="mt-1 flex flex-wrap items-center gap-x-3">
                      {p.r != null && (
                        <span className="inline-flex items-center gap-1 font-semibold text-navy">
                          <Star aria-hidden="true" className="h-4 w-4 fill-star text-star" />
                          <span className="sr-only">Google rating </span>
                          {p.r.toFixed(1)}
                        </span>
                      )}
                      {s && (
                        <span className="open" data-state={!s.known ? 'unknown' : s.open ? (s.change! <= 60 ? 'soon' : 'open') : 'shut'}>
                          {statusText(s, week!)}
                        </span>
                      )}
                    </p>
                    {p.f.length > 0 && <p className="mt-1 text-sm text-muted">{p.f.slice(0, 5).map((i) => FEATURE_NAME[i]).join(', ')}</p>}
                  </div>
                  <CrawlButton slug={p.s} name={p.n} />
                </li>
              );
            })}
          </ul>
          {list.length > limit && (
            <button type="button" onClick={() => setLimit(limit + 40)} className="btn btn-line mt-4 w-full justify-center">
              Show more pubs
            </button>
          )}
          {data && !list.length && (
            <div className="rounded-2xl bg-canvas p-8 text-center">
              <p className="font-display text-2xl text-navy">No pub fits all of that</p>
              <p className="mt-2">We only count a facility when the pub&apos;s own website mentions it, so try one filter fewer.</p>
              <button type="button" onClick={clear} className="btn btn-blue mt-4">
                Clear filters
              </button>
            </div>
          )}
        </div>
        <div className={`lg:sticky lg:top-28 lg:self-start ${view === 'list' ? 'hidden lg:block' : ''}`}>
          <PubMap
            pubs={list}
            week={week}
            active={active}
            onPick={pick}
            me={me}
            areaLabels={areas}
            fitKey={`${area}|${feats.join()}|${data ? 1 : 0}`}
            label={`Map of ${list.length} pubs`}
            className="h-[68vh] rounded-3xl lg:h-[calc(100vh-9rem)]"
          />
        </div>
      </div>
    </div>
  );
}
