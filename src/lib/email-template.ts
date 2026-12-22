/**
 * Gabarit e-mail LeOui.net : mise en page éditoriale (logo carré, bandeau photo, serif, bouton franc),
 * compatible clients mails (tables, styles inline, fond de repli si les images sont bloquées).
 */

import { PAID_PLANS } from './subscription-plans';

const BRAND = {
  rose: '#E11D48',
  roseDark: '#BE123C',
  rose50: '#FFF1F2',
  wine: '#5B1A2E',
  bg: '#F6F1EF',
  paper: '#FFFFFF',
  ink: '#1C1917',
  text: '#44403C',
  muted: '#78716C',
  line: '#EBE3E0',
};

const EMAIL_BASE =
  [process.env.NEXT_PUBLIC_SITE_URL, process.env.NEXT_PUBLIC_APP_URL, 'https://www.leoui.net'].find(
    (u) => u && !u.includes('localhost') && !u.includes('127.0.0.1')
  ) || 'https://www.leoui.net';

export const appUrl = (path = ''): string => `${EMAIL_BASE.replace(/\/$/, '')}${path}`;

/** Échappe toute valeur saisie par un utilisateur avant insertion dans le HTML. */
export const esc = (s: unknown): string =>
  String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const LOGO_PATH = '/logo%20leoui.net%20annuaire%20de%20mariages%20organisation%20de%20mariage%20prestataires%20de%20mariages.png';

export type EmailHero = 'couple' | 'pro' | 'market' | 'support' | 'celebration' | 'ceremony' | 'flowers' | 'kiss' | 'veil' | 'joy' | 'none';

const HERO_IMAGES: Record<Exclude<EmailHero, 'none'>, string> = {
  couple: '/mariage%20(1).jpg',
  pro: '/mariage%20(3).jpg',
  market: '/mariage%20(4).jpg',
  support: '/support-agent.jpg',
  celebration: '/mariage%20(2).jpg',
  ceremony: '/emails/ceremony.jpg',
  flowers: '/emails/flowers.jpg',
  kiss: '/emails/kiss.jpg',
  veil: '/emails/veil.jpg',
  joy: '/emails/joy.jpg',
};

export interface EmailTemplateOptions {
  title: string;
  preheader?: string;
  bodyHtml: string;
  ctaLabel?: string;
  ctaUrl?: string;
  /** Ligne de texte affichée sous le bouton CTA (ex: lien de secours) */
  ctaFallbackHtml?: string;
  footerNote?: string;
  /** Petit libellé en capitales au-dessus du titre */
  kicker?: string;
  /** Bandeau photo en tête de message (par défaut : aucun) */
  hero?: EmailHero;
  /** Lien secondaire discret sous le bouton */
  secondaryLabel?: string;
  secondaryUrl?: string;
}

/* ── Briques de contenu réutilisables ── */

export const p = (html: string) => `<p style="margin:0 0 16px;">${html}</p>`;

export const quote = (text: string) =>
  `<table width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 20px;"><tr>
    <td style="padding:18px 22px;background:${BRAND.rose50};font-family:Georgia,'Times New Roman',serif;font-size:17px;line-height:1.6;color:#57534E;font-style:italic;">${text}</td>
  </tr></table>`;

export const infoTable = (rows: [string, string][]) =>
  `<table width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 20px;border-top:1px solid ${BRAND.line};">${rows
    .map(
      ([k, v]) =>
        `<tr><td style="padding:11px 0;border-bottom:1px solid ${BRAND.line};font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:${BRAND.muted};width:38%;vertical-align:top;">${k}</td><td style="padding:11px 0;border-bottom:1px solid ${BRAND.line};font-size:14.5px;color:${BRAND.ink};vertical-align:top;">${v}</td></tr>`,
    )
    .join('')}</table>`;

export const checklist = (items: string[]) =>
  `<table width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 20px;">${items
    .map(
      (i, n) =>
        `<tr><td width="40" style="padding:9px 0;font-family:Georgia,'Times New Roman',serif;font-size:20px;color:#F4A6B7;vertical-align:top;">${String(n + 1).padStart(2, '0')}</td><td style="padding:9px 0;font-size:14.5px;color:${BRAND.text};line-height:1.6;border-bottom:1px solid ${BRAND.line};">${i}</td></tr>`,
    )
    .join('')}</table>`;

/**
 * Vitrine de formule pour les e-mails pro : carte brandée (nom, positionnement, avantages réels du catalogue)
 * + trois gestes pour bien démarrer. Les avantages viennent de PAID_PLANS : une seule source de vérité.
 */
export function planShowcase(planName: string, opts: { includeStart?: boolean } = {}): string {
  const key = String(planName || '').toLowerCase();
  const plan = PAID_PLANS.find((x) => x.name.toLowerCase() === key || x.id === key || key.includes(x.name.toLowerCase()));
  if (!plan) return '';
  const features = plan.features
    .map(
      (f) =>
        `<tr><td width="26" style="padding:7px 0;vertical-align:top;"><span style="display:inline-block;width:18px;height:18px;line-height:18px;border-radius:9px;background:${BRAND.rose};color:#ffffff;font-size:11px;font-weight:700;text-align:center;">&#10003;</span></td><td style="padding:7px 0;font-size:14px;line-height:1.55;color:#F5EDEA;">${esc(f)}</td></tr>`,
    )
    .join('');
  const start = opts.includeStart === false ? '' : `
    <p style="margin:26px 0 4px;font-size:11px;font-weight:700;letter-spacing:0.22em;text-transform:uppercase;color:${BRAND.rose};">Pour bien démarrer</p>
    ${checklist([
      '<strong>Complétez votre fiche</strong> : description, tarifs, zone d’intervention.',
      '<strong>Ajoutez vos plus belles photos</strong> et vos réalisations : c’est ce qui déclenche les demandes.',
      '<strong>Répondez vite aux couples</strong> : un modèle de message est prêt dans votre messagerie.',
    ])}`;
  return `
  <table width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 6px;background:${BRAND.wine};">
    <tr><td style="padding:26px 28px 8px;">
      <p style="margin:0 0 6px;font-size:11px;font-weight:700;letter-spacing:0.22em;text-transform:uppercase;color:#F4A6B7;">${esc(plan.tagline)}</p>
      <p style="margin:0 0 6px;font-family:Georgia,'Times New Roman',serif;font-size:26px;line-height:1.2;color:#ffffff;">${esc(plan.name)}</p>
      <p style="margin:0 0 14px;font-size:13.5px;line-height:1.6;color:#E7D5DA;">${esc(plan.audience)}</p>
      <div style="height:1px;background:rgba(255,255,255,0.18);font-size:0;line-height:0;margin:0 0 10px;">&nbsp;</div>
      <p style="margin:0 0 4px;font-size:11px;font-weight:700;letter-spacing:0.2em;text-transform:uppercase;color:#ffffff;">Vos avantages</p>
    </td></tr>
    <tr><td style="padding:0 28px 24px;"><table width="100%" cellpadding="0" cellspacing="0">${features}</table></td></tr>
  </table>${start}`;
}

