import Link from 'next/link';
import { notFound } from 'next/navigation';
import { MapPin } from 'lucide-react';
import { AREA_GUIDE, areas, getArea, pubsInArea, ROUNDUPS, pubsWith, MIN_COMBO, monthYear, lastChecked, areaPath } from '@/lib/data';
import { meta, areaTitle, areaDescription } from '@/lib/seo';
import { itemListSchema } from '@/lib/schema';
import { Breadcrumbs, NextUp, JsonLd, LinkPills, PageHeader, PubGrid, SectionHeading } from '@/components/ui';
import { HomeMap } from '@/components/client/HomeMap';
import { LocalMap } from '@/components/LocalMap';
import { Byline } from '@/components/Byline';
import { webPageSchema } from '@/lib/author';

export const dynamicParams = false;
export function generateStaticParams() {
  return areas.filter((a) => !AREA_GUIDE[a.slug]).map((a) => ({ area: a.slug }));
}

type Props = { params: Promise<{ area: string }> };

export async function generateMetadata({ params }: Props) {
  const a = getArea((await params).area);
  if (!a) return {};
  const list = pubsInArea(a.slug);
  return meta(areaPath(a.slug), areaTitle(a, list.length), areaDescription(a, list.length, list));
}

export default async function AreaPage({ params }: Props) {
  const a = getArea((await params).area);
  if (!a) notFound();
  const list = pubsInArea(a.slug);
  const featureLinks = ROUNDUPS.map((r) => ({ r, n: pubsWith(r.key, a.slug).length }))
    .filter((x) => x.n >= MIN_COMBO)
    .map(({ r, n }) => ({ href: `/best/${r.slug}/${a.slug}`, text: `${r.label} in ${a.name}`, count: n }));
  const confirmed = list.filter((p) => Object.values(p.features).some((f) => f.value === 'yes')).length;
  const others = areas.filter((x) => x.slug !== a.slug);
  const path = areaPath(a.slug);

  return (
    <>
      <JsonLd data={[itemListSchema(`Pubs in ${a.name}`, path, list.map((p) => ({ name: p.name, path: `/pubs/${p.slug}` }))), webPageSchema({ path, name: `Pubs in ${a.name}`, dateModified: lastChecked, type: 'CollectionPage' })]} />
      <Breadcrumbs crumbs={[{ name: 'Home', path: '/' }, { name: 'Areas', path: '/areas' }, { name: a.name, path }]} />
      <PageHeader
        kicker="Brighton & Hove"
        title={`Pubs in ${a.name}`}
        icon={MapPin}
        art={<LocalMap pubs={list} aspect={1.05} className="absolute! inset-0" />}
        stats={[
          { value: list.length, label: list.length === 1 ? 'pub' : 'pubs & bars' },
          { value: confirmed, label: 'with confirmed facilities' },
          { value: featureLinks.length, label: featureLinks.length === 1 ? 'feature guide' : 'feature guides' },
        ]}
        intro={
          <p>
            Every pub and bar in {a.name} in this guide, ranked by Google rating weighted by number of reviews. Details last checked{' '}
            {monthYear(lastChecked)}.
          </p>
        }
      />
      <Byline checked={lastChecked} />

      {featureLinks.length > 0 && (
        <section aria-labelledby="area-features" className="mb-20">
          <SectionHeading id="area-features">
            Popular in {a.name}
          </SectionHeading>
          <LinkPills label={`Feature guides for ${a.name}`} links={featureLinks} />
        </section>
      )}

      <section aria-labelledby="area-pubs">
        <SectionHeading id="area-pubs" eyebrow="Ranked by Google rating">
          All {list.length} pubs in {a.name}
        </SectionHeading>
        <PubGrid pubs={list} ranked />
      </section>

      <section aria-labelledby="area-map" className="mt-20">
        <SectionHeading
          id="area-map"
          action={
            <Link href={`/pub-finder?area=${a.slug}`} className="btn btn-line">
              Filter these pubs
            </Link>
          }
        >
          Map of {a.name}
        </SectionHeading>
        <div className="overflow-hidden rounded-[2rem] bg-blue">
          <HomeMap area={a.slug} />
        </div>
      </section>

      <NextUp id="other-areas" title="Other areas" links={others.map((o) => ({ href: areaPath(o.slug), label: o.name }))} />
    </>
  );
}
