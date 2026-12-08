import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';

export const metadata: Metadata = pageMeta({
  title: 'Votre vision du mariage, notre point de départ',
  description: 'Racontez-nous votre mariage idéal : nous traduisons votre vision en une sélection de prestataires adaptés à votre style et votre budget.',
  path: '/planifier-votre-mariage/vision',
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
