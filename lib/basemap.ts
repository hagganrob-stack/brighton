// Server-side access to the baked OpenStreetMap basemap (data/basemap.json, built by scripts/basemap.py).
import raw from '@/data/basemap.json';

type Base = { w: number; h: number; west: number; north: number; k: number; ky: number; coast: number[][]; major: number[][]; mid: number[][]; minor: number[][]; rail: number[][]; park: number[][]; pier: number[][] };
const B = raw as unknown as Base;
export type XY = [number, number];
export const project = (lat: number, lng: number): XY => [(lng - B.west) * B.k, (B.north - lat) * B.ky];
export const METRE = B.ky / 111320; // grid units per metre
export const inBase = (lat: number, lng: number) => {
  const [x, y] = project(lat, lng);
  return x > 100 && y > 100 && x < B.w - 100 && y < B.h - 100;
};

const decode = (l: number[]): XY[] => {
  const o: XY[] = [[l[0], l[1]]];
  for (let i = 2; i < l.length; i += 2) o.push([o[o.length - 1][0] + l[i], o[o.length - 1][1] + l[i + 1]]);
  return o;
};
const L = Object.fromEntries((['coast', 'major', 'mid', 'minor', 'rail', 'park', 'pier'] as const).map((k) => [k, B[k].map(decode)])) as Record<'coast' | 'major' | 'mid' | 'minor' | 'rail' | 'park' | 'pier', XY[][]>;
// The coast runs west to east with the sea to the south: close it along the bottom to make the sea.
const SEA: XY[] = [...L.coast.slice().sort((a, b) => a[0][0] - b[0][0]).flat(), [9000, 6000], [-2000, 6000]];

export type Box = { x: number; y: number; w: number; h: number };

/** Sutherland-Hodgman clip of a polygon to a box. */
function clip(poly: XY[], b: Box): XY[] {
  const edges: [(p: XY) => boolean, (p: XY, q: XY) => XY][] = [
    [(p) => p[0] >= b.x, (p, q) => [b.x, p[1] + ((q[1] - p[1]) * (b.x - p[0])) / (q[0] - p[0])]],
    [(p) => p[0] <= b.x + b.w, (p, q) => [b.x + b.w, p[1] + ((q[1] - p[1]) * (b.x + b.w - p[0])) / (q[0] - p[0])]],
    [(p) => p[1] >= b.y, (p, q) => [p[0] + ((q[0] - p[0]) * (b.y - p[1])) / (q[1] - p[1]), b.y]],
    [(p) => p[1] <= b.y + b.h, (p, q) => [p[0] + ((q[0] - p[0]) * (b.y + b.h - p[1])) / (q[1] - p[1]), b.y + b.h]],
  ];
  return edges.reduce((pts, [inside, cut]) => {
    const out: XY[] = [];
    pts.forEach((p, i) => {
      const prev = pts[(i + pts.length - 1) % pts.length];
      if (inside(p)) {
        if (!inside(prev)) out.push(cut(prev, p));
        out.push(p);
      } else if (inside(prev)) out.push(cut(prev, p));
    });
    return out;
  }, poly);
}

/** Only the runs of a line that touch the box, relative to its corner. */
function runs(line: XY[], b: Box) {
  let d = '';
  let on = false;
  for (let i = 1; i < line.length; i++) {
    const [p, q] = [line[i - 1], line[i]];
    const hit = Math.max(p[0], q[0]) >= b.x && Math.min(p[0], q[0]) <= b.x + b.w && Math.max(p[1], q[1]) >= b.y && Math.min(p[1], q[1]) <= b.y + b.h;
    if (hit) d += `${on ? '' : `M${Math.round(p[0] - b.x)} ${Math.round(p[1] - b.y)}`}L${Math.round(q[0] - b.x)} ${Math.round(q[1] - b.y)}`;
    on = hit;
  }
  return d;
}
const poly = (p: XY[], b: Box) => (p.length ? `M${p.map(([x, y]) => `${Math.round(x - b.x)} ${Math.round(y - b.y)}`).join('L')}Z` : '');

export function geometry(b: Box, minor = true) {
  const line = (k: keyof typeof L) => L[k].map((l) => runs(l, b)).join('');
  return {
    sea: poly(clip(SEA, b), b),
    park: L.park.map((p) => poly(clip(p, b), b)).join(''),
    minor: minor ? line('minor') : '',
    mid: line('mid'),
    major: line('major'),
    rail: line('rail'),
    pier: line('pier'),
  };
}
