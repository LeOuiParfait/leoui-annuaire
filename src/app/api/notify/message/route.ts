import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase-admin';
import { errorResponse, requireAuth } from '@/lib/api-auth';
import { ForbiddenError, NotFoundError, TooManyRequestsError, ValidationError } from '@/lib/market/errors';
import { consumeRateLimit } from '@/lib/rate-limit';
import { sendEmailServer, getAdminEmail } from '@/lib/email.server';
import { renderClientMessageEmail, renderContactEmail } from '@/lib/email-template';

export const dynamic = 'force-dynamic';

const HOURLY_LIMIT = { limit: 60, windowMs: 60 * 60 * 1000 };

async function emailOfUid(uid: string): Promise<string> {
  try {
    const u = await adminAuth.getUser(uid);
    if (u.email) return u.email;
  } catch {}
  for (const col of ['users', 'vendors', 'clients']) {
    const d = await adminDb.collection(col).doc(uid).get();
    const e = (d.data() as any)?.email;
    if (e) return e;
  }
  return '';
}

/** Retrouve l'uid Auth d'un document `vendors` / `clients` à partir de son id. */
async function uidOfDoc(collection: 'vendors' | 'clients', id: string): Promise<string> {
  const d = await adminDb.collection(collection).doc(id).get();
  return (d.data() as any)?.uid || id;
}

// POST /api/notify/message { conversationId, message }
// Envoie l'e-mail de notification au destinataire d'un message de messagerie.
// L'adresse est résolue côté serveur : le client n'a jamais à fournir (ni connaître) l'e-mail.
export async function POST(req: NextRequest) {
  try {
    const decoded = await requireAuth(req);
    const { conversationId, message } = (await req.json()) as { conversationId?: unknown; message?: unknown };
    if (typeof conversationId !== 'string' || !conversationId) throw new ValidationError('conversationId requis');
    const content = typeof message === 'string' ? message.trim().slice(0, 2000) : '';

    if (!(await consumeRateLimit(adminDb, `notify_msg_${decoded.uid}`, Date.now(), HOURLY_LIMIT))) {
      throw new TooManyRequestsError('Trop de notifications envoyées. Réessayez plus tard.');
    }

    const snap = await adminDb.collection('conversations').doc(conversationId).get();
    if (!snap.exists) throw new NotFoundError('Conversation introuvable');
    const conv = snap.data() as any;

    const [clientUid, vendorUid] = await Promise.all([
      conv.client_id ? uidOfDoc('clients', conv.client_id) : Promise.resolve(''),
      conv.vendor_id ? uidOfDoc('vendors', conv.vendor_id) : Promise.resolve(''),
    ]);
    const plannerUid = conv.planner_id || '';
    const isPlannerConv = !!plannerUid || conv.type === 'planner';
    const isAdmin = decoded.role === 'admin';
    const fromClient = decoded.uid === clientUid || decoded.uid === conv.client_id;
    const fromVendor = decoded.uid === vendorUid || decoded.uid === conv.vendor_id || decoded.uid === plannerUid;
    if (!fromClient && !fromVendor && !isAdmin) throw new ForbiddenError('Accès refusé à cette conversation');

    const toPlanner = fromClient && !fromVendor && isPlannerConv;
    const toVendor = fromClient && !fromVendor && !toPlanner;
    const recipientUid = toVendor ? vendorUid : toPlanner ? plannerUid : clientUid;
    const to = toPlanner
      ? (plannerUid ? await emailOfUid(plannerUid) : '') || getAdminEmail()
      : recipientUid
        ? await emailOfUid(recipientUid)
        : '';
    if (!to) return NextResponse.json({ ok: false, error: 'Destinataire sans adresse e-mail' }, { status: 422 });

    const senderName =
      (decoded.name as string) ||
      (fromClient && !fromVendor ? conv.client_name : conv.vendor_name || conv.planner_name) ||
      'Un utilisateur LeOui.net';
    const subject = `Nouveau message de ${senderName}`;
    const html = toPlanner
      ? renderContactEmail({ vendorName: 'Équipe LeOui.net', clientName: conv.client_name || senderName, message: content || 'Pièce jointe', replyEmail: decoded.email || undefined, clientEmail: conv.client_email || undefined, clientPhone: conv.client_phone || undefined })
      : toVendor
      ? renderContactEmail({ vendorName: conv.vendor_name || 'Prestataire', clientName: conv.client_name || senderName, message: content || 'Pièce jointe', replyEmail: decoded.email || undefined, clientEmail: conv.client_email || undefined, clientPhone: conv.client_phone || undefined })
      : renderClientMessageEmail({ clientName: conv.client_name || '', senderName: fromVendor ? conv.vendor_name || senderName : senderName, message: content || 'Pièce jointe' });

    const ok = await sendEmailServer({ to, subject, html });
    return NextResponse.json({ ok }, { status: ok ? 200 : 503 });
  } catch (e) {
    return errorResponse(e);
  }
}
