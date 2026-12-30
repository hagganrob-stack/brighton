import Link from 'next/link';
import { BLOG_NAME, BLOG_PATH, blogSchema, getPosts, longDate, postPath, postPubs } from '@/lib/blog';
import { pubs, rank } from '@/lib/data';
import { meta } from '@/lib/seo';
import { itemListSchema } from '@/lib/schema';
import { webPageSchema } from '@/lib/author';
import { Breadcrumbs, JsonLd, MatStack, MatWall, PageHeader } from '@/components/ui';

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
        art={<MatWall pubs={rank(pubs).slice(40, 60)} />}
        intro={<p>The Brighton Beer Blog is where Dean James, our founder and editor, writes about Brighton&apos;s pubs and beer: opinions, arguments and lists. Every fact about a named pub comes from the pub&apos;s own website or its Google listing, and each post links to its sources.</p>}
      />
      <h2 className="mb-8 text-3xl leading-[1.08] sm:text-[2.6rem]">Latest posts on The Brighton Beer Blog</h2>
      <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-6">
        {posts.map((p, i) => (
          <li key={p.slug} className={i < 2 ? 'lg:col-span-3' : 'lg:col-span-2'}>
            <Link
              href={postPath(p.slug)}
              prefetch={false}
              className={`group flex h-full flex-col justify-between gap-10 rounded-[2rem] p-6 sm:p-7 ${i === 0 ? 'on-blue md:min-h-96' : i === 1 ? 'on-yellow md:min-h-96' : 'card card-hover'}`}
            >
              <MatStack pubs={postPubs(p).slice(0, i < 2 ? 5 : 4)} className={i < 2 ? 'h-14 w-14 lg:h-22 lg:w-22' : 'h-14 w-14'} />
              <span className="block">
                <span className={i < 2 ? '' : 'text-muted'}>
                  <time dateTime={p.date}>{longDate(p.date)}</time>, {p.readMins} min read
                </span>
                <h3 className={`mt-1.5 leading-[1.12] ${i < 2 ? 'text-3xl sm:text-[2.6rem]' : 'text-2xl group-hover:text-blue'}`}>{p.title}</h3>
                <span className="mt-2.5 block">{p.description}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
