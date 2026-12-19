'use client';

import PageLoader from '@/components/loaders/PageLoader';
import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Tag, Wallet, ShoppingBag, Lock, Truck, KeyRound, Package, Scale, ArrowRight, type LucideIcon } from 'lucide-react';
import { Avatar, Leader } from '@/components/market/ui';
import { useAuth } from '@/contexts/AuthContext';
import { auth } from '@/lib/firebase';
import { MarketListing, MarketOrder, MarketSellerProfile } from '@/lib/market/types';
import { sellerNetFromAmounts } from '@/lib/market/utils';

const eur = (n: number) => n.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const isDone = (o: MarketOrder) => o.order_status === 'completed' || o.order_status === 'receipt_confirmed';
const isLive = (o: MarketOrder) => !isDone(o) && !['cancelled', 'refunded'].includes(o.order_status);

interface Todo {
  key: string;
  title: string;
  text: string;
  href: string;
  cta: string;
  icon: LucideIcon;
  strong?: boolean;
}

const overCls = 'text-[#e11d48] text-[11.5px] font-bold tracking-[0.12em] uppercase';
const sectionTitle = (eyebrow: string, title: string, aside?: React.ReactNode) => (
  <div className="flex items-end justify-between gap-4 pb-2 mb-1 mt-10 border-b border-[#1c1815]">
    <div>
      <p className={overCls}>{eyebrow}</p>
      <h2 className="font-serif text-[28px] leading-[1.15]">{title}</h2>
    </div>
    {aside}
  </div>
);

