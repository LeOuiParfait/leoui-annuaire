export interface VendorErasureRepository {
  getVendor(id: string): Promise<{ id: string; uid: string; name: string; stripeSubscriptionId?: string; paypalSubscriptionId?: string } | null>;
  isAdminAccount(uid: string): Promise<boolean>;
  findIds(collection: string, field: string, values: string[]): Promise<string[]>;
  deleteDocs(collection: string, ids: string[]): Promise<void>;
  deleteAuthUser(uid: string): Promise<boolean>;
}

export interface SubscriptionCanceller {
  cancelStripe(subscriptionId: string): Promise<void>;
  cancelPaypal(subscriptionId: string): Promise<void>;
}
