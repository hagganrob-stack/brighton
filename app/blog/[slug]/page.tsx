import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, Clock } from 'lucide-react';
import { BLOG_NAME, BLOG_PATH, blogPostingSchema, faqSchema, getPost, getPosts, longDate, postPath } from '@/lib/blog';
import { EDITOR } from '@/lib/author';
import { meta } from '@/lib/seo';
import { Breadcrumbs, Eyebrow, hasHero, heroAlt, JsonLd, SectionHeading } from '@/components/ui';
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
  return (
    <>
      <JsonLd data={[blogPostingSchema(post), ...(post.faqs.length ? [faqSchema(post.faqs)] : [])]} />
      <Breadcrumbs crumbs={[{ name: 'Home', path: '/' }, { name: BLOG_NAME, path: BLOG_PATH }, { name: post.title, path: postPath(post.slug) }]} />
      <article className="mx-auto max-w-3xl">
        <header>
          <Eyebrow>{BLOG_NAME}</Eyebrow>
          <h1 className="text-4xl font-extrabold leading-[1.08] sm:text-5xl">{post.h1}</h1>
          <p className="mt-5 text-xl text-muted">{post.description}</p>
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3 border-y border-line py-4 text-sm">
            <span className="flex items-center gap-3">
              <img src={EDITOR.imageSmall} srcSet={`${EDITOR.imageSmall} 1x, ${EDITOR.image} 2x`} width={40} height={40} alt="Dean James" className="h-10 w-10 rounded-full object-cover" />
              <span className="leading-tight">
                <span className="text-muted">By </span>
                <Link href="/about#dean-james" rel="author" className="font-semibold text-navy hover:text-blue">
                  {EDITOR.name}
                </Link>
                <span className="block text-muted">{EDITOR.role}</span>
              </span>
            </span>
            <time dateTime={post.date} className="text-muted">
              {longDate(post.date)}
            </time>
            <span className="inline-flex items-center gap-1 text-muted">
              <Clock aria-hidden="true" className="h-4 w-4" /> {post.readMins} min read
            </span>
          </div>
        </header>
        {post.image && hasHero(post.image) && (
          <picture>
            <source type="image/avif" srcSet={`/hero/${post.image}-wide-1280.avif 1280w, /hero/${post.image}-wide-1920.avif 1920w`} sizes="(min-width: 768px) 768px, 100vw" />
            <img
              src={`/hero/${post.image}-wide-1280.webp`}
              srcSet={`/hero/${post.image}-wide-1280.webp 1280w, /hero/${post.image}-wide-1920.webp 1920w`}
              sizes="(min-width: 768px) 768px, 100vw"
              width={1280}
              height={512}
              alt={heroAlt(post.image)}
              loading="lazy"
              decoding="async"
              className="mt-8 aspect-[5/2] w-full rounded-3xl object-cover"
            />
          </picture>
        )}

        <div className="mt-6">{content}</div>

        {post.faqs.length > 0 && (
          <section aria-labelledby="faq" className="mt-16">
            <SectionHeading id="faq" eyebrow="FAQ">
              Frequently asked questions
            </SectionHeading>
            <div className="space-y-3">
              {post.faqs.map((f) => (
                <div key={f.q} className="card rounded-2xl p-5">
                  <h3 className="text-lg font-bold">{f.q}</h3>
                  <p className="mt-2 text-ink">{f.a}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        <p className="mt-12 text-sm text-muted">
          Details change, so check with the pub before you go.{' '}
          <Link href="/about#how-we-check" className="font-medium text-blue hover:underline">
            How we check pubs
          </Link>
          .
        </p>
      </article>

      <section aria-labelledby="more-posts" className="mx-auto mt-16 max-w-5xl">
        <SectionHeading id="more-posts" eyebrow="Keep reading">
          More from The Brighton Beer Blog
        </SectionHeading>
        <ul className="grid gap-4 md:grid-cols-3">
          {more.map((p) => (
            <li key={p.slug}>
              <Link href={postPath(p.slug)} className="card card-hover flex h-full flex-col rounded-2xl p-5">
                <span className="font-display text-lg font-bold leading-snug text-navy">{p.title}</span>
                <span className="mt-2 flex-1 text-sm text-muted">{p.description}</span>
                <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-blue">
                  Read <ArrowRight aria-hidden="true" className="h-4 w-4" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
