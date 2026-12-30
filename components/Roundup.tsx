import Link from 'next/link';
import { type Roundup, type Area, ROUNDUPS, areas, pubsWith, MIN_COMBO, monthYear, lastChecked, roundupPath, areaPath } from '@/lib/data';
import { itemListSchema, type Crumb } from '@/lib/schema';
import { Byline } from './Byline';
import { webPageSchema } from '@/lib/author';
import { Breadcrumbs, FEATURE_ICON, Hero, hasHero, JsonLd, LinkPills, NextUp, PageHeader, PubGrid, SectionHeading } from './ui';

const WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

// Shared layout for /best/[feature] and /best/[feature]/[area].
export function RoundupPage({ roundup, area }: { roundup: Roundup; area?: Area }) {
  const list = pubsWith(roundup.key, area?.slug);
  const where = area ? area.name : 'Brighton & Hove';
  const path = area ? `/best/${roundup.slug}/${area.slug}` : roundupPath(roundup.slug);
  const title = `${roundup.heading} in ${where}`;
  const crumbs: Crumb[] = [
    { name: 'Home', path: '/' },
    { name: roundup.label, path: roundupPath(roundup.slug) },
    ...(area ? [{ name: area.name, path }] : []),
  ];
  const areaLinks = areas
    .map((a) => ({ a, n: pubsWith(roundup.key, a.slug).length }))
    .filter((x) => x.n >= MIN_COMBO && x.a.slug !== area?.slug)
    .map(({ a, n }) => ({ href: `/best/${roundup.slug}/${a.slug}`, text: a.name, count: n }));
  const otherRoundups = ROUNDUPS.filter((r) => r.slug !== roundup.slug).map((r) => {
    const n = pubsWith(r.key, area?.slug).length;
    const href = area && n >= MIN_COMBO ? `/best/${r.slug}/${area.slug}` : roundupPath(r.slug);
    return { href, text: area && n >= MIN_COMBO ? `${r.label} in ${area.name}` : r.label };
  });
  const kicker = area ? `${roundup.label} · Brighton & Hove` : 'Best of Brighton & Hove';
  const stats = [
    { value: list.length, label: 'pubs confirmed' },
    { value: new Set(list.map((p) => p.area)).size, label: list.length && new Set(list.map((p) => p.area)).size === 1 ? 'area' : 'areas' },
  ];
  const intro = (
    <>
      <p>
        {roundup.blurb.charAt(0).toUpperCase() + roundup.blurb.slice(1)} in {where}, ranked by Google rating (weighted by number of
        reviews). We only include a pub when its own website says so, so there may be others we couldn&apos;t confirm. Checked{' '}
        {monthYear(lastChecked)}.
      </p>
      {area && (
        <p className="text-base">
          See all <Link href={roundupPath(roundup.slug)}>{roundup.label.toLowerCase()} across Brighton & Hove</Link> or{' '}
          <Link href={areaPath(area.slug)}>every pub in {area.name}</Link>.
        </p>
      )}
    </>
  );

  return (
    <>
      <JsonLd data={[itemListSchema(title, path, list.map((p) => ({ name: p.name, path: `/pubs/${p.slug}` }))), webPageSchema({ path, name: title, dateModified: lastChecked, type: 'CollectionPage' })]} />
      <Breadcrumbs crumbs={crumbs} />

      {/* Features with a photo in data/heroes.json get a photo header (shared by their area pages). */}
      {hasHero(roundup.slug) ? (
        <Hero image={roundup.slug} kicker={kicker} title={title} stats={stats} atTop={false}>
          {intro}
        </Hero>
      ) : (
        <PageHeader kicker={kicker} title={title} icon={FEATURE_ICON[roundup.key]} stats={stats} intro={intro} />
      )}
      <Byline checked={lastChecked} />

      {roundup.key === 'pubQuiz' && (
        <section aria-labelledby="quiz-days" className="mb-20">
          <SectionHeading id="quiz-days" eyebrow="Where the website names the night">
            Quiz nights by day
          </SectionHeading>
          <dl className="grid grid-cols-1 gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
            {WEEK.map((d) => {
              const on = list.filter((p) => p.features.pubQuiz.days?.includes(d));
              if (!on.length) return null;
              return (
                <div key={d}>
                  <dt className="border-b-2 border-yellow pb-2 font-display text-2xl text-navy">{d}</dt>
                  <dd className="mt-2">
                    {on.map((p) => (
                      <Link key={p.slug} href={`/pubs/${p.slug}`} prefetch={false} className="block py-1 font-semibold text-blue hover:underline">
                        {p.name}
                      </Link>
                    ))}
                  </dd>
                </div>
              );
            })}
          </dl>
        </section>
      )}

      <section aria-labelledby="ranked">
        <SectionHeading id="ranked" eyebrow="Ranked by Google rating">
          {area ? `${list.length} pubs in ${area.name}` : `All ${list.length} pubs, ranked`}
        </SectionHeading>
        <PubGrid pubs={list} ranked />
      </section>

      {areaLinks.length > 0 && (
        <section aria-labelledby="by-area" className="mt-20">
          <SectionHeading id="by-area">
            {roundup.label} by area
          </SectionHeading>
          <LinkPills label={`${roundup.label} by area`} links={areaLinks} />
        </section>
      )}

      <NextUp id="more" title="More guides" links={otherRoundups.map((l) => ({ href: l.href, label: l.text }))} />
    </>
  );
}
