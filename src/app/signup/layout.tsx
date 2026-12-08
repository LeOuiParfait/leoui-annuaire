import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';

export const metadata: Metadata = pageMeta({
  title: 'Créer un compte',
  description: 'Créez votre compte gratuit LeOui.net pour organiser votre mariage.',
  path: '/signup', noindex: true,
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
