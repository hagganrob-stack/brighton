// Types for /data/site.json, the compact index behind search, the finder, the map, crawls and "flip a mat".
import type { FeatureKey } from './data';

export type SPub = {
  s: string; // slug
  n: string; // name
  a: string; // area slug
  p: string; // place name
  st: string; // street line
  y: number;
  x: number;
  r: number | null; // Google rating
  c: number; // review count
  k: number; // rank in the city (1 = best); 0 for village pubs
  f: number[]; // indexes into FEATURES
  h: string; // encoded hours (lib/open.ts)
  q?: number[]; // quiz days, Monday = 0
};
export type SLink = { t: string; u: string; k: 'Guide' | 'Area' | 'Blog' | 'Page' };
export type SiteData = { pubs: SPub[]; links: SLink[] };

export const FEATURES: FeatureKey[] = ['beerGarden', 'dogFriendly', 'liveMusic', 'pubQuiz', 'sundayRoast', 'food', 'liveSport', 'realAle', 'stepFree', 'veganOptions', 'craftBeer', 'happyHour', 'brewery'];
export const FEATURE_NAME = ['Beer garden', 'Dog friendly', 'Live music', 'Pub quiz', 'Sunday roast', 'Food served', 'Live sport', 'Real ale', 'Step-free access', 'Vegan options', 'Craft beer', 'Happy hour', 'Brews on site'];
