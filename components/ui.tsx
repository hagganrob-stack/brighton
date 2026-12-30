import Link from 'next/link';
import type { LucideIcon } from 'lucide-react';
import { Accessibility, ArrowRight, Beef, Beer, Brain, Clock, Dog, FlaskConical, Hop, Leaf, Music, Star, Trees, Trophy, Utensils } from 'lucide-react';
import { type Pub, type FeatureKey, FEATURE_LABELS, areaName, addressLines, yesFeatures, formatDistance } from '@/lib/data';
import { breadcrumbSchema, type Crumb } from '@/lib/schema';
import { encodeHours } from '@/lib/open';
import { Mat } from './Mat';
import heroesJson from '@/data/heroes.json';

export function JsonLd({ data }: { data: object | object[] }) {
  return (
    <script
      type="application/ld+json"
      // JSON.stringify output with < escaped is safe to inline.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
    />
  );
}

export function Breadcrumbs({ crumbs }: { crumbs: Crumb[] }) {
  return (
    <>
      <JsonLd data={breadcrumbSchema(crumbs)} />
      {crumbs.length > 1 && (
        <nav aria-label="Breadcrumb" className="bleed on-blue crumbs">
          <ol className="wrap flex flex-wrap items-center gap-x-1.5">
            {crumbs.map((c, i) => (
              <li key={c.path} className="flex items-center gap-x-1.5">
                {i > 0 && <span aria-hidden="true">/</span>}
                {i === crumbs.length - 1 ? (
                  <span aria-current="page" className="font-semibold">
                    {c.name}
                  </span>
                ) : (
                  <Link href={c.path} className="underline-offset-4 hover:underline">
                    {c.name}
                  </Link>
                )}
              </li>
            ))}
          </ol>
        </nav>
      )}
    </>
  );
}

// ---- Icons ---------------------------------------------------------------------------------
export const FEATURE_ICON: Record<FeatureKey, LucideIcon> = {
  beerGarden: Trees,
  dogFriendly: Dog,
  liveMusic: Music,
  pubQuiz: Brain,
  sundayRoast: Beef,
  food: Utensils,
  liveSport: Trophy,
  realAle: Beer,
  stepFree: Accessibility,
  veganOptions: Leaf,
  craftBeer: Hop,
  happyHour: Clock,
  brewery: FlaskConical,
};

export function FeatureChip({ k }: { k: FeatureKey }) {
  const Icon = FEATURE_ICON[k];
  return (
    <li className="inline-flex items-center gap-1 rounded-full bg-canvas px-2.5 py-1 text-[13px] font-semibold leading-tight text-navy">
      <Icon aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2.25} />
      {FEATURE_LABELS[k]}
    </li>
  );
}

// ---- Headings ----------------------------------------------------------------------------
export function Eyebrow({ children }: { children: React.ReactNode }) {
  return <p className="mb-2 font-semibold text-[var(--eyebrow,var(--color-blue))]">{children}</p>;
}

