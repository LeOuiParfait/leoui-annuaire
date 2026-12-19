import { NextRequest } from 'next/server';
import { requireAdmin } from '@/features/billing-admin/server';
import { respond } from '@/features/vendor-verification/api';
import { getVendorVerificationService } from '@/features/vendor-verification/server';
import { VerificationError } from '@/features/vendor-verification/domain/types';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  return respond(async () => {
    await requireAdmin(req);
    return { ...(await getVendorVerificationService().detail(params.id)) };
  });
}

/** PATCH { action: 'mark', key, status, note? } | 'request_changes' {message?} | 'validate' | 'reject' {reason} */
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  return respond(async () => {
    await requireAdmin(req);
    const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const svc = getVendorVerificationService();
    switch (b.action) {
      case 'mark': return { verification: await svc.mark(params.id, b.key, b.status, b.note) };
      case 'request_changes': return { verification: await svc.requestChanges(params.id, b.message) };
      case 'validate': return { verification: await svc.validate(params.id) };
      case 'reject': return { verification: await svc.reject(params.id, b.reason) };
      default: throw new VerificationError('Action inconnue.');
    }
  });
}
