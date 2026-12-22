import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

export const metadata: Metadata = pageMeta({
  title: "Conditions générales d'utilisation",
  description: "Conditions générales d'utilisation de LeOui.net : règles d'accès à la plateforme, engagements des couples et des prestataires, marketplace et responsabilités.",
  path: '/terms',
});

type Section = { title: string; paragraphs?: string[]; list?: string[] };

const sections: Section[] = [
  {
    title: '1. Éditeur de la Plateforme',
    paragraphs: [
      'LeOui.net est édité par LE OUI PARFAIT, société par actions simplifiée unipersonnelle (SASU), immatriculée au Registre du Commerce et des Sociétés de Paris sous le numéro 102 662 236 (SIRET 102 662 236 00011), dont le siège social est situé 25 rue de Ponthieu, 75008 Paris, France. Numéro de TVA intracommunautaire : FR80 102 662 236.',
      'Directeur de la publication : Junel BOKO ASSOGBA. Contact : contact@leoui.net — +33 6 87 21 71 18.',
      'Hébergement : HOSTINGER operations, UAB, société de droit lituanien, Švitrigailos g. 34, LT-03230 Vilnius, Lituanie — +370 645 03378. Données applicatives hébergées par Google Cloud / Firebase.',
    ],
  },
  {
    title: '2. Objet et acceptation',
    paragraphs: [
      'Les présentes Conditions Générales d’Utilisation (« CGU ») régissent l’accès et l’utilisation de la plateforme LeOui.net (ci-après « la Plateforme »), qui propose : (i) un annuaire de prestataires de mariage ; (ii) des outils d’organisation de mariage pour les couples (planning, plan de table, playlist, gazettes, menus, livre d’or, albums photo, planning du jour J) ; (iii) une place de marché de biens d’occasion entre particuliers, « LeOui Market » ; (iv) des services associés (messagerie, avis, synchronisation d’agenda).',
      'L’utilisation de la Plateforme implique l’acceptation pleine et entière des présentes CGU. Si vous n’acceptez pas ces conditions, vous devez cesser d’utiliser la Plateforme. Les CGU applicables sont celles en vigueur au jour de votre utilisation.',
      'Dans les présentes : « Couple » désigne un utilisateur particulier organisant un mariage ; « Prestataire » désigne un professionnel inscrit à l’annuaire ; « Utilisateur » désigne indifféremment un Couple ou un Prestataire ; « Vendeur » et « Acheteur » désignent les utilisateurs de LeOui Market.',
    ],
  },
  {
    title: '3. Inscription et compte',
    paragraphs: [
      'L’accès à certaines fonctionnalités nécessite la création d’un compte. Vous vous engagez à fournir des informations exactes, complètes et à jour, et à ne pas usurper l’identité d’un tiers. Vous êtes responsable de la confidentialité de vos identifiants et de toute activité effectuée depuis votre compte.',
      'La Plateforme est réservée aux personnes physiques majeures et aux personnes morales représentées par une personne physique habilitée. Toute utilisation du compte par un tiers est sous votre entière responsabilité.',
      'LeOui.net se réserve le droit de suspendre ou supprimer tout compte en cas de violation des présentes CGU, de comportement frauduleux ou d’atteinte aux droits d’autrui, après en avoir informé l’utilisateur sauf urgence ou impératif légal.',
    ],
  },
  {
    title: '4. Rôle d’intermédiaire',
    paragraphs: [
      'LeOui.net est une plateforme technique de mise en relation. Nous ne sommes en aucun cas partie aux contrats conclus entre Couples et Prestataires, ni aux ventes réalisées entre Vendeurs et Acheteurs sur LeOui Market. Les obligations nées de ces contrats (devis, prestations, prix, délais, garanties) incombent exclusivement aux parties.',
      'Nous ne garantissons ni la conclusion d’un contrat, ni la qualité, la conformité ou l’exécution des prestations et des ventes conclues entre utilisateurs.',
    ],
  },
  {
    title: '5. Prestataires : inscription et vérification',
    paragraphs: [
      'L’inscription à l’annuaire est réservée aux professionnels du mariage. Le Prestataire déclare et garantit être dûment immatriculé, disposer des autorisations nécessaires à son activité et d’une assurance professionnelle en cours de validité.',
      'Pour être référencé publiquement, le Prestataire doit soumettre un dossier de vérification comprenant notamment un document d’identité de son représentant, un justificatif d’immatriculation et une attestation d’assurance. LeOui.net procède à un examen humain de ce dossier. La validation matérialise uniquement la cohérence des informations fournies ; elle ne constitue ni une certification, ni une garantie de la qualité des prestations.',
      'Le Prestataire s’engage à maintenir ses informations à jour. Tout document falsifié ou information mensongère expose à une suspension immédiate du compte, sans préjudice d’éventuelles poursuites.',
    ],
  },
  {
    title: '6. Outils d’organisation et contenus du Couple',
    paragraphs: [
      'Les outils d’organisation (planning, plan de table, playlist, gazettes, menus, livre d’or, albums photo, planning du jour J) permettent au Couple de saisir, structurer et partager des informations relatives à son événement, y compris concernant des invités.',
      'Le Couple est seul responsable des contenus qu’il saisit et diffuse via ces outils, et garantit disposer des droits et autorisations nécessaires, notamment pour les données et images concernant des tiers (invités, prestataires). Il lui appartient d’informer les personnes concernées.',
      'Lorsqu’un Prestataire lie un rendez-vous à un client, le client en est informé et peut consulter, modifier ou supprimer ce rendez-vous dans son propre espace.',
    ],
  },
  {
    title: '7. Synchronisation Google Agenda',
    paragraphs: [
      'La fonctionnalité de synchronisation permet, sur demande expresse de l’Utilisateur, de créer, mettre à jour et supprimer dans son agenda Google principal les événements issus de la Plateforme, et de répercuter dans la Plateforme les modifications apportées à ces événements dans Google Agenda.',
      'Lorsqu’un Prestataire lie un rendez-vous à un client, l’adresse e-mail du client peut être ajoutée en tant qu’invité de l’événement dans l’agenda Google du Prestataire, ce qui déclenche l’envoi automatique d’une invitation par Google. Le client peut accepter ou refuser cette invitation.',
      'L’Utilisateur peut déconnecter son compte Google à tout moment depuis ses paramètres. La synchronisation étant effectuée au fil des actions et des consultations, elle n’est pas garantie en temps réel.',
    ],
  },
  {
    title: '8. Abonnements et services payants',
    paragraphs: [
      'Certaines fonctionnalités destinées aux Prestataires peuvent être proposées dans le cadre d’offres payantes (abonnements, mises en avant, services à la demande). Les tarifs, caractéristiques et conditions de chaque offre sont précisés au moment de la souscription.',
      'Sauf mention contraire, les abonnements sont souscrits pour une durée déterminée et sont reconductibles ; ils peuvent être résiliés à tout moment avec effet à la fin de la période en cours, depuis l’espace du Prestataire. Les paiements sont traités par nos prestataires de paiement agréés (Stripe, PayPal).',
      'Pour les offres en ligne réservées aux professionnels, le droit de rétractation du consommateur ne s’applique pas. Pour les souscriptions à distance dont pourrait bénéficier un consommateur, le droit de rétractation s’exerce dans les conditions et limites prévues par le Code de la consommation ; pour les contenus numériques fournis immédiatement, ce droit est levé dès lors que l’utilisateur y renonce expressément lors de l’achat.',
    ],
  },
  {
    title: '9. LeOui Market — règles spécifiques de la place de marché',
    paragraphs: [
      'LeOui Market met en relation des particuliers pour la vente et l’achat de biens d’occasion liés à l’univers du mariage. LeOui.net intervient exclusivement comme intermédiaire technique et n’est ni vendeur, ni acheteur, ni revendeur des biens.',
      'Commission et frais : la Plateforme prélève une commission de 8 % TTC sur le montant des articles de chaque vente conclue, prélevée sur la part reversée au Vendeur. Des frais de protection acheteur de 5 % du montant des articles sont en outre facturés à l’Acheteur au moment du paiement. Les frais de livraison éventuels s’ajoutent le cas échéant.',
      'Séquestre des paiements : les fonds versés par l’Acheteur sont conservés en séquestre par nos prestataires de paiement jusqu’à confirmation de la bonne réception par l’Acheteur ou, en cas de remise en main propre, saisie du code de remise par le Vendeur. Les fonds sont alors reversés au Vendeur, déduction faite de la commission. Aucun litige en cours ne bloque le versement : tant qu’un litige est actif, les fonds restent en séquestre.',
      'Paiements et versements : traités par Stripe et PayPal. Le Vendeur doit compléter la procédure d’identification (KYC) exigée par le prestataire de paiement pour recevoir ses versements. LeOui.net ne détient jamais les fonds pour son propre compte.',
      'Litiges : l’Acheteur peut ouvrir un litige en cas d’article non reçu, endommagé ou non conforme à l’annonce. Les parties disposent de la messagerie et des preuves pour s’accorder ; à défaut, LeOui.net peut procéder à un arbitrage au vu des éléments fournis (photos, suivi, échanges), dont la décision peut conduire au remboursement total ou partiel de l’Acheteur ou au versement au Vendeur.',
      'Rétractation : les ventes conclues entre particuliers ne sont pas soumises au droit de rétractation du Code de la consommation. Lorsque le Vendeur agit en qualité de professionnel, l’Acheteur consommateur conserve les droits prévus par la loi, exercés directement contre ce Vendeur professionnel.',
      'Le Vendeur garantit être propriétaire des biens mis en vente, que ceux-ci sont licites, authentiques et conformes à leur description. Sont interdits notamment les biens contrefaits, volés, dangereux ou soumis à restrictions légales. LeOui.net peut retirer toute annonce illicite ou signalée et suspendre les comptes concernés.',
    ],
  },
  {
    title: '10. Avis, messages et contenus',
    paragraphs: [
      'Les avis publiés doivent refléter une expérience réelle et personnelle. Sont interdits les faux avis, les avis rédigés par le Prestataire lui-même ou à sa demande contre contrepartie, ainsi que tout contenu diffamatoire, injurieux, discriminatoire, illicite ou portant atteinte à la vie privée.',
      'La messagerie est réservée aux échanges nécessaires à l’organisation du mariage et aux transactions du Market. Tout usage commercial détourné, spam, harcèlement ou contournement de la Plateforme pour éviter ses frais est interdit.',
      'LeOui.net se réserve le droit de modérer, masquer ou supprimer tout contenu illicite ou contraire aux présentes, et de répondre aux signalements conformément aux obligations légales applicables.',
    ],
  },
  {
    title: '11. Propriété intellectuelle',
    paragraphs: [
      'La Plateforme, ses marques, logos, textes, interfaces, bases de données et logiciels sont la propriété exclusive de LeOui.net ou de ses concédants, protégés par le Code de la propriété intellectuelle. Toute reproduction, extraction ou exploitation sans autorisation écrite préalable est interdite.',
      'En publiant du contenu sur la Plateforme (photos, descriptions, portfolio, avis), vous nous concédez une licence non exclusive, mondiale et gratuite d’utilisation, de reproduction et de représentation de ce contenu aux seules fins de fonctionnement, de promotion et d’amélioration de la Plateforme, pour la durée de sa publication. Vous conservez tous vos droits sur ce contenu et garantissez en être titulaire.',
    ],
  },
  {
    title: '12. Responsabilité',
    paragraphs: [
      'LeOui.net s’engage à mettre en œuvre les moyens nécessaires au bon fonctionnement de la Plateforme (obligation de moyens). Nous ne garantissons ni la disponibilité ininterrompue du service, ni l’exactitude des informations publiées par les utilisateurs, ni le résultat des mises en relation.',
      'Nous ne saurions être tenus responsables : des actes, omissions, manquements ou contenus des utilisateurs ; des contrats et litiges nés entre eux (sauf arbitrage expressément prévu au Market) ; des dommages indirects, pertes de données, pertes de chance ou préjudices immatériels ; des interruptions liées à la maintenance, aux sous-traitants ou aux cas de force majeure.',
      'En tout état de cause, dans la limite permise par la loi, la responsabilité totale de LeOui.net envers un utilisateur ne pourra excéder les sommes effectivement perçues par nous auprès de cet utilisateur au titre du service concerné au cours des douze derniers mois.',
      'Aucune disposition ne limite les droits impératifs du consommateur ni notre responsabilité en cas de dol, de faute lourde ou d’atteinte à la personne.',
    ],
  },
  {
    title: '13. Données personnelles',
    paragraphs: [
      'Le traitement de vos données personnelles est décrit dans notre Politique de confidentialité, accessible à l’adresse leoui.net/privacy, qui fait partie intégrante des présentes CGU.',
    ],
  },
  {
    title: '14. Durée et résiliation',
    paragraphs: [
      'Vous pouvez supprimer votre compte à tout moment. En cas de manquement grave aux présentes CGU, nous pouvons suspendre ou résilier votre accès, sans préjudice des dommages et intérêts éventuels et des obligations légales de conservation.',
      'Les stipulations relatives à la propriété intellectuelle, à la responsabilité, aux transactions réalisées et au droit applicable survivent à la résiliation.',
    ],
  },
  {
    title: '15. Modification des CGU',
    paragraphs: [
      'LeOui.net peut modifier les présentes CGU à tout moment pour tenir compte des évolutions du service ou de la réglementation. Les modifications substantielles sont notifiées aux utilisateurs par e-mail ou notification sur la Plateforme avant leur entrée en vigueur. La poursuite de l’utilisation après notification vaut acceptation.',
    ],
  },
  {
    title: '16. Droit applicable, médiation et litiges',
    paragraphs: [
      'Les présentes CGU sont soumises au droit français. En cas de litige, une solution amiable sera recherchée en priorité via contact@leoui.net.',
      'Conformément aux articles L.612-1 et suivants du Code de la consommation, après une réclamation écrite préalable restée sans solution satisfaisante, le consommateur peut recourir gratuitement au médiateur de la consommation dont relève LE OUI PARFAIT : Société Médiation Professionnelle (SMP), rue Marc Sangnier, 33130 Bègles, France — saisine en ligne sur www.mediateur-consommation-smp.fr. La plateforme européenne de règlement en ligne des litiges est accessible sur https://ec.europa.eu/consumers/odr.',
      'À défaut d’accord amiable ou de médiation, le litige sera porté devant les tribunaux compétents conformément aux règles de droit commun ; pour le consommateur, au choix, ceux de son domicile ou du lieu de l’événement dommageable.',
    ],
  },
];

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-white">
      <Header />
      <section className="bg-rose-600 py-16 text-center px-6">
        <h1 className="font-display text-display-md text-white mb-3">Conditions générales d'utilisation</h1>
        <p className="text-body-md text-white/60">Dernière mise à jour : novembre 2026</p>
      </section>
      <section className="py-16 px-6">
        <div className="max-w-3xl mx-auto space-y-10">
          {sections.map(({ title, paragraphs, list }) => (
            <div key={title}>
              <h2 className="font-serif text-heading-xl text-charcoal-900 mb-3" style={{ fontWeight: 500 }}>{title}</h2>
              {paragraphs?.map((p, i) => (
                <p key={i} className="text-body-md text-charcoal-600 leading-relaxed mb-3">{p}</p>
              ))}
              {list && (
                <ul className="list-disc pl-6 space-y-2 text-body-md text-charcoal-600 leading-relaxed">
                  {list.map((item, i) => <li key={i}>{item}</li>)}
                </ul>
              )}
            </div>
          ))}
        </div>
      </section>
      <Footer />
    </div>
  );
}
