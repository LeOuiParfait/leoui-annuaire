import { adminDb } from '@/lib/firebase-admin';
import type { Article } from '@/lib/articles';
import type { ArticlesRepository } from './articles.repository.interface';

const COL = 'articles';

export class AdminArticlesRepository implements ArticlesRepository {
  async list() {
    const snap = await adminDb.collection(COL).limit(500).get();
    return snap.docs.map((d) => ({ ...(d.data() as Omit<Article, 'id'>), id: d.id }));
  }

  async get(id: string) {
    const snap = await adminDb.collection(COL).doc(id).get();
    return snap.exists ? ({ ...(snap.data() as Omit<Article, 'id'>), id: snap.id }) : null;
  }

  async create(data: Omit<Article, 'id'>) {
    return (await adminDb.collection(COL).add(data)).id;
  }

  async update(id: string, data: Partial<Omit<Article, 'id'>>) {
    await adminDb.collection(COL).doc(id).update({ ...data });
  }

  async remove(id: string) {
    await adminDb.collection(COL).doc(id).delete();
  }

  async clearFeatured(exceptId: string | null) {
    const snap = await adminDb.collection(COL).where('featured', '==', true).get();
    const batch = adminDb.batch();
    snap.docs.filter((d) => d.id !== exceptId).forEach((d) => batch.update(d.ref, { featured: false }));
    await batch.commit();
  }
}
