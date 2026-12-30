'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { brightonNow, statusAt, statusText } from '@/lib/open';
import { getCrawl, subscribe, toggleCrawl } from './store';

/**
 * Brings server-rendered cards to life without hydrating each one:
 *   [data-open]  gets "Open until 11pm" and a state, refreshed each minute
 *   [data-crawl] buttons add and remove the pub from the visitor's crawl
 */
export function Live() {
  const path = usePathname();
  useEffect(() => {
    const status = () => {
      const { week } = brightonNow();
      document.querySelectorAll<HTMLElement>('[data-open]').forEach((el) => {
        const s = statusAt(el.dataset.open!, week);
        el.dataset.state = !s.known ? 'unknown' : s.open ? (s.change! <= 60 ? 'soon' : 'open') : 'shut';
        const t = statusText(s, week);
        if (el.textContent !== t) el.textContent = t;
      });
      const today = String(Math.floor(week / 1440));
      document.querySelectorAll<HTMLElement>('[data-day]').forEach((el) => el.toggleAttribute('data-today', el.dataset.day === today));
    };
    const buttons = () => {
      const c = getCrawl();
      document.querySelectorAll<HTMLElement>('[data-crawl]').forEach((el) => {
        const on = c.includes(el.dataset.crawl!);
        el.setAttribute('aria-pressed', String(on));
        const label = el.querySelector('span');
        if (label) label.textContent = on ? 'In your crawl' : 'Add to crawl';
      });
    };
    const click = (e: MouseEvent) => {
      const b = (e.target as Element).closest?.<HTMLElement>('[data-crawl]');
      if (b) toggleCrawl(b.dataset.crawl!);
    };
    status();
    buttons();
    const id = setInterval(status, 60000);
    document.addEventListener('click', click);
    const off = subscribe(buttons);
    return () => {
      clearInterval(id);
      document.removeEventListener('click', click);
      off();
    };
  }, [path]);
  return null;
}
