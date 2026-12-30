import Link from 'next/link';
import { areas, pubsInArea, pubs, areaPath } from '@/lib/data';
import { meta } from '@/lib/seo';
import { itemListSchema } from '@/lib/schema';
import { LocalMap } from '@/components/LocalMap';
import { Breadcrumbs, Hero, JsonLd } from '@/components/ui';

export const metadata = meta(
  '/areas',
  'Brighton & Hove Pubs by Area',
  `Browse ${pubs.length} Brighton & Hove pubs by neighbourhood: ${areas.map((a) => a.name).slice(0, 6).join(', ')} and more.`,
);

export default function AreasIndex() {
  const list = areas.map((a) => ({ a, n: pubsInArea(a.slug) })).sort((x, y) => y.n.length - x.n.length);
  return (
    <>
      <JsonLd data={itemListSchema('Brighton & Hove pub areas', '/areas', list.map(({ a }) => ({ name: `Pubs in ${a.name}`, path: areaPath(a.slug) })))} />
      <Breadcrumbs crumbs={[{ name: 'Home', path: '/' }, { name: 'Areas', path: '/areas' }]} />
      <Hero
        image="areas"
        atTop={false}
        kicker="Brighton & Hove"
        title="Pubs by area"
        stats={[
          { value: areas.length, label: 'neighbourhoods' },
          { value: pubs.length, label: 'pubs & bars' },
        ]}
      >
        <p>From the Lanes to Rottingdean, pick a neighbourhood to see every pub in it, ranked.</p>
      </Hero>
      <ul className="grid grid-cols-1 gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {list.map(({ a, n }) => (
          <li key={a.slug} className="group relative">
            <LocalMap pubs={n} aspect={1.6} plain className="aspect-[1.6] rounded-[2rem]" />
            <h2 className="mt-4 flex items-baseline justify-between gap-3 text-3xl leading-tight">
              <Link href={areaPath(a.slug)} className="after:absolute after:inset-0 group-hover:text-blue">
                {a.name}
              </Link>
              <span className="font-sans text-lg font-semibold text-ink">{n.length} pubs</span>
            </h2>
            <p className="mt-1">Including {n.slice(0, 3).map((p) => p.name).join(', ')}.</p>
          </li>
        ))}
      </ul>
      <p className="mt-10 text-sm text-muted">
        Map data ©{' '}
        <a href="https://www.openstreetmap.org/copyright" className="underline">
          OpenStreetMap
        </a>{' '}
        contributors
      </p>
    </>
  );
}
