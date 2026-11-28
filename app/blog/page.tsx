import Link from 'next/link';
import { ArrowRight, Clock } from 'lucide-react';
import { BLOG_PATH, getPosts, longDate, postPath } from '@/lib/blog';
import { meta, SITE_NAME } from '@/lib/seo';
import { itemListSchema } from '@/lib/schema';
import { webPageSchema } from '@/lib/author';
import { Breadcrumbs, JsonLd, PageHeader } from '@/components/ui';

export const metadata = meta(
  BLOG_PATH,
  'Brighton Pub Blog: Opinions, Guides & Pub Lists',
  `The ${SITE_NAME} blog: Dean James on rooftop bars, Irish pubs, late-night drinking, pool tables and more, with every pub fact checked against its source.`,
);

export default function BlogIndex() {
  const posts = getPosts();
  return (
    <>
      <JsonLd
        data={[
          itemListSchema('Brighton Beer Guide blog', BLOG_PATH, posts.map((p) => ({ name: p.title, path: postPath(p.slug) }))),
          webPageSchema({ path: BLOG_PATH, name: 'Blog', dateModified: posts[0]?.date ?? '', type: 'CollectionPage' }),
        ]}
      />
      <Breadcrumbs crumbs={[{ name: 'Home', path: '/' }, { name: 'Blog', path: BLOG_PATH }]} />
      <PageHeader
        kicker="The blog"
        title="The Brighton Beer Guide blog"
        intro={<p>Opinions, arguments and lists from Dean James, our founder and editor. Every fact about a named pub comes from the pub&apos;s own website or its Google listing, and each post links to its sources.</p>}
      />
      <ul className="grid gap-5 md:grid-cols-2">
        {posts.map((p) => (
          <li key={p.slug}>
            <Link href={postPath(p.slug)} className="card card-hover group flex h-full flex-col rounded-2xl p-6">
              <span className="flex items-center gap-3 text-sm text-muted">
                <time dateTime={p.date}>{longDate(p.date)}</time>
                <span className="inline-flex items-center gap-1">
                  <Clock aria-hidden="true" className="h-3.5 w-3.5" /> {p.readMins} min read
                </span>
              </span>
              <h2 className="mt-2 font-display text-xl font-bold leading-snug text-navy group-hover:text-blue">{p.title}</h2>
              <p className="mt-2 flex-1 text-muted">{p.description}</p>
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-blue">
                Read the post <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
