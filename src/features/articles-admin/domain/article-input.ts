import { ValidationError } from '@/lib/market/errors';
import type { Article } from '@/lib/articles';
import { readTimeFromContent, sanitizeArticleHtml } from './article-content';

export const ARTICLE_CATEGORIES = ['Real Wedding', 'Tendances', 'Conseils', 'Décoration', 'Mode'] as const;

export type ArticleInput = Omit<Article, 'id' | 'created_at' | 'updated_at'>;

const text = (v: unknown, key: string, max: number, required = false): string => {
  if (v === undefined || v === null) v = '';
  if (typeof v !== 'string') throw new ValidationError(`Champ « ${key} » invalide`);
  const s = v.trim();
  if (required && !s) throw new ValidationError(`Le champ « ${key} » est obligatoire`);
  if (s.length > max) throw new ValidationError(`Champ « ${key} » trop long (${max} caractères maximum)`);
  return s;
};

const url = (v: unknown, key: string): string => {
  const s = text(v, key, 1000);
  if (s && !/^https:\/\//i.test(s)) throw new ValidationError(`Champ « ${key} » : adresse https attendue`);
  return s;
};

const strings = (v: unknown, key: string, max: number, map: (s: string) => string = (s) => s): string[] => {
  if (v === undefined || v === null) return [];
  if (!Array.isArray(v) || v.length > 60) throw new ValidationError(`Champ « ${key} » invalide`);
  return v.map((x) => map(text(x, key, max))).filter(Boolean);
};

/** Valide et nettoie un article envoyé par l'admin. Le HTML est assaini côté serveur. */
export function normalizeArticleInput(body: unknown, now: string): ArticleInput {
  if (!body || typeof body !== 'object') throw new ValidationError('Données invalides');
  const b = body as Record<string, unknown>;

  const category = text(b.category, 'catégorie', 60, true);
  if (!(ARTICLE_CATEGORIES as readonly string[]).includes(category)) throw new ValidationError('Catégorie inconnue');
  const status = b.status === 'published' ? 'published' : 'draft';

  const rawContent = text(b.content, 'contenu', 200_000);
  const html = sanitizeArticleHtml(rawContent);
  if (!html.replace(/<[^>]*>/g, '').trim() && !/<(img|iframe)/i.test(html)) throw new ValidationError('Le contenu est obligatoire');

  const credits = Array.isArray(b.vendorsCredit) ? b.vendorsCredit.slice(0, 30) : [];

  return {
    title: text(b.title, 'titre', 200, true),
    excerpt: text(b.excerpt, 'extrait', 500, true),
    content: html,
    contentFormat: 'html',
    imageUrl: url(b.imageUrl, 'image principale'),
    category,
    readTime: readTimeFromContent(html, 'html'),
    date: text(b.date, 'date affichée', 60),
    published_at: typeof b.published_at === 'string' && !isNaN(Date.parse(b.published_at)) ? b.published_at : now,
    author: text(b.author, 'auteur', 120, true),
    authorRole: text(b.authorRole, 'rôle de l’auteur', 120),
    authorPhoto: url(b.authorPhoto, 'photo de l’auteur'),
    featured: Boolean(b.featured) && status === 'published',
    tags: strings(b.tags, 'tags', 40),
    gallery: strings(b.gallery, 'galerie', 1000, (s) => { if (!/^https:\/\//i.test(s)) throw new ValidationError('Galerie : adresses https attendues'); return s; }),
    quote: '',
    quoteAuthor: '',
    vendorsCredit: credits
      .map((c: any) => ({ role: text(c?.role, 'rôle prestataire', 80), name: text(c?.name, 'nom prestataire', 120) }))
      .filter((c) => c.name),
    status,
  };
}
