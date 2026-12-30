import { allPubs, isDowns, rank, type Pub } from '@/lib/data';
import { geometry, inBase, METRE, project, type Box } from '@/lib/basemap';

type Props = {
  /** Centre on one pub and label its neighbours... */
  pub?: Pub;
  /** ...or fit a set of pubs. */
  pubs?: Pub[];
  /** Width of the view in metres (pub maps). */
  metres?: number;
  /** width / height */
  aspect?: number;
  className?: string;
  /** A thumbnail: dots only. The page must carry the OpenStreetMap credit itself. */
  plain?: boolean;
};
export const canMap = (p: Pub) => inBase(p.lat, p.lng);

/** A street map drawn from OpenStreetMap data at build time: no tiles, no scripts, no third-party requests. */
export function LocalMap({ pub, pubs = [], metres = 900, aspect = 4 / 3, className = '', plain }: Props) {
  let box: Box;
  if (pub) {
    const [x, y] = project(pub.lat, pub.lng);
    const w = metres * METRE;
    box = { x: x - w / 2, y: y - w / aspect / 2, w, h: w / aspect };
  } else {
    const pts = pubs.map((p) => project(p.lat, p.lng));
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    let w = Math.max(Math.max(...xs) - Math.min(...xs), 420 * METRE) * 1.3;
    let h = Math.max(Math.max(...ys) - Math.min(...ys), 300 * METRE) * 1.35;
    if (w / h < aspect) w = h * aspect;
    else h = w / aspect;
    box = { x: (Math.max(...xs) + Math.min(...xs)) / 2 - w / 2, y: (Math.max(...ys) + Math.min(...ys)) / 2 - h / 2, w, h };
  }
  const u = box.w / 100; // 1% of the width: keeps strokes and labels the same size on every map
  const g = geometry(box, !plain && box.w < 2600);
  const mine = new Set(pub ? [pub.slug] : pubs.map((p) => p.slug));
  const all = rank(allPubs.filter((p) => !isDowns(p)))
    .map((p) => ({ p, xy: project(p.lat, p.lng) }))
    .filter(({ xy }) => xy[0] > box.x + u && xy[0] < box.x + box.w - u && xy[1] > box.y + u && xy[1] < box.y + box.h - u)
    .map(({ p, xy }) => ({ p, x: +(xy[0] - box.x).toFixed(1), y: +(xy[1] - box.y).toFixed(1), on: mine.has(p.slug) }))
    .sort((a, b) => +b.on - +a.on);

  // Label what fits, best-rated first, and never on top of another label or the main pin.
  const fs = 2.9 * u;
  const taken: number[][] = pub ? [[box.w / 2 - 6 * u, box.h / 2 - 12 * u, box.w / 2 + 6 * u, box.h / 2 + 2 * u], [box.w * 0.55, box.h * 0.52, box.w, box.h], [0, 0, box.w, box.h * 0.15]] : [[0, 0, box.w, box.h * 0.15]];
  const labels = plain ? [] : all.flatMap(({ p, x, y, on }) => {
    if ((pub && on) || (!pub && !on)) return [];
    const name = p.name.length > 24 ? p.name.split(/ [-:&(]|, /)[0].slice(0, 24).trim() : p.name;
    const w = name.length * fs * 0.54;
    const left = x + w + 3 * u > box.w;
    const r = left ? [x - w - 3 * u, y - fs * 0.7, x, y + fs * 0.7] : [x, y - fs * 0.7, x + w + 3 * u, y + fs * 0.7];
    if (r[0] < 0 || r[1] < 0 || r[3] > box.h || taken.some((t) => r[0] < t[2] && r[2] > t[0] && r[1] < t[3] && r[3] > t[1])) return [];
    taken.push(r);
    return [{ name, x: left ? x - 1.9 * u : x + 1.9 * u, y: y + fs * 0.34, end: left, slug: p.slug }];
  }).slice(0, 14);

  return (
    <div className={`map-ink relative overflow-hidden ${className}`}>
      <svg viewBox={`0 0 ${Math.round(box.w)} ${Math.round(box.h)}`} preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <path d={g.park} fill="var(--map-park)" />
        <path d={g.sea} fill="var(--map-sea)" />
        <g fill="none" stroke="#fff" strokeLinecap="round" strokeLinejoin="round">
          <path d={g.minor} strokeWidth={0.55 * u} opacity=".22" />
          <path d={g.rail} strokeWidth={0.4 * u} opacity=".45" strokeDasharray={`${u} ${u}`} />
          <path d={g.mid} strokeWidth={0.9 * u} opacity=".34" />
          <path d={g.major} strokeWidth={1.3 * u} opacity=".5" />
          <path d={g.pier} strokeWidth={0.8 * u} opacity=".6" />
        </g>
        {all.map(({ p, x, y, on }) =>
          pub && on ? null : plain ? (
            on && <circle key={p.slug} cx={x} cy={y} r={1.5 * u} fill="var(--color-yellow)" />
          ) : (
            <a key={p.slug} href={`/pubs/${p.slug}`} tabIndex={-1}>
              <circle cx={x} cy={y} r={(on ? 1.25 : 0.85) * u} fill={on || pub ? 'var(--color-yellow)' : '#fff'} opacity={on || pub ? 1 : 0.45} />
            </a>
          ),
        )}
        <g fill="#fff" fontSize={fs} fontWeight="600" stroke="var(--map-land)" strokeWidth={0.9 * u} strokeLinejoin="round" paintOrder="stroke">
          {labels.map((l) => (
            <text key={l.slug} x={l.x.toFixed(1)} y={l.y.toFixed(1)} textAnchor={l.end ? 'end' : undefined}>
              {l.name}
            </text>
          ))}
        </g>
        {pub && (
          <g transform={`translate(${box.w / 2} ${box.h / 2}) scale(${u})`}>
            <ellipse cx="0" cy="0.3" rx="3" ry="1.1" fill="#0b1f3a" opacity=".35" />
            <path d="M0 0C-3.2-4-4.6-5.6-4.6-8A4.6 4.6 0 0 1 4.6-8C4.6-5.6 3.2-4 0 0Z" fill="#fff" />
            <circle cy="-8" r="2.4" fill="var(--color-coral)" />
          </g>
        )}
      </svg>
      {!plain && <a href="https://www.openstreetmap.org/copyright" className="absolute bottom-0 right-0 rounded-tl-lg bg-blue-deep/80 px-2 py-0.5 text-xs text-white hover:underline">
        © OpenStreetMap
      </a>}
    </div>
  );
}
