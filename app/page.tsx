import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { pubs, areas, areaPoints, ROUNDUPS, pubsInArea, pubsWith, rank, areaName, addressLines, yesFeatures, type Roundup, roundupPath, areaPath } from '@/lib/data';
import { meta, SITE_NAME } from '@/lib/seo';
import { websiteSchema } from '@/lib/schema';
import { DAYS } from '@/lib/hours';
import { Breadcrumbs, CrawlToggle, FeatureChip, heroAlt, JsonLd, MatStack, OpenNow, Rating, SectionHeading } from '@/components/ui';
import { Mat } from '@/components/Mat';
import { Scene, SkyScript } from '@/components/Scene';
import { SeafrontControls } from '@/components/client/Seafront';
import { FlipMat } from '@/components/client/FlipMat';
import { QuizWeek } from '@/components/client/QuizWeek';
import { HomeMap } from '@/components/client/HomeMap';
import { EditorCard } from '@/components/Byline';
import { entityGraph } from '@/lib/author';
import { HUB, SPOKES, christmasSeason } from '@/lib/christmas';
import { getPosts, postPath, postPubs, BLOG_PATH, longDate } from '@/lib/blog';

export const metadata = meta(
  '/',
  `${SITE_NAME}: ${pubs.length} Pubs in Brighton & Hove`,
  `An independent guide to ${pubs.length} pubs and bars in Brighton & Hove across ${areas.length} areas. Sunday roasts, quizzes, beer gardens, dog-friendly pubs and more.`,
);

// ---- Hero: the living seafront -----------------------------------------------------------------
function HomeHero() {
  return (
    <header id="seafront" className="seafront bleed" suppressHydrationWarning>
      <SkyScript />
      <Scene />
      <div className="wrap">
        <SeafrontControls total={pubs.length}>
          <h1 className="max-w-3xl text-[3.2rem] leading-[1.05] sm:text-7xl lg:text-[5.4rem]">Pubs in Brighton &amp; Hove</h1>
          <p className="mt-4 max-w-xl text-lg sm:text-xl">
            Every pub and bar worth knowing, by neighbourhood and by what you&apos;re after. Facilities only appear when the pub&apos;s own
            website says so.
          </p>
        </SeafrontControls>
      </div>
    </header>
  );
}

// ---- What are you after? -------------------------------------------------------------------------
// Photos in their natural colours; the label sits on a solid mat-coloured tab, so nothing needs a tint.
const TILE: Record<string, { span: string; tab: string }> = {
  'sunday-roasts': { span: 'col-span-2 row-span-2', tab: 'bg-yellow text-navy' },
  'beer-gardens': { span: '', tab: 'bg-white text-navy' },
  'live-music': { span: '', tab: 'bg-blue text-white' },
  'pub-quizzes': { span: '', tab: 'bg-blue text-white' },
  'dog-friendly': { span: '', tab: 'bg-yellow text-navy' },
  'live-sport': { span: 'col-span-2 lg:col-span-2', tab: 'bg-white text-navy' },
};
const ORDER = ['sunday-roasts', 'beer-gardens', 'live-music', 'pub-quizzes', 'dog-friendly', 'live-sport'];

function Tile({ r }: { r: Roundup }) {
  const big = r.slug === 'sunday-roasts';
  const wide = big || r.slug === 'live-sport';
  const src = (ext: string) => (wide ? `/hero/${r.slug}-wide-1280.${ext} 1280w` : `/hero/${r.slug}-tall-600.${ext} 600w`);
  return (
    <li className={TILE[r.slug].span}>
      <Link href={roundupPath(r.slug)} className="group relative block h-full overflow-hidden rounded-3xl">
        <picture>
          <source type="image/avif" srcSet={src('avif')} />
          <img src={src('webp').split(' ')[0]} alt={heroAlt(r.slug)} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
        </picture>
        <span className={`absolute bottom-0 left-0 rounded-tr-3xl py-3 pl-4 pr-5 sm:pl-6 sm:pr-7 ${TILE[r.slug].tab}`}>
          <span role="heading" aria-level={3} className={`block font-display leading-tight ${big ? 'text-3xl sm:text-5xl' : 'text-xl sm:text-2xl'}`}>
            {r.label}
          </span>
          <span className="block font-semibold">{pubsWith(r.key).length} pubs</span>
        </span>
      </Link>
    </li>
  );
}

