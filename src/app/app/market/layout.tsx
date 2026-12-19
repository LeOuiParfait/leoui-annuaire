'use client';

import PageLoader from '@/components/loaders/PageLoader';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Avatar } from '@/components/market/ui';
import { useAuth } from '@/contexts/AuthContext';
import { usePresenceHeartbeat, useUnreadCount } from '@/lib/market/client/realtime';
import { marketApi } from '@/lib/market/client/api';
import {
  LayoutDashboard, ShoppingBag, Wallet, Tag, Scale, Settings, Plus, Mail, Menu as MenuIcon, X, ArrowLeft, CalendarClock, type LucideIcon,
} from 'lucide-react';

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
}

const NAV_GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: 'Général',
    items: [
      { href: '/app/market', label: 'Vue d’ensemble', icon: LayoutDashboard, exact: true },
      { href: '/app/market/messages', label: 'Messages', icon: Mail },
    ],
  },
  {
    title: 'Acheter',
    items: [
      { href: '/app/market/mes-commandes', label: 'Mes achats', icon: ShoppingBag },
      { href: '/app/market/mes-locations', label: 'Mes locations', icon: CalendarClock },
    ],
  },
  {
    title: 'Vendre',
    items: [
      { href: '/app/market/mes-annonces', label: 'Mes annonces', icon: Tag },
      { href: '/app/market/mes-ventes', label: 'Mes ventes', icon: Wallet },
    ],
  },
  { title: 'Assistance', items: [{ href: '/app/market/litiges', label: 'Litiges', icon: Scale }] },
  { title: 'Compte', items: [{ href: '/app/market/profil', label: 'Mon profil', icon: Settings }] },
];

const TAB_LEFT: NavItem[] = [
  { href: '/app/market', label: 'Accueil', icon: LayoutDashboard, exact: true },
  { href: '/app/market/mes-annonces', label: 'Annonces', icon: Tag },
];
const TAB_RIGHT: NavItem[] = [{ href: '/app/market/messages', label: 'Messages', icon: Mail }];
const SHEET_ITEMS: NavItem[] = [
  { href: '/app/market/mes-commandes', label: 'Mes achats', icon: ShoppingBag },
  { href: '/app/market/mes-locations', label: 'Mes locations', icon: CalendarClock },
  { href: '/app/market/mes-ventes', label: 'Mes ventes', icon: Wallet },
  { href: '/app/market/litiges', label: 'Litiges', icon: Scale },
  { href: '/app/market/profil', label: 'Mon profil', icon: Settings },
];

