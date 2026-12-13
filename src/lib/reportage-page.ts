import { VENDOR_GONE, loadPublicVendor } from '@/lib/vendor-profile-seo';
import { normalizeReportages, type ReportageData } from '@/lib/reportages';

export type ReportageResolution = { vendor: any; reportage: ReportageData; index: number };

/** Résout vendeur + reportage depuis un segment "<nom>--<id4>" (ou id complet) + index. */
export async function resolveReportagePage(vendorParam: string, indexParam: string): Promise<ReportageResolution | null> {
  const index = Number.parseInt(indexParam, 10);
  if (!Number.isInteger(index) || index < 0) return null;
  const found = await loadPublicVendor(vendorParam);
  if (!found || found === VENDOR_GONE) return null;
  const reportage = normalizeReportages((found as any).reportages)[index];
  return reportage ? { vendor: found, reportage, index } : null;
}
