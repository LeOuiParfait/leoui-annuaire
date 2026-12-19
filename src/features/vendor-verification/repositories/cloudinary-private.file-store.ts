import { destroyPrivate } from '@/lib/cloudinary-private';
import type { PrivateFileStore } from './verification.repository.interface';

export class CloudinaryPrivateFileStore implements PrivateFileStore {
  async destroy(doc: { public_id: string; resource_type: string }) {
    await destroyPrivate(doc.public_id, doc.resource_type || 'image');
  }
}
