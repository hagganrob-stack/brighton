import Link from 'next/link';
import { guideMenu, guidePath, GUIDES } from '@/lib/guides';
import { lastChecked, pubs, rank } from '@/lib/data';
import { meta } from '@/lib/seo';
import { CHRISTMAS_PAGES, HUB_PATH } from '@/lib/christmas';
import { itemListSchema } from '@/lib/schema';
import { webPageSchema } from '@/lib/author';
import { SpokeCards } from '@/components/ChristmasPage';
import { Breadcrumbs, JsonLd, MatStack, MatWall, PageHeader, SectionHeading } from '@/components/ui';

const PATH = '/guides';
const TITLE = 'Brighton Pub Guides';

export function generateMetadata() {
  return meta(
    PATH,
    'Brighton Pub Guides: Areas, Food, Quizzes & More',
    `Every Brighton Beer Guide in one place: ${GUIDES.length} guides to pubs in Brighton & Hove by area, food, drink and things to do, built from ${pubs.length} pubs.`,
  );
}

/** The top-ranked pubs in a guide, for its stack of mats. */
const topOf = (href: string) => GUIDES.find((g) => guidePath(g.slug) === href)?.list.slice(0, 4) ?? [];

export default function GuidesPage() {
  const groups = guideMenu();
  const all = groups.flatMap((g) => g.items);
  return (
    <>
      <JsonLd
        data={[
          itemListSchema(TITLE, PATH, all.map((i) => ({ name: i.label, path: i.href }))),
          webPageSchema({ path: PATH, name: TITLE, dateModified: lastChecked, type: 'CollectionPage' }),
        ]}
      />
      <Breadcrumbs crumbs={[{ name: 'Home', path: '/' }, { name: 'Guides', path: PATH }]} />
      <PageHeader
        kicker={`${all.length} guides`}
        title={TITLE}
        art={<MatWall pubs={rank(pubs).slice(20, 40)} />}
        intro={<p>Every guide on the site, grouped by where you are, what you want to eat or drink, and what you want to do. Each one lists only pubs whose details we could confirm.</p>}
      />
      {groups.map((g) => {
        const id = g.heading.toLowerCase().replace(/\W+/g, '-');
        return (
          <section key={g.heading} aria-labelledby={id} className="mb-20">
            <SectionHeading id={id} eyebrow={`${g.items.length} guides`}>
              {g.heading}
            </SectionHeading>
            <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {g.items.map((i) => (
                <li key={i.href}>
                  <Link href={i.href} className="card card-hover group flex h-full flex-col justify-between gap-7 rounded-[2rem] p-6">
                    <MatStack pubs={topOf(i.href)} />
                    <span>
                      <span className="block font-display text-2xl leading-tight text-navy group-hover:text-blue">{i.label}</span>
                      <span className="mt-2 block">{i.blurb}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      <section aria-labelledby="christmas">
        <SectionHeading
          id="christmas"
          action={
            <Link href={HUB_PATH} className="btn btn-line">
              {CHRISTMAS_PAGES.find((p) => p.path === HUB_PATH)!.h1.replace(/:.*/, '')}
            </Link>
          }
        >
          Christmas
        </SectionHeading>
        <SpokeCards />
      </section>
    </>
  );
}
