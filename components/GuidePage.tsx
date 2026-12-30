import Link from 'next/link';
import { TriangleAlert } from 'lucide-react';
import { lastChecked } from '@/lib/data';
import { pubBlurb, getGuide, guidePath, type Guide } from '@/lib/guides';
import { itemListSchema } from '@/lib/schema';
import { webPageSchema } from '@/lib/author';
import { Breadcrumbs, Faqs, Hero, hasHero, HowWeChose, JsonLd, NextUp, PageHeader, PubCard, PubRow, PubRows, QuickPicks, SectionHeading } from './ui';
import { Byline } from './Byline';

function faqSchema(guide: Guide) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: guide.faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };
}

export function GuidePage({ guide }: { guide: Guide }) {
  const path = guidePath(guide.slug);
  const related = [
    ...(guide.links ?? []),
    ...guide.related
      .map((s) => getGuide(s))
      .filter((g): g is Guide => !!g)
      .map((g) => ({ href: guidePath(g.slug), label: g.h1.replace(/:.*/, '') })),
  ];
  const header = (
    <>
      {guide.intro.map((p, i) => (
        <p key={i}>{p}</p>
      ))}
    </>
  );
  return (
    <>
      <JsonLd
        data={[
          itemListSchema(guide.h1, path, guide.list.map((p) => ({ name: p.name, path: `/pubs/${p.slug}` }))),
          webPageSchema({ path, name: guide.h1, dateModified: lastChecked, type: 'CollectionPage' }),
          ...(guide.faqs.length ? [faqSchema(guide)] : []),
        ]}
      />
      <Breadcrumbs crumbs={[{ name: 'Home', path: '/' }, { name: guide.h1.replace(/:.*/, ''), path }]} />
      {guide.image && hasHero(guide.image) ? (
        <Hero image={guide.image} kicker={guide.kicker} title={guide.h1} stats={[{ value: guide.list.length, label: 'pubs listed' }]}>
          {header}
        </Hero>
      ) : (
        <PageHeader kicker={guide.kicker} title={guide.h1} stats={[{ value: guide.list.length, label: 'pubs listed' }]} intro={header} />
      )}
      <Byline checked={lastChecked} />

      {guide.quickPicks.length > 0 && <QuickPicks picks={guide.quickPicks} />}

      {guide.note && (
        <p className="mb-14 flex max-w-4xl items-start gap-4 rounded-3xl bg-canvas p-5 sm:p-6">
          <TriangleAlert aria-hidden="true" className="mt-1 h-5 w-5 shrink-0 text-navy" />
          {guide.note}
        </p>
      )}

      {guide.groups.map((g) => (
        <section key={g.id} id={g.id} aria-labelledby={`h-${g.id}`} className="mb-20 scroll-mt-28">
          <SectionHeading id={`h-${g.id}`} eyebrow={`${g.pubs.length} ${g.pubs.length === 1 ? 'pub' : 'pubs'}`}>
            {g.heading}
          </SectionHeading>
          {g.intro && <p className="-mt-3 mb-7 max-w-3xl text-lg">{g.intro}</p>}
          {g.compact ? (
            <PubRows>
              {g.pubs.map((p) => (
                <PubRow key={p.slug} pub={p} note={guide.focus?.(p) || undefined} />
              ))}
            </PubRows>
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {g.pubs.map((p) => (
                <PubCard key={p.slug} pub={p} skip={guide.skip} lead={pubBlurb(p, guide)} />
              ))}
            </div>
          )}
        </section>
      ))}

      <HowWeChose title="How we chose">
        <p>{guide.howWeChose}</p>
        <p>
          Details can change, so check with the pub before you go. <Link href="/about#how-we-check">How we check pubs</Link>.
        </p>
      </HowWeChose>

      {guide.faqs.length > 0 && <Faqs faqs={guide.faqs} />}
      {related.length > 0 && <NextUp id="related" title="Related guides" links={related} />}
    </>
  );
}
