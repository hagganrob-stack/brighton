'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Minus, Plus, Maximize } from 'lucide-react';
import type { SPub } from '@/lib/sitedata';
import { statusAt, statusText } from '@/lib/open';
import { CrawlButton } from './CrawlButton';

type Base = Record<'coast' | 'major' | 'mid' | 'minor' | 'rail' | 'park' | 'pier', number[][]> & { west: number; north: number; k: number; ky: number };
type Layers = Record<'sea' | 'major' | 'mid' | 'minor' | 'rail' | 'park' | 'pier', Path2D> & { b: Base };
let layers: Promise<Layers> | undefined;
function loadMap() {
  return (layers ??= fetch('/data/map.json')
    .then((r) => r.json() as Promise<Base>)
    .then((b) => {
      const trace = (p: Path2D, l: number[], start = true) => {
        let [x, y] = l;
        if (start) p.moveTo(x, y);
        else p.lineTo(x, y);
        for (let i = 2; i < l.length; i += 2) p.lineTo((x += l[i]), (y += l[i + 1]));
      };
      const of = (ls: number[][]) => {
        const p = new Path2D();
        ls.forEach((l) => trace(p, l));
        return p;
      };
      const sea = new Path2D();
      b.coast
        .slice()
        .sort((a, c) => a[0] - c[0])
        .forEach((l, i) => trace(sea, l, i === 0));
      sea.lineTo(30000, 4500);
      sea.lineTo(30000, 30000);
      sea.lineTo(-30000, 30000);
      sea.lineTo(-30000, 2650);
      sea.closePath();
      return { b, sea, major: of(b.major), mid: of(b.mid), minor: of(b.minor), rail: of(b.rail), park: of(b.park), pier: of(b.pier) };
    })
    .catch((e) => {
      layers = undefined;
      throw e;
    }));
}

type View = { x: number; y: number; s: number }; // centre in grid units, css px per unit
type Props = {
  pubs: SPub[];
  /** Minutes since Monday 00:00: pubs shut at this time are drawn faded. */
  week?: number | null;
  active?: string | null;
  onPick?: (slug: string | null) => void;
  /** Draw a numbered route through the pubs, in order. */
  route?: boolean;
  areaLabels?: { n: string; y: number; x: number }[];
  /** Refit whenever this changes. */
  fitKey?: string;
  me?: { y: number; x: number } | null;
  /** Frame the middle of town at first, leaving the outlying pubs a drag away. */
  core?: boolean;
  className?: string;
  label: string;
};

