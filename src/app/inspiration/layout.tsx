import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';

export const metadata: Metadata = pageMeta({
  title: 'Inspiration mariage : idées, tendances et vrais mariages',
  description: 'Idées déco, tendances, conseils et reportages de vrais mariages pour imaginer et préparer le vôtre.',
  path: '/inspiration',
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
