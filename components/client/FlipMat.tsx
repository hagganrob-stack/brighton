'use client';
import { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import type { SPub } from '@/lib/sitedata';
import { statusAt, statusText } from '@/lib/open';
import { Mat } from '../Mat';
import { CrawlButton } from './CrawlButton';
import { loadSite, useNow } from './store';

const WANTS: [string, number | 'open'][] = [
  ['Open now', 'open'],
  ['Dog friendly', 1],
  ['Beer garden', 0],
  ['Sunday roast', 4],
  ['Live music', 2],
  ['Real ale', 7],
  ['Craft beer', 10],
];

/** Can't decide? Flip a mat: a random pub that fits what you asked for. */
export function FlipMat({ start }: { start: { s: string; n: string } }) {
  const [want, setWant] = useState<Set<number | 'open'>>(new Set(['open']));
  const [pub, setPub] = useState<SPub | null>(null);
  const [turn, setTurn] = useState(0);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const faces = useRef<[{ s: string; n: string }, { s: string; n: string }]>([start, start]);
  const seen = useRef<string[]>([]);
  const now = useNow();
  const st = useMemo(() => (pub && now ? statusText(statusAt(pub.h, now.week), now.week) : ''), [pub, now]);

  const flip = async () => {
    setBusy(true);
    try {
      const { pubs } = await loadSite();
      const fits = pubs.filter((p) => p.k && [...want].every((w) => (w === 'open' ? statusAt(p.h, now?.week ?? 0).open : p.f.includes(w))));
      if (!fits.length) {
        setMsg(want.has('open') ? 'Nothing fits all of that right now. Turn off “Open now” or drop a filter.' : 'No pub has all of those. Drop one and flip again.');
        return;
      }
      let left = fits.filter((p) => !seen.current.includes(p.s));
      if (!left.length) {
        seen.current = [];
        left = fits;
      }
      const p = left[Math.floor(Math.random() * left.length)];
      seen.current.push(p.s);
      faces.current[(turn + 1) % 2] = p;
      setTurn(turn + 1);
      setPub(p);
      setMsg(`${fits.length} ${fits.length === 1 ? 'pub fits' : 'pubs fit'}. The mat says ${p.n}.`);
    } catch {
      setMsg('The pub list could not load. Check your connection and flip again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-16">
      <button type="button" onClick={flip} aria-label="Flip the beermat" className="flip mx-auto block w-[min(74vw,24rem)]">
        <span className="flip-in" style={{ transform: `rotateY(${turn * 540}deg) rotate(${turn % 2 ? -5 : 6}deg)` }}>
          {faces.current.map((f, i) => (
            <span key={i} className="flip-face" style={{ transform: i ? 'rotateY(180deg)' : undefined }}>
              <Mat slug={f.s} name={f.n} ring className="h-full w-full" />
            </span>
          ))}
        </span>
      </button>
      <div>
        <h2 id="flip-h" className="text-4xl leading-[1.05] sm:text-5xl">
          Can&apos;t decide? Flip a mat
        </h2>
        <p className="mt-3 max-w-lg text-lg">Every pub in the guide has its own beermat. Say what you want, flip one, and go where it tells you.</p>
        <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="It has to be">
          {WANTS.map(([t, w]) => (
            <button
              key={t}
              type="button"
              className="chip"
              aria-pressed={want.has(w)}
              onClick={() => {
                const n = new Set(want);
                if (!n.delete(w)) n.add(w);
                setWant(n);
              }}
            >
              {t}
            </button>
          ))}
        </div>
        <button type="button" onClick={flip} disabled={busy} className="btn btn-blue mt-5 text-lg">
          {pub ? 'Flip again' : 'Flip the mat'}
        </button>
        <div className="mt-6 min-h-32">
          {pub && (
            <div className="flex items-start justify-between gap-4 rounded-2xl bg-white p-5">
              <div>
                <p className="font-display text-2xl leading-tight text-navy">{pub.n}</p>
                <p className="mt-1 text-ink">
                  {pub.st}, {pub.p}. {st}.
                </p>
                <Link href={`/pubs/${pub.s}`} prefetch={false} className="mt-2 inline-block font-semibold text-blue underline underline-offset-4">
                  See the pub
                </Link>
              </div>
              <CrawlButton slug={pub.s} name={pub.n} />
            </div>
          )}
          <p role="status" className="mt-3">
            {msg}
          </p>
        </div>
      </div>
    </div>
  );
}
