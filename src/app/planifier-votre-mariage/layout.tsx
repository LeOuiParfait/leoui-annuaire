import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';

export const metadata: Metadata = pageMeta({
  title: 'Planifier votre mariage : accompagnement sur mesure',
  description: 'Organisez votre mariage sereinement avec LeOui.net : accompagnement personnalisé, sélection de prestataires, planning et suivi du budget.',
  path: '/planifier-votre-mariage',
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
