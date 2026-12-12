import type { Article } from '@/lib/articles';

export interface ArticlesRepository {
  list(): Promise<Article[]>;
  get(id: string): Promise<Article | null>;
  create(data: Omit<Article, 'id'>): Promise<string>;
  update(id: string, data: Partial<Omit<Article, 'id'>>): Promise<void>;
  remove(id: string): Promise<void>;
  clearFeatured(exceptId: string | null): Promise<void>;
}
