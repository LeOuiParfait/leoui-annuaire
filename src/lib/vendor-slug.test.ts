import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  isVendorSegment,
  slugifyVendorName,
  vendorCanonicalPath,
  vendorHref,
  vendorParamSlug,
  vendorParamToId,
  vendorSlug,
} from './vendor-slug';

const V = { id: 'NWUK8GOmbWY8ddADofWv7Zfb4zV2', name: 'Château du Vivier', category: 'Château mariage' };

describe('vendor-slug', () => {
  test('1. le nom est slugifié (accents, espaces, ponctuation)', () => {
    assert.equal(slugifyVendorName('Château du Vivier'), 'chateau-du-vivier');
    assert.equal(slugifyVendorName('Fleurs & Merveilles à LYON!'), 'fleurs-merveilles-a-lyon');
    assert.equal(slugifyVendorName('  Élégance  '), 'elegance');
  });

  test('2. le slug public expose seulement 4 caractères de l\'id', () => {
    assert.equal(vendorSlug(V), 'chateau-du-vivier--NWUK');
    assert.equal(vendorSlug(V, { fullId: true }), 'chateau-du-vivier--NWUK8GOmbWY8ddADofWv7Zfb4zV2');
    assert.equal(vendorSlug({ id: 'abc' }), 'abc');
  });

  test('3. le chemin canonique est /prestataires-mariage/<cat>/<nom>--<id4>', () => {
    assert.equal(vendorCanonicalPath(V), '/prestataires-mariage/chateau-mariage/chateau-du-vivier--NWUK');
    assert.equal(
      vendorCanonicalPath({ id: 'NWUK8GOmbWY8ddADofWv7Zfb4zV2', name: 'Solo' }),
      '/vendors/solo--NWUK',
    );
  });

  test('4. vendorHref : canonique par défaut, id complet pour les bases internes', () => {
    assert.equal(vendorHref(V), vendorCanonicalPath(V));
    assert.equal(
      vendorHref(V, '/espace-client/prestataires'),
      '/espace-client/prestataires/chateau-du-vivier--NWUK8GOmbWY8ddADofWv7Zfb4zV2',
    );
  });

  test('5. les segments se résolvent : slug, id complet ou id court', () => {
    assert.equal(vendorParamToId('chateau-du-vivier--NWUK'), 'NWUK');
    assert.equal(vendorParamToId('chateau-du-vivier--NWUK8GOmbWY8ddADofWv7Zfb4zV2'), 'NWUK8GOmbWY8ddADofWv7Zfb4zV2');
    assert.equal(vendorParamToId('NWUK8GOmbWY8ddADofWv7Zfb4zV2'), 'NWUK8GOmbWY8ddADofWv7Zfb4zV2');
    assert.equal(vendorParamSlug('chateau-du-vivier--NWUK'), 'chateau-du-vivier');
    assert.equal(vendorParamSlug('NWUK8GOmbWY8ddADofWv7Zfb4zV2'), '');
  });

  test('6. isVendorSegment distingue fiche et ville', () => {
    assert.equal(isVendorSegment('chateau-du-vivier--NWUK'), true);
    assert.equal(isVendorSegment('paris'), false);
    assert.equal(isVendorSegment('ris-orangis'), false);
  });
});