// ---- Top rated --------------------------------------------------------------------------------------
function TopRated() {
  const ranked = rank(pubs).slice(0, 10);
  const [first, ...rest] = ranked;
  const feats = yesFeatures(first).slice(0, 5);
  return (
    <section aria-labelledby="top-rated" className="mt-24">
      <SectionHeading
        id="top-rated"
        action={
          <Link href="/pubs-in-brighton" className="btn btn-line">
            See all {pubs.length} pubs
          </Link>
        }
      >
        Highest-rated pubs
      </SectionHeading>
      <p className="-mt-4 mb-8 max-w-2xl">By Google rating, weighted by how many people left one, so a perfect score from six mates doesn&apos;t win.</p>
      <ol className="grid grid-cols-1 gap-x-12 gap-y-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <li className="group on-yellow relative flex flex-col justify-between gap-8 rounded-[2.5rem] p-7 sm:p-10 lg:row-span-9">
          <div className="flex items-start justify-between">
            <Mat slug={first.slug} name={first.name} ring className="w-48 sm:w-80" />
            <span className="font-display text-7xl leading-none sm:text-8xl" aria-hidden="true">
              1
            </span>
          </div>
          <div>
            <h3 className="text-3xl leading-[1.08] sm:text-[2.6rem]">
              <Link href={`/pubs/${first.slug}`} prefetch={false} className="after:absolute after:inset-0 after:rounded-[2.5rem]">
                <span className="sr-only">Number 1: </span>
                {first.name}
              </Link>
            </h3>
            <p className="mt-2 text-lg">
              {addressLines(first).street}, {areaName(first.area)}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 text-lg font-semibold">
              <span>
                {first.rating?.toFixed(1)} from {(first.reviewCount ?? 0).toLocaleString('en-GB')} Google reviews
              </span>
              <OpenNow pub={first} className="text-navy!" />
            </div>
            {feats.length > 0 && (
              <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Confirmed facilities">
                {feats.map((k) => (
                  <FeatureChip key={k} k={k} />
                ))}
              </ul>
            )}
            <div className="mt-5">
              <CrawlToggle pub={first} wide />
            </div>
          </div>
        </li>
        {rest.map((p, i) => (
          <li key={p.slug} className="group relative flex items-center gap-3 border-b-2 border-line py-3 last:border-0 sm:gap-4">
            <span className="w-6 shrink-0 text-center font-display text-2xl text-navy" aria-hidden="true">
              {i + 2}
            </span>
            <Mat slug={p.slug} name={p.name} className="h-14 w-14" />
            <div className="min-w-0 flex-1">
              <h3 className="text-xl leading-tight">
                <Link href={`/pubs/${p.slug}`} prefetch={false} className="after:absolute after:inset-0 group-hover:text-blue">
                  <span className="sr-only">Number {i + 2}: </span>
                  {p.name}
                </Link>
              </h3>
              <p className="flex flex-wrap gap-x-3 text-[0.95rem] text-muted">
                {areaName(p.area)}
                <OpenNow pub={p} />
              </p>
            </div>
            <span className="self-start pt-0.5 sm:self-auto sm:pt-0">
              <Rating pub={p} />
            </span>
            <CrawlToggle pub={p} />
          </li>
        ))}
      </ol>
    </section>
  );
}

