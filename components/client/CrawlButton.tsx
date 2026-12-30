'use client';
import { toggleCrawl, useCrawl } from './store';

/** For client-rendered lists. Server-rendered cards use the same markup with data-crawl (see Live.tsx). */
export function CrawlButton({ slug, name, wide, onChange }: { slug: string; name: string; wide?: boolean; onChange?: (on: boolean) => void }) {
  const on = useCrawl().includes(slug);
  return (
    <button type="button" className={`crawl-btn ${wide ? 'crawl-wide' : ''}`} aria-pressed={on} aria-label={`${name}: in my crawl`} title={on ? 'Remove from my crawl' : 'Add to my crawl'} onClick={() => {
        const now = toggleCrawl(slug);
        onChange?.(now);
      }}>
      <i aria-hidden="true" />
      {wide && <span>{on ? 'In your crawl' : 'Add to crawl'}</span>}
    </button>
  );
}
