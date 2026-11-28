import Link from 'next/link';
import { MapPin, Star } from 'lucide-react';
import { compileMDX } from 'next-mdx-remote/rsc';
import { getPub, addressLines, placeName } from '@/lib/data';
import venuesJson from '@/data/venues.json';

type Venue = { slug: string; name: string; address: string; website: string; rating: number | null; reviewCount: number | null };
const VENUES = (venuesJson as { venues: Venue[] }).venues;

/** A pub heading in a post: an H3 linking to the pub's page, with facts from the pub data only. */
function Pub({ slug }: { slug: string }) {
  const p = getPub(slug);
  if (!p) throw new Error(`Blog post references unknown pub "${slug}"`);
  return (
    <div id={slug} className="mt-10 scroll-mt-28">
      <h3 className="text-xl font-bold leading-snug sm:text-2xl">
        <Link href={`/pubs/${p.slug}`} prefetch={false} className="text-navy hover:text-blue">
          {p.name}
        </Link>
      </h3>
      <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
        <span className="inline-flex items-center gap-1">
          <MapPin aria-hidden="true" className="h-3.5 w-3.5" />
          {addressLines(p).street}, {placeName(p)}
        </span>
        {p.rating != null && (
          <span className="inline-flex items-center gap-1">
            <Star aria-hidden="true" className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            {p.rating.toFixed(1)} from {(p.reviewCount ?? 0).toLocaleString('en-GB')} Google reviews
          </span>
        )}
      </p>
    </div>
  );
}

/** A venue that isn't a pub (cafe, shop): an H3 linking to its own website, with listing facts from data/venues.json. */
function VenueHeading({ slug }: { slug: string }) {
  const v = VENUES.find((x) => x.slug === slug);
  if (!v) throw new Error(`Blog post references unknown venue "${slug}"`);
  const street = v.address.split(',').slice(0, -1).filter((x) => !/Brighton and Hove/.test(x)).join(',').trim();
  return (
    <div id={slug} className="mt-10 scroll-mt-28">
      <h3 className="text-xl font-bold leading-snug sm:text-2xl">
        <a href={v.website} rel="noopener" className="text-navy hover:text-blue">
          {v.name}
        </a>
      </h3>
      <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
        <span className="inline-flex items-center gap-1">
          <MapPin aria-hidden="true" className="h-3.5 w-3.5" />
          {street}
        </span>
        {v.rating != null && (
          <span className="inline-flex items-center gap-1">
            <Star aria-hidden="true" className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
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
  h2: (props: React.ComponentProps<'h2'>) => <h2 className="mt-14 text-2xl font-bold sm:text-3xl" {...props} />,
  h3: (props: React.ComponentProps<'h3'>) => <h3 className="mt-10 text-xl font-bold" {...props} />,
  p: (props: React.ComponentProps<'p'>) => <p className="mt-4 text-lg leading-relaxed text-ink" {...props} />,
  ul: (props: React.ComponentProps<'ul'>) => <ul className="mt-4 list-disc space-y-2 pl-6 text-lg text-ink" {...props} />,
  ol: (props: React.ComponentProps<'ol'>) => <ol className="mt-4 list-decimal space-y-2 pl-6 text-lg text-ink" {...props} />,
  strong: (props: React.ComponentProps<'strong'>) => <strong className="font-semibold text-navy" {...props} />,
  blockquote: (props: React.ComponentProps<'blockquote'>) => <blockquote className="mt-6 border-l-4 border-blue/40 pl-4 text-lg italic text-ink" {...props} />,
};

export async function renderPost(body: string) {
  const { content } = await compileMDX({ source: body, components });
  return content;
}
