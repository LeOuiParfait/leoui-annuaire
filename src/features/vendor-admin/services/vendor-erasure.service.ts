import { ERASURE_TARGETS, VendorErasureError, erasureKeys, isConfirmationValid, type ErasureReport } from '../domain/erasure';
import type { SubscriptionCanceller, VendorErasureRepository } from '../repositories/vendor-erasure.repository.interface';

export class VendorErasureService {
  constructor(private readonly deps: { repo: VendorErasureRepository; canceller: SubscriptionCanceller }) {}

  async erase(id: string, confirmation: unknown): Promise<ErasureReport> {
    const { repo, canceller } = this.deps;
    const vendor = await repo.getVendor(id);
    if (!vendor) throw new VendorErasureError('Prestataire introuvable');
    if (!isConfirmationValid(vendor.name, confirmation)) throw new VendorErasureError('Le nom saisi ne correspond pas au prestataire.');
    if (await repo.isAdminAccount(vendor.uid)) throw new VendorErasureError('Ce compte est un administrateur : suppression refusée.');

    const keys = erasureKeys(vendor);
    const cancelled: string[] = [];
    if (vendor.stripeSubscriptionId) { await canceller.cancelStripe(vendor.stripeSubscriptionId); cancelled.push(`stripe:${vendor.stripeSubscriptionId}`); }
    if (vendor.paypalSubscriptionId) { await canceller.cancelPaypal(vendor.paypalSubscriptionId); cancelled.push(`paypal:${vendor.paypalSubscriptionId}`); }

    const deleted: Record<string, number> = {};
    const purge = async (collection: string, ids: string[]) => {
      if (!ids.length) return;
      await repo.deleteDocs(collection, ids);
      deleted[collection] = (deleted[collection] ?? 0) + ids.length;
    };

    const conversations = await repo.findIds('conversations', 'vendor_id', keys);
    if (conversations.length) await purge('messages', await repo.findIds('messages', 'conversation_id', conversations));
    await purge('conversations', conversations);

    for (const t of ERASURE_TARGETS) await purge(t.collection, await repo.findIds(t.collection, t.field, keys));

    const authDeleted = await repo.deleteAuthUser(vendor.uid);
    await purge('profiles', [vendor.uid]);
    await purge('users', [vendor.uid]);
    await purge('vendors', [vendor.id]);
    return { deleted, authDeleted, subscriptionsCancelled: cancelled };
  }
}
