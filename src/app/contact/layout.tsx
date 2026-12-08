import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';

export const metadata: Metadata = pageMeta({
  title: 'Contactez notre équipe',
  description: "Une question, une suggestion ou un partenariat ? Contactez l'équipe LeOui.net, nous vous répondons sous 24 h.",
  path: '/contact',
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
