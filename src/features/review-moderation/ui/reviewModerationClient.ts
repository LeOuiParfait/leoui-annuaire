import { auth } from '@/lib/firebase';
import type { ModerationReview, ReviewStatus } from '../domain/types';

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

export const reviewModerationApi = {
  list: (status: ReviewStatus) => call<{ reviews: ModerationReview[] }>(`/api/admin/reviews?status=${status}`),
  approve: (id: string) => call<{ review: ModerationReview }>(`/api/admin/reviews/${id}`, { method: 'PATCH', body: JSON.stringify({ action: 'approve' }) }),
  reject: (id: string, reason: string) =>
    call<{ review: ModerationReview }>(`/api/admin/reviews/${id}`, { method: 'PATCH', body: JSON.stringify({ action: 'reject', reason }) }),
};
