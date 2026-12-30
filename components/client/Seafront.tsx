'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Search } from 'lucide-react';
import { applySky } from '@/lib/sky';
import { clock, statusAt } from '@/lib/open';
import { openSearch, useNow, useSite } from './store';

const FROM = 480; // 8am
const TO = 1620; // 3am the next day

/** The hero's controls: search, a time slider that moves the sun, and how many pubs are open at that time. */
export function SeafrontControls({ total, children }: { total: number; children: React.ReactNode }) {
  const now = useNow();
  const [t, setT] = useState<number | null>(null);
  const [idle, setIdle] = useState(false);
  const { data } = useSite(idle);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const ric = window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 600));
    const id = ric(() => setIdle(true));
    return () => (window.cancelIdleCallback ?? clearTimeout)(id as number);
  }, []);
  const live = now ? (now.minutes < 180 ? now.minutes + 1440 : now.minutes) : null;
  const at = t ?? live;
  useEffect(() => {
    const el = root.current?.closest<HTMLElement>('.seafront');
    if (el && at != null && now) applySky(el, at, now.doy, now.offset);
  }, [at, now]);
  // Between midnight and 3am, "tonight" still belongs to yesterday's slider.
  const base = now ? (now.day - (now.minutes < 180 ? 1 : 0)) * 1440 : 0;
  const open = useMemo(() => (data && at != null ? data.pubs.filter((p) => p.k && statusAt(p.h, base + at).open).length : null), [data, at, base]);
  const isNow = t == null;
  return (
    <div ref={root} className="relative z-10 text-white">
      {children}
      <button type="button" onClick={openSearch} className="mt-7 flex h-15 w-full max-w-xl items-center gap-3 rounded-full bg-white py-2 pl-6 pr-2 text-left text-lg text-muted shadow-lg">
        <span className="flex-1 truncate">Search {total} pubs, streets and guides</span>
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-yellow text-navy">
          <Search aria-hidden="true" className="h-5 w-5" />
        </span>
      </button>
      <div className="sundial mt-6 max-w-xl">
        <p className="flex min-h-14 flex-wrap items-end gap-x-3 text-lg leading-tight" aria-live="off">
          <span className="font-display text-4xl tabular-nums sm:text-5xl">{open ?? total}</span>
          <span className="pb-1">
            {open == null || at == null ? 'pubs and bars in the guide' : isNow ? `pubs open now, at ${clock(at)}` : `pubs open at ${clock(at)}`}
            {open != null && at != null && (
              <>
                {' '}
                <Link href={`/pub-finder?open=${isNow ? 'now' : at % 1440}`} prefetch={false} className="font-semibold underline underline-offset-4">
                  See which
                </Link>
              </>
            )}
          </span>
        </p>
        <label className="mt-2 block">
          <span className="sr-only">Time of day in Brighton</span>
          <input
            id="sky-time"
            type="range"
            className="max-w-md"
            min={FROM}
            max={TO}
            step={15}
            value={Math.max(FROM, Math.min(TO, at ?? 1080))}
            onChange={(e) => setT(+e.target.value)}
            aria-valuetext={at != null ? `${clock(at)}${open != null ? `, ${open} pubs open` : ''}` : undefined}
          />
        </label>
        <p className="flex max-w-md justify-between text-sm font-medium">
          <span>8am</span>
          {isNow ? (
            <span>Drag the sun through the day</span>
          ) : (
            <button type="button" onClick={() => setT(null)} className="font-semibold underline underline-offset-4">
              Back to now
            </button>
          )}
          <span>3am</span>
        </p>
      </div>
    </div>
  );
}

