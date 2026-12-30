// Build-time data access. Only imported from server components, so pubs.json never ships to the browser.
import pubsJson from '@/data/pubs.json';
import areasJson from '@/data/areas.json';
import overridesJson from '@/data/overrides.json';

export type FeatureValue = 'yes' | 'no' | 'unknown';
export type FeatureKey =
  | 'beerGarden'
  | 'dogFriendly'
  | 'liveMusic'
  | 'pubQuiz'
  | 'sundayRoast'
  | 'food'
  | 'liveSport'
  | 'realAle'
  | 'stepFree'
  | 'veganOptions'
  | 'craftBeer'
  | 'happyHour'
  | 'brewery';

export interface Feature {
  value: FeatureValue;
  days?: string[];
  evidence: { url?: string; quote?: string; conflict?: boolean } | null;
}

export interface Pub {
  slug: string;
  placeId: string;
  name: string;
  googleType: string | null;
  area: string;
  address: string | null;
  street: string;
  postcode: string | null;
  lat: number;
  lng: number;
  phone: string | null;
  website: string | null;
  openingHours: Record<string, string> | null;
  rating: number | null;
  reviewCount: number | null;
  googleMapsUrl: string;
  features: Record<FeatureKey, Feature>;
  featuresSource: string;
  detailsCheckedAt: string;
  nearby: { slug: string; distanceM: number }[];
  description: string;
  customTitle?: string;
  customDescription?: string;
}

export interface Area {
  slug: string;
  name: string;
  lat: number;
  lng: number;
  /** "downs": villages outside Brighton & Hove. Their pubs get pages but stay out of city lists and counts. */
  region?: 'downs';
  points?: { name: string; lat: number; lng: number }[];
}

export interface PageOverride {
  title?: string;
  description?: string;
}

const ALL_AREAS = areasJson as Area[];
const DOWNS = new Set(ALL_AREAS.filter((a) => a.region === 'downs').map((a) => a.slug));
/** Every pub with a page, including the South Downs villages outside the city. */
export const allPubs = (pubsJson as unknown as Pub[]).slice().sort((a, b) => a.name.localeCompare(b.name));
/** Pubs in Brighton & Hove: everything the city guides, counts and maps use. */
export const pubs = allPubs.filter((p) => !DOWNS.has(p.area));
export const areas = ALL_AREAS.filter((a) => !DOWNS.has(a.slug) && pubs.some((p) => p.area === a.slug));
export const isDowns = (p: Pub) => DOWNS.has(p.area);
const overrides = overridesJson as Record<string, PageOverride>;

export function override(path: string): PageOverride {
  return overrides[path] || {};
}

// Features that get their own /best/[feature] roundup page.
export const ROUNDUPS = [
  { slug: 'sunday-roasts', phrase: 'pubs serving Sunday roasts', heading: 'Best pubs for a Sunday roast', key: 'sundayRoast', label: 'Sunday roasts', short: 'Sunday roast', blurb: 'pubs whose own websites say they serve a Sunday roast' },
  { slug: 'pub-quizzes', phrase: 'pubs with a regular quiz', heading: 'Best pub quizzes', key: 'pubQuiz', label: 'Pub quizzes', short: 'Pub quiz', blurb: 'pubs whose own websites mention a regular quiz' },
  { slug: 'beer-gardens', phrase: 'pubs with beer gardens', heading: 'Best beer gardens', key: 'beerGarden', label: 'Beer gardens', short: 'Beer garden', blurb: 'pubs whose own websites mention a beer garden, courtyard or terrace' },
  { slug: 'dog-friendly', phrase: 'dog-friendly pubs', heading: 'Best dog-friendly pubs', key: 'dogFriendly', label: 'Dog-friendly pubs', short: 'Dog friendly', blurb: 'pubs whose own websites say dogs are welcome' },
  { slug: 'live-music', phrase: 'pubs with live music', heading: 'Best pubs for live music', key: 'liveMusic', label: 'Live music', short: 'Live music', blurb: 'pubs whose own websites advertise live music or open mic nights' },
  { slug: 'live-sport', phrase: 'pubs showing live sport', heading: 'Best pubs for live sport', key: 'liveSport', label: 'Live sport', short: 'Live sport', blurb: 'pubs whose own websites say they show live sport' },
] as const satisfies readonly { slug: string; phrase: string; heading: string; key: FeatureKey; label: string; short: string; blurb: string }[];
export type Roundup = (typeof ROUNDUPS)[number];

