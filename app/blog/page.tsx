import Link from 'next/link';
import { ArrowRight, Clock } from 'lucide-react';
import { BLOG_NAME, BLOG_PATH, blogSchema, getPosts, longDate, postPath } from '@/lib/blog';
import { meta } from '@/lib/seo';
import { itemListSchema } from '@/lib/schema';
import { webPageSchema } from '@/lib/author';
import { Breadcrumbs, JsonLd, PageHeader } from '@/components/ui';

export const metadata = meta(
  BLOG_PATH,
  'The Brighton Beer Blog: Pubs, Pints and Opinions',
  'The Brighton Beer Blog: Dean James on Brighton pubs and beer, from rooftop bars to the oldest pub in town, with every pub fact linked to its source.',
);

export default function BlogIndex() {
  const posts = getPosts();
  return (
    <>
      <JsonLd
        data={[
          blogSchema(posts),
          itemListSchema(BLOG_NAME, BLOG_PATH, posts.map((p) => ({ name: p.title, path: postPath(p.slug) }))),
          webPageSchema({ path: BLOG_PATH, name: BLOG_NAME, dateModified: posts[0]?.date ?? '', type: 'CollectionPage' }),
        ]}
      />
      <Breadcrumbs crumbs={[{ name: 'Home', path: '/' }, { name: BLOG_NAME, path: BLOG_PATH }]} />
      <PageHeader
        kicker="Brighton pubs and beer, by Dean James"
        title={BLOG_NAME}
        intro={<p>The Brighton Beer Blog is where Dean James, our founder and editor, writes about Brighton&apos;s pubs and beer: opinions, arguments and lists. Every fact about a named pub comes from the pub&apos;s own website or its Google listing, and each post links to its sources.</p>}
      />
      <h2 className="mb-5 text-2xl font-bold sm:text-3xl">Latest posts on The Brighton Beer Blog</h2>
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
              <h3 className="mt-2 font-display text-xl font-bold leading-snug text-navy group-hover:text-blue">{p.title}</h3>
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
