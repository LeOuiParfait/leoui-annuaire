import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { ArticlesAdminService } from './articles-admin.service';
import { InMemoryArticlesRepository } from '../repositories/in-memory-articles.repository';
import { isHtmlContent, legacyToHtml, readTimeFromContent, sanitizeArticleHtml, stripHtml } from '../domain/article-content';
import type { Article } from '@/lib/articles';

const NOW = '2026-12-10T10:00:00.000Z';
const body = (o: Record<string, unknown> = {}) => ({
  title: 'Titre', excerpt: 'Résumé', content: '<p>Bonjour le monde</p>', category: 'Conseils', author: 'Emma',
  imageUrl: 'https://img.test/a.jpg', status: 'published', ...o,
});
const make = () => {
  const repo = new InMemoryArticlesRepository();
  return { repo, svc: new ArticlesAdminService({ repo, now: () => NOW }) };
};

describe('article-content', () => {
  test('1. détecte le HTML et l’ancien texte', () => {
    assert.equal(isHtmlContent('<p>x</p>'), true);
    assert.equal(isHtmlContent('Un texte simple\n\nSuite'), false);
    assert.equal(isHtmlContent('Un texte', 'html'), true);
  });

  test('2. convertit l’ancien format : paragraphes, gras, listes et citation au milieu', () => {
    const html = legacyToHtml('Intro **forte**\n\nListe :\n- un\n- deux\n\nFin', 'Belle phrase', 'Sophie');
    assert.match(html, /^<p>Intro <strong>forte<\/strong><\/p>/);
    assert.match(html, /<p>Liste :<\/p><ul><li><p>un<\/p><\/li><li><p>deux<\/p><\/li><\/ul>/);
    assert.match(html, /<blockquote><p>Belle phrase<\/p><p><em>Sophie<\/em><\/p><\/blockquote>/);
  });

  test('3. échappe le HTML saisi dans l’ancien texte', () => {
    assert.match(legacyToHtml('<script>alert(1)</script>'), /&lt;script&gt;/);
  });

  test('4. assainit : retire scripts, événements, javascript: et iframes non YouTube', () => {
    const dirty = '<p onclick="x()">ok</p><script>alert(1)</script><a href="javascript:alert(1)">l</a>'
      + '<iframe src="https://evil.test/x"></iframe><iframe src="https://www.youtube.com/embed/abc"></iframe><img src="http://x/a.jpg">';
    const clean = sanitizeArticleHtml(dirty);
    assert.doesNotMatch(clean, /script|onclick|javascript:|evil\.test|http:\/\/x/);
    assert.match(clean, /youtube\.com\/embed\/abc/);
  });

  test('5. garde l’alignement et force rel sur les liens externes', () => {
    const clean = sanitizeArticleHtml('<p style="text-align: center; color: red">a</p><a href="https://x.fr" target="_blank">x</a>');
    assert.match(clean, /text-align:center/);
    assert.doesNotMatch(clean, /color/);
    assert.match(clean, /rel="noopener noreferrer"/);
  });

  test('6. temps de lecture et texte brut', () => {
    assert.equal(readTimeFromContent('<p>' + 'mot '.repeat(450) + '</p>', 'html'), '3 min');
    assert.equal(stripHtml('<p>Un&nbsp;<strong>texte</strong></p><p>Suite</p>'), 'Un texte Suite');
  });
});

describe('ArticlesAdminService', () => {
  test('7. crée un article assaini avec temps de lecture calculé', async () => {
    const { svc, repo } = make();
    const { id } = await svc.create(body({ content: '<p>Salut</p><script>x</script>', readTime: '99 min' }));
    const a = repo.items.get(id)!;
    assert.equal(a.content, '<p>Salut</p>');
    assert.equal(a.readTime, '1 min');
    assert.equal(a.contentFormat, 'html');
    assert.equal(a.created_at, NOW);
  });

  test('8. validations : titre, catégorie, contenu vide, image non https', async () => {
    const { svc } = make();
    await assert.rejects(() => svc.create(body({ title: ' ' })), /titre/);
    await assert.rejects(() => svc.create(body({ category: 'Autre' })), /Catégorie/);
    await assert.rejects(() => svc.create(body({ content: '<p></p>' })), /contenu/);
    await assert.rejects(() => svc.create(body({ imageUrl: 'http://x/a.jpg' })), /https/);
  });

  test('9. un seul article à la une, et jamais un brouillon', async () => {
    const { svc, repo } = make();
    const a = await svc.create(body({ featured: true }));
    const b = await svc.create(body({ featured: true }));
    assert.equal(repo.items.get(a.id)!.featured, false);
    assert.equal(repo.items.get(b.id)!.featured, true);
    const c = await svc.create(body({ featured: true, status: 'draft' }));
    assert.equal(repo.items.get(c.id)!.featured, false);
  });

  test('10. ouvrir un ancien article texte le renvoie en HTML sans toucher à la base', async () => {
    const { svc, repo } = make();
    repo.items.set('old', {
      id: 'old', title: 'Ancien', excerpt: 'e', content: 'Para 1\n\nPara 2', imageUrl: '', category: 'Conseils', readTime: '5 min',
      date: '', published_at: NOW, author: 'X', authorRole: '', authorPhoto: '', featured: false, tags: [], gallery: [],
      quote: 'Citation', quoteAuthor: 'Moi', status: 'published', created_at: NOW, updated_at: NOW,
    } as Article);
    const a = await svc.get('old');
    assert.match(a.content, /<blockquote>/);
    assert.equal(a.quote, '');
    assert.equal(repo.items.get('old')!.content, 'Para 1\n\nPara 2');
  });

  test('11. modification : conserve la date de publication et horodate', async () => {
    const { svc, repo } = make();
    const { id } = await svc.create(body({ published_at: '2026-01-01T00:00:00.000Z' }));
    await svc.update(id, body({ title: 'Nouveau' }));
    const a = repo.items.get(id)!;
    assert.equal(a.title, 'Nouveau');
    assert.equal(a.published_at, '2026-01-01T00:00:00.000Z');
  });

  test('12. passer en brouillon retire la mise à la une ; suppression', async () => {
    const { svc, repo } = make();
    const { id } = await svc.create(body({ featured: true }));
    await svc.setStatus(id, 'draft');
    assert.equal(repo.items.get(id)!.featured, false);
    await svc.remove(id);
    await assert.rejects(() => svc.get(id), /introuvable/);
  });
});
