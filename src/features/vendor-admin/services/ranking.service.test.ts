import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { RankingService } from './ranking.service';
import type { RankableVendor } from '../domain/ranking';
import type { RankingRepository } from '../repositories/ranking.repository.interface';

const v = (id: string): RankableVendor => ({ id, name: id, category: 'Photo mariage', location: 'Paris', tier: 'free', rating: 0, score: 0, scoreAdjustment: 0, status: 'active', imageUrl: '', adminRanks: {} });

const make = () => {
  const vendors = ['a', 'b', 'c'].map(v);
  const repo: RankingRepository = {
    listVendors: async () => vendors,
    setRanks: async (key, ids) => ids.forEach((id, i) => { vendors.find((x) => x.id === id)!.adminRanks[key] = i + 1; }),
    clearRanks: async (key) => vendors.forEach((x) => delete x.adminRanks[key]),
  };
  return { vendors, svc: new RankingService(repo) };
};

describe('RankingService', () => {
  test('1. enregistre le rang 1..n dans l’ordre donné et remplace l’ancien classement', async () => {
    const { vendors, svc } = make();
    await svc.saveOrder('photo-mariage__paris', ['c', 'a', 'b']);
    await svc.saveOrder('photo-mariage__paris', ['b', 'a']);
    assert.deepEqual(vendors.map((x) => x.adminRanks['photo-mariage__paris'] ?? null), [2, 1, null]);
  });

  test('2. refuse clé invalide, doublon, liste vide et prestataire inconnu', async () => {
    const { svc } = make();
    await assert.rejects(() => svc.saveOrder('Paris!', ['a']), /invalide/);
    await assert.rejects(() => svc.saveOrder('tous__partout', ['a', 'a']), /deux fois/);
    await assert.rejects(() => svc.saveOrder('tous__partout', []), /entre 1/);
    await assert.rejects(() => svc.saveOrder('tous__partout', ['zz']), /inconnu/);
  });

  test('3. revenir à l’algorithme retire le classement de la liste uniquement', async () => {
    const { vendors, svc } = make();
    await svc.saveOrder('tous__partout', ['a']);
    await svc.saveOrder('tous__paris', ['a']);
    await svc.reset('tous__partout');
    assert.deepEqual(vendors[0].adminRanks, { tous__paris: 1 });
  });
});
