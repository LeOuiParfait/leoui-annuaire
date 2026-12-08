import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';

export const metadata: Metadata = pageMeta({
  title: 'Votre espace mariage centralisé',
  description: 'Budget, planning, prestataires, invités et documents : retrouvez tout votre mariage dans un seul espace clair et sécurisé.',
  path: '/planifier-votre-mariage/espace',
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
