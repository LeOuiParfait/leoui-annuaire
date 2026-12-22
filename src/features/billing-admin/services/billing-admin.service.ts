import { entitlementsFromTier, perkLabels, sanitizeCustomPerks, sanitizeEntitlements } from '@/lib/subscription-access';
import {
  TRIAL_REMINDER_DAYS, addDays, assertDays, assertGiftMonths, computeTotals, hasLiveProviderSubscription, isPaidTier,
  planName, planPrice, quoteExtension, toSubscriberView,
  type ExtensionQuote, type PaidTier, type SubscriberView, type SubscriptionTotals, type VendorBillingRecord,
} from '../domain/billing-rules';
import type { BillingEventType } from '../domain/types';
import type { BillingMailer, BillingRepository, PaymentGateway } from '../repositories/billing.repository.interface';

export class BillingRuleError extends Error {}

interface Deps {
  repo: BillingRepository;
  gateway: PaymentGateway;
  mailer: BillingMailer;
  now?: () => string;
}

export class BillingAdminService {
  private readonly repo: BillingRepository;
  private readonly gateway: PaymentGateway;
  private readonly mailer: BillingMailer;
  private readonly now: () => string;

  constructor(deps: Deps) {
    this.repo = deps.repo;
    this.gateway = deps.gateway;
    this.mailer = deps.mailer;
    this.now = deps.now ?? (() => new Date().toISOString());
  }

  async listSubscribers(): Promise<{ subscribers: SubscriberView[]; totals: SubscriptionTotals }> {
    const now = this.now();
    const subscribers = (await this.repo.listSubscribers())
      .map((v) => toSubscriberView(v, now))
      .sort((a, b) => (a.daysLeft ?? 9999) - (b.daysLeft ?? 9999));
    return { subscribers, totals: computeTotals(subscribers) };
  }

  async getSubscriber(vendorId: string): Promise<SubscriberView | null> {
    const v = await this.repo.getVendor(vendorId);
    return v ? toSubscriberView(v, this.now()) : null;
  }

  async searchVendors(query: string) {
    const now = this.now();
    return (await this.repo.searchVendors(query, 20)).map((v) => toSubscriberView(v, now));
  }

  listEvents(vendorId: string) {
    return this.repo.listEvents(vendorId, 30);
  }

  async grantTrial(actorId: string, vendorId: string, tier: unknown, daysInput: unknown, opts?: { entitlements?: unknown; customPerks?: unknown }) {
    if (!isPaidTier(tier)) throw new BillingRuleError('Offre invalide');
    const days = this.guardDays(daysInput);
    const vendor = await this.requireVendor(vendorId);
    const now = this.now();
    if (hasLiveProviderSubscription(vendor, now)) {
      throw new BillingRuleError('Ce prestataire a déjà un abonnement payant actif. Utilisez la prolongation.');
    }
    const endsAt = addDays(now, days);
    const entitlements = sanitizeEntitlements(opts?.entitlements, tier);
    const customPerks = sanitizeCustomPerks(opts?.customPerks);
    await this.repo.updateVendorSubscription(vendorId, {
      subscriptionTier: tier,
      subscriptionStatus: 'active',
      subscriptionProvider: 'admin_trial',
      subscriptionCurrentPeriodStart: now,
      subscriptionCurrentPeriodEnd: endsAt,
      subscriptionTrialEnd: endsAt,
      subscriptionEntitlements: entitlements,
      subscriptionCustomPerks: customPerks,
      subscriptionTrialReminderSent: false,
      updatedAt: now,
    });
    await this.log(vendorId, 'trial_granted', actorId, { tier, days, previous_end: null, new_end: endsAt });
    await this.mailer.trialGranted(contactOf(vendor), { planName: planName(tier), days, endsAt, perks: [...perkLabels(entitlements), ...customPerks] }).catch(() => {});
    return { endsAt };
  }

