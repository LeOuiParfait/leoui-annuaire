import { auth } from '@/lib/firebase';
import type { DocKind, VendorContact, VendorVerification, VerificationListItem } from '../domain/types';

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  const token = await auth.currentUser?.getIdToken();
  const res = await fetch(url, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(init?.headers || {}) },
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.ok === false) throw new Error(json.error || 'Une erreur est survenue.');
  return json as T;
}

export const verificationApi = {
  // Prestataire
  get: () => call<{ verification: VendorVerification; uploadsEnabled: boolean }>('/api/vendor/verification'),
  save: (body: { company?: Record<string, string>; registration_type?: string; rc_pro?: string }) =>
    call<{ verification: VendorVerification }>('/api/vendor/verification', { method: 'PUT', body: JSON.stringify(body) }),
  submit: () => call<{ verification: VendorVerification }>('/api/vendor/verification/submit', { method: 'POST' }),
  /** Envoi privé : signature serveur → Cloudinary (mode authenticated) → rattachement au dossier. */
  async uploadDocument(kind: DocKind, file: File) {
    const sig = await call<{ url: string; fields: Record<string, string | number> }>('/api/vendor/verification/upload');
    const fd = new FormData();
    Object.entries(sig.fields).forEach(([k, v]) => fd.append(k, String(v)));
    fd.append('file', file);
    const res = await fetch(sig.url, { method: 'POST', body: fd });
    const up = await res.json();
    if (!res.ok) throw new Error(up?.error?.message || 'Envoi du fichier impossible.');
    return call<{ verification: VendorVerification }>('/api/vendor/verification/upload', {
      method: 'POST',
      body: JSON.stringify({ kind, public_id: up.public_id, resource_type: up.resource_type, format: up.format, original_name: file.name }),
    });
  },
  // Admin
  adminList: (group: 'submitted' | 'changes_requested' | 'closed') => call<{ items: VerificationListItem[] }>(`/api/admin/verifications?group=${group}`),
  adminDetail: (id: string) => call<{ verification: VendorVerification; vendor: VendorContact }>(`/api/admin/verifications/${id}`),
  adminDocument: (id: string, kind: DocKind) => call<{ url: string; format: string; name: string }>(`/api/admin/verifications/${id}/document?kind=${kind}`),
  adminAct: (id: string, body: Record<string, unknown>) =>
    call<{ verification: VendorVerification }>(`/api/admin/verifications/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
};
