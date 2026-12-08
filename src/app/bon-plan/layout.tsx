import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';

export const metadata: Metadata = pageMeta({
  title: 'Bons plans mariage : offres exclusives de prestataires',
  description: 'Profitez des promotions et offres exclusives des prestataires de mariage de la plateforme LeOui.net.',
  path: '/bon-plan',
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
