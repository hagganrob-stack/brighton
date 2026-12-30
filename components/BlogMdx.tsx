import Link from 'next/link';
import { MapPin, Star } from 'lucide-react';
import { compileMDX } from 'next-mdx-remote/rsc';
import { getPub, addressLines, placeName } from '@/lib/data';
import { Mat } from './Mat';
import { OpenNow } from './ui';
import venuesJson from '@/data/venues.json';

type Venue = { slug: string; name: string; address: string; website: string; rating: number | null; reviewCount: number | null };
const VENUES = (venuesJson as { venues: Venue[] }).venues;

/** A pub heading in a post: an H3 linking to the pub's page, with facts from the pub data only. */
function Pub({ slug }: { slug: string }) {
  const p = getPub(slug);
  if (!p) throw new Error(`Blog post references unknown pub "${slug}"`);
  return (
    <div id={slug} className="group mt-12 flex scroll-mt-28 items-center gap-5">
      <Mat slug={slug} name={p.name} className="h-20 w-20 sm:h-24 sm:w-24" />
      <div className="min-w-0">
      <h3 className="text-2xl leading-[1.12] sm:text-3xl">
        <Link href={`/pubs/${p.slug}`} prefetch={false} className="text-navy hover:text-blue">
          {p.name}
        </Link>
      </h3>
      <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.95rem] text-muted">
        <span className="inline-flex items-center gap-1">
          <MapPin aria-hidden="true" className="h-3.5 w-3.5" />
          {addressLines(p).street}, {placeName(p)}
        </span>
        {p.rating != null && (
          <span className="inline-flex items-center gap-1">
            <Star aria-hidden="true" className="h-3.5 w-3.5 fill-star text-star" />
            {p.rating.toFixed(1)} from {(p.reviewCount ?? 0).toLocaleString('en-GB')} Google reviews
          </span>
        )}
        <OpenNow pub={p} />
      </p>
      </div>
    </div>
  );
}

/** A venue that isn't a pub (cafe, shop): an H3 linking to its own website, with listing facts from data/venues.json. */
function VenueHeading({ slug }: { slug: string }) {
  const v = VENUES.find((x) => x.slug === slug);
  if (!v) throw new Error(`Blog post references unknown venue "${slug}"`);
  const street = v.address.split(',').slice(0, -1).filter((x) => !/Brighton and Hove/.test(x)).join(',').trim();
  return (
    <div id={slug} className="mt-12 scroll-mt-28">
      <h3 className="text-2xl leading-[1.12] sm:text-3xl">
        <a href={v.website} rel="noopener" className="text-navy hover:text-blue">
          {v.name}
        </a>
      </h3>
      <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.95rem] text-muted">
        <span className="inline-flex items-center gap-1">
          <MapPin aria-hidden="true" className="h-3.5 w-3.5" />
          {street}
        </span>
        {v.rating != null && (
          <span className="inline-flex items-center gap-1">
            <Star aria-hidden="true" className="h-3.5 w-3.5 fill-star text-star" />
            {v.rating.toFixed(1)} from {(v.reviewCount ?? 0).toLocaleString('en-GB')} Google reviews
          </span>
        )}
      </p>
    </div>
  );
}

function A({ href = '', children }: { href?: string; children?: React.ReactNode }) {
  const cls = 'font-medium text-blue underline decoration-blue/30 underline-offset-2 hover:decoration-blue';
  if (href.startsWith('/'))
    return (
      <Link href={href} prefetch={false} className={cls}>
        {children}
      </Link>
    );
  return (
    <a href={href} rel="noopener" className={cls}>
      {children}
    </a>
  );
}

const components = {
  Pub,
  Venue: VenueHeading,
  a: A,
  h2: (props: React.ComponentProps<'h2'>) => <h2 className="mt-16 text-3xl leading-[1.08] sm:text-[2.6rem]" {...props} />,
  h3: (props: React.ComponentProps<'h3'>) => <h3 className="mt-10 text-2xl leading-snug" {...props} />,
  p: (props: React.ComponentProps<'p'>) => <p className="mt-5 text-[1.2rem] leading-[1.7]" {...props} />,
  ul: (props: React.ComponentProps<'ul'>) => <ul className="mt-4 list-disc space-y-2 pl-6 text-[1.2rem] leading-[1.6]" {...props} />,
  ol: (props: React.ComponentProps<'ol'>) => <ol className="mt-4 list-decimal space-y-2 pl-6 text-[1.2rem] leading-[1.6]" {...props} />,
  strong: (props: React.ComponentProps<'strong'>) => <strong className="font-semibold text-navy" {...props} />,
  blockquote: (props: React.ComponentProps<'blockquote'>) => <blockquote className="mt-10 font-display text-3xl leading-tight text-blue [&_p]:mt-0 [&_p]:text-[length:inherit] [&_p]:leading-[inherit]" {...props} />,
};

export async function renderPost(body: string) {
  const { content } = await compileMDX({ source: body, components });
  return content;
}
