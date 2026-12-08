import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';

export const metadata: Metadata = pageMeta({
  title: "Annonces LeOui Market : décoration et accessoires de mariage d'occasion",
  description: 'Achetez et vendez décoration, accessoires et tenues de mariage entre particuliers, avec paiement sécurisé et remise en main propre ou envoi.',
  path: '/market/annonces',
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
