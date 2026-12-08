import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';

export const metadata: Metadata = pageMeta({
  title: 'Coordination du jour J',
  description: 'Profitez pleinement de votre mariage : notre équipe coordonne les prestataires et le déroulé du jour J pour vous.',
  path: '/planifier-votre-mariage/jour-j',
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
