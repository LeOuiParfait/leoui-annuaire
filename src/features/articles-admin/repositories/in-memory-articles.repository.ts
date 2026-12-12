import type { Article } from '@/lib/articles';
import type { ArticlesRepository } from './articles.repository.interface';

export class InMemoryArticlesRepository implements ArticlesRepository {
  items = new Map<string, Article>();
  private n = 0;
  async list() { return [...this.items.values()]; }
  async get(id: string) { return this.items.get(id) ?? null; }
  async create(data: Omit<Article, 'id'>) { const id = `a${++this.n}`; this.items.set(id, { ...data, id }); return id; }
  async update(id: string, data: Partial<Omit<Article, 'id'>>) { const a = this.items.get(id); if (a) Object.assign(a, data); }
  async remove(id: string) { this.items.delete(id); }
  async clearFeatured(exceptId: string | null) { this.items.forEach((a, id) => { if (id !== exceptId) a.featured = false; }); }
}
