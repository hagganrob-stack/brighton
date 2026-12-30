import Link from 'next/link';
import { CalendarCheck } from 'lucide-react';
import { EDITOR } from '@/lib/author';
import { monthYear } from '@/lib/data';

// Byline shown on content pages. Wording is deliberately accurate: Dean compiles and maintains the
// guide; facility details come from each pub's own website and are dated, not "reviewed in person".
export function Byline({ checked, label }: { checked: string; /** Replaces "Details checked <Month Year>". */ label?: string }) {
  return (
    <div className="mb-14 flex flex-wrap items-center gap-x-8 gap-y-3">
      <div className="flex items-center gap-3">
        <img src={EDITOR.imageSmall} srcSet={`${EDITOR.imageSmall} 1x, ${EDITOR.image} 2x`} width={56} height={56} alt="Dean James" loading="lazy" className="h-14 w-14 rounded-full object-cover" />
        <p className="leading-tight">
          <span className="text-muted">Compiled by </span>
          <Link href="/about#dean-james" rel="author" className="font-semibold text-navy hover:text-blue">
            {EDITOR.name}
          </Link>
          <span className="block text-muted">{EDITOR.role}, Brighton Beer Guide</span>
        </p>
      </div>
      <p className="flex items-center gap-1.5 text-muted">
        <CalendarCheck aria-hidden="true" className="h-4 w-4 text-blue" />
        {label ?? `Details checked ${monthYear(checked)}`}
      </p>
      <Link href="/about#how-we-check" className="font-medium text-blue hover:underline">
        How we check pubs
      </Link>
    </div>
  );
}

/** Short "meet the editor" card for the home page. */
export function EditorCard() {
  return (
    <section aria-labelledby="meet-editor" className="mt-24 grid grid-cols-1 items-center gap-8 sm:grid-cols-[auto_minmax(0,1fr)] lg:gap-14">
      <img
        src={EDITOR.image}
        width={224}
        height={224}
        alt={`${EDITOR.name}, ${EDITOR.role.toLowerCase()} of Brighton Beer Guide`}
        loading="lazy"
        className="h-40 w-40 rounded-full border-8 border-yellow object-cover sm:h-56 sm:w-56"
      />
      <div>
        <p className="mb-1 font-semibold text-blue">Meet the editor</p>
        <h2 id="meet-editor" className="text-4xl leading-[1.05] sm:text-5xl">
          {EDITOR.name}
        </h2>
        <p className="mt-3 max-w-2xl text-xl leading-relaxed">{EDITOR.shortBio}</p>
        <Link href="/about" className="btn btn-line mt-5">
          Read Dean&apos;s story
        </Link>
      </div>
    </section>
  );
}
