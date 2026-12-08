import type { LandingVendor } from '@/lib/seo-landing';

export interface FaqItem {
  q: string;
  a: string;
}

const priceHint = (vendors: LandingVendor[]): string => {
  const nums = vendors
    .map((v) => parseFloat(String(v.startingPrice).replace(/[^0-9.,]/g, '').replace(',', '.')))
    .filter((n) => isFinite(n) && n > 0);
  if (!nums.length) return '';
  const min = Math.round(Math.min(...nums));
  return ` Sur LeOui.net, les tarifs affichés démarrent autour de ${min.toLocaleString('fr-FR')} €, à moduler selon la formule choisie et la durée de prestation.`;
};

export function categoryFaq(category: string, vendors: LandingVendor[], city?: string): FaqItem[] {
  const cat = category.toLowerCase();
  const where = city ? ` à ${city}` : ' en France';
  const lead = city ? `à ${city}` : 'partout en France';
  return [
    {
      q: `Combien coûte un prestataire ${cat}${where} ?`,
      a: `Les tarifs d'un prestataire ${cat} varient selon l'expérience, la durée de prestation et la période de l'année.${priceHint(vendors)} Le plus simple reste de comparer plusieurs fiches et de demander un devis gratuit : c'est sans engagement.`,
    },
    {
      q: `Combien de temps à l'avance réserver son prestataire ${cat} ?`,
      a: `Pour un mariage en haute saison (mai à septembre), nous recommandons de réserver 9 à 12 mois à l'avance. En basse saison ou pour un mariage en semaine, 4 à 6 mois suffisent souvent. Les dates de mai et septembre partent le plus vite.`,
    },
    {
      q: `Comment choisir un bon prestataire ${cat} pour son mariage ?`,
      a: `Trois réflexes : regardez ses photos et réalisations récentes, lisez les avis laissés par des couples mariés, puis échangez directement pour vérifier le feeling et la disponibilité à votre date. Sur LeOui.net, chaque fiche regroupe photos, avis vérifiés et tarif de départ pour comparer objectivement.`,
    },
    {
      q: `Combien de prestataires ${cat} trouve-t-on ${lead} ?`,
      a: vendors.length
        ? `LeOui.net référence actuellement ${vendors.length} prestataire${vendors.length > 1 ? 's' : ''} ${cat} ${lead}. La liste est mise à jour régulièrement : pensez à demander un devis tôt, les plus demandés sont vite complets.`
        : `L'annuaire LeOui.net s'enrichit en continu : de nouveaux prestataires ${cat} nous rejoignent chaque semaine ${lead}.`,
    },
    {
      q: `Le devis est-il vraiment gratuit ?`,
      a: `Oui. Contacter un prestataire via LeOui.net est gratuit et sans engagement, pour le couple comme pour le professionnel. Vous comparez les réponses, puis vous décidez librement.`,
    },
  ];
}