export function PubMap({ pubs, week, active, onPick, route, areaLabels, fitKey = '', me, core, className = '', label }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const view = useRef<View | null>(null);
  const L = useRef<Layers | null>(null);
  const raf = useRef(0);
  const anim = useRef(0);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [own, setOwn] = useState<string | null>(null);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const sel = active !== undefined ? active : own;
  const pick = useCallback((s: string | null) => (onPick ? onPick(s) : setOwn(s)), [onPick]);
  const chosen = useMemo(() => pubs.find((p) => p.s === sel) ?? null, [pubs, sel]);

  // The latest props for the draw loop, without re-creating it.
  const P = useRef({ pubs, week, sel, route, areaLabels, me, core });
  P.current = { pubs, week, sel, route, areaLabels, me, core };

  const xy = (p: { y: number; x: number }): [number, number] => {
    const b = L.current!.b;
    return [(p.x - b.west) * b.k, (b.north - p.y) * b.ky];
  };

  const draw = useCallback(() => {
    raf.current = 0;
    const c = cv.current;
    const v = view.current;
    const l = L.current;
    if (!c || !v || !l) return;
    const { pubs, week, sel, route, areaLabels, me } = P.current;
    const dpr = c.width / c.clientWidth || 1;
    const W = c.clientWidth;
    const H = c.clientHeight;
    const g = c.getContext('2d')!;
    const sx = (x: number) => (x - v.x) * v.s + W / 2;
    const sy = (y: number) => (y - v.y) * v.s + H / 2;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#0b5fc4';
    g.fillRect(0, 0, c.width, c.height);
    g.setTransform(dpr * v.s, 0, 0, dpr * v.s, dpr * (W / 2 - v.x * v.s), dpr * (H / 2 - v.y * v.s));
    g.fillStyle = '#1673c9';
    g.fill(l.park);
    g.fillStyle = '#063f8c';
    g.fill(l.sea);
    g.lineCap = g.lineJoin = 'round';
    const line = (p: Path2D, px: number, a: number) => {
      g.lineWidth = px / v.s;
      g.strokeStyle = `rgba(255,255,255,${a})`;
      g.stroke(p);
    };
    const z = Math.max(1, Math.min(4.5, v.s / 0.22));
    if (v.s > 0.13) line(l.minor, 0.55 * z, Math.min(0.24, v.s * 0.7));
    line(l.mid, 0.8 * z, 0.3);
    line(l.major, 1.1 * z, 0.45);
    g.setLineDash([5 / v.s, 5 / v.s]);
    line(l.rail, 1, 0.4);
    g.setLineDash([]);
    line(l.pier, 1.1 * z, 0.6);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);

    const boxes: number[][] = [];
    const text = (t: string, x: number, y: number, size: number, font: string, fill: string, align: CanvasTextAlign = 'left') => {
      g.font = `${size}px ${font}`;
      const w = g.measureText(t).width;
      const x0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
      const r = [x0 - 3, y - size * 0.8, x0 + w + 3, y + size * 0.4];
      if (boxes.some((q) => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1])) return false;
      boxes.push(r);
      g.textAlign = align;
      g.lineWidth = 4;
      g.strokeStyle = 'rgba(6,63,140,.85)';
      g.strokeText(t, x, y);
      g.fillStyle = fill;
      g.fillText(t, x, y);
      return true;
    };

    const css = getComputedStyle(c);
    const disp = css.getPropertyValue('--font-caprasimo') || 'serif';
    const sans = css.fontFamily;
    const pts = pubs.map((p) => {
      const [x, y] = xy(p);
      return { p, x: sx(x), y: sy(y) };
    });
    if (route && pts.length > 1) {
      g.beginPath();
      pts.forEach((q, i) => (i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y)));
      g.strokeStyle = '#ffc93c';
      g.lineWidth = 3.5;
      g.setLineDash([1, 8]);
      g.stroke();
      g.setLineDash([]);
    }
    const R = Math.max(3.6, Math.min(9, 3 + v.s * 5));
    const shut = (p: SPub) => week != null && !statusAt(p.h, week).open;
    for (const pass of [0, 1])
      for (const { p, x, y } of pts) {
        const off = !route && shut(p);
        if (+!off !== pass || x < -20 || y < -20 || x > W + 20 || y > H + 20) continue;
        g.beginPath();
        g.arc(x, y, route ? 13 : off ? R * 0.75 : R, 0, 7);
        g.fillStyle = off ? 'rgba(255,255,255,.5)' : '#ffc93c';
        g.fill();
        if (!off) {
          g.lineWidth = 1.5;
          g.strokeStyle = '#063f8c';
          g.stroke();
        }
      }
    if (route) {
      g.fillStyle = '#0b1f3a';
      g.textAlign = 'center';
      g.font = `14px ${disp}`;
      pts.forEach((q, i) => g.fillText(String(i + 1), q.x, q.y + 5));
    }
    const act = pts.find((q) => q.p.s === sel);
    if (act) {
      g.beginPath();
      g.arc(act.x, act.y, R + 5, 0, 7);
      g.fillStyle = '#fff';
      g.fill();
      g.beginPath();
      g.arc(act.x, act.y, R + 1, 0, 7);
      g.fillStyle = '#ee5a3c';
      g.fill();
    }
    if (me) {
      const [x, y] = xy(me);
      g.beginPath();
      g.arc(sx(x), sy(y), 8, 0, 7);
      g.fillStyle = '#fff';
      g.fill();
      g.beginPath();
      g.arc(sx(x), sy(y), 5, 0, 7);
      g.fillStyle = '#0b1f3a';
      g.fill();
    }
    if (areaLabels && v.s < 0.75)
      for (const a of areaLabels) {
        const [x, y] = xy(a);
        text(a.n, sx(x), sy(y) - 12, W < 500 ? 14 : 17, disp, '#fff', 'center');
      }
    if (v.s > 0.62 || route)
      for (const { p, x, y } of pts.slice().sort((a, b) => (a.p.k || 999) - (b.p.k || 999))) {
        if (x < 0 || y < 0 || x > W || y > H || p.s === sel) continue;
        text(p.n, x + (route ? 18 : R + 5), y + 5, 13, sans, '#fff');
      }
    setPos((o) => (act ? (o && Math.abs(o.x - act.x) < 0.5 && Math.abs(o.y - act.y) < 0.5 ? o : { x: act.x, y: act.y }) : null));
  }, []);
  const queue = useCallback(() => {
    if (!raf.current) raf.current = requestAnimationFrame(draw);
  }, [draw]);

  const clampS = (s: number) => Math.max(0.06, Math.min(4, s));
  const go = useCallback(
    (to: View, ms = 550) => {
      cancelAnimationFrame(anim.current);
      const from = view.current;
      if (!from || ms === 0 || matchMedia('(prefers-reduced-motion: reduce)').matches) {
        view.current = to;
        return queue();
      }
      const t0 = performance.now();
      const step = (t: number) => {
        const k = Math.min(1, (t - t0) / ms);
        const e = 1 - (1 - k) ** 3;
        view.current = { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e, s: from.s * (to.s / from.s) ** e };
        draw();
        if (k < 1) anim.current = requestAnimationFrame(step);
      };
      anim.current = requestAnimationFrame(step);
    },
    [draw, queue],
  );
  const fit = useCallback(
    (ms?: number) => {
      const c = cv.current;
      if (!c || !L.current) return;
      const some = P.current.core ? P.current.pubs.filter((p) => p.a !== 'rottingdean' && p.a !== 'portslade') : P.current.pubs;
      const list = some.length ? some : [{ y: 50.8225, x: -0.137 }];
      const q = list.map(xy);
      const xs = q.map((p) => p[0]);
      const ys = q.map((p) => p[1]);
      const pad = P.current.route ? 44 : 34;
      const s = Math.min((c.clientWidth - pad * 2) / Math.max(120, Math.max(...xs) - Math.min(...xs)), (c.clientHeight - pad * 2) / Math.max(120, Math.max(...ys) - Math.min(...ys)));
      go({ x: (Math.max(...xs) + Math.min(...xs)) / 2, y: (Math.max(...ys) + Math.min(...ys)) / 2, s: clampS(Math.min(s, 1.6)) }, ms);
    },
    [go],
  );

  // Load the map only when it is about to be seen.
  useEffect(() => {
    const el = box.current!;
    const io = new IntersectionObserver(
      (e) => {
        if (!e.some((x) => x.isIntersecting)) return;
        io.disconnect();
        loadMap().then(
          (l) => {
            L.current = l;
            setReady(true);
          },
          () => setFailed(true),
        );
      },
      { rootMargin: '300px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!ready) return;
    const c = cv.current!;
    const size = () => {
      const d = Math.min(2, devicePixelRatio || 1);
      c.width = Math.round(c.clientWidth * d);
      c.height = Math.round(c.clientHeight * d);
      if (view.current) draw();
      else fit(0);
    };
    const ro = new ResizeObserver(size);
    ro.observe(c);
    document.fonts?.ready.then(queue);
    return () => {
      ro.disconnect();
      cancelAnimationFrame(raf.current);
      cancelAnimationFrame(anim.current);
      raf.current = 0;
    };
  }, [ready, draw, fit, queue]);
  const first = useRef(true);
  useEffect(() => {
    if (!ready) return;
    if (first.current) {
      first.current = false;
      return;
    }
    fit();
  }, [fitKey, ready, fit]);
  useEffect(() => {
    if (ready) queue();
  }, [pubs, week, sel, me, ready, queue]);

  const zoom = useCallback(
    (f: number, at?: { x: number; y: number }, ms = 260) => {
      const v = view.current;
      const c = cv.current;
      if (!v || !c) return;
      const s = clampS(v.s * f);
      const px = at ? at.x - c.clientWidth / 2 : 0;
      const py = at ? at.y - c.clientHeight / 2 : 0;
      go({ x: v.x + px / v.s - px / s, y: v.y + py / v.s - py / s, s }, ms);
    },
    [go],
  );

  // Pointer handling: drag to pan, two fingers to pan and pinch, tap to pick. Vertical swipes still scroll the page.
  useEffect(() => {
    const c = cv.current;
    if (!c || !ready) return;
    const live = new Map<number, { x: number; y: number }>();
    let moved = 0;
    let engaged = false;
    const at = (e: { clientX: number; clientY: number }) => {
      const r = c.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const down = (e: PointerEvent) => {
      if (!live.size) moved = 0;
      live.set(e.pointerId, at(e));
      c.setPointerCapture(e.pointerId);
      cancelAnimationFrame(anim.current);
      engaged = true;
    };
    const move = (e: PointerEvent) => {
      const p = at(e);
      const old = live.get(e.pointerId);
      if (!old) {
        if (e.pointerType === 'mouse') c.style.cursor = near(p) ? 'pointer' : 'grab';
        return;
      }
      const v = view.current!;
      const other = [...live].find(([id]) => id !== e.pointerId)?.[1];
      moved += Math.abs(p.x - old.x) + Math.abs(p.y - old.y);
      if (other) {
        const f = Math.hypot(p.x - other.x, p.y - other.y) / Math.max(1, Math.hypot(old.x - other.x, old.y - other.y));
        const s = clampS(v.s * f);
        const mx = (p.x + other.x) / 2 - c.clientWidth / 2;
        const my = (p.y + other.y) / 2 - c.clientHeight / 2;
        view.current = { x: v.x + mx / v.s - mx / s - (p.x - old.x) / 2 / s, y: v.y + my / v.s - my / s - (p.y - old.y) / 2 / s, s };
      } else view.current = { ...v, x: v.x - (p.x - old.x) / v.s, y: v.y - (p.y - old.y) / v.s };
      live.set(e.pointerId, p);
      queue();
    };
    const near = (p: { x: number; y: number }) => {
      const v = view.current!;
      let best: SPub | null = null;
      let d = 20;
      for (const q of P.current.pubs) {
        const [x, y] = xy(q);
        const k = Math.hypot((x - v.x) * v.s + c.clientWidth / 2 - p.x, (y - v.y) * v.s + c.clientHeight / 2 - p.y);
        if (k < d) {
          d = k;
          best = q;
        }
      }
      return best;
    };
    const up = (e: PointerEvent) => {
      if (live.delete(e.pointerId) && !live.size && moved < 8 && e.type === 'pointerup') {
        const hit = near(at(e));
        pick(hit?.s ?? null);
        // From far out, a tap also zooms in, because the dots in the middle of town overlap.
        if (hit && view.current!.s < 0.5) {
          const [x, y] = xy(hit);
          go({ x, y, s: 0.9 });
        }
      }
    };
    const wheel = (e: WheelEvent) => {
      if (!engaged && !e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      zoom(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0022)), at(e), 0);
    };
    const leave = () => (engaged = live.size > 0);
    const dbl = (e: MouseEvent) => zoom(2, at(e));
    c.addEventListener('pointerdown', down);
    c.addEventListener('pointermove', move);
    c.addEventListener('pointerup', up);
    c.addEventListener('pointercancel', up);
    c.addEventListener('pointerleave', leave);
    c.addEventListener('wheel', wheel, { passive: false });
    c.addEventListener('dblclick', dbl);
    return () => {
      c.removeEventListener('pointerdown', down);
      c.removeEventListener('pointermove', move);
      c.removeEventListener('pointerup', up);
      c.removeEventListener('pointercancel', up);
      c.removeEventListener('pointerleave', leave);
      c.removeEventListener('wheel', wheel);
      c.removeEventListener('dblclick', dbl);
    };
  }, [ready, pick, queue, zoom, go]);

  const key = (e: React.KeyboardEvent) => {
    const v = view.current;
    if (!v) return;
    const d = 80 / v.s;
    const m: Record<string, () => void> = {
      ArrowLeft: () => go({ ...v, x: v.x - d }, 160),
      ArrowRight: () => go({ ...v, x: v.x + d }, 160),
      ArrowUp: () => go({ ...v, y: v.y - d }, 160),
      ArrowDown: () => go({ ...v, y: v.y + d }, 160),
      '+': () => zoom(1.5),
      '=': () => zoom(1.5),
      '-': () => zoom(1 / 1.5),
      Escape: () => pick(null),
    };
    if (m[e.key]) {
      e.preventDefault();
      m[e.key]();
    }
  };

  const st = chosen && week != null ? statusText(statusAt(chosen.h, week), week) : null;
  const w = cv.current?.clientWidth ?? 0;
  return (
    <div ref={box} className={`relative overflow-hidden bg-[#0b5fc4] ${className}`}>
      <canvas ref={cv} tabIndex={0} role="img" aria-label={`${label}. Arrow keys move the map, plus and minus zoom.`} onKeyDown={key} className="absolute inset-0 h-full w-full touch-pan-y select-none" />
      {!ready && <p className="absolute inset-0 grid place-items-center text-white">{failed ? 'The map could not load. The list still works.' : 'Drawing the map…'}</p>}
      <div className="absolute right-3 top-3 flex flex-col gap-2">
        {(
          [
            ['Zoom in', Plus, () => zoom(1.7)],
            ['Zoom out', Minus, () => zoom(1 / 1.7)],
            ['Show every pub', Maximize, () => fit()],
          ] as const
        ).map(([t, Icon, f]) => (
          <button key={t} type="button" onClick={f} aria-label={t} className="grid h-11 w-11 place-items-center rounded-full bg-white text-navy shadow-md hover:bg-yellow">
            <Icon aria-hidden="true" className="h-5 w-5" />
          </button>
        ))}
      </div>
      {chosen && pos && !route && (
        <div
          className="absolute z-10 w-64 rounded-2xl bg-white p-4 text-ink shadow-xl"
          style={{ left: Math.max(12, Math.min(w - 268, pos.x - 128)), top: pos.y > 190 ? pos.y - 18 : pos.y + 18, transform: pos.y > 190 ? 'translateY(-100%)' : undefined }}
        >
          <p className="font-display text-lg leading-tight text-navy">{chosen.n}</p>
          <p className="mt-1 text-sm text-muted">
            {chosen.st}
            {chosen.r != null && ` · ${chosen.r.toFixed(1)} on Google`}
          </p>
          {st && <p className="text-sm font-semibold text-navy">{st}</p>}
          <div className="mt-3 flex items-center justify-between gap-2">
            <Link href={`/pubs/${chosen.s}`} prefetch={false} className="btn btn-blue btn-sm">
              See the pub
            </Link>
            <CrawlButton slug={chosen.s} name={chosen.n} />
          </div>
        </div>
      )}
      <a href="https://www.openstreetmap.org/copyright" className="absolute bottom-0 right-0 rounded-tl-lg bg-blue-deep/85 px-2 py-0.5 text-xs text-white hover:underline">
        © OpenStreetMap
      </a>
    </div>
  );
}
