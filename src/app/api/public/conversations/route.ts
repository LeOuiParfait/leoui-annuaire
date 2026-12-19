import { NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase-admin';
import { consumeRateLimit } from '@/lib/rate-limit';
import { sendEmailServer } from '@/lib/email.server';
import { renderContactEmail } from '@/lib/email-template';

const HOURLY_LIMIT = { limit: 10, windowMs: 60 * 60 * 1000 };
const EMAIL_RE = /^\S+@\S+\.\S+$/;

async function vendorContact(vendorId: string): Promise<{ email: string; name: string; uid: string }> {
  const snap = await adminDb.collection('vendors').doc(vendorId).get();
  const v = (snap.data() as any) || {};
  const uid = v.uid || vendorId;
  let email = v.email || '';
  if (!email) {
    try {
      email = (await adminAuth.getUser(uid)).email || '';
    } catch {}
  }
  return { email, name: v.name || 'Prestataire', uid };
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const vendor_id = String(body?.vendor_id || '');
    const client_name = String(body?.client_name || '').trim().slice(0, 120);
    const client_email = String(body?.client_email || '').trim().slice(0, 200);
    const client_phone = String(body?.client_phone || '').trim().slice(0, 40);
    const message = String(body?.message || '').trim().slice(0, 2000);

    if (!vendor_id || !client_name || !client_email || !client_phone || !message) {
      return NextResponse.json({ ok: false, error: 'Tous les champs sont obligatoires (nom, e-mail, téléphone, message).' }, { status: 400 });
    }
    if (!EMAIL_RE.test(client_email) || client_phone.replace(/\D/g, '').length < 9) {
      return NextResponse.json({ ok: false, error: 'E-mail ou numéro de téléphone invalide.' }, { status: 400 });
    }

    const ip = (req.headers.get('x-forwarded-for') || 'unknown').split(',')[0].trim();
    if (!(await consumeRateLimit(adminDb, `public_conv_${ip}`, Date.now(), HOURLY_LIMIT))) {
      return NextResponse.json({ ok: false, error: 'Trop de messages envoyés. Réessayez plus tard.' }, { status: 429 });
    }

    const vendor = await vendorContact(vendor_id);
    const now = new Date().toISOString();
    const ref = await adminDb.collection('conversations').add({
      vendor_id,
      vendor_name: vendor.name,
      client_name,
      client_email,
      client_phone,
      message,
      created_at: now,
      status: 'new',
      type: 'vendor',
      last_message: message,
      last_message_at: now,
      unread_count_vendor: 1,
      unread_count_client: 0,
    });

    await adminDb.collection('messages').add({
      conversation_id: ref.id,
      sender_id: `guest_${ref.id}`,
      sender_role: 'client',
      sender_name: client_name,
      content: message,
      created_at: now,
    });

    await adminDb.collection('notifications').add({
      recipient_id: vendor.uid,
      type: 'message',
      title: `Nouveau message de ${client_name}`,
      message: message.slice(0, 100),
      link: '/espace-prestataire/messages',
      read: false,
      created_at: new Date(),
    }).catch(() => {});

    if (vendor.email) {
      await sendEmailServer({
        to: vendor.email,
        subject: `Nouvelle demande de ${client_name}`,
        html: renderContactEmail({ vendorName: vendor.name, clientName: client_name, message, clientEmail: client_email, clientPhone: client_phone }),
      }).catch(() => {});
    }

    return NextResponse.json({ ok: true, id: ref.id });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e?.message || String(e) }, { status: 500 });
  }
}
