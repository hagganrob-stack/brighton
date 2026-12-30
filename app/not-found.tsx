import Link from 'next/link';
import { Mat } from '@/components/Mat';
import { PageHeader } from '@/components/ui';

export const metadata = { title: 'Page not found', robots: { index: false } };

export default function NotFound() {
  return (
    <>
      <div className="bleed on-blue crumbs" />
      <PageHeader
        title="Last orders: page not found"
        intro={<p>That page doesn&apos;t exist, or the pub may have left the guide. The next one&apos;s only round the corner.</p>}
        art={<Mat slug="not-found" name="Closed" ring className="absolute inset-0 m-auto w-60 rotate-[-10deg] lg:w-96" />}
        actions={
          <>
            <Link href="/" className="btn btn-yellow">
              Back to the guide
            </Link>
            <Link href="/pub-finder" className="btn btn-line">
              Find a pub
            </Link>
          </>
        }
      />
    </>
  );
}
