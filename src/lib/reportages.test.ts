import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeReportage,
  normalizeReportages,
  reportageCover,
  reportagePhotoCount,
  reportageHeading,
  formatReportageDate,
  reportageHref,
} from './reportages';

const V = { id: 'NWUK8GOmbWY8ddADofWv7Zfb4zV2', name: 'Le Oui Parfait', category: 'Organisation mariage' };

describe('reportages — normalizeReportage', () => {
  test('1. migre le format legacy {imageUrl, videoUrl} vers images[]', () => {
    const r = normalizeReportage({ title: 'Mariage A & B', date: 'Juin 2024', imageUrl: 'https://x/img.jpg', videoUrl: 'https://x/v.mp4' });
    assert.ok(r);
    assert.deepEqual(r.images, ['https://x/img.jpg']);
    assert.equal(r.imageUrl, 'https://x/img.jpg');
    assert.equal(r.videoUrl, 'https://x/v.mp4');
    assert.equal(r.coupleNames, '');
    assert.equal(r.location, '');
  });

  test('2. conserve images[] et synchronise imageUrl avec la première image', () => {
    const r = normalizeReportage({ title: 'T', images: ['https://x/1.jpg', 'https://x/2.jpg'], imageUrl: 'https://x/old.jpg' });
    assert.ok(r);
    assert.deepEqual(r.images, ['https://x/1.jpg', 'https://x/2.jpg']);
    assert.equal(r.imageUrl, 'https://x/1.jpg');
  });

  test('3. fusionne imageUrl dans images sans doublon', () => {
    const r = normalizeReportage({ title: 'T', images: ['https://x/a.jpg'], imageUrl: 'https://x/a.jpg' });
    assert.ok(r);
    assert.deepEqual(r.images, ['https://x/a.jpg']);
    const r2 = normalizeReportage({ title: 'T', images: [], imageUrl: 'https://x/cover.jpg' });
    assert.ok(r2);
    assert.deepEqual(r2.images, ['https://x/cover.jpg']);
  });

  test('4. garde coupleNames, location et date', () => {
    const r = normalizeReportage({ title: 'Mariage', coupleNames: 'Patricia & Ousman', location: 'Ris-Orangis, Essonne', date: '26/09/2026', images: ['https://x/1.jpg'] });
    assert.ok(r);
    assert.equal(r.coupleNames, 'Patricia & Ousman');
    assert.equal(r.location, 'Ris-Orangis, Essonne');
    assert.equal(r.date, '26/09/2026');
  });

  test('5. rejette les entrées invalides', () => {
    assert.equal(normalizeReportage(null), null);
    assert.equal(normalizeReportage('x'), null);
    assert.equal(normalizeReportage({}), null);            // pas de titre
    assert.equal(normalizeReportage({ title: '  ' }), null); // titre vide
  });

  test('6. ignore les images non-string / vides', () => {
    const r = normalizeReportage({ title: 'T', images: ['https://x/a.jpg', '', 3, null, 'https://x/b.jpg'] });
    assert.ok(r);
    assert.deepEqual(r.images, ['https://x/a.jpg', 'https://x/b.jpg']);
  });
});

describe('reportages — helpers', () => {
  test('7. reportageCover : images[0] sinon imageUrl sinon vide', () => {
    assert.equal(reportageCover({ images: ['a'], imageUrl: 'b' }), 'a');
    assert.equal(reportageCover({ images: [], imageUrl: 'b' }), 'b');
    assert.equal(reportageCover({}), '');
  });

  test('8. reportagePhotoCount : taille de images, 1 si seulement imageUrl', () => {
    assert.equal(reportagePhotoCount({ images: ['a', 'b'] }), 2);
    assert.equal(reportagePhotoCount({ images: [], imageUrl: 'x' }), 1);
    assert.equal(reportagePhotoCount({ images: [] }), 0);
  });

  test('9. reportageHeading : « Mariage <couple> de <vendeur> » ou titre', () => {
    assert.equal(reportageHeading({ coupleNames: 'Patricia & Ousman' }, 'Le Oui Parfait'), 'Mariage Patricia & Ousman de Le Oui Parfait');
    assert.equal(reportageHeading({ coupleNames: '', title: 'Shooting provence' }, 'Le Oui Parfait'), 'Shooting provence');
    assert.equal(reportageHeading({ coupleNames: 'A & B' }, ''), 'Mariage A & B');
  });

  test('10. reportageHref : <canonique>/reportages/<index>', () => {
    assert.equal(reportageHref(V, 0), '/prestataires-mariage/organisation-mariage/le-oui-parfait--NWUK/reportages/0');
    assert.equal(reportageHref(V, 2), '/prestataires-mariage/organisation-mariage/le-oui-parfait--NWUK/reportages/2');
  });

  test('11. normalizeReportages : map + drop des invalides', () => {
    const out = normalizeReportages([
      { title: 'A', imageUrl: 'https://x/1.jpg' },
      { bad: true },
      { title: 'B', images: ['https://x/2.jpg'] },
    ]);
    assert.equal(out.length, 2);
    assert.equal(out[0].title, 'A');
    assert.equal(out[1].title, 'B');
    assert.equal(normalizeReportages('nope' as any).length, 0);
  });
});

describe('formatReportageDate', () => {
  test('12. formate une date ISO yyyy-mm-dd en jj/mm/aaaa', () => {
    assert.equal(formatReportageDate('2026-09-26'), '26/09/2026');
    assert.equal(formatReportageDate('2024-06-01'), '01/06/2024');
  });
  test('13. laisse passer les dates legacy / libres', () => {
    assert.equal(formatReportageDate('Juin 2024'), 'Juin 2024');
    assert.equal(formatReportageDate('26/09/2026'), '26/09/2026');
    assert.equal(formatReportageDate(''), '');
    assert.equal(formatReportageDate(undefined), '');
  });
  test('14. rejette les ISO invalides (mois 13)', () => {
    assert.equal(formatReportageDate('2026-13-40'), '2026-13-40');
  });
});
