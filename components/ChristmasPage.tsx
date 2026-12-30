import Link from 'next/link';
import { CalendarCheck, ExternalLink, Info } from 'lucide-react';
import { areaName } from '@/lib/data';
import { CHRISTMAS_PAGES, HUB, HUB_PATH, SPOKES, actionLink, basisLine, blurb, lastReviewed, longDate, type XPage, type XPub, type Section } from '@/lib/christmas';
import { itemListSchema } from '@/lib/schema';
import { webPageSchema } from '@/lib/author';
import { Breadcrumbs, Faqs, Hero, hasHero, heroAlt, HowWeChose, JsonLd, NextUp, PageHeader, PubCard, PubRow, PubRows, QuickPicks, SectionHeading } from './ui';
import { Byline } from './Byline';

function faqSchema(page: XPage) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: page.faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };
}

function Entry({ x, section }: { x: XPub; section: Extract<Section, { kind: 'pubs' }> }) {
  const link = actionLink(x, section.purpose);
  const [min, max] = section.words ?? [40, 70];
  return (
    <PubCard pub={x.pub} lead={blurb(x, section.purpose, min, max)}>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pt-4 text-[0.95rem]">
        <span className="flex items-center gap-1.5 text-muted">
          <CalendarCheck aria-hidden="true" className="h-4 w-4 shrink-0" />
          {basisLine(x)}
        </span>
        {link && (
          <a href={link.href} rel="noopener" className="relative z-10 inline-flex items-center gap-1 font-semibold text-blue hover:underline">
            {link.label}
            <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
            <span className="sr-only"> for {x.pub.name}</span>
          </a>
        )}
      </div>
    </PubCard>
  );
}

export function SpokeCards({ exclude, headingLevel = 3 }: { exclude?: string; headingLevel?: 2 | 3 }) {
  const H = `h${headingLevel}` as 'h2' | 'h3';
  return (
    <ul className="grid grid-cols-1 gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
      {SPOKES.filter((s) => s.path !== exclude).map((s) => (
        <li key={s.path}>
          <Link href={s.path} className="group block">
            {s.image && hasHero(s.image) && (
              <picture>
                <source type="image/avif" srcSet={`/hero/${s.image}-tall-600.avif`} />
                <img src={`/hero/${s.image}-tall-600.webp`} width={600} height={800} alt={heroAlt(s.image)} loading="lazy" decoding="async" className="aspect-[4/3] w-full rounded-3xl object-cover sm:aspect-[4/5]" />
              </picture>
            )}
            <H className="mt-4 text-2xl leading-tight group-hover:text-blue">{s.h1.replace(/:.*/, '')}</H>
            <span className="mt-1.5 block">{s.card}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function ChristmasPage({ page }: { page: XPage }) {
  const isHub = page.path === HUB_PATH;
  const reviewed = lastReviewed(page.listed);
  const crumbs = [{ name: 'Home', path: '/' }, { name: 'Christmas', path: HUB_PATH }, ...(isHub ? [] : [{ name: page.short, path: page.path }])];
  const intro = (
    <>
      {page.intro.map((p, i) => (
        <p key={i}>{p}</p>
      ))}
    </>
  );
  const stats = page.listed.length ? [{ value: page.listed.length, label: 'pubs listed' }] : undefined;
  return (
    <>
      <JsonLd
        data={[
          ...(page.listed.length ? [itemListSchema(page.h1, page.path, page.listed.map((x) => ({ name: x.pub.name, path: `/pubs/${x.pub.slug}` })))] : []),
          webPageSchema({ path: page.path, name: page.h1, dateModified: reviewed, type: 'CollectionPage' }),
          faqSchema(page),
        ]}
      />
      <Breadcrumbs crumbs={crumbs} />
      {page.image && hasHero(page.image) ? (
        <Hero image={page.image} kicker={page.kicker} title={page.h1} stats={stats}>
          {intro}
        </Hero>
      ) : (
        <PageHeader kicker={page.kicker} title={page.h1} stats={stats} intro={intro} />
      )}
      <Byline checked={reviewed} label={`Last reviewed ${longDate(reviewed)}`} />

      {isHub && (
        <section aria-labelledby="christmas-guides" className="mb-20">
          <SectionHeading id="christmas-guides">
            Christmas guides
          </SectionHeading>
          <SpokeCards />
        </section>
      )}

      {page.thin && (
        <p className="mb-14 flex max-w-4xl items-start gap-4 rounded-3xl bg-canvas p-5 sm:p-6">
          <Info aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-blue" />
          <span>
            <strong className="font-semibold">We are still checking pubs for this page.</strong> We only list pubs once their own website or the pub itself
            confirms the details, so this list will grow.
          </span>
        </p>
      )}

      {page.quickPicks.length > 0 && <QuickPicks picks={page.quickPicks.map(({ x, why }) => ({ pub: x.pub, why: `${areaName(x.pub.area)}. ${why.charAt(0).toUpperCase()}${why.slice(1)}` }))} />}

      {page.sections.map((s) => (
        <section key={s.id} id={s.id} aria-labelledby={`h-${s.id}`} className="mb-20 scroll-mt-28">
          <SectionHeading id={`h-${s.id}`} eyebrow={s.kind === 'pubs' ? `${s.pubs.length} ${s.pubs.length === 1 ? 'pub' : 'pubs'}` : undefined}>
            {s.heading}
          </SectionHeading>
          {s.kind === 'text' ? (
            <div className="max-w-[44rem] space-y-3 text-lg">
              {s.paragraphs.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
              {s.bullets && (
                <ul className="list-disc space-y-1.5 pl-5">
                  {s.bullets.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              )}
            </div>
          ) : (
            <>
              {s.intro && <p className="-mt-3 mb-7 max-w-3xl text-lg">{s.intro}</p>}
              {s.compact ? (
                <PubRows>
                  {s.pubs.map((x) => (
                    <PubRow key={x.pub.slug} pub={x.pub} note={basisLine(x)} />
                  ))}
                </PubRows>
              ) : (
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  {s.pubs.map((x) => (
                    <Entry key={x.pub.slug} x={x} section={s} />
                  ))}
                </div>
              )}
            </>
          )}
        </section>
      ))}

      <HowWeChose title="How we choose">
        <p>{page.howWeChose}</p>
        <p className="font-semibold text-navy">Details change every year, so check with the pub before you book.</p>
        {page.responsible && <p>However you celebrate, please drink responsibly and plan your way home.</p>}
        <p>
          <Link href="/about#how-we-check">How we check pubs</Link>
        </p>
      </HowWeChose>

      <Faqs faqs={page.faqs} />

      <NextUp
        id="more-christmas"
        title="More Christmas guides"
        links={[...CHRISTMAS_PAGES.filter((p) => p.path !== page.path).map((p) => ({ href: p.path, label: p.h1.replace(/:.*/, '') })), ...page.links.filter((l) => !CHRISTMAS_PAGES.some((p) => p.path === l.href))]}
      />
    </>
  );
}

export { HUB };