  /** Offre une formule payante sans paiement : durée en mois ou illimitée (months = null). */
  async grantGift(actorId: string, vendorId: string, tier: unknown, monthsInput: unknown, opts?: { entitlements?: unknown; customPerks?: unknown }) {
    if (!isPaidTier(tier)) throw new BillingRuleError('Offre invalide');
    const months = this.guardMonths(monthsInput);
    const vendor = await this.requireVendor(vendorId);
    const now = this.now();
    if (hasLiveProviderSubscription(vendor, now)) {
      throw new BillingRuleError('Ce prestataire paie déjà un abonnement actif. Annulez-le côté Stripe/PayPal avant d’offrir une formule.');
    }
    const endsAt = months ? addDays(now, months * 30) : null;
    const entitlements = sanitizeEntitlements(opts?.entitlements, tier);
    const customPerks = sanitizeCustomPerks(opts?.customPerks);
    await this.repo.updateVendorSubscription(vendorId, {
      subscriptionTier: tier,
      subscriptionStatus: 'active',
      subscriptionProvider: 'admin_gift',
      subscriptionCurrentPeriodStart: now,
      subscriptionCurrentPeriodEnd: endsAt,
      subscriptionTrialEnd: null,
      subscriptionEntitlements: entitlements,
      subscriptionCustomPerks: customPerks,
      subscriptionTrialReminderSent: false,
      updatedAt: now,
    });
    await this.log(vendorId, 'gift_granted', actorId, { tier, days: months ? months * 30 : undefined, previous_end: null, new_end: endsAt });
    await this.mailer.giftGranted(contactOf(vendor), { planName: planName(tier), endsAt, perks: [...perkLabels(entitlements), ...customPerks] }).catch(() => {});
    return { endsAt };
  }

  /** Retire un accès offert (essai ou formule offerte) : retour immédiat en gratuit. */
  async revokeGrant(actorId: string, vendorId: string) {
    const vendor = await this.requireVendor(vendorId);
    if (vendor.provider !== 'admin_trial' && vendor.provider !== 'admin_gift') {
      throw new BillingRuleError('Ce prestataire n’a pas d’accès offert à retirer.');
    }
    const now = this.now();
    const wasGift = vendor.provider === 'admin_gift';
    await this.repo.updateVendorSubscription(vendorId, {
      subscriptionTier: 'free',
      subscriptionStatus: 'canceled',
      subscriptionProvider: null,
      subscriptionCurrentPeriodEnd: null,
      subscriptionTrialEnd: null,
      subscriptionEntitlements: entitlementsFromTier('free'),
      subscriptionCustomPerks: [],
      updatedAt: now,
    });
    await this.log(vendorId, 'gift_revoked', actorId, { tier: isPaidTier(vendor.tier) ? vendor.tier : null, previous_end: vendor.periodEnd, note: wasGift ? 'Formule offerte retirée' : 'Essai offert retiré' });
    const mail = wasGift ? this.mailer.giftExpired : this.mailer.trialExpired;
    await mail.call(this.mailer, contactOf(vendor), { planName: planName(vendor.tier) }).catch(() => {});
    return { revoked: true };
  }

  /** Devis d'une prolongation, sans rien modifier (aperçu côté admin). */
  async quote(vendorId: string, daysInput: unknown, billExtraDays: boolean): Promise<ExtensionQuote> {
    const vendor = await this.requireVendor(vendorId);
    this.assertExtendable(vendor);
    return quoteExtension({
      monthlyPrice: planPrice(vendor.tier),
      currentEnd: await this.currentEnd(vendor),
      days: this.guardDays(daysInput),
      billExtraDays: vendor.provider === 'admin_trial' || vendor.provider === 'admin_gift' ? false : billExtraDays,
      now: this.now(),
    });
  }

  async extend(actorId: string, vendorId: string, daysInput: unknown, billExtraDays: boolean) {
    const vendor = await this.requireVendor(vendorId);
    this.assertExtendable(vendor);
    const tier = vendor.tier as PaidTier;
    const now = this.now();
    const isTrial = vendor.provider === 'admin_trial' || vendor.provider === 'admin_gift';
    const quote = quoteExtension({
      monthlyPrice: planPrice(tier),
      currentEnd: await this.currentEnd(vendor),
      days: this.guardDays(daysInput),
      billExtraDays: isTrial ? false : billExtraDays,
      now,
    });

    let chargeApplied = false;
    let note: string | null = null;
    if (vendor.provider === 'stripe') {
      if (!vendor.stripeSubscriptionId) throw new BillingRuleError('Aucun abonnement Stripe lié à ce prestataire');
      const r = await this.gateway.shiftNextBilling({
        subscriptionId: vendor.stripeSubscriptionId,
        customerId: vendor.stripeCustomerId,
        newEndIso: quote.newEnd,
        extraChargeEur: quote.extraCharge,
        description: `Prolongation de ${quote.days} jour(s) de votre abonnement ${planName(tier)}`,
      });
      chargeApplied = r.chargeApplied;
      if (quote.extraCharge > 0 && !r.chargeApplied) note = 'Échéance décalée mais supplément non ajouté sur Stripe : à facturer manuellement.';
    } else if (vendor.provider === 'paypal') {
      note = 'PayPal ne permet pas de décaler le prélèvement : accès prolongé sur le site uniquement, le prélèvement PayPal suit son calendrier.';
    }

    await this.repo.updateVendorSubscription(vendorId, {
      subscriptionStatus: 'active',
      subscriptionCurrentPeriodEnd: quote.newEnd,
      ...(isTrial ? { subscriptionTrialEnd: quote.newEnd, subscriptionTrialReminderSent: false } : {}),
      ...(vendor.provider === 'paypal' ? { subscriptionGraceUntil: quote.newEnd } : {}),
      updatedAt: now,
    });
    await this.log(vendorId, 'period_extended', actorId, {
      tier, days: quote.days, previous_end: quote.previousEnd, new_end: quote.newEnd,
      extra_charge: chargeApplied ? quote.extraCharge : 0, note,
    });
    await this.mailer.periodExtended(contactOf(vendor), {
      planName: planName(tier), days: quote.days, newEnd: quote.newEnd,
      extraCharge: chargeApplied ? quote.extraCharge : 0, nextInvoice: chargeApplied ? quote.nextInvoice : planPrice(tier),
    }).catch(() => {});
    return { quote, chargeApplied, note };
  }

