import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import ReportageDetailClient from '@/components/ReportageDetailClient';
import { absoluteUrl, jsonLd, pageMeta } from '@/lib/seo';
import { LISTING_BASE } from '@/lib/vendor-slugs';
import { isVendorSegment, vendorCanonicalPath } from '@/lib/vendor-slug';
import { vendorImage } from '@/lib/vendor-profile-seo';
import { reportageHeading, reportageHref } from '@/lib/reportages';
import { resolveReportagePage } from '@/lib/reportage-page';

type Params = { category: string; city: string; index: string };

async function resolve(params: Params) {
  if (!isVendorSegment(params.city)) return null;
  return resolveReportagePage(params.city, params.index);
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const r = await resolve(params);
  if (!r) return { title: 'Reportage introuvable', robots: { index: false, follow: false } };
  const heading = reportageHeading(r.reportage, r.vendor.name);
  return pageMeta({
    title: `${heading} — photos du mariage`,
    description: `Reportage photo du mariage ${r.reportage.coupleNames || ''} réalisé par ${r.vendor.name}${r.reportage.location ? ` à ${r.reportage.location}` : ''} : ${r.reportage.images.length} photos sur LeOui.net.`,
    path: reportageHref(r.vendor, r.index),
  });
}

export default async function ReportagePage({ params }: { params: Params }) {
  const r = await resolve(params);
  if (!r) notFound();

  const canonical = `${vendorCanonicalPath(r.vendor)}/reportages/${r.index}`;
  const current = `${LISTING_BASE}/${params.category}/${params.city}/reportages/${params.index}`;
  if (current !== canonical) permanentRedirect(canonical);

  const heading = reportageHeading(r.reportage, r.vendor.name);
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Accueil', item: absoluteUrl('/') },
          { '@type': 'ListItem', position: 2, name: r.vendor.category || 'Prestataires', item: absoluteUrl(`${LISTING_BASE}/${params.category}`) },
          { '@type': 'ListItem', position: 3, name: r.vendor.name, item: absoluteUrl(vendorCanonicalPath(r.vendor)) },
          { '@type': 'ListItem', position: 4, name: heading, item: absoluteUrl(canonical) },
        ],
      },
      {
        '@type': 'ImageGallery',
        name: heading,
        image: r.reportage.images.map((src) => absoluteUrl(src)),
        author: { '@type': 'LocalBusiness', name: r.vendor.name },
      },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />
      <div className="sr-only">
        <h1>{heading}</h1>
        <p>{`Reportage publié par ${r.vendor.name}${r.reportage.location ? ` à ${r.reportage.location}` : ''}${r.reportage.date ? `, ${r.reportage.date}` : ''}`}</p>
      </div>
      <ReportageDetailClient
        vendor={{ id: (r.vendor as any).id || (r.vendor as any).uid, name: r.vendor.name, category: r.vendor.category, location: r.vendor.location, image: vendorImage(r.vendor) }}
        reportage={r.reportage}
        heading={heading}
      />
    </>
  );
}