// Tableau de bord de l'espace Market (CDC §1.1) — style maquette : filets encre, serif, rose LeOui.
export default function MarketOverviewPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [listings, setListings] = useState<MarketListing[]>([]);
  const [purchases, setPurchases] = useState<MarketOrder[]>([]);
  const [sales, setSales] = useState<MarketOrder[]>([]);
  const [profile, setProfile] = useState<MarketSellerProfile | null>(null);

  const load = useCallback(async () => {
    try {
      const token = await auth.currentUser?.getIdToken();
      const headers = { Authorization: `Bearer ${token}` };
      const get = (url: string) => fetch(url, { headers }).then((r) => r.json()).catch(() => null);
      const [l, p, s, prof] = await Promise.all([
        get('/api/market/listings?mine=1'),
        get('/api/market/orders'),
        get('/api/market/orders?as=seller'),
        get('/api/market/seller-profile'),
      ]);
      setListings(l?.listings ?? []);
      setPurchases(p?.orders ?? []);
      setSales(s?.orders ?? []);
      setProfile(prof?.profile ?? null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) load();
  }, [user, load]);

  const stats = useMemo(() => {
    const toShip = sales.filter((o) => o.delivery_mode === 'shipping' && ['paid', 'preparing'].includes(o.order_status));
    const toHandOver = sales.filter((o) => o.delivery_mode === 'pickup' && ['paid', 'preparing', 'pickup_scheduled'].includes(o.order_status));
    const disputed = [...sales, ...purchases].filter((o) => o.order_status === 'disputed');
    return {
      active: listings.filter((l) => l.status === 'active').length,
      toProcess: toShip.length + toHandOver.length,
      toShip,
      toHandOver,
      buying: purchases.filter(isLive).length,
      disputed: disputed.length,
      escrow: sales.filter(isLive).reduce((sum, o) => sum + sellerNetFromAmounts(o.amounts), 0),
      paidOut: sales.filter(isDone).reduce((sum, o) => sum + sellerNetFromAmounts(o.amounts), 0),
    };
  }, [listings, purchases, sales]);

  const todos: Todo[] = useMemo(() => {
    const list: Todo[] = [];
    stats.toShip.forEach((o) =>
      list.push({
        key: `ship-${o.id}`,
        title: `Expédier « ${o.listing_snapshot?.title} »`,
        text: 'Le paiement est bloqué : renseignez le numéro de suivi.',
        href: '/app/market/mes-ventes',
        cta: 'Expédier',
        icon: Truck,
        strong: true,
      })
    );
    stats.toHandOver.forEach((o) =>
      list.push({
        key: `hand-${o.id}`,
        title: `Remettre « ${o.listing_snapshot?.title} »`,
        text: 'Convenez d’un rendez-vous et vérifiez le code de remise.',
        href: '/app/market/mes-ventes',
        cta: 'Voir la vente',
        icon: KeyRound,
      })
    );
    purchases
      .filter((o) => o.order_status === 'shipped')
      .forEach((o) =>
        list.push({
          key: `recv-${o.id}`,
          title: `Colis en route : « ${o.listing_snapshot?.title} »`,
          text: 'Dès réception, confirmez pour libérer le paiement.',
          href: '/app/market/mes-commandes',
          cta: 'Confirmer',
          icon: Package,
          strong: true,
        })
      );
    if (stats.disputed > 0) {
      list.push({
        key: 'disputes',
        title: `${stats.disputed} litige${stats.disputed > 1 ? 's' : ''} en cours`,
        text: 'Consultez les messages et répondez si nécessaire.',
        href: '/app/market/litiges',
        cta: 'Ouvrir',
        icon: Scale,
      });
    }
    return list;
  }, [stats, purchases]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <PageLoader variant="toast" className="!py-8" />
      </div>
    );
  }

  const displayName = user?.displayName || user?.email?.split('@')[0] || '';
  const today = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });

  const figures: { label: string; value: string; href: string; icon: LucideIcon; hot?: boolean }[] = [
    { label: 'Annonces en ligne', value: String(stats.active), href: '/app/market/mes-annonces', icon: Tag },
    { label: 'Ventes à traiter', value: String(stats.toProcess), href: '/app/market/mes-ventes', icon: Wallet, hot: stats.toProcess > 0 },
    { label: 'Achats en cours', value: String(stats.buying), href: '/app/market/mes-commandes', icon: ShoppingBag },
    { label: 'En séquestre', value: `${eur(stats.escrow)} €`, href: '/app/market/mes-ventes', icon: Lock },
  ];

  return (
    <div>
      {/* Hello : date caps rose + titre serif + visuel arrondi */}
      <header className="grid grid-cols-1 md:grid-cols-[1fr_340px] gap-4 md:gap-6 items-end mb-6">
        <div className="order-last md:order-first">
          <p className={`${overCls} capitalize`}>{today}</p>
          <h1 className="font-serif leading-[1.15] my-1.5" style={{ fontSize: 'clamp(38px, 4.6vw, 56px)' }}>
            Bonjour{displayName ? `, ${displayName}` : ''}
          </h1>
          <p className="text-[#7d6e64]">Voici où en sont vos achats, vos ventes et vos annonces.</p>
        </div>
        <img
          src="https://images.pexels.com/photos/21270889/pexels-photo-21270889.jpeg?auto=compress&cs=tinysrgb&w=900"
          alt=""
          className="w-full h-40 md:h-[190px] object-cover object-[50%_28%] rounded-[10px]"
        />
      </header>

      {/* Bandeau vendeur : fond encre, angles arrondis */}
      {!profile && (
        <div className="bg-[#1c1815] text-white rounded-[10px] px-[34px] py-[30px] flex items-center justify-between gap-5 flex-wrap">
          <div className="flex-1 min-w-[280px]">
            <h2 className="font-serif text-[28px] leading-[1.15]">Donnez une seconde vie à vos articles</h2>
            <p className="text-[#cfc6c0] mt-1.5">
              Créez votre profil vendeur en une minute : vous êtes payé dès que l’acheteur confirme la réception.
            </p>
          </div>
          <Link
            href="/occasions-mariage/deposer-une-annonce"
            className="inline-flex items-center justify-center gap-2 px-[22px] py-[14px] rounded-md bg-[#e11d48] hover:bg-[#be123c] text-white text-[12.5px] font-bold tracking-[0.08em] uppercase whitespace-nowrap transition-colors"
          >
            Commencer à vendre <ArrowRight className="w-[18px] h-[18px]" />
          </Link>
        </div>
      )}

      {/* Chiffres clés : tableau à filets, filet supérieur encre, arrondi bas */}
      <div className="grid grid-cols-2 lg:grid-cols-4 mt-6 bg-white border border-[#e6ddd6] border-t-2 border-t-[#1c1815] rounded-b-[10px]">
        {figures.map((f, i) => (
          <Link
            key={f.label}
            href={f.href}
            className={`px-6 py-[22px] transition-colors hover:bg-[#fdf7f5] border-[#e6ddd6] ${
              i < figures.length - 1 ? 'lg:border-r' : ''
            } ${i % 2 === 0 ? 'border-r lg:border-r' : ''} ${i < 2 ? 'border-b lg:border-b-0' : ''}`}
          >
            <span className="flex items-center gap-2 text-[11px] font-bold tracking-[0.07em] uppercase text-[#7d6e64]">
              <f.icon className="w-[15px] h-[15px]" strokeWidth={1.8} />
              {f.label}
            </span>
            <b className={`block font-serif font-medium text-[40px] leading-none mt-2.5 mb-0.5 tabular-nums ${f.hot ? 'text-[#e11d48]' : 'text-[#1c1815]'}`}>
              {f.value}
            </b>
            <small className="text-[13px] text-[#7d6e64]">Voir le détail →</small>
          </Link>
        ))}
      </div>

      {/* À faire */}
      {sectionTitle('Aujourd’hui', 'À faire')}
      {todos.length === 0 ? (
        <p className="text-sm text-[#7d6e64] py-2">Rien à signaler. Tout est à jour.</p>
      ) : (
        <ol>
          {todos.map((t) => (
            <li key={t.key} className="flex items-center gap-4 py-[14px] border-b border-[#e6ddd6] flex-wrap">
              <span className="w-[42px] h-[42px] rounded-full bg-[#fff1f3] text-[#e11d48] flex items-center justify-center flex-none">
                <t.icon className="w-[18px] h-[18px]" strokeWidth={1.8} />
              </span>
              <div className="flex-1 min-w-[60%] sm:min-w-0">
                <p className="font-bold text-[15px]">{t.title}</p>
                <p className="text-[13px] text-[#7d6e64]">{t.text}</p>
              </div>
              <Link
                href={t.href}
                className={`inline-flex items-center justify-center gap-2 min-w-[132px] px-[16px] rounded-md text-[12.5px] font-bold tracking-[0.08em] uppercase whitespace-nowrap transition-colors ${
                  t.strong
                    ? 'py-[14px] bg-[#e11d48] hover:bg-[#be123c] text-white'
                    : 'py-[10px] bg-white border border-[#e6ddd6] text-[#1c1815] hover:border-[#1c1815]'
                }`}
              >
                {t.cta}
              </Link>
            </li>
          ))}
        </ol>
      )}

      {/* Revenus + profil */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-0 md:gap-11">
        <section>
          {sectionTitle('Vendre', 'Mes revenus')}
          <div className="space-y-3.5 mt-4">
            <Leader label="En séquestre" value={`${eur(stats.escrow)} €`} />
            <Leader label="Libérés" value={`${eur(stats.paidOut)} €`} />
            <div className="pt-3.5 mt-1 border-t border-[#e6ddd6]">
              <Leader label="Total net" value={`${eur(stats.escrow + stats.paidOut)} €`} strong />
            </div>
          </div>
          <p className="text-[13px] text-[#7d6e64] mt-3.5">
            Montants nets après commission. Le virement bancaire sera activé avec le prestataire de paiement.
          </p>
        </section>

        <section>
          {sectionTitle(
            'Vendre',
            'Profil vendeur',
            <Link
              href="/app/market/profil"
              className="text-[11.5px] font-bold tracking-[0.08em] uppercase text-[#7d6e64] hover:text-[#e11d48] transition-colors whitespace-nowrap"
            >
              Modifier →
            </Link>
          )}
          {profile ? (
            <div className="mt-4">
              <div className="flex items-center gap-4 mb-5">
                <Avatar name={profile.display_name} photoUrl={profile.photo_url} size={56} />
                <div className="min-w-0">
                  <p className="font-serif text-xl text-[#1c1815] truncate">{profile.display_name}</p>
                  <p className="text-xs text-[#7d6e64] capitalize">
                    {profile.status}
                    {profile.address?.city ? ` · ${profile.address.city}` : ''}
                  </p>
                </div>
              </div>
              <div className="space-y-2.5">
                <Leader label="Email" value={profile.verified?.email ? 'Vérifié' : 'Non vérifié'} />
                <Leader label="Téléphone" value={profile.verified?.phone ? 'Vérifié' : 'Non vérifié'} />
                <Leader label="Identité" value={profile.verified?.identity ? 'Vérifiée' : 'Non vérifiée'} />
              </div>
            </div>
          ) : (
            <p className="text-[15px] text-[#7d6e64] mt-4 leading-relaxed">
              Votre profil vendeur se crée en quelques secondes, au moment de votre première annonce.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
