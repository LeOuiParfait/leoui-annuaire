import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { pageMeta } from '@/lib/seo';
import { vendorCanonicalPath } from '@/lib/vendor-slug';
import { VENDOR_GONE, loadPublicVendor, vendorMetaInput } from '@/lib/vendor-profile-seo';

// /vendors/<...> n'est plus une URL canonique : tout y redirige (301) vers
// /<slug-catégorie>/<nom>--<id>. La route reste pour la compatibilité des anciens liens.

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const found = await loadPublicVendor(params.id);
  const v = found === VENDOR_GONE ? null : found;
  if (!v) return { title: 'Prestataire introuvable', robots: { index: false, follow: false } };
  return pageMeta(vendorMetaInput(v));
}

export default async function VendorLayout({ children, params }: { children: React.ReactNode; params: { id: string } }) {
  const found = await loadPublicVendor(params.id);
  if (found === VENDOR_GONE) notFound();
  const v = found;
  const canonical = v ? vendorCanonicalPath(v) : null;
  // Pro sans catégorie : l'URL /vendors/<slug> reste canonique, pas de boucle.
  if (canonical && canonical !== `/vendors/${params.id}`) permanentRedirect(canonical);
  return <>{children}</>;
}
