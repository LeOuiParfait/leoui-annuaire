import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';

export const metadata: Metadata = pageMeta({
  title: 'Prestataires de mariage : développez votre activité',
  description: 'Rejoignez LeOui.net, créez votre espace professionnel gratuitement, recevez des demandes de couples qualifiés et gérez vos devis, avis et réservations.',
  path: '/devenir-prestataire',
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
