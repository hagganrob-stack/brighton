import { allPubs, areas, addressLines, areaPath, displayName, isDowns, placeName, pubs, rank } from '@/lib/data';
import { GUIDES, guideMenu, guidePath } from '@/lib/guides';
import { CHRISTMAS_PAGES } from '@/lib/christmas';
import { getPosts, postPath } from '@/lib/blog';
import { encodeHours } from '@/lib/open';
import { FEATURES, type SiteData } from '@/lib/sitedata';
import { DAYS } from '@/lib/hours';
import basemap from '@/data/basemap.json';

// Static JSON for the interactive features: /data/site.json (pubs and pages) and /data/map.json (OSM basemap).
export const dynamic = 'force-static';
export const dynamicParams = false;
export function generateStaticParams() {
  return [{ file: 'site.json' }, { file: 'map.json' }];
}

function site(): SiteData {
  const order = new Map(rank(pubs).map((p, i) => [p.slug, i + 1]));
  const short = (s: string) => s.replace(/:.*/, '');
  const guides = guideMenu().flatMap((g) => g.items);
  const seen = new Set(guides.map((g) => g.href));
  return {
    pubs: allPubs.map((p) => {
      const q = (p.features.pubQuiz.days ?? []).map((d) => DAYS.indexOf(d.toLowerCase() as (typeof DAYS)[number])).filter((d) => d >= 0);
      return {
        s: p.slug,
        n: displayName(p),
        a: isDowns(p) ? 'downs' : p.area,
        p: placeName(p),
        st: addressLines(p).street,
        y: +p.lat.toFixed(5),
        x: +p.lng.toFixed(5),
        r: p.rating,
        c: p.reviewCount ?? 0,
        k: order.get(p.slug) ?? 0,
        f: FEATURES.flatMap((k, i) => (p.features[k]?.value === 'yes' ? [i] : [])),
        h: encodeHours(p.openingHours),
        ...(q.length ? { q } : {}),
      };
    }),
    links: [
      ...guides.map((g) => ({ t: g.label, u: g.href, k: 'Guide' as const })),
      ...GUIDES.filter((g) => !seen.has(guidePath(g.slug))).map((g) => ({ t: short(g.h1), u: guidePath(g.slug), k: 'Guide' as const })),
      ...CHRISTMAS_PAGES.map((p) => ({ t: short(p.h1), u: p.path, k: 'Guide' as const })),
      ...areas.map((a) => ({ t: `Pubs in ${a.name}`, u: areaPath(a.slug), k: 'Area' as const })),
      ...getPosts().map((p) => ({ t: p.title, u: postPath(p.slug), k: 'Blog' as const })),
      { t: 'Pub finder', u: '/pub-finder', k: 'Page' },
      { t: 'All areas', u: '/areas', k: 'Page' },
      { t: 'About Dean and the guide', u: '/about', k: 'Page' },
    ],
  };
}

export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  return Response.json((await params).file === 'map.json' ? basemap : site());
}