export const FEATURE_LABELS: Record<FeatureKey, string> = {
  beerGarden: 'Beer garden',
  dogFriendly: 'Dog friendly',
  liveMusic: 'Live music',
  pubQuiz: 'Pub quiz',
  sundayRoast: 'Sunday roast',
  food: 'Food served',
  liveSport: 'Live sport',
  realAle: 'Real ale',
  stepFree: 'Step-free access',
  veganOptions: 'Vegan options',
  craftBeer: 'Craft beer',
  happyHour: 'Happy hour',
  brewery: 'Brews on site',
};
export const FEATURE_ORDER = Object.keys(FEATURE_LABELS) as FeatureKey[];

export const MIN_COMBO = 3;

export function getPub(slug: string) {
  return allPubs.find((p) => p.slug === slug);
}
export function getArea(slug: string) {
  return areas.find((a) => a.slug === slug);
}
export function getRoundup(slug: string) {
  return ROUNDUPS.find((r) => r.slug === slug);
}
export function areaName(slug: string) {
  return ALL_AREAS.find((a) => a.slug === slug)?.name ?? slug;
}
/** The pub's name, plus where it is when another pub in the guide has the same name (for unique H1s). */
export function displayName(p: Pub) {
  return allPubs.some((o) => o.slug !== p.slug && o.name.toLowerCase() === p.name.toLowerCase()) ? `${p.name}, ${placeName(p)}` : p.name;
}
/** Where a pub is, for prose and titles: the nearest village for village areas, otherwise the area name. */
export function placeName(p: Pub) {
  const a = ALL_AREAS.find((x) => x.slug === p.area);
  if (!a?.points) return areaName(p.area);
  return a.points.map((pt) => ({ n: pt.name, d: (pt.lat - p.lat) ** 2 + (pt.lng - p.lng) ** 2 })).sort((x, y) => x.d - y.d)[0].n;
}
export function pubsInArea(area: string) {
  return rank(pubs.filter((p) => p.area === area));
}
export function pubsWith(key: FeatureKey, area?: string) {
  return rank(pubs.filter((p) => p.features[key]?.value === 'yes' && (!area || p.area === area)));
}

// Area + feature combinations with enough pubs to deserve a page.
export function combos() {
  const out: { roundup: Roundup; area: Area; count: number }[] = [];
  for (const roundup of ROUNDUPS)
    for (const area of areas) {
      const count = pubsWith(roundup.key, area.slug).length;
      if (count >= MIN_COMBO) out.push({ roundup, area, count });
    }
  return out;
}
export function hasCombo(roundupSlug: string, areaSlug: string) {
  return combos().some((c) => c.roundup.slug === roundupSlug && c.area.slug === areaSlug);
}

// Weighted rating so a 5.0 from 6 reviews doesn't outrank a 4.6 from 900.
const PRIOR_REVIEWS = 50;
const meanRating = pubs.reduce((s, p) => s + (p.rating ?? 0), 0) / pubs.filter((p) => p.rating != null).length;
export function score(p: Pub) {
  if (p.rating == null) return 0;
  const v = p.reviewCount ?? 0;
  return (v / (v + PRIOR_REVIEWS)) * p.rating + (PRIOR_REVIEWS / (v + PRIOR_REVIEWS)) * meanRating;
}
export function rank(list: Pub[]) {
  return list.slice().sort((a, b) => score(b) - score(a) || a.name.localeCompare(b.name));
}

export function nearbyPubs(p: Pub, n = 5) {
  return p.nearby.slice(0, n).map((x) => ({ pub: getPub(x.slug)!, distanceM: x.distanceM })).filter((x) => x.pub);
}

export function yesFeatures(p: Pub): FeatureKey[] {
  return FEATURE_ORDER.filter((k) => p.features[k]?.value === 'yes');
}

