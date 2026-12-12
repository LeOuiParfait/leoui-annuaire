import { auth } from '@/lib/firebase';
import type { SubscriberView } from '@/features/billing-admin/domain/billing-rules';
import type { VendorDetail } from '../domain/types';
import type { VendorProfile } from '../domain/vendor-profile';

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

export type VendorDetailResponse = VendorDetail & { subscription: SubscriberView | null };

export const vendorAdminApi = {
  get: (id: string) => call<VendorDetailResponse>(`/api/admin/vendors/${id}`),
  patch: (id: string, patch: Partial<VendorProfile>) =>
    call<{ updated: string[] }>(`/api/admin/vendors/${id}`, { method: 'PATCH', body: JSON.stringify(patch) }),
  remove: (id: string, confirm: string) =>
    call<{ deleted: Record<string, number> }>(`/api/admin/vendors/${id}`, { method: 'DELETE', body: JSON.stringify({ confirm }) }),
};
