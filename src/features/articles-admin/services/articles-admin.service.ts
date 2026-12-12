import type { Article } from '@/lib/articles';
import { NotFoundError } from '@/lib/market/errors';
import { legacyToHtml, isHtmlContent } from '../domain/article-content';
import { normalizeArticleInput } from '../domain/article-input';
import type { ArticlesRepository } from '../repositories/articles.repository.interface';

export class ArticlesAdminService {
  constructor(private readonly deps: { repo: ArticlesRepository; now?: () => string }) {}

  private now() {
    return (this.deps.now ?? (() => new Date().toISOString()))();
  }

  async list(): Promise<Article[]> {
    return (await this.deps.repo.list()).sort((a, b) => (b.published_at || '').localeCompare(a.published_at || ''));
  }

  /** Renvoie l'article avec un contenu toujours en HTML (conversion des anciens articles texte). */
  async get(id: string): Promise<Article> {
    const a = await this.deps.repo.get(id);
    if (!a) throw new NotFoundError('Article introuvable');
    if (isHtmlContent(a.content, a.contentFormat)) return a;
    return { ...a, content: legacyToHtml(a.content, a.quote, a.quoteAuthor), contentFormat: 'html', quote: '', quoteAuthor: '' };
  }

  async create(body: unknown) {
    const now = this.now();
    const input = normalizeArticleInput(body, now);
    const id = await this.deps.repo.create({ ...input, created_at: now, updated_at: now });
    if (input.featured) await this.deps.repo.clearFeatured(id);
    return { id };
  }

  async update(id: string, body: unknown) {
    const existing = await this.deps.repo.get(id);
    if (!existing) throw new NotFoundError('Article introuvable');
    const now = this.now();
    const input = normalizeArticleInput({ ...(body as object), published_at: (body as any)?.published_at ?? existing.published_at }, now);
    await this.deps.repo.update(id, { ...input, updated_at: now });
    if (input.featured) await this.deps.repo.clearFeatured(id);
    return { id };
  }

  async setStatus(id: string, status: 'published' | 'draft') {
    if (!(await this.deps.repo.get(id))) throw new NotFoundError('Article introuvable');
    await this.deps.repo.update(id, { status, ...(status === 'draft' ? { featured: false } : {}), updated_at: this.now() });
  }

  async remove(id: string) {
    if (!(await this.deps.repo.get(id))) throw new NotFoundError('Article introuvable');
    await this.deps.repo.remove(id);
  }
}
