import { auth } from '@/lib/firebase';
import type { Article } from '@/lib/articles';

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  const token = await auth.currentUser?.getIdToken();
  const res = await fetch(url, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.ok === false) throw new Error(json.error || 'Une erreur est survenue.');
  return json as T;
}

export type ArticleDraft = Omit<Article, 'id' | 'created_at' | 'updated_at'>;

export const articlesAdminApi = {
  list: () => call<{ articles: Article[] }>('/api/admin/articles').then((r) => r.articles),
  get: (id: string) => call<{ article: Article }>(`/api/admin/articles/${id}`).then((r) => r.article),
  create: (a: ArticleDraft) => call<{ id: string }>('/api/admin/articles', { method: 'POST', body: JSON.stringify(a) }),
  update: (id: string, a: ArticleDraft) => call<{ id: string }>(`/api/admin/articles/${id}`, { method: 'PUT', body: JSON.stringify(a) }),
  setStatus: (id: string, status: 'published' | 'draft') => call(`/api/admin/articles/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  remove: (id: string) => call(`/api/admin/articles/${id}`, { method: 'DELETE' }),
};
