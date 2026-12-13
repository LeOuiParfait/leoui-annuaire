import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import ReportageDetailClient from '@/components/ReportageDetailClient';
import { vendorImage } from '@/lib/vendor-profile-seo';
import { reportageHeading, reportageHref } from '@/lib/reportages';
import { resolveReportagePage } from '@/lib/reportage-page';

type Params = { id: string; index: string };

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const r = await resolveReportagePage(params.id, params.index);
  if (!r) return { title: 'Reportage introuvable', robots: { index: false, follow: false } };
  return { title: `${reportageHeading(r.reportage, r.vendor.name)} — photos du mariage` };
}

export default async function VendorReportagePage({ params }: { params: Params }) {
  const r = await resolveReportagePage(params.id, params.index);
  if (!r) notFound();
  const canonical = reportageHref(r.vendor, r.index);
  if (canonical !== `/vendors/${params.id}/reportages/${params.index}`) permanentRedirect(canonical);

  const heading = reportageHeading(r.reportage, r.vendor.name);
  return (
    <>
      <div className="sr-only">
        <h1>{heading}</h1>
      </div>
      <ReportageDetailClient
        vendor={{ id: (r.vendor as any).id || (r.vendor as any).uid, name: r.vendor.name, category: r.vendor.category, location: r.vendor.location, image: vendorImage(r.vendor) }}
        reportage={r.reportage}
        heading={heading}
      />
    </>
  );
}