/** Starlings over the sea at dusk. One dot per bird, placed by a flowing field: cheap enough for any phone. */
export function Murmuration() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const g = c.getContext('2d')!;
    const N = innerWidth < 700 ? 380 : 900;
    const B = Array.from({ length: N }, () => {
      // Dense in the middle, wispy at the edge.
      const r = Math.pow(Math.random(), 0.62);
      const a = Math.random() * 6.283;
      return { x: Math.cos(a) * r, y: Math.sin(a) * r, z: Math.random() * 2 - 1, p: Math.random() * 6.283, w: 0.6 + Math.random() * 0.8 };
    });
    let id = 0;
    let on = false;
    let last = 0;
    const mouse = { x: -1e4, y: -1e4, k: 0 };
    const hero = c.closest<HTMLElement>('.seafront')!;
    const mv = (e: PointerEvent) => {
      const r = c.getBoundingClientRect();
      mouse.x = e.clientX - r.left;
      mouse.y = e.clientY - r.top;
      mouse.k = 1;
    };
    const size = () => {
      const d = Math.min(2, devicePixelRatio || 1);
      c.width = c.clientWidth * d;
      c.height = c.clientHeight * d;
      g.setTransform(d, 0, 0, d, 0, 0);
    };
    const ro = new ResizeObserver(size);
    ro.observe(c);
    const frame = (ms: number) => {
      id = requestAnimationFrame(frame);
      if (ms - last < 24) return;
      last = ms;
      const show = parseFloat(hero.style.getPropertyValue('--birds') || '0');
      const W = c.clientWidth;
      const H = c.clientHeight;
      g.clearRect(0, 0, W, H);
      if (show <= 0.02) return;
      const t = ms / 1000;
      const cx = W * (W < 700 ? 0.5 : 0.74) + Math.sin(t * 0.17) * W * 0.13 + Math.sin(t * 0.41) * W * 0.03;
      const cy = H * (W < 700 ? 0.77 : 0.42) + Math.sin(t * 0.23 + 1) * H * 0.08;
      const rx = Math.min(W * 0.24, 330) * (1 + 0.32 * Math.sin(t * 0.31));
      const ry = Math.min(H * (W < 700 ? 0.07 : 0.17), 130) * (1 - 0.42 * Math.sin(t * 0.31 + 0.6));
      const rot = 0.5 * Math.sin(t * 0.13) + 0.25 * Math.sin(t * 0.37);
      const co = Math.cos(rot);
      const si = Math.sin(rot);
      mouse.k *= 0.985;
      g.fillStyle = `rgba(14,14,34,${Math.min(0.9, show)})`;
      for (const b of B) {
        // Waves running through the flock bend and pinch it, the way a murmuration folds.
        const fold = Math.sin(b.x * 2.6 - t * 1.15) * 0.62 + Math.sin(b.x * 5.2 + t * 0.8 + b.z) * 0.2;
        const pinch = 0.55 + 0.45 * Math.sin(b.x * 2.2 + t * 0.6);
        let x = b.x * rx + Math.sin(t * b.w + b.p) * 7;
        let y = (b.y * pinch + fold) * ry + Math.cos(t * b.w * 1.1 + b.p) * 6;
        [x, y] = [cx + x * co - y * si, cy + x * si + y * co];
        const dx = x - mouse.x;
        const dy = y - mouse.y;
        const d2 = dx * dx + dy * dy;
        if (mouse.k > 0.02 && d2 < 19600) {
          const d = Math.sqrt(d2) || 1;
          const push = (140 - d) * 0.75 * mouse.k;
          x += (dx / d) * push;
          y += (dy / d) * push;
        }
        const s = 1.5 + b.z * 0.5;
        const flap = Math.sin(t * 13 + b.p) * s * 0.7;
        g.beginPath();
        g.moveTo(x - s * 1.6, y - flap);
        g.lineTo(x, y + s * 0.5);
        g.lineTo(x + s * 1.6, y - flap);
        g.lineTo(x, y + s * 1.1);
        g.fill();
      }
    };
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !on) {
        on = true;
        id = requestAnimationFrame(frame);
      } else if (!e.isIntersecting && on) {
        on = false;
        cancelAnimationFrame(id);
      }
    });
    const wait = setTimeout(() => {
      io.observe(c);
      hero.addEventListener('pointermove', mv);
    }, 900);
    return () => {
      clearTimeout(wait);
      cancelAnimationFrame(id);
      io.disconnect();
      ro.disconnect();
      hero.removeEventListener('pointermove', mv);
    };
  }, []);
  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />;
}
