// Notifications de location : notification in-app + e-mail, jamais bloquant. Server-only.
import { adminAuth, adminDb } from '@/lib/firebase-admin';
import { sendEmailServer } from '@/lib/email.server';
import { renderRentalDecisionEmail, renderRentalRequestEmail } from '@/lib/email-template';
import type { MarketRentalRequest } from './rental';
import type { RentalNotifier } from './rental-service';

const euros = (n: number) => `${n.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
const fr = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

async function contact(uid: string): Promise<{ email: string; name: string } | null> {
  const u = await adminAuth.getUser(uid).catch(() => null);
  return u?.email ? { email: u.email, name: u.displayName || u.email.split('@')[0] } : null;
}

const inApp = (recipient: string, title: string, message: string, link: string) =>
  adminDb.collection('notifications').add({ recipient_id: recipient, type: 'message', title, message, link, read: false, created_at: new Date() });

export const emailRentalNotifier: RentalNotifier = {
  async requested(r: MarketRentalRequest) {
    await inApp(r.owner_id, `Demande de location de ${r.renter_name}`, `${r.listing_snapshot.title} · ${r.days} jour(s)`, '/app/market/mes-locations');
    const owner = await contact(r.owner_id);
    if (!owner) return;
    await sendEmailServer({
      to: owner.email,
      subject: `Demande de location : ${r.listing_snapshot.title}`,
      html: renderRentalRequestEmail({
        ownerName: owner.name, renterName: r.renter_name, listing: r.listing_snapshot.title,
        start: fr(r.start_date), end: fr(r.end_date), days: r.days, price: euros(r.rental_price), deposit: euros(r.deposit), message: r.message,
      }),
    });
  },

  async decided(r: MarketRentalRequest) {
    const accepted = r.status === 'accepted';
    await inApp(r.renter_id, accepted ? 'Location acceptée' : 'Demande de location refusée', r.listing_snapshot.title, '/app/market/mes-locations');
    const renter = await contact(r.renter_id);
    if (!renter) return;
    await sendEmailServer({
      to: renter.email,
      subject: accepted ? `Location acceptée : ${r.listing_snapshot.title}` : `Votre demande de location : ${r.listing_snapshot.title}`,
      html: renderRentalDecisionEmail({ renterName: renter.name, listing: r.listing_snapshot.title, accepted, start: fr(r.start_date), end: fr(r.end_date), reason: r.decline_reason }),
    });
  },
};