  /** Tâche planifiée : rappels J-3 puis retour en gratuit des accès offerts échus (essais et formules offertes). */
  async processGrants(): Promise<{ reminded: number; expired: number }> {
    const now = this.now();
    const grants = await this.repo.listGrantsEndingBefore(addDays(now, TRIAL_REMINDER_DAYS));
    let reminded = 0;
    let expired = 0;
    for (const v of grants) {
      if (!v.periodEnd) continue;
      const isGift = v.provider === 'admin_gift';
      const tier = isPaidTier(v.tier) ? v.tier : null;
      if (new Date(v.periodEnd) <= new Date(now)) {
        await this.repo.updateVendorSubscription(v.id, {
          subscriptionTier: 'free',
          subscriptionStatus: 'canceled',
          subscriptionProvider: null,
          subscriptionCurrentPeriodEnd: null,
          subscriptionTrialEnd: null,
          subscriptionEntitlements: entitlementsFromTier('free'),
          subscriptionCustomPerks: [],
          updatedAt: now,
        });
        await this.log(v.id, isGift ? 'gift_expired' : 'trial_expired', null, { tier, previous_end: v.periodEnd });
        await (isGift ? this.mailer.giftExpired : this.mailer.trialExpired)
          .call(this.mailer, contactOf(v), { planName: planName(v.tier) }).catch(() => {});
        expired++;
      } else if (!v.trialReminderSent) {
        await this.repo.updateVendorSubscription(v.id, { subscriptionTrialReminderSent: true, updatedAt: now });
        await this.log(v.id, isGift ? 'gift_ending_reminder' : 'trial_ending_reminder', null, { tier, new_end: v.periodEnd });
        await (isGift ? this.mailer.giftEndingSoon : this.mailer.trialEndingSoon)
          .call(this.mailer, contactOf(v), { planName: planName(v.tier), endsAt: v.periodEnd }).catch(() => {});
        reminded++;
      }
    }
    return { reminded, expired };
  }

  private guardDays(d: unknown): number {
    try { return assertDays(d); } catch (e) { throw new BillingRuleError((e as Error).message); }
  }

  private guardMonths(m: unknown): number | null {
    try { return assertGiftMonths(m); } catch (e) { throw new BillingRuleError((e as Error).message); }
  }

  private assertExtendable(v: VendorBillingRecord) {
    if (v.provider === 'stripe' && v.status === 'past_due') {
      throw new BillingRuleError('Paiement Stripe en échec : prolongez avant l’échéance ou régularisez la facture dans Stripe.');
    }
    if (!isPaidTier(v.tier)) throw new BillingRuleError('Ce prestataire n’a pas d’abonnement à prolonger');
  }

  private async currentEnd(v: VendorBillingRecord): Promise<string | null> {
    if (v.provider === 'stripe' && v.stripeSubscriptionId) {
      return (await this.gateway.getPeriodEnd(v.stripeSubscriptionId)) ?? v.periodEnd;
    }
    return v.periodEnd;
  }

  private async requireVendor(id: string) {
    const v = await this.repo.getVendor(id);
    if (!v) throw new BillingRuleError('Prestataire introuvable');
    return v;
  }

  private log(
    vendorId: string, type: BillingEventType, actorId: string | null,
    d: { tier?: PaidTier | null; days?: number; previous_end?: string | null; new_end?: string | null; extra_charge?: number; note?: string | null },
  ) {
    return this.repo.addEvent({
      vendor_id: vendorId, type, actor_id: actorId,
      tier: d.tier ?? null, days: d.days ?? null,
      previous_end: d.previous_end ?? null, new_end: d.new_end ?? null,
      extra_charge: d.extra_charge ?? 0, note: d.note ?? null,
      created_at: this.now(),
    });
  }
}

const contactOf = (v: { email: string; name: string }) => ({ email: v.email, name: v.name || 'Prestataire' });