// Street line is extracted by scripts/lib/address.mjs; town is inferred from the address and postcode.
export function addressLines(p: Pub) {
  const parts = (p.address || '').split(',').map((s) => s.trim()).filter(Boolean);
  const street = p.street || parts[0] || '';
  const town = DOWNS.has(p.area)
    ? placeName(p)
    : p.postcode?.startsWith('BN41')
      ? 'Portslade'
      : /\bhove\b/i.test(parts.slice(1).join(' ')) && p.postcode?.startsWith('BN3')
        ? 'Hove'
        : 'Brighton';
  return { street, town, postcode: p.postcode || '' };
}

export function formatDistance(m: number) {
  return m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1)} km`;
}

export function monthYear(iso: string) {
  return new Date(iso).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'Europe/London' });
}

export const lastChecked = pubs.map((p) => p.detailsCheckedAt).sort().at(-1)!;

// ---- Keyword-targeted URLs ------------------------------------------------------------------
// Some feature roundups and area pages moved to keyword URLs (see lib/guides.ts). Old URLs 301 via vercel.json.
export const ALL_PUBS_PATH = '/pubs-in-brighton';
export const ROUNDUP_GUIDE: Record<string, string> = {
  'sunday-roasts': '/sunday-roast-brighton',
  'pub-quizzes': '/pub-quiz-brighton',
  'dog-friendly': '/dog-friendly-pubs-brighton',
  'live-music': '/pubs-with-live-music-in-brighton',
  'live-sport': '/pubs-showing-football-brighton',
};
export const AREA_GUIDE: Record<string, string> = {
  kemptown: '/kemp-town-pubs',
  'the-lanes': '/pubs-in-the-lanes-brighton',
  hove: '/pubs-and-bars-in-hove',
};
export const roundupPath = (slug: string) => ROUNDUP_GUIDE[slug] ?? `/best/${slug}`;
export const areaPath = (slug: string) => (DOWNS.has(slug) ? '/blog/south-downs-pubs' : AREA_GUIDE[slug] ?? `/areas/${slug}`);

const STREET_ABBR: Record<string, string> = { St: 'Street', Rd: 'Road', Ave: 'Avenue', Pl: 'Place', Sq: 'Square', Terr: 'Terrace', Ter: 'Terrace', Ln: 'Lane', Dr: 'Drive', Gdns: 'Gardens', Pde: 'Parade', Cres: 'Crescent', Gr: 'Grove' };
/** "10 Ship St" -> "Ship Street" (for prose). */
export function streetName(p: Pub) {
  const s = addressLines(p).street.replace(/^\d+[a-z]?(\s*[-–]\s*\d+[a-z]?)?\s+/i, '').trim();
  return s.replace(/\b([A-Z][a-z]{1,3})\.?$/, (m, w) => STREET_ABBR[w] || m);
}

// Railway stations within Brighton & Hove, for "getting there".
export const STATIONS = [
  { name: 'Brighton', lat: 50.829, lng: -0.141 },
  { name: 'Hove', lat: 50.8352, lng: -0.1709 },
  { name: 'London Road (Brighton)', lat: 50.8367, lng: -0.1365 },
  { name: 'Preston Park', lat: 50.8459, lng: -0.1551 },
  { name: 'Moulsecoomb', lat: 50.8467, lng: -0.1189 },
  { name: 'Aldrington', lat: 50.8364, lng: -0.1837 },
];
function metresBetween(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(toRad(b.lat - a.lat) / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(toRad(b.lng - a.lng) / 2) ** 2;
  return Math.round(2 * 6371000 * Math.asin(Math.sqrt(h)));
}
export function nearestStation(p: Pub) {
  return STATIONS.map((s) => ({ ...s, m: metresBetween(p, s) })).sort((a, b) => a.m - b.m)[0];
}

/** Where each area's name sits on the map: the middle of its pubs. */
export const areaPoints = () =>
  areas.map((a) => {
    const l = pubsInArea(a.slug);
    return { s: a.slug, n: a.name, y: l.reduce((t, p) => t + p.lat, 0) / l.length, x: l.reduce((t, p) => t + p.lng, 0) / l.length };
  });
