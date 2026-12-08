import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';

export const metadata: Metadata = pageMeta({
  title: 'Connexion',
  description: 'Connectez-vous à votre espace LeOui.net.',
  path: '/login', noindex: true,
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
