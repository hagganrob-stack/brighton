import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Beer, CalendarCheck, Check, ExternalLink, Globe, MapPin, Navigation, Phone, Star, X } from 'lucide-react';
import {
  allPubs,
  getPub,
  isDowns,
  placeName,
  displayName,
  areaName,
  nearbyPubs,
  addressLines,
  monthYear,
  FEATURE_LABELS,
  FEATURE_ORDER,
  ROUNDUPS,
  hasCombo,
  type FeatureKey,
  type Pub, roundupPath, areaPath } from '@/lib/data';
import { DAYS, displayHours } from '@/lib/hours';
import { meta, pubTitle, pubDescription } from '@/lib/seo';
import { pubSchema } from '@/lib/schema';
import { Breadcrumbs, CrawlToggle, FEATURE_ICON, OpenNow, JsonLd, OsmMap, PageHeader, PubCard, SectionHeading } from '@/components/ui';
import { Mat } from '@/components/Mat';
import { canMap, LocalMap } from '@/components/LocalMap';
import { Byline } from '@/components/Byline';
import { webPageSchema } from '@/lib/author';
import { abs } from '@/lib/seo';
import { gettingThere, pubFaqs } from '@/lib/pubfaq';

export const dynamicParams = false;
export function generateStaticParams() {
  return allPubs.map((p) => ({ slug: p.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const p = getPub((await params).slug);
  if (!p) return {};
  return meta(`/pubs/${p.slug}`, pubTitle(p), pubDescription(p));
}

const ROUNDUP_BY_KEY = Object.fromEntries(ROUNDUPS.map((r) => [r.key, r])) as Partial<Record<FeatureKey, (typeof ROUNDUPS)[number]>>;

/** A facility the pub's own website settles, one way or the other. */
function FeatureTile({ k, pub }: { k: FeatureKey; pub: Pub }) {
  const f = pub.features[k];
  const roundup = ROUNDUP_BY_KEY[k];
  const label = FEATURE_LABELS[k];
  const Icon = FEATURE_ICON[k];
  const yes = f.value === 'yes';
  return (
    <li className={`flex items-center gap-4 rounded-3xl p-4 ${yes ? 'bg-canvas' : 'border-2 border-line'}`}>
      <span className={`grid h-14 w-14 shrink-0 place-items-center rounded-full ${yes ? 'bg-yellow text-navy' : 'bg-blue-soft text-muted'}`}>
        <Icon aria-hidden="true" className="h-6 w-6" />
      </span>
      <div className="min-w-0 flex-1 leading-snug">
        <p className="text-lg font-bold text-navy">
          {yes && roundup ? (
            <Link href={hasCombo(roundup.slug, pub.area) ? `/best/${roundup.slug}/${pub.area}` : roundupPath(roundup.slug)} className="hover:text-blue hover:underline">
              {label}
            </Link>
          ) : (
            label
          )}
        </p>
        <p className="flex flex-wrap items-center gap-x-2">
          {yes ? (
            <span className="inline-flex items-center gap-1">
              <Check aria-hidden="true" className="h-4 w-4 text-blue" strokeWidth={3} /> Yes
              {k === 'pubQuiz' && f.days?.length ? `, ${f.days.join(', ')}` : null}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 font-semibold text-negative">
              <X aria-hidden="true" className="h-4 w-4" strokeWidth={3} /> No
            </span>
          )}
          {f.evidence?.url && (
            <a href={f.evidence.url} rel="noopener" className="text-sm text-muted underline underline-offset-2 hover:text-blue" aria-label={`Source for ${label.toLowerCase()}`}>
              source
            </a>
          )}
        </p>
      </div>
    </li>
  );
}

function DetailRow({ icon: Icon, label, children }: { icon: typeof Phone; label: string; children: React.ReactNode }) {
  return (
    <div className="relative min-h-9 pl-12">
      <dt className="text-sm leading-tight text-muted">
        <span className="absolute left-0 top-0.5 grid h-9 w-9 place-items-center rounded-full bg-blue-soft text-blue" aria-hidden="true">
          <Icon className="h-4 w-4" />
        </span>
        {label}
      </dt>
      <dd className="min-w-0 leading-snug text-ink">{children}</dd>
    </div>
  );
}

export default async function PubPage({ params }: Props) {
  const pub = getPub((await params).slug);
  if (!pub) notFound();
  const downs = isDowns(pub);
  const area = downs ? placeName(pub) : areaName(pub.area);
  const areaLink = downs ? 'South Downs pubs' : area;
  const { street, town, postcode } = addressLines(pub);
  const near = nearbyPubs(pub, 5);
  const there = gettingThere(pub);
  const faqs = pubFaqs(pub);
  const yes = FEATURE_ORDER.filter((k) => pub.features[k].value === 'yes');
  const no = FEATURE_ORDER.filter((k) => pub.features[k].value === 'no');
  const unknown = FEATURE_ORDER.filter((k) => pub.features[k].value !== 'yes' && pub.features[k].value !== 'no');
  const map = canMap(pub);
  const website = pub.website ? pub.website.split('?')[0] : null;
  const websiteHost = website ? new URL(website).hostname.replace(/^www\./, '') : null;

  const stats = [
    ...(pub.rating != null ? [{ value: pub.rating.toFixed(1), label: 'Google rating' }] : []),
    ...(pub.reviewCount ? [{ value: pub.reviewCount.toLocaleString('en-GB'), label: 'reviews' }] : []),
    { value: yes.length, label: yes.length === 1 ? 'facility confirmed' : 'facilities confirmed' },
  ];

  return (
    <>
      <JsonLd data={[{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) }, pubSchema(pub), webPageSchema({ path: `/pubs/${pub.slug}`, name: pub.name, dateModified: pub.detailsCheckedAt, about: `${abs(`/pubs/${pub.slug}`)}#pub` })]} />
      <Breadcrumbs
        crumbs={[
          { name: 'Home', path: '/' },
          ...(downs ? [] : [{ name: 'Areas', path: '/areas' }]),
          { name: areaLink, path: areaPath(pub.area) },
          { name: pub.name, path: `/pubs/${pub.slug}` },
        ]}
      />

      <PageHeader
        kicker={`${pub.googleType || 'Pub'} in ${area}`}
        title={displayName(pub)}
        icon={Beer}
        stats={stats}
        art={
          <>
            {map ? <LocalMap pub={pub} metres={780} aspect={1.05} className="absolute! inset-0" /> : <span className="absolute inset-0 bg-blue-deep" />}
            <Mat slug={pub.slug} name={pub.name} ring className={`absolute rotate-[-8deg] ${map ? 'bottom-4 right-4 w-32 sm:w-40 lg:bottom-16 lg:right-14 lg:w-56' : 'inset-0 m-auto w-60 lg:w-88'}`} />
          </>
        }
        intro={
          <>
            <p className="flex items-start gap-1.5 text-xl">
              <MapPin aria-hidden="true" className="mt-1.5 h-5 w-5 shrink-0" />
              <span>
                {street}, {town} {postcode}
              </span>
            </p>
            <p>
              <OpenNow pub={pub} className="rounded-full bg-white px-4 py-1.5" />
            </p>
          </>
        }
        actions={
          <>
            <a href={pub.googleMapsUrl} rel="noopener" className="btn btn-yellow">
              <Navigation aria-hidden="true" className="h-4 w-4" /> Get directions
            </a>
            <CrawlToggle pub={pub} wide />
          </>
        }
      />
      <Byline checked={pub.detailsCheckedAt} />

      <div className="grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1fr)_23rem] lg:gap-16">
        <div className="min-w-0 space-y-16">
          <section aria-labelledby="about-pub">
            <h2 id="about-pub" className="mb-4 text-3xl leading-[1.08] sm:text-[2.6rem]">About {pub.name}</h2>
            <div className="prose-pub max-w-[42rem] text-lg">
              {pub.description.split('\n\n').map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>
          </section>

          <section aria-labelledby="facilities">
            <SectionHeading id="facilities" eyebrow="From the pub's own website">
              Facilities
            </SectionHeading>
            {yes.length + no.length > 0 ? (
              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {[...yes, ...no].map((k) => (
                  <FeatureTile key={k} k={k} pub={pub} />
                ))}
              </ul>
            ) : null}
            {unknown.length > 0 && (
              <p className="mt-4 text-muted">
                <strong className="font-semibold text-navy">Not stated:</strong> {unknown.map((k) => FEATURE_LABELS[k].toLowerCase()).join(', ')}. That means we
                couldn&apos;t confirm it either way, so check with the pub.
              </p>
            )}
          </section>

          <section aria-labelledby="map">
            <SectionHeading id="map" eyebrow={area}>
              Map
            </SectionHeading>
            <OsmMap lat={pub.lat} lng={pub.lng} title={`Map showing the location of ${pub.name} on ${street}, ${area}`} />
          </section>

          <section aria-labelledby="getting-there">
            <SectionHeading id="getting-there" eyebrow={area}>
              Getting there
            </SectionHeading>
            <div className="max-w-[42rem] space-y-3 text-lg">
              {there.lines.map((l) => (
                <p key={l}>{l}</p>
              ))}
              <p>
                <Link href={areaPath(pub.area)} className="font-medium text-blue hover:underline">
                  {downs ? 'More South Downs pubs' : `More pubs in ${area}`}
                </Link>
              </p>
              {downs && (
                <p className="text-sm text-muted">
                  Other village pubs in this guide:{' '}
                  {allPubs
                    .filter((o) => o.slug !== pub.slug && isDowns(o))
                    .map((o, i, arr) => (
                      <span key={o.slug}>
                        <Link href={`/pubs/${o.slug}`} prefetch={false} className="text-blue hover:underline">
                          {o.name}
                        </Link>
                        {i < arr.length - 1 ? ', ' : '.'}
                      </span>
                    ))}
                </p>
              )}
            </div>
          </section>

          <section aria-labelledby="pub-faq">
            <SectionHeading id="pub-faq" eyebrow="FAQ">
              {pub.name}: questions
            </SectionHeading>
            <div className="max-w-[42rem]">
              {faqs.map((f) => (
                <div key={f.q} className="border-b-2 border-line py-5 first:pt-0 last:border-0">
                  <h3 className="text-xl leading-snug">{f.q}</h3>
                  <p className="mt-1.5">{f.a}</p>
                </div>
              ))}
            </div>
          </section>
        </div>

        <aside className="space-y-5 lg:sticky lg:top-28 lg:self-start">
          <section aria-labelledby="details" className="card rounded-3xl p-6">
            <h2 id="details" className="mb-4 text-2xl">Details</h2>
            <dl className="space-y-4">
              <DetailRow icon={MapPin} label="Address">
                {street}
                <br />
                {town} {postcode}
              </DetailRow>
              {pub.phone && (
                <DetailRow icon={Phone} label="Phone">
                  <a href={`tel:${pub.phone.replace(/\s/g, '')}`} className="font-semibold text-blue hover:underline">{pub.phone}</a>
                </DetailRow>
              )}
              {website && (
                <DetailRow icon={Globe} label="Website">
                  <a href={website} rel="noopener" className="inline-flex items-center gap-1 break-all font-semibold text-blue hover:underline">
                    {websiteHost} <ExternalLink aria-hidden="true" className="h-3 w-3 shrink-0" />
                  </a>
                </DetailRow>
              )}
              {pub.rating != null && (
                <DetailRow icon={Star} label="Google rating">
                  {pub.rating.toFixed(1)} / 5 from {(pub.reviewCount ?? 0).toLocaleString('en-GB')} reviews
                </DetailRow>
              )}
            </dl>
          </section>

          <section aria-labelledby="hours" className="card rounded-3xl p-6">
            <h2 id="hours" className="mb-1 text-2xl">
              Opening hours
            </h2>
            <p className="mb-2">
              <OpenNow pub={pub} />
            </p>
            {pub.openingHours ? (
              <table className="w-full">
                <caption className="sr-only">Opening hours for {pub.name}</caption>
                <tbody>
                  {DAYS.map((d, i) => (
                    <tr key={d} data-day={i} className="border-b border-line last:border-0" suppressHydrationWarning>
                      <th scope="row" className="rounded-l-lg py-2 pl-2 text-left font-semibold capitalize text-navy">{d}</th>
                      <td className="rounded-r-lg py-2 pr-2 text-right tabular-nums">{displayHours(pub.openingHours?.[d])}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p>Opening hours aren&apos;t listed. Contact the pub before visiting.</p>
            )}
            <p className="mt-3 text-sm text-muted">From the pub&apos;s Google listing. Hours can change.</p>
          </section>

          <p className="flex gap-3 rounded-3xl bg-canvas p-5 text-[0.95rem]">
            <CalendarCheck aria-hidden="true" className="h-5 w-5 shrink-0 text-blue" />
            <span>
              <strong>Details last checked {monthYear(pub.detailsCheckedAt)}.</strong> Spotted something out of date?{' '}
              <Link href="/about" className="font-semibold text-blue underline">How this guide works</Link>.
            </span>
          </p>
        </aside>
      </div>

      {near.length > 0 && (
        <section aria-labelledby="nearby" className="mt-24">
          <SectionHeading
            id="nearby"
            eyebrow="Within walking distance"
            action={
              <Link href={areaPath(pub.area)} className="btn btn-line">
                {downs ? 'South Downs pubs on the blog' : `All pubs in ${area}`}
              </Link>
            }
          >
            Pubs near {pub.name}
          </SectionHeading>
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {near.map(({ pub: n, distanceM }) => (
              <li key={n.slug}>
                <PubCard pub={n} distanceM={distanceM} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
