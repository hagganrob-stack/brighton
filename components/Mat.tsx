import { useId } from 'react';
import icons from '@/lib/mat-icons.json';

// Every pub gets a beermat: our own artwork, generated from its name, so 219 pubs without photos still
// look like themselves. The same name always gives the same mat. These are not the pubs' logos.
const BLUE = '#0057b8';
const YEL = '#ffc93c';
const CORAL = '#ee5a3c';
const TURQ = '#0f8f8a';
const NAVY = '#0b1f3a';
const PINK = '#ffb3c7';
const FOAM = '#fff6df';

// [mat, pattern, centre, emblem]
const COLOURS = [
  [BLUE, '#ffffff', YEL, NAVY],
  [YEL, BLUE, '#ffffff', BLUE],
  [CORAL, FOAM, NAVY, FOAM],
  [TURQ, FOAM, YEL, NAVY],
  [NAVY, YEL, CORAL, FOAM],
  [FOAM, CORAL, BLUE, FOAM],
  [PINK, NAVY, '#ffffff', CORAL],
  [FOAM, TURQ, NAVY, YEL],
  [BLUE, YEL, FOAM, BLUE],
  [CORAL, YEL, FOAM, CORAL],
];

const ICONS: [RegExp, keyof typeof icons][] = [
  [/\b(kings?|queens?|princes?|princess|regency|royal|duke|earl|monarch|sovereign|crown)/i, 'Crown'],
  [/\b(ships?|anchor|harbour|sail|marin|mariner|smuggl|schooner|rockwater)/i, 'Anchor'],
  [/\b(bird|birdcage|swallow|eagle|swan|gull|cockerel|cricketers? nest|partridge)/i, 'Bird'],
  [/\b(hare|rabbit|bunny)/i, 'Rabbit'],
  [/\b(wolf|hound|dog|fox)/i, 'Dog'],
  [/\bcats?\b/i, 'Cat'],
  [/\b(sun|sunset)\b/i, 'Sun'],
  [/\bstar\b/i, 'Star'],
  [/\bbell\b/i, 'Bell'],
  [/\bhand\b/i, 'Hand'],
  [/\b(trees?|oak|forest|elm|park|garden|green)\b/i, 'Trees'],
  [/\b(fish|fisher|fishermen)/i, 'Fish'],
  [/\b(music|jazz|karaoke|bands?|sound|venue|audio)\b/i, 'Music'],
  [/\b(castle|fortune|tower|cell)/i, 'Castle'],
  [/\b(smiths?|blacksmith|forge|hammer|carpenter|bricklayer|joiner)/i, 'Hammer'],
  [/\b(station|signal|railway|locomotive|train|evening star)/i, 'TrainFront'],
  [/\b(plough|barn|harvest|wheat|farm|mill)\b/i, 'Wheat'],
  [/\b(rose|flower|thistle|lily)/i, 'Flower2'],
  [/\b(battle|trafalgar|soldier|hussar|dragoon|lord nelson|wellington)/i, 'Swords'],
  [/\b(hill|downs?|dyke|devil)/i, 'Mountain'],
  [/\b(brew|brewery|brewing|hop|tap|taproom|beer|bier|ale)/i, 'Hop'],
  [/\b(cocktail|lounge|club)\b/i, 'Martini'],
  [/\b(beach|sea|coast|shore|brunswick|pier|bison)/i, 'Waves'],
  [/\b(ice|snow|polar)/i, 'Snowflake'],
  [/\b(arms)\b/i, 'Flag'],
];

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
const n1 = (x: number) => +x.toFixed(1);
const polar = (r: number, a: number) => `${n1(50 + r * Math.cos(a))} ${n1(50 + r * Math.sin(a))}`;

