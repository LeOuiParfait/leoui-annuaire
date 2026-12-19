'use client';
export const dynamic = 'force-dynamic';

import PageLoader from '@/components/loaders/PageLoader';
import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import {
  LayoutDashboard, Users, Store, MapPin,
  Settings, BookOpen, Scale, MessageSquare, MessageSquareQuote, ShieldCheck, LifeBuoy, CreditCard, ListOrdered,
} from 'lucide-react';
import DashboardSidebar from '@/components/layout/DashboardSidebar';

const NAV: { href: string; icon: React.ComponentType<{ className?: string }>; label: string; exact?: boolean; danger?: boolean }[] = [
  { href: '/gestion-627394ec',               icon: LayoutDashboard, label: 'Tableau de bord', exact: true },
  { href: '/gestion-627394ec/clients',       icon: Users,            label: 'Clients' },
  { href: '/gestion-627394ec/prestataires',  icon: Store,            label: 'Prestataires' },
  { href: '/gestion-627394ec/verifications', icon: ShieldCheck,      label: 'Vérifications' },
  { href: '/gestion-627394ec/classement',   icon: ListOrdered,      label: 'Classement' },
  { href: '/gestion-627394ec/abonnements',  icon: CreditCard,       label: 'Abonnements' },
  { href: '/gestion-627394ec/messages',      icon: MessageSquare,    label: 'Messages' },
  { href: '/gestion-627394ec/avis',          icon: MessageSquareQuote, label: 'Avis' },
  { href: '/gestion-627394ec/support',       icon: LifeBuoy,         label: 'Support' },
  { href: '/gestion-627394ec/articles',      icon: BookOpen,         label: 'Articles' },
  { href: '/gestion-627394ec/litiges',       icon: Scale,            label: 'Litiges Market' },
  { href: '/gestion-627394ec/cities',        icon: MapPin,           label: 'Villes' },
];

function AdminLoadingScreen() {
  return (
    <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: '#FAF6F8' }}>
      <PageLoader variant="toast" />
    </div>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router      = useRouter();
  const { user, loading, signOut } = useAuth();

  useEffect(() => {
    if (!loading && (!user || user.role !== 'admin')) router.push('/login');
  }, [user, loading, router]);

  if (loading) return <AdminLoadingScreen />;
  if (!user || user.role !== 'admin') return null;

  const photoURL    = (user as any)?.photoURL as string | undefined;
  const displayName = (user as any)?.displayName || user.email?.split('@')[0] || 'Admin';
  const initials    = displayName.slice(0, 2).toUpperCase();

  return (
    <DashboardSidebar
      items={NAV}
      footerItems={[{ href: '/gestion-627394ec/parametres', label: 'Paramètres', icon: Settings }]}
      onSignOut={() => signOut()}
      subtitle="Admin"
      mainClassName="p-5 sm:p-7 lg:p-8"
      identity={{ name: displayName, initials, photo: photoURL }}
    >
      {children}
    </DashboardSidebar>
  );
}
