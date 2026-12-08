import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';

export const metadata: Metadata = pageMeta({
  title: 'Notre expertise : des prestataires sélectionnés',
  description: 'Une sélection exigeante de prestataires de mariage, proposée sous 48 h et adaptée à votre style et votre budget.',
  path: '/planifier-votre-mariage/expertise',
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