function pattern(kind: number, fill: string) {
  const T = Math.PI * 2;
  if (kind === 0) {
    // sunburst
    let d = '';
    for (let i = 0; i < 16; i++) d += `M50 50L${polar(45, (T * i) / 16)}A45 45 0 0 1 ${polar(45, (T * (i + 0.5)) / 16)}Z`;
    return <path d={d} fill={fill} />;
  }
  if (kind === 1)
    return (
      <g fill="none" stroke={fill}>
        <circle cx="50" cy="50" r="43" strokeWidth="2.5" />
        <circle cx="50" cy="50" r="36.5" strokeWidth="5" />
      </g>
    );
  if (kind === 2) {
    // scallops
    let d = '';
    for (let i = 0; i < 14; i++) d += `${i ? 'A' : `M${polar(38, 0)}A`}8.7 8.7 0 0 1 ${polar(38, (T * (i + 1)) / 14)}`;
    return <path d={d + 'Z'} fill={fill} />;
  }
  if (kind === 3) return <circle cx="50" cy="50" r="39.5" fill="none" stroke={fill} strokeWidth="8" strokeDasharray="7.76 7.76" />;
  if (kind === 4) {
    // star
    let d = '';
    for (let i = 0; i < 40; i++) d += `${i ? 'L' : 'M'}${polar(i % 2 ? 36 : 45, (T * i) / 40)}`;
    return <path d={d + 'Z'} fill={fill} />;
  }
  // dots
  let d = '';
  for (let i = 0; i < 18; i++) {
    const x = 50 + 40 * Math.cos((T * i) / 18);
    const y = 50 + 40 * Math.sin((T * i) / 18);
    d += `M${n1(x - 3.6)} ${n1(y)}a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0-7.2 0Z`;
  }
  return <path d={d} fill={fill} />;
}

const SKIP = /^(the|a|an|of|and|&|at|in|ye|olde|brighton|hove|pub|bar|-)$/i;
export function monogram(name: string) {
  const w = name.replace(/['’]/g, '').split(/[\s:&-]+/).filter((x) => x && !SKIP.test(x));
  const p = w.length ? w : [name];
  return (p.length > 1 ? p[0][0] + p[1][0] : p[0].slice(0, 1)).toUpperCase();
}

export function matColour(slug: string) {
  return COLOURS[hash(slug) % COLOURS.length][0];
}

/** The face of a mat, drawn in a 100 x 100 box. */
export function MatArt({ slug, name, ringId }: { slug: string; name: string; ringId?: string }) {
  const h = hash(slug);
  const [bg, pat, mid, ink] = COLOURS[h % COLOURS.length];
  const round = (h >>> 5) % 3 !== 0;
  const Icon = ICONS.find(([re]) => re.test(name))?.[1];
  const m = monogram(name);
  const id = ringId;
  const ring = !!ringId;
  const label = `${name} · `;
  const fit = label.repeat(Math.max(1, Math.round(44 / label.length)));
  return (
    <>
      {round ? <circle cx="50" cy="50" r="50" fill={bg} /> : <rect width="100" height="100" rx="17" fill={bg} />}
      {ring ? (
        <>
          <defs>
            <path id={id} d="M50 50m-38.5 0a38.5 38.5 0 1 1 77 0a38.5 38.5 0 1 1-77 0" />
          </defs>
          <circle cx="50" cy="50" r="46.5" fill="none" stroke={pat} strokeWidth="1" />
          <text fill={pat} fontSize="8.2" fontFamily="var(--font-display)">
            <textPath href={`#${id}`} textLength="236" lengthAdjust="spacing">
              {fit}
            </textPath>
          </text>
          <g transform="translate(50 50) scale(.76) translate(-50 -50)">{pattern((h >>> 9) % 6, pat)}</g>
        </>
      ) : (
        pattern((h >>> 9) % 6, pat)
      )}
      <circle cx="50" cy="50" r={ring ? 24 : 29} fill={mid} />
      {Icon ? (
        <g transform={ring ? 'translate(34 34) scale(1.333)' : 'translate(31 31) scale(1.583)'} fill="none" stroke={ink} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" dangerouslySetInnerHTML={{ __html: icons[Icon] }} />
      ) : (
        <text x="50" y={ring ? 59 : 61} textAnchor="middle" fontSize={(m.length > 1 ? 27 : 36) * (ring ? 0.85 : 1)} fontFamily="var(--font-display)" fill={ink}>
          {m}
        </text>
      )}
    </>
  );
}

/** Small mats point at the shared sprite (app/mats.svg), so a list of 200 pubs stays light. */
export function Mat({ slug, name, className = '', ring }: { slug: string; name: string; className?: string; /** Run the pub's name round the edge (large mats only). */ ring?: boolean }) {
  const id = useId();
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={`mat ${className}`}>
      {ring ? <MatArt slug={slug} name={name} ringId={`mr${id}`} /> : <use href={`/mats.svg#${slug}`} />}
    </svg>
  );
}
