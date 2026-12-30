import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import Link from 'next/link';
import { areas, ROUNDUPS, pubs, roundupPath, areaPath } from '@/lib/data';
import { SITE_NAME, SITE_URL } from '@/lib/seo';
import { GUIDES, guidePath, guideMenu } from '@/lib/guides';
import { BottomBar, CrawlDrawer, HeaderTools, MenuSheet, SearchDialog } from '@/components/client/Chrome';
import { Live } from '@/components/client/Live';
import { christmasSeason } from '@/lib/christmas';
import './globals.css';

const caprasimo = localFont({ src: './fonts/caprasimo.woff2', variable: '--font-caprasimo', weight: '400', display: 'swap', fallback: ['Cooper Black', 'Georgia', 'serif'] });
const figtree = localFont({ src: './fonts/figtree.woff2', variable: '--font-figtree', weight: '300 900', display: 'swap', fallback: ['ui-sans-serif', 'system-ui', 'sans-serif'] });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${SITE_NAME}: Pubs in Brighton & Hove`, template: `%s | ${SITE_NAME}` },
  applicationName: SITE_NAME,
  formatDetection: { telephone: false },
  icons: { icon: '/icon.svg', apple: '/apple-touch-icon.png' },
};

export const viewport: Viewport = { themeColor: '#0057b8', width: 'device-width', initialScale: 1 };

function Logo({ className, lazy }: { className: string; lazy?: boolean }) {
  return (
    <img
      src="/logo-160.webp"
      srcSet="/logo-80.webp 80w, /logo-160.webp 160w, /logo-240.webp 240w"
      sizes={lazy ? '176px' : '72px'}
      width={160}
      height={160}
      alt="The Brighton Beer Guide logo"
      loading={lazy ? 'lazy' : 'eager'}
      className={className}
    />
  );
}

const NAV = [
  { href: '/pub-finder', label: 'Pub finder' },
  { href: '/pubs-in-brighton', label: 'All pubs' },
  { href: '/guides', label: 'Guides' },
  { href: '/areas', label: 'Areas' },
  { href: '/blog', label: 'Blog' },
  { href: '/about', label: 'About' },
];

function Header() {
  const link = 'flex h-11 items-center gap-1 whitespace-nowrap rounded-full px-3.5 font-semibold text-navy hover:bg-canvas';
  return (
    <header className="sticky top-3 z-40 mx-auto mt-3 w-[min(77rem,calc(100%-1.5rem))] rounded-full bg-white shadow-[0_6px_28px_-8px_rgb(11_31_58/0.35)]">
      <div className="flex h-17 items-center justify-between gap-3 pl-2 pr-3">
        <Link href="/" className="flex items-center gap-2.5 rounded-full pr-2 font-display text-lg leading-none text-navy xl:text-xl">
          <Logo className="-my-3 h-18 w-18 shrink-0" />
          <span className="max-w-36 xl:max-w-none">{SITE_NAME}</span>
        </Link>
        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex">
            {NAV.map((n) =>
              n.href === '/guides' ? (
                <li key={n.href} className="group">
                  <Link href={n.href} aria-haspopup="true" className={`relative after:absolute after:inset-x-0 after:top-full after:h-6 ${link}`}>
                    {n.label}
                    <svg aria-hidden="true" viewBox="0 0 12 12" className="h-3 w-3">
                      <path d="M3 4.5 6 7.5 9 4.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </Link>
                  {/* Opens on hover or keyboard focus. */}
                  <div className="invisible absolute inset-x-0 top-full z-50 pt-2 opacity-0 transition-opacity group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
                    <div className="grid grid-cols-3 gap-8 rounded-[2rem] bg-white p-8 shadow-[0_24px_60px_-16px_rgb(11_31_58/0.45)]">
                      {guideMenu().map((g) => (
                        <div key={g.heading}>
                          <p className="mb-2 px-3 font-display text-xl text-navy">{g.heading}</p>
                          <ul>
                            {g.items.map((i) => (
                              <li key={i.href}>
                                <Link href={i.href} prefetch={false} className="block rounded-xl px-3 py-1.5 font-medium text-navy hover:bg-yellow">
                                  {i.label}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                      <p className="col-span-3 flex gap-6 border-t-2 border-line px-3 pt-5 font-semibold">
                        <Link href="/guides" className="text-blue hover:underline">
                          See all guides
                        </Link>
                        <Link href="/christmas" className="text-blue hover:underline">
                          Christmas in Brighton
                        </Link>
                      </p>
                    </div>
                  </div>
                </li>
              ) : (
                <li key={n.href}>
                  <Link href={n.href} className={link}>
                    {n.label}
                  </Link>
                </li>
              ),
            )}
          </ul>
        </nav>
        <HeaderTools />
      </div>
    </header>
  );
}

function FooterList({ title, links, cols }: { title: string; links: { href: string; label: string }[]; cols?: string }) {
  return (
    <div>
      <p className="font-display text-2xl text-white">{title}</p>
      <ul className={`mt-3 ${cols ?? ''}`}>
        {links.map((l) => (
          <li key={l.href} className="break-inside-avoid py-1">
            <Link href={l.href} prefetch={false} className="underline-offset-4 hover:underline">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Footer() {
  return (
    <footer className="on-blue relative mt-24">
      <svg viewBox="0 0 1240 60" preserveAspectRatio="none" aria-hidden="true" className="absolute bottom-full left-0 -mb-px h-8 w-full sm:h-14">
        <path d="M0 34c120-34 210-30 320-6s220 26 340 0 230-24 330-2 170 20 250-4v38H0Z" fill="var(--color-blue)" />
      </svg>
      <div className="wrap pb-14 pt-12">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:gap-10">
          <Logo lazy className="h-36 w-36 shrink-0 sm:h-44 sm:w-44" />
          <div>
            <p className="font-display text-4xl leading-[1.05] text-white sm:text-6xl">{SITE_NAME}</p>
            <p className="mt-3 max-w-xl text-lg">
              An independent, non-commercial guide to {pubs.length} pubs in Brighton &amp; Hove. Facilities are only listed when a pub&apos;s own
              website states them.
            </p>
          </div>
        </div>
        <div className="mt-12 grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-[1fr_2fr_1fr]">
          <FooterList title="Areas" cols="columns-2 gap-6" links={areas.map((a) => ({ href: areaPath(a.slug), label: a.name }))} />
          <FooterList
            title="Guides"
            cols="gap-8 sm:columns-1 lg:columns-2"
            links={[{ href: '/christmas', label: 'Christmas in Brighton' }, ...GUIDES.map((g) => ({ href: guidePath(g.slug), label: g.h1.replace(/:.*/, '') }))]}
          />
          <FooterList
            title="Best of"
            links={[
              ...ROUNDUPS.map((r) => ({ href: roundupPath(r.slug), label: r.label })),
              { href: '/pub-finder', label: 'Pub finder' },
              { href: '/blog', label: 'The Brighton Beer Blog' },
              { href: '/about', label: 'About this guide' },
            ]}
          />
        </div>
      </div>
    </footer>
  );
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const season = christmasSeason();
  return (
    <html lang="en-GB" className={`${caprasimo.variable} ${figtree.variable}`} suppressHydrationWarning>
      <body className="flex min-h-screen flex-col">
        {/* Marks the season as over from 1 January; globals.css then hides the homepage block. An attribute on
            <html> survives React's hydration, where removing the block itself does not. */}
        {season.inSeason && <script dangerouslySetInnerHTML={{ __html: `if(Date.now()>=${season.endsAt})document.documentElement.dataset.xmas='over'` }} />}
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-full focus:bg-yellow focus:px-4 focus:py-2 focus:font-semibold focus:text-navy">
          Skip to content
        </a>
        <Header />
        <main id="main" className="flex-1">
          {children}
        </main>
        <Footer />
        <BottomBar />
        <MenuSheet
          groups={[
            { heading: 'Pages', items: [{ href: '/', label: 'Home' }, ...NAV] },
            ...guideMenu().map((g) => ({ heading: g.heading, items: g.items.map(({ href, label }) => ({ href, label })) })),
            { heading: 'Seasonal', items: [{ href: '/christmas', label: 'Christmas in Brighton' }] },
          ]}
        />
        <SearchDialog />
        <CrawlDrawer />
        <Live />
      </body>
    </html>
  );
}
