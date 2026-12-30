'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { PubMap } from './PubMap';
import { useNow, useSite } from './store';

/** The city map, or one neighbourhood's. Loads its data only when it is about to scroll into view. */
export function HomeMap({ areas, area }: { area?: string; areas?: { s: string; n: string; y: number; x: number }[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: '400px' });
    io.observe(ref.current!);
    return () => io.disconnect();
  }, []);
  const { data } = useSite(near);
  const now = useNow();
  const pubs = useMemo(() => data?.pubs.filter((p) => p.k && (!area || p.a === area)) ?? [], [data, area]);
  return (
    <div ref={ref} className="h-[72vh] max-h-[44rem] min-h-96">
      {data && <PubMap pubs={pubs} week={now?.week} areaLabels={areas} core={!area} label={`Map of ${pubs.length} pubs`} className="h-full" />}
    </div>
  );
}
