import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

export const metadata: Metadata = pageMeta({
  title: 'Politique de confidentialité',
  description: 'Comment LeOui.net collecte, utilise et protège vos données personnelles.',
  path: '/privacy',
});

type Section = { title: string; paragraphs?: string[]; list?: string[] };

const sections: Section[] = [
  {
    title: '1. Éditeur et responsable de traitement',
    paragraphs: [
      'La présente politique de confidentialité décrit la manière dont LeOui.net (ci-après « la Plateforme », « nous ») collecte, utilise, conserve et protège les données à caractère personnel de ses utilisateurs, conformément au Règlement (UE) 2016/679 du 27 avril 2016 (« RGPD ») et à la loi n° 78-17 du 6 janvier 1978 relative à l’informatique, aux fichiers et aux libertés, dans sa version modifiée.',
      'Responsable de traitement : LE OUI PARFAIT, société par actions simplifiée unipersonnelle (SASU), immatriculée au Registre du Commerce et des Sociétés de Paris sous le numéro 102 662 236, dont le siège social est situé 25 rue de Ponthieu, 75008 Paris, France.',
      'Contact pour toute question relative à la protection des données : contact@leoui.net.',
    ],
  },
  {
    title: '2. Données collectées',
    paragraphs: [
      'Nous collectons uniquement les données nécessaires à la fourniture de nos services. Selon votre usage de la Plateforme, il peut s’agir des catégories suivantes :',
    ],
    list: [
      'Données d’identification et de compte : nom, prénom, adresse e-mail, numéro de téléphone, mot de passe (chiffré et géré par Firebase Authentication — nous n’y avons jamais accès en clair), photographie de profil.',
      'Données relatives au mariage : date et lieu de l’événement, nombre d’invités, budget indicatif, préférences, informations saisies dans les outils d’organisation (planning, plan de table, playlist, journaux « gazettes », menus, livre d’or, albums photo).',
      'Données des invités saisies par le couple (noms, places attribuées, messages du livre d’or) : ces données sont renseignées par nos utilisateurs, qui en sont responsables et doivent disposer du droit de les communiquer.',
      'Données professionnelles des prestataires : raison sociale, nom du représentant, numéros SIREN/SIRET, adresse professionnelle, catégorie d’activité, description de l’entreprise, portfolio.',
      'Pièces justificatives de vérification des prestataires : document d’identité, justificatif d’immatriculation (Kbis, RNE ou équivalent) et attestation d’assurance professionnelle, collectés dans le cadre de notre procédure de vérification des profils.',
      'Données de transactions LeOui Market : annonces, commandes, montants, adresses de livraison, historique des litiges et arbitrages.',
      'Données de paiement : elles sont collectées et traitées directement par nos prestataires de paiement agréés Stripe, Inc. et PayPal (Europe) S.à r.l. LeOui.net ne stocke ni ne traite jamais vos numéros de carte bancaire. Pour les vendeurs, les données d’identité et de coordonnées bancaires demandées lors de l’onboarding Stripe Connect sont traitées par Stripe.',
      'Données de synchronisation Google Agenda : si vous connectez votre compte Google, nous accédons uniquement à votre adresse e-mail de compte et à la gestion des événements de votre agenda principal, dans les conditions décrites à l’article 9.',
      'Messages et contenus : conversations entre utilisateurs, avis publiés, demandes de contact adressées aux prestataires, signalements.',
      'Données techniques et de navigation : adresse IP, type de navigateur et d’appareil, pages consultées, journaux de connexion nécessaires à la sécurité et au bon fonctionnement de la Plateforme.',
    ],
  },
  {
    title: '3. Finalités et bases légales',
    paragraphs: ['Nous traitons vos données pour les finalités suivantes, sur les bases légales indiquées :'],
    list: [
      'Création et gestion de votre compte, fourniture des outils d’organisation et de mise en relation — exécution du contrat (art. 6.1.b RGPD).',
      'Fonctionnement de la place de marché LeOui Market : commandes, séquestre des paiements, gestion des litiges, versements aux vendeurs — exécution du contrat.',
      'Vérification des profils prestataires afin de sécuriser la Plateforme et protéger les utilisateurs contre les faux profils — intérêt légitime (art. 6.1.f).',
      'Synchronisation de votre agenda, à votre demande expresse, lorsque vous connectez votre compte Google — exécution du contrat.',
      'Envoi de communications relatives au service (confirmations, alertes, rappels) — exécution du contrat ; communications commerciales — consentement ou intérêt légitime selon les cas, avec possibilité de désinscription à tout moment.',
      'Sécurité, prévention de la fraude, résolution des incidents techniques — intérêt légitime.',
      'Respect de nos obligations légales et réglementaires, notamment comptables et fiscales relatives aux transactions — obligation légale (art. 6.1.c).',
      'Statistiques d’utilisation anonymisées ou pseudonymisées destinées à améliorer la Plateforme — intérêt légitime ou consentement selon le cas des cookies concernés.',
    ],
  },
  {
    title: '4. Destinataires et sous-traitants',
    paragraphs: [
      'Vos données ne sont jamais vendues ni louées à des tiers. Elles sont accessibles aux seules personnes et entités suivantes, dans la limite du nécessaire :',
    ],
    list: [
      'Nos équipes habilitées (support, modération, vérification des prestataires).',
      'Les prestataires que vous contactez ou qui vous envoient un rendez-vous, qui reçoivent uniquement les informations nécessaires à la mise en relation.',
      'Nos sous-traitants techniques, liés par des obligations contractuelles de confidentialité et de sécurité conformes à l’article 28 du RGPD : Google LLC / Firebase (authentification, base de données Firestore, hébergement des données), Cloudinary Ltd (hébergement des images et justificatifs), Stripe, Inc. et PayPal (Europe) S.à r.l. (paiements), HOSTINGER operations, UAB (hébergement du site).',
      'Les autorités publiques ou judiciaires lorsque la loi l’exige.',
    ],
  },
  {
    title: '5. Transferts hors Union européenne',
    paragraphs: [
      'Certains de nos sous-traitants (Google/Firebase, Cloudinary, Stripe) traitent des données sur des serveurs situés aux États-Unis ou dans d’autres pays tiers. Notre hébergeur Hostinger est établi en Lituanie, au sein de l’Union européenne. Ces transferts sont encadrés par des garanties appropriées au sens des articles 44 et suivants du RGPD, notamment les clauses contractuelles types adoptées par la Commission européenne et, le cas échéant, le Data Privacy Framework UE-États-Unis.',
      'Vous pouvez obtenir copie des garanties applicables en nous écrivant à contact@leoui.net.',
    ],
  },
  {
    title: '6. Durées de conservation',
    list: [
      'Compte et données de profil : pendant toute la durée de vie du compte, puis 3 ans à compter de sa clôture à des fins de preuve, sauf suppression anticipée à votre demande.',
      'Pièces justificatives de vérification des prestataires : supprimées sans délai après la clôture du dossier de vérification (validation ou refus), conformément à notre procédure interne de purge, sauf obligation légale de conservation.',
      'Données de transactions et de paiement (commandes, factures, litiges) : 10 ans, conformément aux obligations comptables et fiscales.',
      'Conversations et contenus : pendant la durée de vie du compte, sauf suppression par l’utilisateur.',
      'Jetons d’accès Google (tokens) : jusqu’à la déconnexion de votre compte Google depuis la Plateforme ou la révocation de l’accès ; ils sont alors supprimés.',
      'Journaux techniques et de sécurité : 12 mois maximum.',
      'Cookies : 13 mois maximum pour les cookies de mesure d’audience.',
    ],
  },
  {
    title: '7. Sécurité',
    paragraphs: [
      'Nous mettons en œuvre des mesures techniques et organisationnelles appropriées pour protéger vos données contre tout accès non autorisé, perte, altération ou divulgation : chiffrement des échanges en HTTPS, authentification gérée par Firebase Authentication, contrôle d’accès par règles de sécurité au niveau de la base de données, chiffrement AES-256-GCM des jetons de connexion aux services tiers, principe du moindre privilège pour les accès internes.',
      'En cas de violation de données susceptible d’engendrer un risque élevé pour vos droits et libertés, nous vous en informerons conformément aux articles 33 et 34 du RGPD.',
    ],
  },
  {
    title: '8. Cookies',
    paragraphs: [
      'La Plateforme utilise des cookies et technologies similaires pour : assurer le fonctionnement technique et l’authentification (cookies strictement nécessaires, exemptés de consentement) ; mémoriser vos préférences ; mesurer l’audience et améliorer le service (soumis à votre consentement).',
      'Vous pouvez à tout moment retirer ou modifier votre consentement et configurer votre navigateur pour refuser les cookies. Le refus des cookies nécessaires peut empêcher le fonctionnement de certaines fonctionnalités.',
    ],
  },
  {
    title: '9. Données Google — synchronisation d’agenda',
    paragraphs: [
      'Lorsque vous choisissez de connecter votre compte Google, la Plateforme accède, avec votre consentement exprès, aux données suivantes via l’API Google Calendar : votre adresse e-mail de compte et les événements de votre agenda principal, dans la seule mesure nécessaire à la création, la mise à jour et la suppression des événements issus de LeOui.net.',
      'L’utilisation et le transfert vers toute autre application des informations reçues des API Google par LeOui.net sont conformes à la « Google API Services User Data Policy », y compris à ses exigences de « Limited Use ». En particulier : nous n’utilisons ces données que pour fournir la fonctionnalité de synchronisation ; nous ne les utilisons pas à des fins publicitaires ; nous ne les transmettons à aucun tiers ; aucune personne physique ne les lit, sauf avec votre accord, pour des raisons de sécurité ou pour se conformer à la loi.',
      'Vous pouvez déconnecter votre compte Google à tout moment depuis vos paramètres ou révoquer l’accès depuis votre compte Google (myaccount.google.com/permissions). Vos jetons d’accès sont alors supprimés de nos systèmes.',
    ],
  },
  {
    title: '10. Vos droits',
    paragraphs: [
      'Conformément au RGPD, vous disposez des droits suivants sur vos données : droit d’accès, droit de rectification, droit à l’effacement (« droit à l’oubli »), droit à la limitation du traitement, droit à la portabilité, droit d’opposition (notamment à la prospection), et droit de définir des directives relatives au sort de vos données après votre décès.',
      'Vous pouvez exercer ces droits en écrivant à contact@leoui.net, en joignant tout justificatif permettant d’établir votre identité. Nous répondons dans un délai d’un mois, prolongeable de deux mois en cas de demande complexe.',
      'Vous disposez également du droit d’introduire une réclamation auprès de la Commission Nationale de l’Informatique et des Libertés (CNIL), 3 place de Fontenoy, TSA 80715, 75334 Paris Cedex 07, ou sur www.cnil.fr.',
    ],
  },
  {
    title: '11. Mineurs',
    paragraphs: [
      'La Plateforme s’adresse à des personnes majeures. Nous ne collectons pas sciemment de données concernant des personnes de moins de 15 ans. Si vous estimez qu’un mineur nous a transmis des données, contactez-nous afin que nous procédions à leur suppression.',
    ],
  },
  {
    title: '12. Décisions automatisées',
    paragraphs: [
      'Aucune décision produisant des effets juridiques vous concernant n’est prise sur la seule base d’un traitement automatisé. La vérification des prestataires fait l’objet d’un examen humain.',
    ],
  },
  {
    title: '13. Modifications',
    paragraphs: [
      'Nous pouvons modifier la présente politique pour tenir compte des évolutions de la Plateforme ou de la réglementation. En cas de modification substantielle, vous en serez informé par e-mail ou par notification sur la Plateforme avant son entrée en vigueur. La date de dernière mise à jour figure en haut de cette page.',
    ],
  },
  {
    title: '14. Contact',
    paragraphs: [
      'Pour toute question relative à la présente politique ou à l’exercice de vos droits : contact@leoui.net, ou par courrier à LE OUI PARFAIT, 25 rue de Ponthieu, 75008 Paris, France.',
    ],
  },
];

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-white">
      <Header />
      <section className="bg-rose-600 py-16 text-center px-6">
        <h1 className="font-display text-display-md text-white mb-3">Politique de confidentialité</h1>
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
