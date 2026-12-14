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
  LayoutDashboard, ShoppingBag, Wallet, Tag, Scale, Settings, Plus, Mail, type LucideIcon,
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
  { title: 'Acheter', items: [{ href: '/app/market/mes-commandes', label: 'Mes achats', icon: ShoppingBag }] },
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

// Espace personnel Market : indépendant de l'espace couple / prestataire (CDC §1.1).
export default function MarketSpaceLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const unread = useUnreadCount(user?.uid);
  usePresenceHeartbeat(!!user);
  const [connectOnboarded, setConnectOnboarded] = useState<boolean | null>(null);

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

  return (
    <div className="min-h-screen bg-[#fcfbf9] flex flex-col">
      <Header />

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-[272px_minmax(0,1fr)] items-start">
        <aside className="bg-white border-[#e6ddd6] border-b lg:border-b-0 lg:border-r lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto px-[18px] py-2 lg:py-[26px]">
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

          {/* Mobile : barre horizontale scrollable */}
          <nav className="lg:hidden flex gap-1 overflow-x-auto">
            {NAV_GROUPS.flatMap((g) => g.items).map((item) => navLink(item, true))}
          </nav>
        </aside>

        <main className="min-w-0 w-full max-w-[1180px] px-4 sm:px-6 lg:px-12 py-[30px] pb-14">{children}</main>
      </div>

      <Footer />
    </div>
  );
}
