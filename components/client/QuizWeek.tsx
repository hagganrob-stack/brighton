'use client';
import { useEffect, useState } from 'react';
import { useNow } from './store';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/** Day tabs over server-rendered panels, opening on today. Without JavaScript every day shows. */
export function QuizWeek({ counts, children }: { counts: number[]; children: React.ReactNode[] }) {
  const now = useNow();
  const [day, setDay] = useState<number | null>(null);
  useEffect(() => {
    if (now && day == null) setDay(now.day);
  }, [now, day]);
  const shown = day ?? 0;
  return (
    <>
      <div className="no-bar -mx-4 flex gap-2 overflow-x-auto px-4 pb-2" role="tablist" aria-label="Day of the week">
        {DAYS.map((d, i) => (
          <button
            key={d}
            type="button"
            role="tab"
            id={`qt-${i}`}
            aria-selected={i === shown}
            aria-controls={`qp-${i}`}
            tabIndex={i === shown ? 0 : -1}
            onClick={() => setDay(i)}
            onKeyDown={(e) => {
              const n = e.key === 'ArrowRight' ? (i + 1) % 7 : e.key === 'ArrowLeft' ? (i + 6) % 7 : -1;
              if (n < 0) return;
              setDay(n);
              document.getElementById(`qt-${n}`)?.focus();
            }}
            className="chip shrink-0"
          >
            {now?.day === i ? 'Tonight' : d}
            <b className="ml-1.5 font-normal opacity-75">{counts[i]}</b>
          </button>
        ))}
      </div>
      {children.map((c, i) => (
        <div key={i} role="tabpanel" id={`qp-${i}`} aria-labelledby={`qt-${i}`} hidden={i !== shown} className="mt-5">
          {c}
        </div>
      ))}
    </>
  );
}
