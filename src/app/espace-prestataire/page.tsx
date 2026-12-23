'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import PrestataireDashboardLayout from './PrestataireDashboardLayout';
import { ArrowRight, Crown, User, ShieldAlert, X } from 'lucide-react';
import ProPageHero from '@/components/layout/ProPageHero';
import Link from 'next/link';
import { getDocuments, getDocument } from '@/lib/db';
import { getPlanById } from '@/lib/subscription-plans';
import type { SubscriptionTier } from '@/lib/subscription-plans';
import { doc, onSnapshot } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';

export default function EspacePrestatairePage() {
  const { user } = useAuth();
  const [stats, setStats] = useState({ views: 0, messages: 0, rating: 0, appointments: 0 });
  const [recentContacts, setRecentContacts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [subscriptionTier, setSubscriptionTier] = useState<SubscriptionTier | null>(null);
  const [subscriptionStatus, setSubscriptionStatus] = useState<string>('inactive');
  const [clientPhotos, setClientPhotos] = useState<Record<string, string>>({});
  const [stripeCustomerId, setStripeCustomerId] = useState('');
  const [photoCount, setPhotoCount] = useState(0);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [showVerifModal, setShowVerifModal] = useState(false);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      try {
        const [conversations, vendorDoc, reviewsList, planningEvents] = await Promise.all([
          getDocuments('conversations', [{ field: 'vendor_id', operator: '==', value: user.uid }]),
          getDocument('vendors', user.uid),
          getDocuments('reviews', [{ field: 'vendor_id', operator: '==', value: user.uid }]),
          getDocuments('planning_events', [{ field: 'uid', operator: '==', value: user.uid }]),
        ]);
        const publishedReviewsList = (reviewsList as any[]).filter((r: any) => r.status === 'published' || r.status === 'verified' || r.status === undefined);
        const avgRating = publishedReviewsList.length > 0
          ? Math.round(publishedReviewsList.reduce((s: number, r: any) => s + (r.rating || 5), 0) / publishedReviewsList.length * 10) / 10
          : (vendorDoc as any)?.rating || 0;
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const upcomingCount = (planningEvents as any[]).filter((t) => {
          const d = t?.date ? new Date(t.date) : null;
          if (!d || isNaN(d.getTime())) return false;
          const eventDay = new Date(d.getFullYear(), d.getMonth(), d.getDate());
          return eventDay.getTime() >= today.getTime();
        }).length;
        setStats({
          views: (vendorDoc as any)?.viewCount || 0,
          messages: conversations.length,
          rating: avgRating,
          appointments: upcomingCount,
        });
        const recent = (conversations as any[])
          .filter((c) => (c?.unread_count_vendor || c?.unread_vendor || 0) > 0)
          .sort((a: any, b: any) => {
            const ta = a?.last_message_at ? new Date(a.last_message_at).getTime() : 0;
            const tb = b?.last_message_at ? new Date(b.last_message_at).getTime() : 0;
            return tb - ta;
          })
          .slice(0, 4);
        setRecentContacts(recent);

        try {
          const photos: Record<string, string> = {};
          await Promise.all(recent.map(async (c: any) => {
            if (!c?.client_id) return;
            try {
              const cl = await getDocument('clients', c.client_id);
              const url = (cl as any)?.photoURL || (cl as any)?.photo || (cl as any)?.avatar || (cl as any)?.profilePhoto || '';
              if (url) photos[c.client_id] = url;
            } catch {}
          }));
          setClientPhotos(photos);
        } catch {}
        const tier = (vendorDoc as any)?.subscriptionTier as SubscriptionTier || 'free';
        const status = (vendorDoc as any)?.subscriptionStatus || 'inactive';
        setPhotoCount(((vendorDoc as any)?.images || []).length);
        setSubscriptionTier(status === 'active' ? tier : 'free');
        setSubscriptionStatus(status);
        setStripeCustomerId((vendorDoc as any)?.stripeCustomerId || '');
        const unverified = (vendorDoc as any)?.verified !== true && (vendorDoc as any)?.verificationStatus !== 'validated';
        setNeedsVerification(unverified);
        setShowVerifModal(unverified);
      } catch {
        // silently fail
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user]);

  useEffect(() => {
    if (!user?.uid) return;
    const ref = doc(db, 'vendors', user.uid);
    const unsub = onSnapshot(ref, (snap) => {
      if (!snap.exists()) return;
      const data = snap.data() as any;
      const tier = (data?.subscriptionTier as SubscriptionTier) || 'free';
      const status = data?.subscriptionStatus || 'inactive';
      setSubscriptionTier(status === 'active' ? tier : 'free');
      setSubscriptionStatus(status);
      setStripeCustomerId(data?.stripeCustomerId || '');
      setPhotoCount((data?.images || []).length);
    });
    return () => unsub();
  }, [user?.uid]);

  useEffect(() => {
    if (!user?.uid) return;
    if (subscriptionTier !== 'free' || !stripeCustomerId) return;
    auth.currentUser?.getIdToken()
      .then((token) => fetch('/api/stripe/reconcile', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }))
      .catch(() => null);
  }, [user?.uid, subscriptionTier, stripeCustomerId]);

  const firstName = user?.displayName ? user.displayName.split(' ')[0] : '';
  const plan = subscriptionTier && subscriptionTier !== 'free' ? getPlanById(subscriptionTier) : null;
  const planLabel = plan?.name ?? (subscriptionTier && subscriptionTier !== 'free' ? subscriptionTier : null);
  const planGoal = plan?.goals?.[0] ? plan.goals[0].charAt(0).toLowerCase() + plan.goals[0].slice(1) : null;

  const kpis = [
    { label: 'Vues de votre annonce', value: stats.views },
    { label: 'Demandes reçues', value: stats.messages },
    { label: 'Rendez-vous à venir', value: stats.appointments },
    { label: 'Note moyenne', value: stats.rating ? `${stats.rating}/5` : '-' },
  ];

  const tools = [
    { href: '/espace-prestataire/mon-annonce', label: 'Mon profil', desc: 'Photos, offres et informations', img: '/prestataires-verifies.jpg' },
    { href: '/espace-prestataire/contacts', label: 'Messages', desc: 'Répondez aux demandes des couples', img: '/mariage%20(3).jpg' },
    { href: '/espace-prestataire/planning', label: 'Planning', desc: 'Vos disponibilités et rendez-vous', img: '/mariage%20(2).jpg' },
  ];

  return (
    <PrestataireDashboardLayout>
      <ProPageHero
        kicker="Espace prestataire"
        title={<>Bonjour{firstName ? `, ${firstName}` : ''}.<br />Voici l&rsquo;activité de votre vitrine.</>}
        subtitle="Suivez vos demandes, soignez votre profil et transformez chaque contact en réservation."
        image="/mariage%20(1).jpg"
        actions={
          <>
            <Link href="/espace-prestataire/mon-annonce" className="inline-flex items-center h-11 px-6 bg-rose-600 hover:bg-rose-700 text-white text-[13px] font-medium rounded-sm transition-colors">
              Soigner mon profil
            </Link>
            <Link href="/espace-prestataire/contacts" className="inline-flex items-center h-11 px-6 border border-charcoal-300 text-charcoal-800 text-[13px] font-medium rounded-sm hover:border-rose-600 hover:text-rose-700 transition-colors">
              Voir mes messages
            </Link>
          </>
        }
      >
        <dl className="grid grid-cols-2 lg:grid-cols-4 gap-y-6">
          {kpis.map((k) => (
            <div key={k.label} className="pr-4">
              <dd className="text-charcoal-900 leading-none" style={{ fontFamily: "'Bodoni Moda', 'Didot', serif", fontSize: '2.2rem' }}>
                {loading ? '-' : k.value}
              </dd>
              <dt className="text-[10px] font-semibold tracking-[0.18em] uppercase text-charcoal-400 mt-2">{k.label}</dt>
            </div>
          ))}
        </dl>
      </ProPageHero>

      {needsVerification && !loading && showVerifModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-charcoal-900/50 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Vérification du compte">
          <div className="relative w-full max-w-2xl bg-white shadow-2xl overflow-hidden grid sm:grid-cols-[240px_1fr]">
            <div className="relative hidden sm:block min-h-[300px]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="https://images.pexels.com/photos/27307453/pexels-photo-27307453.png?auto=compress&cs=tinysrgb&w=600" alt="" className="absolute inset-0 w-full h-full object-cover" />
            </div>
            <div className="p-8 sm:p-9">
              <p className="text-[10px] font-semibold tracking-[0.18em] uppercase text-rose-600">Dernière étape</p>
              <h2 className="font-serif text-charcoal-900 mt-2" style={{ fontSize: 'clamp(1.5rem, 3vw, 1.9rem)', fontWeight: 400 }}>
                Faites vérifier votre entreprise
              </h2>
              <p className="text-sm text-charcoal-500 mt-3 leading-relaxed">
                Deux justificatifs et quelques informations suffisent. Votre fiche affichera le badge «&nbsp;Vérifié&nbsp;», inspirera confiance et apparaîtra dans l&rsquo;annuaire auprès des futurs mariés.
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link href="/espace-prestataire/verification" className="inline-flex items-center h-11 px-7 bg-rose-600 hover:bg-rose-700 text-white text-[13px] font-medium rounded-sm transition-colors">
                  Vérifier mon compte
                </Link>
                <button type="button" onClick={() => setShowVerifModal(false)} className="text-[13px] text-charcoal-500 hover:text-charcoal-800 transition-colors">
                  Plus tard
                </button>
              </div>
            </div>
            <button type="button" onClick={() => setShowVerifModal(false)} aria-label="Fermer"
              className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/90 hover:bg-white text-charcoal-600 flex items-center justify-center shadow-sm transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {needsVerification && !loading && (
        <div className="mb-8 flex flex-wrap items-center gap-4 bg-white border-l-4 border-rose-500 shadow-sm px-6 py-5">
          <ShieldAlert className="w-6 h-6 text-rose-600 flex-shrink-0" />
          <div className="flex-1 min-w-[240px]">
            <p className="text-sm font-semibold text-charcoal-900">Votre compte n&rsquo;est pas encore vérifié</p>
            <p className="text-[13px] text-charcoal-500 mt-0.5">Complétez votre dossier en quelques minutes : votre fiche affichera le badge «&nbsp;Vérifié&nbsp;» et apparaîtra dans l&rsquo;annuaire auprès des futurs mariés.</p>
          </div>
          <Link href="/espace-prestataire/verification" className="inline-flex items-center h-10 px-5 bg-rose-600 hover:bg-rose-700 text-white text-[13px] font-medium rounded-sm transition-colors">
            Vérifier mon compte
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        <div className="lg:col-span-2 space-y-10">
          <section>
            <p className="text-[10px] font-semibold tracking-[0.22em] uppercase text-rose-600">Vos outils</p>
            <h2 className="font-serif text-charcoal-900 text-2xl mt-1 mb-5">Tout pour être choisi</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {tools.map((t) => (
                <Link key={t.href} href={t.href} className="group block bg-white shadow-sm overflow-hidden">
                  <div className="relative aspect-[16/10] overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={t.img} alt="" className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
                  </div>
                  <div className="p-4">
                    <p className="font-serif text-charcoal-900 text-lg">{t.label}</p>
                    <p className="text-charcoal-500 text-xs mt-1 leading-relaxed">{t.desc}</p>
                  </div>
                </Link>
              ))}
            </div>
          </section>

          {photoCount < 5 && (
            <section className="grid sm:grid-cols-5 bg-white shadow-sm overflow-hidden">
              <div className="relative sm:col-span-2 min-h-[160px]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/mariage%20(5).jpg" alt="" className="absolute inset-0 w-full h-full object-cover" />
              </div>
              <div className="sm:col-span-3 p-6 sm:p-8">
                <p className="text-[10px] font-semibold tracking-[0.22em] uppercase text-rose-600">Conseil</p>
                <h3 className="font-serif text-charcoal-900 text-xl mt-1">Les photos font la première impression</h3>
                <p className="text-sm text-charcoal-500 mt-2 leading-relaxed">
                  {photoCount === 0
                    ? 'Ajoutez au moins 5 photos pour rassurer les futurs mariés dès la première visite.'
                    : `Vous avez ${photoCount} photo${photoCount > 1 ? 's' : ''}. Ajoutez-en encore ${5 - photoCount} pour maximiser vos contacts.`}
                </p>
                <div className="mt-4 h-1 bg-stone-100"><div className="h-full bg-rose-600" style={{ width: `${Math.min(100, (photoCount / 5) * 100)}%` }} /></div>
                <Link href="/espace-prestataire/mon-annonce" className="mt-5 inline-flex items-center h-10 px-5 bg-rose-600 hover:bg-rose-700 text-white text-[13px] font-medium rounded-sm transition-colors">
                  Mettre à jour mes photos
                </Link>
              </div>
            </section>
          )}
        </div>

        <aside className="space-y-10">
          <section>
            <p className="text-[10px] font-semibold tracking-[0.22em] uppercase text-rose-600">Activité récente</p>
            <h2 className="font-serif text-charcoal-900 text-2xl mt-1 mb-5">Vos derniers échanges</h2>
            {loading ? (
              <div className="space-y-3">{[1, 2, 3].map((i) => <div key={i} className="h-14 bg-stone-100 animate-pulse" />)}</div>
            ) : recentContacts.length === 0 ? (
              <p className="text-sm text-charcoal-500 font-serif italic">Aucun message en attente. Vos nouvelles demandes apparaîtront ici.</p>
            ) : (
              <ul className="divide-y divide-stone-100">
                {recentContacts.map((c, i) => (
                  <li key={i}>
                    <Link href="/espace-prestataire/contacts" className="flex items-center gap-4 py-4 group">
                      {(c?.client_id && clientPhotos[c.client_id]) || c?.client_photo ? (
                        <img
                          src={(c?.client_id && clientPhotos[c.client_id]) || c?.client_photo}
                          alt={c.client_name || 'Client'}
                          className="w-11 h-11 rounded-full object-cover flex-shrink-0"
                        />
                      ) : (
                        <span className="w-11 h-11 rounded-full bg-white border border-stone-200 flex items-center justify-center flex-shrink-0">
                          <User className="w-5 h-5 text-charcoal-900" strokeWidth={1.5} />
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="font-serif text-charcoal-900 text-base truncate group-hover:text-rose-700 transition-colors">{c.client_name || 'Client'}</p>
                        <p className="text-xs text-charcoal-400 italic truncate mt-0.5">
                          {typeof c.last_message === 'string' && c.last_message ? c.last_message : 'Nouveau message'}
                        </p>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <Link href="/espace-prestataire/contacts" className="mt-3 inline-flex items-center gap-1 text-[10px] font-semibold tracking-[0.18em] uppercase text-rose-600 hover:text-rose-700">
              Tous les contacts <ArrowRight className="w-3 h-3" />
            </Link>
          </section>

          <section className="relative overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/mariage%20(3).jpg" alt="" className="absolute inset-0 w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-br from-[#5B1A2E]/95 via-[#5B1A2E]/85 to-black/60" />
            <div className="relative p-6">
              <Crown className="w-5 h-5 text-rose-200" />
              {planLabel && subscriptionStatus === 'active' ? (
                <>
                  <p className="font-serif text-white text-xl mt-3">Plan {planLabel} actif</p>
                  <p className="text-white/70 text-xs mt-2 leading-relaxed">
                    {planGoal ? `Objectif : ${planGoal}.` : 'Votre profil bénéficie de votre accompagnement LeOui.'}
                  </p>
                </>
              ) : (
                <>
                  <p className="font-serif text-white text-xl mt-3">Développez votre présence</p>
                  <p className="text-white/70 text-xs mt-2 leading-relaxed">Découvrez nos offres Essentiel, Visibilité et Signature pour gagner en visibilité auprès des couples.</p>
                </>
              )}
              <Link href="/espace-prestataire/abonnement" className="mt-5 inline-flex items-center h-10 px-5 bg-white text-rose-700 text-[13px] font-semibold rounded-sm hover:bg-rose-50 transition-colors">
                {planLabel ? 'Gérer mon abonnement' : 'Voir les plans'}
              </Link>
            </div>
          </section>
        </aside>
      </div>
    </PrestataireDashboardLayout>
  );
}
