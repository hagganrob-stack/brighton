// Blog posts live in content/blog/<slug>.mdx with YAML frontmatter. Read at build time only.
import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';
import { abs, SITE_NAME } from './seo';
import { EDITOR } from './author';
import { getPub, type Pub } from './data';

export type Faq = { q: string; a: string };
export type PostMeta = {
  title: string;
  /** Page heading; defaults to the title. Kept different from the <title> tag. */
  h1: string;
  description: string;
  slug: string;
  date: string;
  keyword: string;
  updated?: string;
  image?: string;
  faqs: Faq[];
  /** Words in the body, for read time. */
  words: number;
  readMins: number;
};
export type Post = PostMeta & { body: string };

const DIR = path.join(process.cwd(), 'content/blog');
export const BLOG_PATH = '/blog';
export const BLOG_NAME = 'The Brighton Beer Blog';
export const postPath = (slug: string) => `${BLOG_PATH}/${slug}`;

/** The disclosure shown on every post and on the About page. */
export const AI_DISCLOSURE =
  "Written in Dean's editorial voice from published sources (the pubs' own websites and their Google listings), with AI assistance. It is not based on in-person visits.";

function split(src: string) {
  const m = src.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) throw new Error('Post is missing frontmatter');
  return { data: parse(m[1]) as Record<string, unknown>, body: m[2] };
}

export function countWords(body: string) {
  const text = body
    .replace(/<[^>]+>/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[#*_>`-]/g, ' ');
  return text.split(/\s+/).filter(Boolean).length;
}

function load(file: string): Post {
  const { data, body } = split(fs.readFileSync(path.join(DIR, file), 'utf8'));
  const slug = String(data.slug);
  if (`${slug}.mdx` !== file) throw new Error(`Slug "${slug}" does not match file name ${file}`);
  const words = countWords(body);
  return {
    title: String(data.title),
    h1: String(data.h1 ?? data.title),
    description: String(data.description),
    slug,
    date: String(data.date),
    keyword: String(data.keyword),
    updated: data.updated ? String(data.updated) : undefined,
    image: data.image ? String(data.image) : undefined,
    faqs: (data.faqs as Faq[]) ?? [],
    words,
    readMins: Math.max(1, Math.round(words / 220)),
    body,
  };
}

let cache: Post[] | null = null;
/** All posts, newest first (ties by title). */
export function getPosts(): Post[] {
  cache ??= fs
    .readdirSync(DIR)
    .filter((f) => f.endsWith('.mdx'))
    .map(load)
    .sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));
  return cache;
}
export const getPost = (slug: string) => getPosts().find((p) => p.slug === slug);

/** The pubs a post writes up, in order. */
export const postPubs = (p: Post): Pub[] =>
  [...p.body.matchAll(/<Pub slug="([^"]+)"/g)].map((m) => getPub(m[1])).filter((x): x is Pub => !!x);

export function longDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/London' });
}

export function blogPostingSchema(p: PostMeta) {
  const url = abs(postPath(p.slug));
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    '@id': `${url}#post`,
    headline: p.title,
    description: p.description,
    url,
    mainEntityOfPage: url,
    datePublished: p.date,
    dateModified: p.updated ?? p.date,
    inLanguage: 'en-GB',
    wordCount: p.words,
    keywords: p.keyword,
    ...(p.image ? { image: abs(`/hero/${p.image}-tall-900.webp`) } : {}),
    author: { '@type': 'Person', '@id': abs('/about#dean-james'), name: EDITOR.name, url: abs(EDITOR.url) },
    publisher: { '@type': 'Organization', '@id': abs('/#organization'), name: SITE_NAME, url: abs('/') },
    isPartOf: { '@type': 'Blog', '@id': `${abs(BLOG_PATH)}#blog`, name: BLOG_NAME, url: abs(BLOG_PATH) },
  };
}

export function faqSchema(faqs: Faq[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };
}

export function blogSchema(posts: PostMeta[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    '@id': `${abs(BLOG_PATH)}#blog`,
    name: BLOG_NAME,
    description: 'Dean James on Brighton pubs and beer, with every pub fact linked to its source.',
    url: abs(BLOG_PATH),
    inLanguage: 'en-GB',
    author: { '@type': 'Person', '@id': abs('/about#dean-james'), name: EDITOR.name },
    publisher: { '@type': 'Organization', '@id': abs('/#organization'), name: SITE_NAME },
    blogPost: posts.map((p) => ({ '@type': 'BlogPosting', '@id': `${abs(postPath(p.slug))}#post`, headline: p.title, url: abs(postPath(p.slug)), datePublished: p.date })),
  };
}