export function SectionHeading({ id, eyebrow, children, action }: { id: string; eyebrow?: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-3">
      <div>
        {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
        <h2 id={id} className="text-3xl leading-[1.08] sm:text-[2.6rem]">
          {children}
        </h2>
      </div>
      {action}
    </div>
  );
}

// ---- Cards ---------------------------------------------------------------------------------
export function Rating({ pub, size = 'sm' }: { pub: Pub; size?: 'sm' | 'md' }) {
  if (pub.rating == null) return null;
  return (
    <p className={`flex shrink-0 items-center gap-1 font-bold text-navy ${size === 'md' ? 'text-lg' : ''}`} title={`${pub.reviewCount} Google reviews`}>
      <Star aria-hidden="true" className={`${size === 'md' ? 'h-5 w-5' : 'h-4 w-4'} fill-star text-star`} />
      <span className="sr-only">Google rating </span>
      {pub.rating.toFixed(1)}
    </p>
  );
}

/** Filled in by components/client/Live.tsx with "Open until 11pm" and kept up to date. */
export function OpenNow({ pub, className = '' }: { pub: Pub; className?: string }) {
  return <span className={`open ${className}`} data-open={encodeHours(pub.openingHours)} suppressHydrationWarning />;
}

/** Works through the one delegated listener in Live.tsx, so long lists need no per-card script. */
export function CrawlToggle({ pub, wide }: { pub: Pub; wide?: boolean }) {
  return (
    <button type="button" className={`crawl-btn ${wide ? 'crawl-wide' : ''}`} data-crawl={pub.slug} aria-pressed="false" aria-label={wide ? undefined : `${pub.name}: in my crawl`} title="Add to my crawl" suppressHydrationWarning>
      <i aria-hidden="true" />
      {wide && <span suppressHydrationWarning>Add to crawl</span>}
    </button>
  );
}

export function PubCard({
  pub,
  distanceM,
  rank,
  headingLevel = 3,
  lead,
  skip = [],
  children,
}: {
  pub: Pub;
  distanceM?: number;
  rank?: number;
  headingLevel?: 2 | 3;
  /** A sentence or two above the facilities. */
  lead?: React.ReactNode;
  /** Facilities the page has already covered. */
  skip?: FeatureKey[];
  /** Extra content below the facilities. Links inside need `relative z-10` to sit above the card's link overlay. */
  children?: React.ReactNode;
}) {
  const H = `h${headingLevel}` as 'h2' | 'h3';
  const feats = yesFeatures(pub).filter((k) => k !== 'food' || !yesFeatures(pub).includes('sundayRoast')).filter((k) => !skip.includes(k));
  const { street } = addressLines(pub);
  return (
    <article className="group card card-hover relative flex h-full flex-col rounded-3xl p-5">
      <div className="flex items-start gap-4">
        <span className="relative">
          <Mat slug={pub.slug} name={pub.name} className="h-18 w-18" />
          {rank != null && (
            <span className="absolute -left-2.5 -top-2.5 grid h-8 min-w-8 place-items-center rounded-full border-2 border-white bg-navy px-1.5 font-display text-sm leading-none text-white">
              <span className="sr-only">Rank </span>
              {rank}
            </span>
          )}
        </span>
        <div className="min-w-0 flex-1">
          <H className="text-xl leading-[1.15]">
            <Link href={`/pubs/${pub.slug}`} prefetch={false} className="after:absolute after:inset-0 after:rounded-3xl group-hover:text-blue">
              {pub.name}
            </Link>
          </H>
          <p className="mt-1 text-[0.95rem] leading-snug text-muted">
            {street}, {areaName(pub.area)}
            {distanceM != null && <> · {formatDistance(distanceM)}</>}
          </p>
        </div>
        <CrawlToggle pub={pub} />
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 text-[0.95rem]">
        <Rating pub={pub} />
        <OpenNow pub={pub} />
      </div>
      {lead && <p className="mt-3">{lead}</p>}
      {feats.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Confirmed facilities">
          {feats.slice(0, 4).map((k) => (
            <FeatureChip key={k} k={k} />
          ))}
          {feats.length > 4 && <li className="self-center text-sm text-muted">+{feats.length - 4} more</li>}
        </ul>
      )}
      {children}
    </article>
  );
}

export function PubGrid({ pubs, ranked, headingLevel }: { pubs: Pub[]; ranked?: boolean; headingLevel?: 2 | 3 }) {
  return (
    <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {pubs.map((p, i) => (
        <li key={p.slug}>
          <PubCard pub={p} rank={ranked ? i + 1 : undefined} headingLevel={headingLevel} />
        </li>
      ))}
    </ul>
  );
}

/** One line per pub, for the long tail of a list. */
export function PubRow({ pub, note }: { pub: Pub; note?: string }) {
  return (
    <li className="group relative flex items-center gap-4 border-b-2 border-line py-3">
      <Mat slug={pub.slug} name={pub.name} className="h-13 w-13" />
      <div className="min-w-0 flex-1 leading-snug">
        <Link href={`/pubs/${pub.slug}`} prefetch={false} className="text-lg font-bold text-navy after:absolute after:inset-0 group-hover:text-blue">
          {pub.name}
        </Link>
        <p className="text-[0.95rem] text-muted">
          {addressLines(pub).street}, {areaName(pub.area)}
          {note ? `. ${note.charAt(0).toUpperCase()}${note.slice(1)}` : ''}
        </p>
      </div>
      <Rating pub={pub} />
      <CrawlToggle pub={pub} />
    </li>
  );
}

export function PubRows({ children }: { children: React.ReactNode }) {
  return <ul className="grid grid-cols-1 gap-x-14 border-t-2 border-line lg:grid-cols-2">{children}</ul>;
}

