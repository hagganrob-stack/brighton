import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Clock } from 'lucide-react';
import { BLOG_NAME, BLOG_PATH, blogPostingSchema, faqSchema, getPost, getPosts, longDate, postPath, postPubs } from '@/lib/blog';
import { EDITOR } from '@/lib/author';
import { meta } from '@/lib/seo';
import { Breadcrumbs, Faqs, hasHero, Hero, JsonLd, NextUp, PageHeader } from '@/components/ui';
import { Mat } from '@/components/Mat';
import { canMap, LocalMap } from '@/components/LocalMap';
import { renderPost } from '@/components/BlogMdx';

export const dynamicParams = false;
export function generateStaticParams() {
  return getPosts().map((p) => ({ slug: p.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const p = getPost((await params).slug);
  if (!p) return {};
  return meta(postPath(p.slug), p.title, p.description, {
    authors: [{ name: EDITOR.name, url: EDITOR.url }],
  });
}

export default async function BlogPost({ params }: Props) {
  const post = getPost((await params).slug);
  if (!post) notFound();
  const content = await renderPost(post.body);
  // The next three posts in the list (wrapping round), so every post is linked from three others.
  const all = getPosts();
  const at = all.findIndex((p) => p.slug === post.slug);
  const more = [1, 2, 3].map((n) => all[(at + n) % all.length]).filter((p) => p.slug !== post.slug);
  const inPost = postPubs(post);
  const onMap = inPost.every(canMap);
  return (
    <>
      <JsonLd data={[blogPostingSchema(post), ...(post.faqs.length ? [faqSchema(post.faqs)] : [])]} />
      <Breadcrumbs crumbs={[{ name: 'Home', path: '/' }, { name: BLOG_NAME, path: BLOG_PATH }, { name: post.title, path: postPath(post.slug) }]} />
      <article className="bleed">
        {post.image && hasHero(post.image) ? (
          <Hero image={post.image} kicker={BLOG_NAME} title={post.h1}>
            <p>{post.description}</p>
          </Hero>
        ) : (
          <PageHeader kicker={BLOG_NAME} title={post.h1} intro={<p>{post.description}</p>} />
        )}
        <div className="wrap">
          <div className="mb-10 flex flex-wrap items-center gap-x-8 gap-y-3">
            <span className="flex items-center gap-3">
              <img src={EDITOR.imageSmall} srcSet={`${EDITOR.imageSmall} 1x, ${EDITOR.image} 2x`} width={56} height={56} alt="Dean James" className="h-14 w-14 rounded-full object-cover" />
              <span className="leading-tight">
                By{' '}
                <Link href="/about#dean-james" rel="author" className="font-bold text-navy hover:text-blue">
                  {EDITOR.name}
                </Link>
                <span className="block text-muted">{EDITOR.role}</span>
              </span>
            </span>
            <time dateTime={post.date} className="text-muted">
              {longDate(post.date)}
            </time>
            <span className="inline-flex items-center gap-1.5 text-muted">
              <Clock aria-hidden="true" className="h-4 w-4" /> {post.readMins} min read
            </span>
          </div>
          <div className="grid grid-cols-1 gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,44rem)_minmax(0,1fr)]">
            <div className="min-w-0 [&>*:first-child]:mt-0">{content}</div>
            {inPost.length > 1 && (
              <aside aria-label="Pubs in this post" className="hidden lg:block">
                <div className="sticky top-28">
                  {onMap && <LocalMap pubs={inPost} aspect={1.35} className="mb-5 aspect-[1.35] rounded-3xl" />}
                  <p className="mb-2 font-display text-2xl text-navy">In this post</p>
                  <ul>
                    {inPost.map((p) => (
                      <li key={p.slug}>
                        <a href={`#${p.slug}`} className="group flex items-center gap-3 py-1.5 font-semibold leading-tight text-navy hover:text-blue">
                          <Mat slug={p.slug} name={p.name} className="h-9 w-9" />
                          {p.name}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              </aside>
            )}
          </div>
          {post.faqs.length > 0 && <Faqs faqs={post.faqs} />}
          <p className="mt-12 text-muted">
            Details change, so check with the pub before you go.{' '}
            <Link href="/about#how-we-check" className="font-semibold text-blue hover:underline">
              How we check pubs
            </Link>
            .
          </p>
        </div>
      </article>

      <NextUp id="more-posts" title="More from The Brighton Beer Blog" links={more.map((p) => ({ href: postPath(p.slug), label: p.title }))} />
    </>
  );
}
