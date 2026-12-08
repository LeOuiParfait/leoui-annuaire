import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';

export const metadata: Metadata = pageMeta({
  title: 'À propos',
  description: "LeOui.net est née d'une conviction simple : chaque couple mérite les meilleurs prestataires pour le plus beau jour de sa vie. Découvrez notre équipe et notre engagement.",
  path: '/about',
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
