import Link from 'next/link';
import { areaPoints, pubs, rank, ALL_PUBS_PATH } from '@/lib/data';
import { meta } from '@/lib/seo';
import { Breadcrumbs, MatWall, PageHeader } from '@/components/ui';
import { Finder } from '@/components/client/Finder';

const PATH = '/pub-finder';
export const metadata = meta(
  PATH,
  'Brighton Pub Finder: Open Now, Near You, on a Map',
  `Filter ${pubs.length} Brighton & Hove pubs by what is open now, area and facilities, see them on a map, and build your own crawl.`,
);

export default function PubFinderPage() {
  return (
    <>
      <Breadcrumbs crumbs={[{ name: 'Home', path: '/' }, { name: 'Pub finder', path: PATH }]} />
      <PageHeader
        title="Find a pub that fits"
        art={<MatWall pubs={rank(pubs).slice(0, 20)} />}
        intro={
          <p>
            Pick an area, a time and what the pub has to have. Facilities only count when the pub&apos;s own website says so. Prefer a plain list?{' '}
            <Link href={ALL_PUBS_PATH}>See all {pubs.length} pubs</Link>.
          </p>
        }
      />
      <Finder areas={areaPoints()} />
    </>
  );
}