// ---- Quiz nights by day --------------------------------------------------------------------------------
function Quizzes() {
  const quiz = pubsWith('pubQuiz');
  const days = DAYS.map((d) => quiz.filter((p) => p.features.pubQuiz.days?.some((x) => x.toLowerCase() === d)));
  return (
    <section aria-labelledby="quiz-h" className="bleed on-yellow py-16 sm:py-20">
      <div className="wrap">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="quiz-h" className="text-4xl leading-[1.05] sm:text-6xl">
              Whose round is geography?
            </h2>
            <p className="mt-3 text-lg">Quiz nights on the day the pub&apos;s own website gives. Check before you gather the team.</p>
          </div>
          <Link href={roundupPath('pub-quizzes')} className="btn btn-blue">
            All {quiz.length} quiz pubs
          </Link>
        </div>
        <QuizWeek counts={days.map((d) => d.length)}>
          {days.map((list, i) =>
            list.length ? (
              <ul key={i} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {list.slice(0, 9).map((p) => (
                  <li key={p.slug}>
                    <Link href={`/pubs/${p.slug}`} prefetch={false} className="group flex h-full items-center gap-4 rounded-3xl bg-white p-4">
                      <Mat slug={p.slug} name={p.name} className="h-16 w-16" />
                      <span>
                        <span className="block font-display text-xl leading-tight group-hover:text-blue">{p.name}</span>
                        <span className="text-ink">
                          {addressLines(p).street}, {areaName(p.area)}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p key={i} className="rounded-3xl bg-white p-6 text-lg">
                No pub in the guide lists a quiz on this day. Rest your brain.
              </p>
            ),
          )}
        </QuizWeek>
      </div>
    </section>
  );
}

// ---- Christmas (seasonal) -------------------------------------------------------------------------
// Rendered only when the site is built in November or December. The inline script removes it from the page
// at midnight on 1 January, so it disappears on time even before the next deploy (which drops it from the HTML).
const SPOKE_IMAGE: Record<string, string> = {
  'christmas-lunch-brighton': 'christmas-lunch',
  'christmas-party-brighton': 'christmas-party',
  'brighton-christmas-market': 'christmas-market',
  'new-years-eve-pubs-brighton': 'new-years-eve',
};

function ChristmasBlock() {
  const { inSeason } = christmasSeason();
  if (!inSeason) return null;
  return (
    <>
      <section id="christmas-home" aria-labelledby="christmas-heading" className="mt-24">
        <SectionHeading
          id="christmas-heading"
                    action={
            <Link href={HUB.path} className="btn btn-line">
              The Christmas guide <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          }
        >
          Christmas in Brighton
        </SectionHeading>
        <ul className="grid grid-cols-1 gap-x-5 gap-y-9 sm:grid-cols-2 lg:grid-cols-4">
          {SPOKES.map((s) => {
            const img = SPOKE_IMAGE[s.slug];
            return (
              <li key={s.slug}>
                <Link href={s.path} className="group block">
                  <picture>
                    <source type="image/avif" srcSet={`/hero/${img}-tall-600.avif`} />
                    <img src={`/hero/${img}-tall-600.webp`} width={600} height={800} alt={heroAlt(img)} loading="lazy" decoding="async" className="aspect-[4/3] w-full rounded-3xl object-cover sm:aspect-[4/5]" />
                  </picture>
                  <span className="mt-4 block font-display text-2xl leading-tight text-navy group-hover:text-blue">{s.h1.replace(/:.*/, '')}</span>
                  <span className="mt-1.5 block">{s.card}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}

function LatestPosts() {
  const [lead, ...rest] = getPosts().slice(0, 4);
  if (!lead) return null;
  return (
    <section aria-labelledby="from-the-blog" className="mt-24">
      <SectionHeading
        id="from-the-blog"
        eyebrow="The Brighton Beer Blog"
        action={
          <Link href={BLOG_PATH} className="btn btn-line">
            All posts
          </Link>
        }
      >
        Latest from Dean
      </SectionHeading>
      <div className="grid grid-cols-1 gap-x-12 gap-y-8 lg:grid-cols-2">
        <Link href={postPath(lead.slug)} prefetch={false} className="on-blue group flex min-h-80 flex-col justify-between rounded-[2.5rem] p-7 sm:p-10">
          <MatStack pubs={postPubs(lead).slice(0, 5)} className="h-15 w-15 sm:h-24 sm:w-24" />
          <span>
            <span className="block font-display text-4xl leading-[1.08] text-white sm:text-5xl">{lead.title}</span>
            <span className="mt-4 block text-lg">{lead.description}</span>
            <span className="mt-5 inline-flex items-center gap-2 font-bold text-[#ffe08a]">
              Read it <ArrowRight aria-hidden="true" className="h-5 w-5 transition-transform group-hover:translate-x-1" />
            </span>
          </span>
        </Link>
        <ul className="flex flex-col justify-between">
          {rest.map((p) => (
            <li key={p.slug} className="border-b-2 border-line py-5 first:pt-0 last:border-0 last:pb-0">
              <Link href={postPath(p.slug)} prefetch={false} className="group block">
                <span className="text-muted">
                  {longDate(p.date)}, {p.readMins} min read
                </span>
                <span className="mt-1 block font-display text-2xl leading-tight text-navy group-hover:text-blue">{p.title}</span>
                <span className="mt-1.5 block">{p.description}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export default function Home() {
  const flip = rank(pubs)[8];
  return (
    <>
      <JsonLd data={[websiteSchema(), entityGraph()]} />
      <Breadcrumbs crumbs={[{ name: 'Home', path: '/' }]} />
      <HomeHero />

      <section aria-labelledby="by-feature" className="mt-14">
        <SectionHeading id="by-feature">Find a pub for…</SectionHeading>
        <ul className="grid auto-rows-[11.5rem] grid-cols-2 gap-3 sm:auto-rows-[15rem] sm:gap-4 lg:grid-cols-4">
          {ORDER.map((slug) => (
            <Tile key={slug} r={ROUNDUPS.find((r) => r.slug === slug)!} />
          ))}
          <li className="col-span-2">
            <Link href="/pub-finder" className="on-blue group flex h-full flex-col justify-between rounded-3xl p-5 sm:p-7">
              <span className="flex -space-x-3">
                {rank(pubs)
                  .slice(10, 16)
                  .map((p) => (
                    <Mat key={p.slug} slug={p.slug} name={p.name} className="h-14 w-14 sm:h-18 sm:w-18" />
                  ))}
              </span>
              <span>
                <span className="block font-display text-2xl leading-tight text-white sm:text-3xl">Something fussier</span>
                <span className="mt-1 inline-flex items-center gap-2 font-semibold">
                  Mix and match in the pub finder <ArrowRight aria-hidden="true" className="h-5 w-5 transition-transform group-hover:translate-x-1" />
                </span>
              </span>
            </Link>
          </li>
        </ul>
      </section>

      <ChristmasBlock />

      <section aria-labelledby="flip-h" className="bleed mt-24 bg-canvas py-16 text-navy sm:py-20">
        <div className="wrap">
          <FlipMat start={{ s: flip.slug, n: flip.name }} />
        </div>
      </section>

      <TopRated />

      <section aria-labelledby="map-heading" className="bleed on-blue mt-24">
        <div className="wrap pb-8 pt-16 sm:pt-20">
          <h2 id="map-heading" className="text-4xl leading-[1.05] sm:text-6xl">
            {pubs.length} pubs across {areas.length} neighbourhoods
          </h2>
          <p className="mt-3 max-w-2xl text-lg">Bright dots are open right now. Drag, zoom and tap one to see it, or go straight to a neighbourhood.</p>
          <ul className="no-bar -mx-4 mt-6 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:flex-wrap lg:px-0">
            {areas.map((a) => (
              <li key={a.slug} className="shrink-0">
                <Link href={areaPath(a.slug)} className="btn border-white/60! text-white hover:bg-white hover:text-navy">
                  {a.name}
                  <span className="font-normal">{pubsInArea(a.slug).length}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <HomeMap areas={areaPoints()} />
      </section>

      <Quizzes />
      <LatestPosts />
      <EditorCard />
    </>
  );
}
