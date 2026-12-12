import type { Metadata } from 'next';
import { cache } from 'react';
import { adminDb } from '@/lib/firebase-admin';
import { plainText } from '@/features/articles-admin/domain/article-content';
import { SITE_NAME, SITE_URL, absoluteUrl, jsonLd, pageMeta, truncate } from '@/lib/seo';

const loadArticle = cache(async (id: string): Promise<any | null> => {
  try {
    const snap = await adminDb.collection('articles').doc(id).get();
    if (!snap.exists) return null;
    const a = snap.data() || {};
    return a.status === 'published' ? { ...a, id: snap.id } : null;
  } catch {
    return null;
  }
});

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const a = await loadArticle(params.id);
  if (!a) return { title: 'Article introuvable', robots: { index: false, follow: false } };
  return {
    ...pageMeta({
      title: a.title,
      description: truncate(`${a.excerpt || ''} ${plainText(a.content || '', a.contentFormat)}`, 160),
      path: `/inspiration/${params.id}`,
      type: 'article',
      keywords: Array.isArray(a.tags) ? a.tags : undefined,
    }),
  };
}

export default async function ArticleLayout({ children, params }: { children: React.ReactNode; params: { id: string } }) {
  const a = await loadArticle(params.id);
  const ld = a && {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: a.title,
    description: truncate(a.excerpt || '', 200),
    image: a.imageUrl ? [a.imageUrl] : undefined,
    datePublished: a.published_at || a.created_at,
    dateModified: a.updated_at || a.published_at,
    author: { '@type': 'Person', name: a.author || SITE_NAME },
    publisher: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL, logo: { '@type': 'ImageObject', url: absoluteUrl('/symbole.png') } },
    mainEntityOfPage: absoluteUrl(`/inspiration/${params.id}`),
    inLanguage: 'fr-FR',
  };
  return (
    <>
      {ld && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />}
      {a && (
        <div className="sr-only">
          <h1>{a.title}</h1>
          {a.excerpt && <p>{a.excerpt}</p>}
        </div>
      )}
      {children}
    </>
  );
}
