import sanitizeHtml from 'sanitize-html';

const WORDS_PER_MINUTE = 200;
const HTML_BLOCK = /^\s*<(p|h[1-6]|ul|ol|blockquote|figure|div|img|hr)[\s>/]/i;
const YOUTUBE_HOSTS = ['www.youtube.com', 'www.youtube-nocookie.com'];

export const isHtmlContent = (content: string, format?: string): boolean =>
  format === 'html' || (format !== 'text' && HTML_BLOCK.test(content));

const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const inline = (s: string) => escapeHtml(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

/**
 * Convertit l'ancien format texte (paragraphes séparés par une ligne vide,
 * `**gras**`, lignes `- puce`) vers du HTML. La citation mise en avant est
 * insérée au milieu, comme l'affichage historique.
 */
export function legacyToHtml(content: string, quote?: string, quoteAuthor?: string): string {
  const blocks = content.split(/\n{2,}/).map((b) => b.trim()).filter(Boolean).map((block) => {
    const out: string[] = [];
    let text: string[] = [];
    let list: string[] = [];
    const flushText = () => { if (text.length) out.push(`<p>${text.map(inline).join('<br>')}</p>`); text = []; };
    const flushList = () => { if (list.length) out.push(`<ul>${list.map((l) => `<li><p>${inline(l)}</p></li>`).join('')}</ul>`); list = []; };
    for (const line of block.split('\n')) {
      const m = line.match(/^\s*[-•]\s+(.*)$/);
      if (m) { flushText(); list.push(m[1]); } else { flushList(); text.push(line); }
    }
    flushText(); flushList();
    return out.join('');
  });
  if (quote?.trim()) {
    const cite = quoteAuthor?.trim() ? `<p><em>${escapeHtml(quoteAuthor.trim())}</em></p>` : '';
    blocks.splice(Math.floor(blocks.length / 2), 0, `<blockquote><p>${escapeHtml(quote.trim())}</p>${cite}</blockquote>`);
  }
  return blocks.join('');
}

export function stripHtml(html: string): string {
  return html
    .replace(/<(br|\/p|\/h[1-6]|\/li|\/blockquote)\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

export const plainText = (content: string, format?: string) => (isHtmlContent(content, format) ? stripHtml(content) : content);

export function readTimeFromContent(content: string, format?: string): string {
  const words = plainText(content, format).split(/\s+/).filter(Boolean).length;
  return `${Math.max(1, Math.ceil(words / WORDS_PER_MINUTE))} min`;
}

export function sanitizeArticleHtml(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: ['p', 'h2', 'h3', 'h4', 'strong', 'em', 'u', 's', 'a', 'ul', 'ol', 'li', 'blockquote', 'hr', 'br', 'img', 'figure', 'figcaption', 'div', 'iframe'],
    allowedAttributes: {
      a: ['href', 'target', 'rel'],
      img: ['src', 'alt', 'title', 'width', 'height'],
      iframe: ['src', 'width', 'height', 'allowfullscreen', 'frameborder', 'allow'],
      div: ['data-youtube-video'],
      p: ['style'], h2: ['style'], h3: ['style'], h4: ['style'], blockquote: ['style'], li: ['style'],
    },
    allowedStyles: { '*': { 'text-align': [/^(left|center|right|justify)$/] } },
    allowedSchemes: ['https', 'mailto', 'tel'],
    allowedSchemesByTag: { img: ['https'], iframe: ['https'] },
    allowedIframeHostnames: YOUTUBE_HOSTS,
    transformTags: {
      a: (tag, attribs) => ({
        tagName: tag,
        attribs: { ...attribs, ...(attribs.target === '_blank' ? { rel: 'noopener noreferrer' } : {}) },
      }),
    },
  });
}
