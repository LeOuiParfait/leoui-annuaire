import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { compareWithManualRank, manualRankOf, rankScopeKey } from './vendor-ranking';

describe('vendor-ranking', () => {
  test('1. clé de liste : catégorie et lieu normalisés', () => {
    assert.equal(rankScopeKey('Photo mariage', 'Paris, Île-de-France'), 'photo-mariage__paris');
    assert.equal(rankScopeKey('Tous', ''), 'tous__partout');
    assert.equal(rankScopeKey('Photographes', 'Île-de-France'), 'photo-mariage__ile-de-france');
  });

  test('2. les prestataires classés passent avant les autres, par rang croissant', () => {
    const key = 'photo-mariage__paris';
    const v = [
      { id: 'a', score: 900 },
      { id: 'b', score: 100, adminRanks: { [key]: 2 } },
      { id: 'c', score: 50, adminRanks: { [key]: 1 } },
      { id: 'd', score: 500 },
    ];
    const sorted = [...v].sort(compareWithManualRank(key, (x, y) => y.score - x.score)).map((x) => x.id);
    assert.deepEqual(sorted, ['c', 'b', 'a', 'd']);
  });

  test('3. un rang défini pour une autre liste est ignoré', () => {
    assert.equal(manualRankOf({ adminRanks: { 'tous__paris': 1 } }, 'tous__lyon'), null);
    assert.equal(manualRankOf({ adminRanks: { k: 0 } }, 'k'), null);
  });
});