/** The short answer: a handful of pubs as big mats with one line on why. */
export function QuickPicks({ picks }: { picks: { pub: Pub; why: string }[] }) {
  return (
    <section aria-labelledby="quick-picks" className="mb-20">
      <SectionHeading id="quick-picks">Quick picks</SectionHeading>
      <ul className={`grid grid-cols-2 gap-x-5 gap-y-9 ${picks.length === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-4'}`}>
        {picks.map(({ pub, why }) => (
          <li key={pub.slug} className="group relative">
            <Mat slug={pub.slug} name={pub.name} ring className="w-full max-w-52" />
            <Link href={`/pubs/${pub.slug}`} prefetch={false} className="mt-4 block font-display text-xl leading-tight text-navy after:absolute after:inset-0 group-hover:text-blue sm:text-2xl">
              {pub.name}
            </Link>
            <p className="mt-1">{why}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Heading on the left, reading on the right. */
export function Aside({ id, title, children, className = 'mt-20' }: { id: string; title: string; children: React.ReactNode; className?: string }) {
  return (
    <section aria-labelledby={id} className={`grid grid-cols-1 gap-x-14 gap-y-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.9fr)] ${className}`}>
      <h2 id={id} className="text-3xl leading-[1.08] sm:text-[2.6rem]">
        {title}
      </h2>
      <div className="max-w-[44rem] text-lg">{children}</div>
    </section>
  );
}

export function Faqs({ faqs, className }: { faqs: { q: string; a: string }[]; className?: string }) {
  return (
    <Aside id="faq" title="Frequently asked questions" className={className}>
      {faqs.map((f) => (
        <div key={f.q} className="border-b-2 border-line py-6 first:pt-1 last:border-0 last:pb-0">
          <h3 className="text-2xl leading-snug">{f.q}</h3>
          <p className="mt-2">{f.a}</p>
        </div>
      ))}
    </Aside>
  );
}

export function HowWeChose({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Aside id="how-we-chose" title={title}>
      <div className="space-y-3 [&_a]:font-semibold [&_a]:text-blue [&_a]:underline [&_a]:underline-offset-4">{children}</div>
    </Aside>
  );
}

/** Where to go next: big plain links on the foam colour, closing the page. */
export function NextUp({ id, title, links }: { id: string; title: string; links: { href: string; label: string }[] }) {
  return (
    <section aria-labelledby={id} className="bleed -mb-24 mt-24 bg-canvas pb-32 pt-16">
      <div className="wrap">
        <h2 id={id} className="mb-6 text-3xl leading-[1.08] sm:text-[2.6rem]">
          {title}
        </h2>
        <ul className="grid grid-cols-1 gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
          {links.map((l) => (
            <li key={l.href} className="border-b-2 border-[#f1dfb2]">
              <Link href={l.href} className="group flex items-center justify-between gap-4 py-4 text-lg font-bold leading-snug text-navy hover:text-blue">
                {l.label}
                <ArrowRight aria-hidden="true" className="h-5 w-5 shrink-0 text-blue transition-transform group-hover:translate-x-1" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** A short stack of overlapping mats. */
export function MatStack({ pubs, className = 'h-14 w-14' }: { pubs: Pub[]; className?: string }) {
  return (
    <span className="flex -space-x-3" aria-hidden="true">
      {pubs.map((p) => (
        <Mat key={p.slug} slug={p.slug} name={p.name} className={className} />
      ))}
    </span>
  );
}

/** Header art for pages that are about lots of pubs at once: a table covered in mats. */
export function MatWall({ pubs }: { pubs: Pub[] }) {
  return (
    <div className="mat-wall absolute -inset-[12%] grid rotate-[-9deg] grid-cols-4 content-center gap-3 sm:grid-cols-5 lg:grid-cols-4 lg:gap-5" aria-hidden="true">
      {pubs.slice(0, 20).map((p, i) => (
        <Mat key={p.slug} slug={p.slug} name={p.name} ring className={`w-full ${i % 2 ? 'translate-y-[18%] rotate-[14deg]' : 'rotate-[-6deg]'}`} />
      ))}
    </div>
  );
}

export function LinkPills({ links, label }: { links: { href: string; text: string; count?: number }[]; label: string }) {
  return (
    <ul className="flex flex-wrap gap-2" aria-label={label}>
      {links.map((l) => (
        <li key={l.href}>
          <Link
            href={l.href}
            className="btn btn-line font-semibold!"
          >
            {l.text}
            {l.count != null && <span className="text-sm font-normal text-muted">{l.count}</span>}
          </Link>
        </li>
      ))}
    </ul>
  );
}

// ---- Maps ----------------------------------------------------------------------------------
function MapFrame({ src, title }: { src: string; title: string }) {
  return (
    <figure>
      <div className="aspect-[4/3] overflow-hidden rounded-3xl bg-blue-soft sm:aspect-[16/9]">
        <iframe src={src} title={title} loading="lazy" className="h-full w-full" referrerPolicy="no-referrer" />
      </div>
      <figcaption className="mt-2 text-sm text-muted">
        Map ©{' '}
        <a className="underline" href="https://www.openstreetmap.org/copyright">
          OpenStreetMap
        </a>{' '}
        contributors
      </figcaption>
    </figure>
  );
}

export function OsmMap({ lat, lng, title, zoomDelta = 0.004 }: { lat: number; lng: number; title: string; zoomDelta?: number }) {
  const bbox = [lng - zoomDelta * 1.6, lat - zoomDelta, lng + zoomDelta * 1.6, lat + zoomDelta].map((n) => n.toFixed(5)).join(',');
  return <MapFrame title={title} src={`https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat.toFixed(5)},${lng.toFixed(5)}`} />;
}

// ---- Page headers --------------------------------------------------------------------------
export type Stat = { value: string | number; label: string };

export function StatRow({ stats }: { stats: Stat[] }) {
  return (
    <dl className="mt-8 flex flex-wrap gap-x-9 gap-y-4">
      {stats.map((s) => (
        <div key={s.label} className="flex flex-col-reverse">
          <dt className="mt-1 leading-tight">{s.label}</dt>
          <dd className="font-display text-4xl leading-none text-[var(--head,var(--color-navy))] sm:text-5xl">{s.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** The blue band that opens every inner page: text on the left, art (a photo or a map) bleeding off the right. */
function Band({ kicker, title, children, stats, actions, art }: { kicker?: string; title: string; children?: React.ReactNode; stats?: Stat[]; actions?: React.ReactNode; art?: React.ReactNode }) {
  const long = title.length > 44;
  return (
    <header className={`bleed on-blue page-head ${art ? 'has-art' : ''}`}>
      <div className="wrap">
        <div className={art ? 'lg:w-[48%]' : 'max-w-4xl'}>
          {kicker && <Eyebrow>{kicker}</Eyebrow>}
          <h1 className={`leading-[1.05] ${long ? 'text-[2.3rem] sm:text-5xl' : 'text-[2.6rem] sm:text-6xl'} ${art || long ? '' : 'lg:text-7xl'}`}>{title}</h1>
          {children && <div className="mt-5 max-w-2xl space-y-3 text-lg [&_a]:font-semibold [&_a]:underline [&_a]:underline-offset-4">{children}</div>}
          {actions && <div className="mt-7 flex flex-wrap gap-3">{actions}</div>}
          {stats && <StatRow stats={stats} />}
        </div>
      </div>
      {art && <div className="head-art">{art}</div>}
    </header>
  );
}

export function PageHeader({
  title,
  intro,
  kicker,
  stats,
  art,
  actions,
}: {
  title: string;
  intro?: React.ReactNode;
  kicker?: string;
  /** Kept for API compatibility. */
  icon?: LucideIcon;
  stats?: Stat[];
  art?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <Band kicker={kicker} title={title} stats={stats} art={art} actions={actions}>
      {intro}
    </Band>
  );
}

// Photos keep their natural colours: no overlays or tints.
// Images and crops are configured in data/heroes.json and built by scripts/hero-images.py (AVIF + WebP).
type HeroImage = { alt: string; credit: { text: string; url: string } | null; position?: string };
const HEROES = heroesJson as unknown as Record<string, HeroImage>;
export const hasHero = (name: string) => !name.startsWith('_') && name in HEROES;
export const heroAlt = (name: string) => HEROES[name]?.alt ?? '';

function HeroPhoto({ image }: { image: string }) {
  const img = HEROES[image];
  return (
    <picture>
      <source type="image/avif" srcSet={`/hero/${image}-tall-600.avif 600w, /hero/${image}-tall-900.avif 900w`} sizes="(min-width: 1024px) 47vw, 100vw" />
      <img
        src={`/hero/${image}-tall-600.webp`}
        srcSet={`/hero/${image}-tall-600.webp 600w, /hero/${image}-tall-900.webp 900w`}
        sizes="(min-width: 1024px) 47vw, 100vw"
        width={600}
        height={800}
        alt={img.alt}
        fetchPriority="high"
        className="absolute inset-0 h-full w-full object-cover"
        style={img.position ? { objectPosition: img.position } : undefined}
      />
    </picture>
  );
}

export function Hero({
  image,
  kicker,
  title,
  children,
  actions,
  stats,
}: {
  image: string;
  kicker: string;
  title: string;
  children: React.ReactNode;
  actions?: React.ReactNode;
  stats?: Stat[];
  /** Kept for API compatibility. */
  atTop?: boolean;
}) {
  return (
    <Band kicker={kicker} title={title} stats={stats} actions={actions} art={<HeroPhoto image={image} />}>
      {children}
    </Band>
  );
}

// ---- Buttons --------------------------------------------------------------------------------
export function ButtonLink({ href, children, variant = 'primary' }: { href: string; children: React.ReactNode; variant?: 'primary' | 'ghost' }) {
  return (
    <Link href={href} className={`btn ${variant === 'primary' ? 'btn-yellow' : 'btn-line'}`}>
      {children}
      {variant === 'primary' && <ArrowRight aria-hidden="true" className="h-4 w-4" />}
    </Link>
  );
}
