import { allPubs } from '@/lib/data';
import { MatArt } from '@/components/Mat';

export const dynamic = 'force-static';

/** Every pub's mat as one SVG sprite. Used by components/Mat.tsx. */
export async function GET() {
  const { renderToStaticMarkup } = await import('react-dom/server');
  const svg = renderToStaticMarkup(
    <svg xmlns="http://www.w3.org/2000/svg">
      {allPubs.map((p) => (
        <symbol key={p.slug} id={p.slug} viewBox="0 0 100 100">
          <MatArt slug={p.slug} name={p.name} />
        </symbol>
      ))}
    </svg>,
  );
  return new Response(svg, { headers: { 'Content-Type': 'image/svg+xml' } });
}