/** Liste d'avantages réellement activés (sélection admin) — bloc clair avec coches. */
export const perkList = (perks?: string[]) =>
  perks && perks.length
    ? `<table width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 20px;border:1px solid ${BRAND.line};"><tr><td style="padding:16px 20px;">
        <p style="margin:0 0 8px;font-size:11px;font-weight:700;letter-spacing:0.18em;text-transform:uppercase;color:${BRAND.muted};">Activé sur votre compte</p>
        ${perks.map((x) => `<p style="margin:5px 0;font-size:14px;color:${BRAND.text};"><span style="color:${BRAND.rose};font-weight:700;">✓</span>&nbsp;&nbsp;${esc(x)}</p>`).join('')}
      </td></tr></table>`
    : '';

export const stars = (rating: number) =>
  `<div style="margin:0 0 14px;font-size:22px;letter-spacing:4px;color:${BRAND.rose};">${'&#9733;'.repeat(rating)}<span style="color:#E7E5E4;">${'&#9733;'.repeat(Math.max(0, 5 - rating))}</span></div>`;

/** Convertit un HTML d'e-mail en texte brut (version alternative pour les clients sans HTML). */
export function emailToText(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<a [^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi, '$2 ($1)')
    .replace(/<\/(p|div|tr|li|h1|h2|blockquote|table)>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#9733;/g, '*')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function renderEmailTemplate(opts: EmailTemplateOptions): string {
  const { title, preheader = '', bodyHtml, ctaLabel, ctaUrl, ctaFallbackHtml, footerNote, kicker, hero = 'none', secondaryLabel, secondaryUrl } = opts;
  const year = new Date().getFullYear();

  const heroBlock = hero !== 'none'
    ? `<tr><td style="padding:0;background:${BRAND.wine};">
        <img src="${appUrl(HERO_IMAGES[hero])}" width="600" height="220" alt="" style="display:block;width:100%;max-width:600px;height:220px;object-fit:cover;border:0;background:${BRAND.wine};" />
      </td></tr>`
    : `<tr><td style="height:4px;background:${BRAND.rose};font-size:0;line-height:0;">&nbsp;</td></tr>`;

  const cta = ctaLabel && ctaUrl
    ? `<table cellpadding="0" cellspacing="0" style="margin:30px 0 6px;"><tr><td style="background:${BRAND.rose};">
        <a href="${ctaUrl}" style="display:inline-block;padding:15px 34px;font-family:Arial,Helvetica,sans-serif;font-size:13px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#ffffff;text-decoration:none;">${ctaLabel}</a>
       </td></tr></table>
       ${secondaryLabel && secondaryUrl ? `<p style="margin:12px 0 0;font-size:13px;"><a href="${secondaryUrl}" style="color:${BRAND.rose};text-decoration:underline;">${secondaryLabel}</a></p>` : ''}
       ${ctaFallbackHtml ? `<p style="font-size:12px;color:${BRAND.muted};margin:16px 0 0;line-height:1.6;word-break:break-all;">${ctaFallbackHtml}</p>` : ''}`
    : '';

  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1.0"/>
  <meta name="x-apple-disable-message-reformatting"/>
  <meta name="color-scheme" content="light only"/>
  <title>${title}</title>
</head>
<body style="margin:0;padding:0;background:${BRAND.bg};font-family:'Helvetica Neue',Arial,'Segoe UI',sans-serif;-webkit-font-smoothing:antialiased;color:${BRAND.ink};">
  ${preheader ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${BRAND.bg};font-size:1px;line-height:1px;">${preheader}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;</div>` : ''}
  <table width="100%" cellpadding="0" cellspacing="0" style="background:${BRAND.bg};">
    <tr><td align="center" style="padding:28px 12px;">
      <table width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:${BRAND.paper};">

        <!-- EN-TÊTE -->
        <tr><td style="padding:22px 36px;border-bottom:1px solid ${BRAND.line};">
          <table width="100%" cellpadding="0" cellspacing="0"><tr>
            <td align="left">
              <a href="${appUrl()}" style="text-decoration:none;"><img src="${appUrl(LOGO_PATH)}" width="150" height="34" alt="LeOui.net" style="display:block;width:150px;height:34px;border:0;outline:none;" /></a>
            </td>
            <td align="right" style="font-size:11px;letter-spacing:0.16em;text-transform:uppercase;"><a href="${appUrl('/login')}" style="color:${BRAND.muted};text-decoration:none;">Mon espace</a></td>
          </tr></table>
        </td></tr>

        ${heroBlock}

        <!-- CONTENU -->
        <tr><td style="padding:38px 40px 14px;">
          ${kicker ? `<p style="margin:0 0 10px;font-size:11px;font-weight:700;letter-spacing:0.22em;text-transform:uppercase;color:${BRAND.rose};">${kicker}</p>` : ''}
          <h1 style="font-family:Georgia,'Times New Roman',serif;font-size:29px;font-weight:400;color:${BRAND.ink};line-height:1.25;margin:0 0 22px;letter-spacing:-0.01em;">${title}</h1>
          <div style="font-size:15px;line-height:1.75;color:${BRAND.text};">
            ${bodyHtml}
          </div>
          ${cta}
          <p style="margin:34px 0 0;font-family:Georgia,'Times New Roman',serif;font-size:16px;font-style:italic;color:${BRAND.muted};">Avec toute notre attention,<br/><span style="color:${BRAND.ink};font-style:normal;">L'équipe LeOui.net</span></p>
        </td></tr>

        <tr><td style="padding:30px 40px 0;"><div style="height:1px;background:${BRAND.line};font-size:0;line-height:0;">&nbsp;</div></td></tr>

        <!-- PIED DE PAGE -->
        <tr><td style="padding:26px 40px 34px;text-align:center;">
          <p style="margin:0 0 14px;font-size:12px;letter-spacing:0.14em;text-transform:uppercase;">
            <a href="${appUrl('/contact')}" style="color:${BRAND.text};text-decoration:none;">Contact</a>
            <span style="color:#D6CCC8;">&nbsp;&nbsp;|&nbsp;&nbsp;</span>
            <a href="${appUrl('/privacy')}" style="color:${BRAND.text};text-decoration:none;">Confidentialité</a>
            <span style="color:#D6CCC8;">&nbsp;&nbsp;|&nbsp;&nbsp;</span>
            <a href="${appUrl('/terms')}" style="color:${BRAND.text};text-decoration:none;">Conditions</a>
          </p>
          <p style="font-size:12px;color:${BRAND.muted};line-height:1.7;margin:0;">
            ${footerNote || `Vous recevez cet e-mail car vous avez un compte sur <strong style="color:${BRAND.rose};">LeOui.net</strong>.`}
          </p>
          <p style="font-size:11px;color:#A8A29E;line-height:1.7;margin:12px 0 0;">
            Une question&nbsp;? Écrivez-nous depuis la rubrique <a href="${appUrl('/contact')}" style="color:#A8A29E;">Contact</a> ou via l'assistance dans votre espace.<br/>
            &copy; ${year} LeOui.net, la plateforme du mariage.
          </p>
        </td></tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

/* ── Couples ── */

export function renderWelcomeEmail(opts: { name: string }) {
  return renderEmailTemplate({
    kicker: 'Bienvenue',
    hero: 'couple',
    title: `Bienvenue, ${esc(opts.name)}`,
    preheader: 'Votre espace mariage est prêt',
    bodyHtml: [
      p('Votre compte est actif. <strong>LeOui.net</strong> réunit au même endroit tout ce qu’il faut pour organiser votre mariage, sans rien laisser au hasard.'),
      checklist([
        '<strong>Trouvez vos prestataires</strong> : photographes, traiteurs, lieux et plus encore, avec avis vérifiés.',
        '<strong>Pilotez votre mariage</strong> : budget, invités, checklist et planning du jour J.',
        '<strong>Échangez en direct</strong> avec vos prestataires, documents et contrats au même endroit.',
      ]),
    ].join(''),
    ctaLabel: 'Accéder à mon espace',
    ctaUrl: appUrl('/espace-couple'),
  });
}

export function renderClientMessageEmail(opts: { clientName: string; senderName: string; message: string }) {
  return renderEmailTemplate({
    hero: 'joy',
    kicker: 'Messagerie',
    title: `${esc(opts.senderName)} vous a écrit`,
    preheader: `${opts.senderName} vous a répondu via LeOui.net`,
    bodyHtml: p(`Bonjour <strong>${esc(opts.clientName)}</strong>,`) + p(`<strong>${esc(opts.senderName)}</strong> vous a envoyé un message&nbsp;:`) + quote(`«&nbsp;${esc(opts.message)}&nbsp;»`),
    ctaLabel: 'Lire et répondre',
    ctaUrl: appUrl('/espace-couple/messages'),
    footerNote: 'Vous recevez cet e-mail car vous avez une conversation sur LeOui.net.',
  });
}

export function renderReviewReplyEmail(opts: { clientName: string; vendorName: string; reply: string }) {
  return renderEmailTemplate({
    hero: 'kiss',
    kicker: 'Votre avis',
    title: `${esc(opts.vendorName)} a répondu à votre avis`,
    preheader: 'Votre avis a reçu une réponse',
    bodyHtml: p(`Bonjour <strong>${esc(opts.clientName)}</strong>,`) + p(`<strong>${esc(opts.vendorName)}</strong> a répondu à l’avis que vous avez laissé&nbsp;:`) + quote(`«&nbsp;${esc(opts.reply)}&nbsp;»`),
    ctaLabel: 'Voir la réponse',
    ctaUrl: appUrl('/espace-couple/prestataires'),
  });
}

export function renderContractEmail(opts: { clientName: string; vendorName: string; contractName?: string }) {
  return renderEmailTemplate({
    hero: 'ceremony',
    kicker: 'Documents',
    title: 'Un contrat vous attend',
    preheader: `${opts.vendorName} vous a envoyé un contrat à signer`,
    bodyHtml:
      p(`Bonjour <strong>${esc(opts.clientName)}</strong>,`) +
      p(`<strong>${esc(opts.vendorName)}</strong> vous a envoyé ${opts.contractName ? `le contrat <strong>«&nbsp;${esc(opts.contractName)}&nbsp;»</strong>` : 'un contrat'} à consulter et signer.`) +
      `<p style="margin:0;color:${BRAND.muted};font-size:13.5px;">Vous le retrouvez à tout moment dans votre espace, rubrique Documents.</p>`,
    ctaLabel: 'Consulter le contrat',
    ctaUrl: appUrl('/espace-couple/documents'),
  });
}

export function renderReviewInvitationEmail(opts: { vendorName: string; link: string }) {
  return renderEmailTemplate({
    kicker: 'Votre avis compte',
    hero: 'celebration',
    title: `Comment s’est passée votre expérience avec ${esc(opts.vendorName)}&nbsp;?`,
    preheader: `${opts.vendorName} vous invite à partager votre expérience`,
    bodyHtml:
      p('Bonjour,') +
      p(`<strong>${esc(opts.vendorName)}</strong> vous invite à laisser un avis. Quelques mots suffisent&nbsp;: votre retour aide d’autres couples à choisir et soutient les professionnels que vous avez appréciés.`) +
      `<div style="text-align:center;margin:6px 0 4px;font-size:28px;letter-spacing:8px;color:${BRAND.rose};">&#9733;&#9733;&#9733;&#9733;&#9733;</div>`,
    ctaLabel: 'Donner mon avis',
    ctaUrl: opts.link,
    ctaFallbackHtml: `Si le bouton ne fonctionne pas, copiez ce lien dans votre navigateur&nbsp;:<br/><a href="${opts.link}" style="color:${BRAND.rose};text-decoration:none;">${opts.link}</a>`,
    footerNote: `Vous recevez cet e-mail à la demande de <strong style="color:${BRAND.rose};">${esc(opts.vendorName)}</strong> via LeOui.net.`,
  });
}

/* ── Prestataires ── */

export function renderContactEmail(opts: { vendorName: string; clientName: string; message: string; replyEmail?: string; clientEmail?: string; clientPhone?: string }) {
  const email = opts.clientEmail || opts.replyEmail || '';
  const phone = opts.clientPhone || '';
  const phoneHref = phone.replace(/[^\d+]/g, '');
  const rows: [string, string][] = [['Nom', esc(opts.clientName)]];
  if (phone) rows.push(['Téléphone', `<a href="tel:${esc(phoneHref)}" style="color:${BRAND.rose};text-decoration:none;font-weight:700;">${esc(phone)}</a>`]);
  if (email) rows.push(['E-mail', `<a href="mailto:${esc(email)}" style="color:${BRAND.rose};text-decoration:none;font-weight:700;">${esc(email)}</a>`]);
  return renderEmailTemplate({
    hero: 'flowers',
    kicker: 'Nouvelle demande',
    title: `${esc(opts.clientName)} souhaite vous contacter`,
    preheader: `${opts.clientName} vous a envoyé un message via LeOui.net`,
    bodyHtml:
      p(`Bonjour <strong>${esc(opts.vendorName)}</strong>,`) +
      p(`Vous avez reçu une nouvelle demande de <strong>${esc(opts.clientName)}</strong>&nbsp;:`) +
      quote(`«&nbsp;${esc(opts.message)}&nbsp;»`) +
      (rows.length > 1
        ? `<p style="margin:0 0 4px;font-size:11px;font-weight:700;letter-spacing:0.22em;text-transform:uppercase;color:${BRAND.rose};">Coordonnées du couple</p>${infoTable(rows)}`
        : '') +
      `<p style="margin:14px 0 0;font-size:13px;color:${BRAND.muted};">Répondre rapidement augmente nettement vos chances de décrocher la réservation.</p>`,
    ctaLabel: 'Répondre depuis mon espace',
    ctaUrl: appUrl('/espace-prestataire/contacts'),
    footerNote: 'Vous recevez cet e-mail car vous êtes prestataire sur LeOui.net.',
  });
}

export function renderNewReviewEmail(opts: { vendorName: string; clientName: string; rating: number; comment: string }) {
  return renderEmailTemplate({
    hero: 'veil',
    kicker: 'Nouvel avis',
    title: `${esc(opts.clientName)} a laissé un avis ${opts.rating}/5`,
    preheader: `${opts.clientName} a laissé un avis ${opts.rating}/5`,
    bodyHtml:
      p(`Bonjour <strong>${esc(opts.vendorName)}</strong>,`) +
      p(`<strong>${esc(opts.clientName)}</strong> vient de publier un avis sur votre profil&nbsp;:`) +
      stars(opts.rating) +
      quote(`«&nbsp;${esc(opts.comment)}&nbsp;»`) +
      `<p style="margin:0;color:${BRAND.muted};font-size:13.5px;">Une réponse courtoise et personnalisée valorise votre profil auprès des futurs couples.</p>`,
    ctaLabel: 'Voir et répondre',
    ctaUrl: appUrl('/espace-prestataire/avis'),
    footerNote: 'Vous recevez cet e-mail car vous êtes prestataire sur LeOui.net.',
  });
}

export function renderWelcomeVendorEmail(opts: { name: string; businessName?: string }) {
  return renderEmailTemplate({
    kicker: 'Espace professionnel',
    hero: 'pro',
    title: `Bienvenue, ${esc(opts.name)}`,
    preheader: 'Votre espace prestataire est prêt',
    bodyHtml:
      p(`Votre compte prestataire${opts.businessName ? ` pour <strong>${esc(opts.businessName)}</strong>` : ''} est créé. Voici les trois gestes qui font la différence&nbsp;:`) +
      checklist([
        '<strong>Complétez votre fiche</strong> : photos, description et tarifs rassurent dès la première visite.',
        '<strong>Activez la collecte d’avis</strong> : invitez vos anciens clients à témoigner.',
        '<strong>Choisissez votre offre</strong> : Essentiel, Visibilité ou Signature selon vos ambitions.',
      ]),
    ctaLabel: 'Compléter ma fiche',
    ctaUrl: appUrl('/espace-prestataire/mon-annonce'),
    footerNote: 'Vous recevez cet e-mail car vous avez créé un compte prestataire sur LeOui.net.',
  });
}

export function renderVendorStatusEmail(opts: { name: string; active: boolean }) {
  return renderEmailTemplate({
    hero: 'flowers',
    kicker: 'Votre annonce',
    title: opts.active ? 'Votre annonce est en ligne' : 'Votre annonce a été désactivée',
    preheader: opts.active ? 'Votre fiche est maintenant visible' : 'Information sur votre compte',
    bodyHtml: opts.active
      ? p(`Bonjour <strong>${esc(opts.name)}</strong>,`) + p('Bonne nouvelle&nbsp;: votre annonce a été <strong>validée et activée</strong> par notre équipe. Elle est désormais visible par les couples sur LeOui.net.')
      : p(`Bonjour <strong>${esc(opts.name)}</strong>,`) + p('Votre annonce a été <strong>désactivée</strong> et n’apparaît plus dans les résultats. Si vous pensez qu’il s’agit d’une erreur, répondez-nous depuis la rubrique Contact.'),
    ctaLabel: 'Accéder à mon espace',
    ctaUrl: appUrl('/espace-prestataire'),
    footerNote: 'Vous recevez cet e-mail car vous êtes prestataire sur LeOui.net.',
  });
}

/* ── Abonnements ── */

export function renderSubscriptionConfirmedEmail(opts: { name: string; planName: string; provider: string }) {
  return renderEmailTemplate({
    kicker: 'Abonnement',
    hero: 'flowers',
    title: 'Votre abonnement est actif',
    preheader: `Abonnement ${opts.planName} confirmé`,
    bodyHtml:
      p(`Bonjour <strong>${esc(opts.name)}</strong>,`) +
      p('Merci pour votre confiance. Votre abonnement est activé et vos avantages sont disponibles immédiatement.') +
      infoTable([['Offre', esc(opts.planName)], ['Paiement', esc(opts.provider)], ['Statut', 'Actif']]) +
      planShowcase(opts.planName),
    ctaLabel: 'Voir mon abonnement',
    ctaUrl: appUrl('/espace-prestataire/abonnement'),
    footerNote: 'Vous recevez cet e-mail suite à un paiement sur LeOui.net.',
  });
}

export function renderSubscriptionCanceledEmail(opts: { name: string }) {
  return renderEmailTemplate({
    hero: 'veil',
    kicker: 'Abonnement',
    title: 'Votre abonnement a été résilié',
    preheader: 'Confirmation de résiliation',
    bodyHtml:
      p(`Bonjour <strong>${esc(opts.name)}</strong>,`) +
      p('Votre abonnement LeOui.net est résilié. Votre compte repasse en formule gratuite&nbsp;: votre fiche reste visible avec les fonctionnalités de base.') +
      `<p style="margin:0;color:${BRAND.muted};font-size:13.5px;">Vous pouvez vous réabonner à tout moment depuis votre espace.</p>`,
    ctaLabel: 'Gérer mon abonnement',
    ctaUrl: appUrl('/espace-prestataire/abonnement'),
    footerNote: 'Vous recevez cet e-mail suite à un changement sur votre abonnement LeOui.net.',
  });
}

export function renderPaymentFailedEmail(opts: { name: string }) {
  return renderEmailTemplate({
    hero: 'ceremony',
    kicker: 'Action requise',
    title: 'Un paiement n’a pas abouti',
    preheader: 'Action requise sur votre abonnement',
    bodyHtml:
      p(`Bonjour <strong>${esc(opts.name)}</strong>,`) +
      p('Le dernier paiement de votre abonnement LeOui.net <strong>n’a pas abouti</strong>. Pour conserver vos avantages, mettez à jour votre moyen de paiement.'),
    ctaLabel: 'Mettre à jour mon paiement',
    ctaUrl: appUrl('/espace-prestataire/abonnement'),
    footerNote: 'Vous recevez cet e-mail suite à un échec de paiement sur LeOui.net.',
  });
}

const frDate = (iso: string) => new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
const eur = (n: number) => `${n.toFixed(2).replace('.', ',')} €`;

export function renderTrialGrantedEmail(opts: { name: string; planName: string; days: number; endsAt: string; perks?: string[] }) {
  return renderEmailTemplate({
    kicker: 'Offre découverte',
    hero: 'ceremony',
    title: `${opts.days} jours offerts sur ${opts.planName}`,
    preheader: `Votre période d’essai ${opts.planName} est active`,
    bodyHtml:
      p(`Bonjour <strong>${esc(opts.name)}</strong>,`) +
      p(`Nous vous offrons <strong>${opts.days} jours</strong> pour découvrir l’offre <strong>${esc(opts.planName)}</strong> sur LeOui.net. Tous les avantages de l’offre sont actifs dès maintenant, sans aucun paiement.`) +
      infoTable([['Offre', esc(opts.planName)], ['Durée', `${opts.days} jours`], ['Fin de l’essai', frDate(opts.endsAt)]]) +
      perkList(opts.perks) +
      planShowcase(opts.planName) +
      p('Vous pouvez souscrire à tout moment depuis votre espace pour continuer sans interruption après cette date.'),
    ctaLabel: 'Découvrir mon espace',
    ctaUrl: appUrl('/espace-prestataire/abonnement'),
    footerNote: 'Vous recevez cet e-mail car une période d’essai a été activée sur votre compte LeOui.net.',
  });
}

export function renderTrialEndingEmail(opts: { name: string; planName: string; endsAt: string }) {
  return renderEmailTemplate({
    hero: 'flowers',
    kicker: 'Rappel',
    title: 'Votre période d’essai se termine bientôt',
    preheader: `Fin de l’essai ${opts.planName} le ${frDate(opts.endsAt)}`,
    bodyHtml:
      p(`Bonjour <strong>${esc(opts.name)}</strong>,`) +
      p(`Votre période d’essai <strong>${esc(opts.planName)}</strong> se termine le <strong>${frDate(opts.endsAt)}</strong>. Pour conserver votre visibilité et vos outils, choisissez dès maintenant la formule qui vous convient.`),
    ctaLabel: 'Choisir mon abonnement',
    ctaUrl: appUrl('/espace-prestataire/abonnement'),
    footerNote: 'Vous recevez cet e-mail car votre période d’essai LeOui.net arrive à échéance.',
  });
}

export function renderTrialExpiredEmail(opts: { name: string; planName: string }) {
  return renderEmailTemplate({
    hero: 'veil',
    kicker: 'Abonnement',
    title: 'Votre période d’essai est terminée',
    preheader: 'Votre compte repasse en formule gratuite',
    bodyHtml:
      p(`Bonjour <strong>${esc(opts.name)}</strong>,`) +
      p(`Votre période d’essai <strong>${esc(opts.planName)}</strong> est arrivée à son terme. Votre fiche reste visible avec les fonctionnalités de base, et vous pouvez retrouver tous les avantages en souscrivant à tout moment.`),
    ctaLabel: 'Reprendre mon offre',
    ctaUrl: appUrl('/espace-prestataire/abonnement'),
    footerNote: 'Vous recevez cet e-mail suite à la fin de votre période d’essai LeOui.net.',
  });
}

export function renderGiftGrantedEmail(opts: { name: string; planName: string; endsAt: string | null; perks?: string[] }) {
  const rows: [string, string][] = [['Offre', esc(opts.planName)], ['Tarif', 'Offert']];
  if (opts.endsAt) rows.push(['Fin de la période offerte', frDate(opts.endsAt)]);
  else rows.push(['Durée', 'Sans limite de date']);
  return renderEmailTemplate({
    kicker: 'Formule offerte',
    hero: 'joy',
    title: `L’offre ${opts.planName} vous est offerte`,
    preheader: 'Votre formule offerte est active sur LeOui.net',
    bodyHtml:
      p(`Bonjour <strong>${esc(opts.name)}</strong>,`) +
      p(`Bonne nouvelle : l’équipe LeOui.net vous offre la formule <strong>${esc(opts.planName)}</strong>, sans aucun paiement. Tous ses avantages sont actifs dès maintenant sur votre fiche.`) +
      infoTable(rows) +
      perkList(opts.perks) +
      planShowcase(opts.planName) +
      (opts.endsAt
        ? p('À la fin de la période offerte, vous pourrez souscrire à tout moment depuis votre espace pour conserver ces avantages.')
        : p('Cette formule vous est offerte par LeOui.net. Vous conservez aussi la possibilité de souscrire à tout moment depuis votre espace.')),
    ctaLabel: 'Découvrir mon espace',
    ctaUrl: appUrl('/espace-prestataire/abonnement'),
    footerNote: 'Vous recevez cet e-mail car une formule offerte a été activée sur votre compte LeOui.net.',
  });
}

export function renderGiftEndingEmail(opts: { name: string; planName: string; endsAt: string }) {
  return renderEmailTemplate({
    hero: 'flowers',
    kicker: 'Rappel',
    title: 'Votre formule offerte se termine bientôt',
    preheader: `Fin de la formule ${opts.planName} offerte le ${frDate(opts.endsAt)}`,
    bodyHtml:
      p(`Bonjour <strong>${esc(opts.name)}</strong>,`) +
      p(`La formule <strong>${esc(opts.planName)}</strong> qui vous était offerte se termine le <strong>${frDate(opts.endsAt)}</strong>. Pour conserver votre visibilité et vos outils, choisissez dès maintenant la formule qui vous convient.`),
    ctaLabel: 'Choisir mon abonnement',
    ctaUrl: appUrl('/espace-prestataire/abonnement'),
    footerNote: 'Vous recevez cet e-mail car votre formule offerte LeOui.net arrive à échéance.',
  });
}

export function renderGiftExpiredEmail(opts: { name: string; planName: string }) {
  return renderEmailTemplate({
    hero: 'veil',
    kicker: 'Abonnement',
    title: 'Votre formule offerte est terminée',
    preheader: 'Votre compte repasse en formule gratuite',
    bodyHtml:
      p(`Bonjour <strong>${esc(opts.name)}</strong>,`) +
      p(`La formule <strong>${esc(opts.planName)}</strong> qui vous était offerte est arrivée à son terme. Votre fiche reste visible avec les fonctionnalités de base, et vous pouvez retrouver tous les avantages en souscrivant à tout moment.`),
    ctaLabel: 'Reprendre mon offre',
    ctaUrl: appUrl('/espace-prestataire/abonnement'),
    footerNote: 'Vous recevez cet e-mail suite à la fin de votre formule offerte LeOui.net.',
  });
}

export function renderPeriodExtendedEmail(opts: { name: string; planName: string; days: number; newEnd: string; extraCharge: number; nextInvoice: number }) {
  const rows: [string, string][] = [
    ['Offre', esc(opts.planName)],
    ['Prolongation', `${opts.days} jour${opts.days > 1 ? 's' : ''}`],
    ['Nouvelle échéance', frDate(opts.newEnd)],
  ];
  if (opts.extraCharge > 0) {
    rows.push(['Jours de prolongation', eur(opts.extraCharge)], ['Prochain prélèvement', eur(opts.nextInvoice)]);
  }
  return renderEmailTemplate({
    hero: 'joy',
    kicker: 'Abonnement',
    title: 'Votre échéance a été décalée',
    preheader: `Nouvelle échéance : ${frDate(opts.newEnd)}`,
    bodyHtml:
      p(`Bonjour <strong>${esc(opts.name)}</strong>,`) +
      p(`À votre demande, nous avons décalé l’échéance de votre abonnement <strong>${esc(opts.planName)}</strong>. Vos avantages restent actifs sans interruption.`) +
      infoTable(rows) +
      (opts.extraCharge > 0
        ? p('Les jours de prolongation sont ajoutés au prochain prélèvement, au prorata de votre offre.')
        : p('Ces jours de prolongation vous sont offerts.')),
    ctaLabel: 'Voir mon abonnement',
    ctaUrl: appUrl('/espace-prestataire/abonnement'),
    footerNote: 'Vous recevez cet e-mail suite à une modification de votre abonnement LeOui.net.',
  });
}

/* ── Sécurité compte ── */

export function renderPasswordResetEmail(opts: { name: string; link: string }) {
  return renderEmailTemplate({
    kicker: 'Sécurité du compte',
    title: 'Réinitialiser votre mot de passe',
    preheader: 'Vous avez demandé à réinitialiser votre mot de passe',
    hero: 'celebration',
    bodyHtml:
      p(`Bonjour <strong>${esc(opts.name)}</strong>,`) +
      p('Vous avez demandé la réinitialisation du mot de passe de votre compte LeOui.net. Cliquez sur le bouton ci-dessous pour en choisir un nouveau. Le lien est valable <strong>1 heure</strong> et à usage unique.') +
      `<p style="margin:16px 0 0;font-size:13.5px;color:${BRAND.muted};line-height:1.5;">Si vous n’êtes pas à l’origine de cette demande, ignorez simplement cet e-mail : votre mot de passe actuel reste inchangé.</p>`,
    ctaLabel: 'Choisir un nouveau mot de passe',
    ctaUrl: opts.link,
    footerNote: 'Vous recevez cet e-mail suite à une demande de réinitialisation sur LeOui.net.',
  });
}

export function renderVerifyEmailEmail(opts: { name: string; link: string; role?: string }) {
  const isVendor = opts.role === 'vendor' || opts.role === 'planner';
  return renderEmailTemplate({
    kicker: 'Bienvenue',
    title: 'Confirmez votre adresse e-mail',
    preheader: isVendor
      ? 'Indispensable pour activer votre espace et rendre votre fiche visible'
      : 'Une dernière étape pour sécuriser votre compte',
    hero: 'couple',
    bodyHtml:
      p(`Bonjour <strong>${esc(opts.name)}</strong>,`) +
      (isVendor
        ? p('Votre compte prestataire vient d’être créé. <strong>Cliquez sur le bouton ci-dessous pour confirmer votre adresse e-mail</strong> : c’est indispensable pour accéder à votre espace et pour que votre fiche apparaisse dans l’annuaire.')
        : p('Votre compte vient d’être créé. <strong>Cliquez sur le bouton ci-dessous pour confirmer que cette adresse e-mail est bien la vôtre</strong> : cela sécurise votre compte et vous garantit de recevoir les réponses de vos prestataires.')) +
      `<p style="margin:16px 0 0;font-size:13.5px;color:${BRAND.muted};line-height:1.5;">Vous n’avez pas créé de compte ? Ignorez simplement cet e-mail.</p>`,
    ctaLabel: 'Confirmer mon adresse e-mail',
    ctaUrl: opts.link,
    footerNote: 'Vous recevez cet e-mail suite à la création de votre compte LeOui.net.',
  });
}


export function renderPasswordChangedEmail(opts: { name: string; email: string }) {
  return renderEmailTemplate({
    hero: 'veil',
    kicker: 'Sécurité du compte',
    title: 'Votre mot de passe a été modifié',
    preheader: 'Confirmation de changement de mot de passe',
    bodyHtml:
      p(`Bonjour <strong>${esc(opts.name)}</strong>,`) +
      p(`Le mot de passe de votre compte <strong>${esc(opts.email)}</strong> vient d’être modifié. Si c’est bien vous, aucune action n’est requise.`) +
      `<div style="margin:18px 0 0;padding:14px 16px;background:#FEF2F2;border-radius:10px;font-size:13.5px;color:#991B1B;line-height:1.5;">
        <strong>Vous n’êtes pas à l’origine de cette modification&nbsp;?</strong><br/>
        Votre compte est peut-être compromis&nbsp;: reconnectez-vous au plus vite pour définir un nouveau mot de passe, puis contactez-nous.
      </div>`,
    ctaLabel: 'Sécuriser mon compte',
    ctaUrl: appUrl('/login'),
    footerNote: 'Vous recevez cet e-mail suite à un changement sur votre compte LeOui.net.',
  });
}

/* ── Assistance ── */

export function renderSupportReceivedEmail(opts: { name: string; subject: string; category: string; message: string }) {
  return renderEmailTemplate({
    kicker: 'Assistance',
    hero: 'support',
    title: 'Nous avons bien reçu votre demande',
    preheader: `Votre demande « ${opts.subject} » est prise en charge`,
    bodyHtml:
      p(`Bonjour <strong>${esc(opts.name)}</strong>,`) +
      p('Merci de nous avoir écrit. Un membre de l’équipe vous répond sous 24h ouvrées.') +
      infoTable([['Objet', esc(opts.subject)], ['Type', esc(opts.category)]]) +
      quote(esc(opts.message)),
    ctaLabel: 'Suivre ma demande',
    ctaUrl: appUrl('/espace-couple'),
    footerNote: 'Vous recevez cet e-mail car vous avez contacté l’assistance LeOui.net.',
  });
}

export function renderSupportReplyEmail(opts: { name: string; subject: string; reply: string }) {
  return renderEmailTemplate({
    kicker: 'Assistance',
    hero: 'support',
    title: 'Nous avons répondu à votre demande',
    preheader: `Réponse à « ${opts.subject} »`,
    bodyHtml: p(`Bonjour <strong>${esc(opts.name)}</strong>,`) + infoTable([['Objet', esc(opts.subject)]]) + quote(esc(opts.reply).replace(/\n/g, '<br/>')) + `<p style="margin:0;color:${BRAND.muted};font-size:13.5px;">Poursuivez la conversation depuis l’assistance, en bas à droite de votre espace.</p>`,
    ctaLabel: 'Ouvrir la conversation',
    ctaUrl: appUrl('/espace-couple'),
    footerNote: 'Vous recevez cet e-mail car vous avez contacté l’assistance LeOui.net.',
  });
}

/* ── LeOui Market ── */

export function renderMarketOrderEmail(opts: { role: 'buyer' | 'seller'; name: string; listing: string; amount: string; orderId: string }) {
  const buyer = opts.role === 'buyer';
  return renderEmailTemplate({
    kicker: 'LeOui Market',
    hero: 'market',
    title: buyer ? 'Votre commande est confirmée' : 'Vous avez une nouvelle commande',
    preheader: buyer ? `Paiement sécurisé pour « ${opts.listing} »` : `« ${opts.listing} » vient d’être acheté`,
    bodyHtml:
      p(`Bonjour <strong>${esc(opts.name)}</strong>,`) +
      p(buyer
        ? 'Votre paiement est bien reçu et <strong>sécurisé sous séquestre</strong>&nbsp;: le vendeur n’est réglé qu’une fois la réception confirmée.'
        : 'Le paiement est <strong>bloqué sous séquestre</strong>. Préparez l’envoi ou la remise en main propre&nbsp;: vous êtes réglé dès la confirmation de réception.') +
      infoTable([['Article', esc(opts.listing)], ['Montant', esc(opts.amount)], ['Référence', esc(opts.orderId)]]),
    ctaLabel: 'Voir la commande',
    ctaUrl: appUrl(buyer ? '/app/market/mes-commandes' : '/app/market/mes-ventes'),
    footerNote: 'Vous recevez cet e-mail car vous avez une commande sur LeOui Market.',
  });
}

export function renderMarketShippedEmail(opts: { name: string; listing: string; carrier: string; tracking: string; orderId: string }) {
  return renderEmailTemplate({
    kicker: 'LeOui Market',
    hero: 'market',
    title: 'Votre colis est en route',
    preheader: `« ${opts.listing} » a été expédié`,
    bodyHtml:
      p(`Bonjour <strong>${esc(opts.name)}</strong>,`) +
      p('Le vendeur vient d’expédier votre commande. Une fois le colis reçu, confirmez la réception pour libérer le paiement au vendeur.') +
      infoTable([['Article', esc(opts.listing)], ['Transporteur', esc(opts.carrier)], ['N° de suivi', esc(opts.tracking)], ['Référence', esc(opts.orderId)]]),
    ctaLabel: 'Suivre ma commande',
    ctaUrl: appUrl('/app/market/mes-commandes'),
    footerNote: 'Vous recevez cet e-mail car vous avez une commande sur LeOui Market.',
  });
}

export function renderMarketDisputeEmail(opts: { name: string; listing: string; reason: string; orderId: string }) {
  return renderEmailTemplate({
    hero: 'market',
    kicker: 'LeOui Market',
    title: 'Un litige a été ouvert',
    preheader: `Litige sur « ${opts.listing} »`,
    bodyHtml:
      p(`Bonjour <strong>${esc(opts.name)}</strong>,`) +
      p('Un litige est ouvert sur l’une de vos commandes. Les fonds sont <strong>gelés</strong> le temps de l’examen par notre équipe, qui arbitre en toute neutralité.') +
      infoTable([['Article', esc(opts.listing)], ['Référence', esc(opts.orderId)]]) +
      quote(esc(opts.reason)),
    ctaLabel: 'Consulter le litige',
    ctaUrl: appUrl('/app/market/litiges'),
    footerNote: 'Vous recevez cet e-mail car vous êtes partie à une commande sur LeOui Market.',
  });
}

/* ── Équipe LeOui.net (admin) ── */

export function renderAdminAlertEmail(opts: { title: string; lines: string[]; ctaLabel?: string; ctaPath?: string }) {
  return renderEmailTemplate({
    hero: 'ceremony',
    kicker: 'Notification interne',
    title: opts.title,
    preheader: opts.title,
    bodyHtml: infoTable(
      opts.lines.map((l): [string, string] => {
        const m = l.match(/^<strong>(.*?)<\/strong>\s*:\s*([\s\S]*)$/);
        return m ? [m[1], m[2]] : ['', l];
      }),
    ),
    ctaLabel: opts.ctaLabel ?? 'Ouvrir l’administration',
    ctaUrl: appUrl(opts.ctaPath ?? '/gestion-627394ec'),
    footerNote: 'Notification interne LeOui.net, réservée à l’équipe.',
  });
}

export function renderContactFormEmail(opts: { name: string; email: string; subject: string; message: string }) {
  return renderEmailTemplate({
    hero: 'joy',
    kicker: 'Formulaire de contact',
    title: esc(opts.subject),
    preheader: `Nouveau message de ${opts.name} via le formulaire de contact`,
    bodyHtml:
      infoTable([['Nom', esc(opts.name)], ['E-mail', `<a href="mailto:${esc(opts.email)}" style="color:${BRAND.rose};text-decoration:none;">${esc(opts.email)}</a>`]]) +
      quote(esc(opts.message).replace(/\n/g, '<br/>')),
    ctaLabel: 'Répondre par e-mail',
    ctaUrl: `mailto:${esc(opts.email)}`,
    footerNote: 'Notification interne LeOui.net, formulaire de contact public.',
  });
}

export function renderSupportStaffAlertEmail(opts: { name: string; role: string; email: string; category: string; subject: string; message: string }) {
  return renderEmailTemplate({
    hero: 'support',
    kicker: `Assistance · ${esc(opts.category)}`,
    title: esc(opts.subject),
    preheader: `${opts.name} (${opts.role}) a ouvert une demande`,
    bodyHtml:
      infoTable([['De', esc(opts.name)], ['Profil', esc(opts.role)], ['E-mail', esc(opts.email) || '-'], ['Type', esc(opts.category)]]) +
      quote(esc(opts.message).replace(/\n/g, '<br/>')),
    ctaLabel: 'Répondre depuis l’administration',
    ctaUrl: appUrl('/gestion-627394ec/support'),
    footerNote: 'Notification interne LeOui.net, assistance.',
  });
}

/* ── Vérification des professionnels ── */

export function renderVerificationChangesEmail(opts: { name: string; items: { label: string; note?: string }[]; message?: string }) {
  const rows = opts.items.map((i): [string, string] => [esc(i.label), i.note ? esc(i.note) : 'À corriger']);
  return renderEmailTemplate({
    hero: 'pro',
    kicker: 'Vérification de votre dossier',
    title: 'Quelques ajustements à faire',
    preheader: 'Votre dossier est presque validé : il reste quelques éléments à corriger',
    bodyHtml:
      p(`Bonjour <strong>${esc(opts.name)}</strong>,`) +
      p('Merci d’avoir complété votre dossier. Notre équipe l’a étudié avec attention : la plupart des éléments sont <strong>déjà validés</strong>. Il reste simplement les points ci-dessous à corriger.') +
      infoTable(rows) +
      (opts.message ? quote(`«&nbsp;${esc(opts.message)}&nbsp;»`) : '') +
      p('Rendez-vous dans votre espace : les éléments validés sont verrouillés, vous n’avez à modifier que ce qui est demandé.'),
    ctaLabel: 'Corriger mon dossier',
    ctaUrl: appUrl('/espace-prestataire/verification'),
    footerNote: 'Vous recevez cet e-mail car vous avez déposé un dossier de vérification sur LeOui.net.',
  });
}

export function renderVerificationValidatedEmail(opts: { name: string }) {
  return renderEmailTemplate({
    hero: 'celebration',
    kicker: 'Compte activé',
    title: 'Votre compte professionnel est validé',
    preheader: 'Bienvenue : toutes les fonctionnalités de votre espace sont débloquées',
    bodyHtml:
      p(`Bonjour <strong>${esc(opts.name)}</strong>,`) +
      p('Bonne nouvelle : votre dossier a été vérifié et <strong>votre compte est officiellement activé</strong>. Vous avez désormais accès à toutes les fonctionnalités de votre espace professionnel.') +
      checklist([
        '<strong>Complétez votre fiche</strong> : description, tarifs, zone d’intervention, photos et réalisations.',
        '<strong>Soignez vos photos</strong> : c’est ce qui déclenche le plus de demandes de couples.',
        '<strong>Répondez vite</strong> : une réponse rapide augmente nettement vos chances de réservation.',
      ]) +
      p('Une fois votre fiche complétée, elle devient éligible à l’annuaire et visible par les couples.'),
    ctaLabel: 'Accéder à mon espace',
    ctaUrl: appUrl('/espace-prestataire'),
    footerNote: 'Vous recevez cet e-mail car votre dossier de vérification a été validé sur LeOui.net.',
  });
}

export function renderVerificationRejectedEmail(opts: { name: string; reason: string; deletionDate: string }) {
  return renderEmailTemplate({
    hero: 'veil',
    kicker: 'Vérification de votre dossier',
    title: 'Votre dossier n’a pas pu être validé',
    preheader: 'Nous ne pouvons pas activer votre compte professionnel',
    bodyHtml:
      p(`Bonjour <strong>${esc(opts.name)}</strong>,`) +
      p('Après étude de votre dossier, nous ne sommes malheureusement pas en mesure d’activer votre compte professionnel&nbsp;:') +
      quote(`«&nbsp;${esc(opts.reason)}&nbsp;»`) +
      p(`Conformément à notre politique de confidentialité, votre profil et les informations associées seront <strong>supprimés définitivement le ${frDate(opts.deletionDate)}</strong>. Si vous pensez qu’il s’agit d’une erreur, répondez à cet e-mail ou contactez-nous avant cette date.`),
    ctaLabel: 'Nous contacter',
    ctaUrl: appUrl('/contact'),
    footerNote: 'Vous recevez cet e-mail car vous avez déposé un dossier de vérification sur LeOui.net.',
  });
}

/* ── Location Market ── */

export function renderRentalRequestEmail(opts: { ownerName: string; renterName: string; listing: string; start: string; end: string; days: number; price: string; deposit: string; message: string }) {
  return renderEmailTemplate({
    kicker: 'LeOui Market · Location',
    hero: 'market',
    title: `${esc(opts.renterName)} souhaite louer votre article`,
    preheader: `Demande de location pour « ${opts.listing} »`,
    bodyHtml:
      p(`Bonjour <strong>${esc(opts.ownerName)}</strong>,`) +
      p(`<strong>${esc(opts.renterName)}</strong> vous fait une demande de location pour <strong>${esc(opts.listing)}</strong>&nbsp;:`) +
      infoTable([['Du', esc(opts.start)], ['Au', esc(opts.end)], ['Durée', `${opts.days} jour${opts.days > 1 ? 's' : ''}`], ['Location', esc(opts.price)], ['Caution', esc(opts.deposit)]]) +
      quote(`«&nbsp;${esc(opts.message)}&nbsp;»`) +
      p('Acceptez ou refusez la demande depuis votre espace. Les dates d’une location acceptée sont automatiquement bloquées.'),
    ctaLabel: 'Répondre à la demande',
    ctaUrl: appUrl('/app/market/mes-locations'),
    footerNote: 'Vous recevez cet e-mail car votre article est proposé à la location sur LeOui Market.',
  });
}

export function renderRentalDecisionEmail(opts: { renterName: string; listing: string; accepted: boolean; start: string; end: string; reason?: string }) {
  return renderEmailTemplate({
    kicker: 'LeOui Market · Location',
    hero: opts.accepted ? 'celebration' : 'veil',
    title: opts.accepted ? 'Votre demande de location est acceptée' : 'Votre demande de location n’a pas été retenue',
    preheader: opts.accepted ? `« ${opts.listing} » vous est réservé` : `Réponse du propriétaire pour « ${opts.listing} »`,
    bodyHtml:
      p(`Bonjour <strong>${esc(opts.renterName)}</strong>,`) +
      (opts.accepted
        ? p(`Bonne nouvelle&nbsp;: le propriétaire a accepté de vous louer <strong>${esc(opts.listing)}</strong> du <strong>${esc(opts.start)}</strong> au <strong>${esc(opts.end)}</strong>.`) +
          p('Échangez dès maintenant avec lui par la messagerie pour convenir de la remise et du retour de l’article ainsi que de la caution.')
        : p(`Le propriétaire n’a malheureusement pas pu donner suite à votre demande pour <strong>${esc(opts.listing)}</strong>.`) +
          (opts.reason ? quote(`«&nbsp;${esc(opts.reason)}&nbsp;»`) : '') +
          p('D’autres articles sont disponibles à la location sur LeOui Market.')),
    ctaLabel: opts.accepted ? 'Voir ma location' : 'Parcourir les annonces',
    ctaUrl: appUrl(opts.accepted ? '/app/market/mes-locations' : '/occasions-mariage/annonces'),
    footerNote: 'Vous recevez cet e-mail car vous avez fait une demande de location sur LeOui Market.',
  });
}