// Espace personnel Market : indépendant de l'espace couple / prestataire (CDC §1.1).
export default function MarketSpaceLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const unread = useUnreadCount(user?.uid);
  usePresenceHeartbeat(!!user);
  const [connectOnboarded, setConnectOnboarded] = useState<boolean | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  useEffect(() => { setSheetOpen(false); }, [pathname]);
  useEffect(() => {
    document.body.classList.add('has-tabbar');
    return () => document.body.classList.remove('has-tabbar');
  }, []);

  const fetchConnectStatus = useCallback(async () => {
    try {
      const data = await marketApi<{ onboarded: boolean }>('/api/market/connect/onboarding');
      setConnectOnboarded(data.onboarded);
    } catch {}
  }, []);

  useEffect(() => {
    if (!loading && !user) {
      router.replace(`/occasions-mariage/connexion?next=${encodeURIComponent(pathname || '/app/market')}`);
    }
  }, [loading, user, pathname, router]);

  useEffect(() => {
    if (user) fetchConnectStatus();
  }, [user, fetchConnectStatus]);

  const isActive = (item: NavItem) =>
    item.exact ? pathname === item.href : pathname === item.href || pathname?.startsWith(`${item.href}/`);

  if (loading || !user) {
    return (
      <div className="min-h-screen bg-ivory-50 flex flex-col">
        <Header />
        <div className="flex-1 flex items-center justify-center py-32">
          <PageLoader variant="toast" className="!py-8" />
        </div>
        <Footer />
      </div>
    );
  }

  const displayName = user.displayName || 'Mon compte';

  const navLink = (item: NavItem, mobile = false) => (
    <Link
      key={item.href}
      href={item.href}
      className={`flex items-center gap-3 px-3 py-[9px] rounded-lg text-sm transition-colors ${
        mobile ? 'w-auto whitespace-nowrap flex-none' : 'w-full'
      } ${
        isActive(item)
          ? 'bg-[#fff1f3] text-[#e11d48] font-bold'
          : 'text-[#6b5d55] hover:bg-[#f7f3f0]'
      }`}
    >
      <item.icon className="w-[18px] h-[18px] flex-none" />
      <span className="flex-1">{item.label}</span>
      {item.href === '/app/market/messages' && unread > 0 && (
        <span className="ml-auto min-w-[18px] h-[18px] px-1 rounded-full bg-[#e11d48] text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
          {unread > 99 ? '99+' : unread}
        </span>
      )}
      {item.href === '/app/market/mes-ventes' && connectOnboarded === false && (
        <span className="ml-auto w-2 h-2 rounded-full bg-[#f59e0b]" aria-label="Configuration requise" />
      )}
    </Link>
  );

  const sheetActive = SHEET_ITEMS.some((i) => isActive(i));
  const tab = (item: NavItem) => {
    const active = isActive(item);
    return (
      <Link
        key={item.href}
        href={item.href}
        className={`relative flex flex-col items-center gap-1 py-1 text-[10.5px] ${active ? 'text-[#e11d48] font-semibold' : 'text-[#8a7b71] font-medium'}`}
      >
        <span className={`w-12 h-7 rounded-full flex items-center justify-center transition-colors ${active ? 'bg-[#fff1f3]' : ''}`}>
          <item.icon className="w-[21px] h-[21px]" />
        </span>
        {item.label}
        {item.href === '/app/market/messages' && unread > 0 && (
          <span className="absolute top-0 right-[18%] min-w-[17px] h-[17px] px-1 rounded-full bg-[#e11d48] text-white text-[9.5px] font-bold flex items-center justify-center tabular-nums ring-2 ring-white">
            {unread > 99 ? '99+' : unread}
          </span>
        )}
      </Link>
    );
  };

  return (
    <div className="min-h-screen bg-[#fcfbf9] flex flex-col">
      <Header />

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-[272px_minmax(0,1fr)] items-start">
        <aside className="hidden lg:block bg-white border-[#e6ddd6] lg:border-r lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto px-[18px] lg:py-[26px]">
          {/* Identité */}
          <div className="hidden lg:block">
            <p className="text-[11.5px] font-bold tracking-[0.12em] uppercase text-[#a39287]">Espace Market</p>
            <div className="flex items-center gap-3 pt-3 pb-[18px] border-b border-[#e6ddd6]">
              <Avatar name={displayName} photoUrl={user.photoURL} size={44} />
              <div className="min-w-0">
                <p className="font-serif text-xl leading-[1.2] truncate">{displayName}</p>
                {user.email && <p className="text-xs text-[#7d6e64] truncate">{user.email}</p>}
              </div>
            </div>
          </div>

          {/* CTA */}
          <Link
            href="/occasions-mariage/deposer-une-annonce"
            className="hidden lg:flex items-center justify-center gap-[9px] w-full my-[18px] mb-1.5 px-[22px] py-[14px] rounded-md bg-[#e11d48] hover:bg-[#be123c] text-white text-[12.5px] font-bold tracking-[0.08em] uppercase whitespace-nowrap transition-colors"
          >
            <Plus className="w-[18px] h-[18px] flex-none" /> Déposer une annonce
          </Link>

          {/* Desktop */}
          <nav className="hidden lg:block">
            {NAV_GROUPS.map((group) => (
              <div key={group.title}>
                <p className="text-[11.5px] font-bold tracking-[0.12em] uppercase text-[#a39287] mt-[18px] mb-1.5 mx-2.5">
                  {group.title}
                </p>
                {group.items.map((item) => navLink(item))}
              </div>
            ))}
            <Link
              href="/occasions-mariage/annonces"
              className="block w-full mt-[22px] pt-4 px-2.5 border-t border-[#e6ddd6] text-[11.5px] font-bold tracking-[0.08em] uppercase text-[#7d6e64] hover:text-[#e11d48] transition-colors"
            >
              ← Retour à la marketplace
            </Link>
          </nav>

        </aside>

        <main className="min-w-0 w-full max-w-[1180px] px-4 sm:px-6 lg:px-12 py-[26px] lg:py-[30px] pb-10 lg:pb-14">{children}</main>
      </div>

      <div className="pb-[84px] lg:pb-0">
        <Footer />
      </div>

      {/* ── Barre d'onglets mobile, façon application ── */}
      <nav
        aria-label="Navigation Market"
        className="lg:hidden fixed inset-x-0 bottom-0 z-40 bg-white rounded-t-[24px] border-t border-[#efe7e1] shadow-[0_-10px_32px_rgba(58,38,32,0.12)]"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="grid grid-cols-5 items-end px-1.5 pt-2 pb-1.5">
          {TAB_LEFT.map((item) => tab(item))}
          <Link
            href="/occasions-mariage/deposer-une-annonce"
            className="flex flex-col items-center gap-1 -mt-7 text-[10.5px] font-semibold text-[#e11d48]"
          >
            <span className="w-[58px] h-[58px] rounded-full bg-[#e11d48] text-white flex items-center justify-center shadow-[0_8px_20px_rgba(225,29,72,0.45)] ring-[5px] ring-white active:scale-95 transition-transform">
              <Plus className="w-7 h-7" strokeWidth={2.2} />
            </span>
            Vendre
          </Link>
          {TAB_RIGHT.map((item) => tab(item))}
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            aria-expanded={sheetOpen}
            className={`relative flex flex-col items-center gap-1 py-1 text-[10.5px] ${sheetActive ? 'text-[#e11d48] font-semibold' : 'text-[#8a7b71] font-medium'}`}
          >
            <span className={`w-12 h-7 rounded-full flex items-center justify-center transition-colors ${sheetActive ? 'bg-[#fff1f3]' : ''}`}>
              <MenuIcon className="w-[21px] h-[21px]" />
            </span>
            Menu
            {connectOnboarded === false && <span className="absolute top-0.5 right-[22%] w-2 h-2 rounded-full bg-[#f59e0b]" aria-label="Configuration requise" />}
          </button>
        </div>
      </nav>

      {sheetOpen && (
        <div className="lg:hidden fixed inset-0 z-50">
          <button type="button" aria-label="Fermer" onClick={() => setSheetOpen(false)} className="absolute inset-0 bg-[#2a1a15]/55" />
          <div
            className="absolute inset-x-0 bottom-0 bg-white rounded-t-[28px] px-5 pt-3 shadow-2xl"
            style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 20px)' }}
          >
            <span className="block w-10 h-1 rounded-full bg-[#e6ddd6] mx-auto mb-4" />
            <div className="flex items-center gap-3 pb-4 border-b border-[#efe7e1]">
              <Avatar name={displayName} photoUrl={user.photoURL} size={44} />
              <div className="min-w-0 flex-1">
                <p className="font-serif text-xl leading-tight truncate">{displayName}</p>
                {user.email && <p className="text-xs text-[#7d6e64] truncate">{user.email}</p>}
              </div>
              <button type="button" onClick={() => setSheetOpen(false)} aria-label="Fermer" className="w-9 h-9 rounded-full bg-[#f7f3f0] text-[#6b5d55] flex items-center justify-center">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="py-2">{SHEET_ITEMS.map((item) => navLink(item))}</div>
            <Link
              href="/occasions-mariage/annonces"
              className="flex items-center gap-2 pt-3 mt-1 border-t border-[#efe7e1] text-[12px] font-bold tracking-[0.08em] uppercase text-[#7d6e64]"
            >
              <ArrowLeft className="w-4 h-4" /> Retour à la marketplace
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
