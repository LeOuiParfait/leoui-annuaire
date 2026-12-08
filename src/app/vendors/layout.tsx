import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';

export const metadata: Metadata = pageMeta({
  title: 'Prestataires de mariage en France : photographes, traiteurs, lieux, DJ',
  description: 'Comparez et contactez des prestataires de mariage vérifiés partout en France : photographes, traiteurs, lieux de réception, DJ, fleuristes. Avis réels et devis gratuits.',
  path: '/vendors',
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
