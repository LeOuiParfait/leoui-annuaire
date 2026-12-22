'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import PrestataireDashboardLayout from '../PrestataireDashboardLayout';
import { updatePassword, EmailAuthProvider, reauthenticateWithCredential, updateProfile } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { getDocument, updateDocument } from '@/lib/db';
import { toast } from 'sonner';
import { sendEmail } from '@/lib/email';
import { renderPasswordChangedEmail } from '@/lib/email-template';
import { User, Lock, LogOut, ShieldCheck, Save, Eye, EyeOff, BadgeCheck, Calendar } from 'lucide-react';
import GoogleCalendarCard from '@/features/google-calendar/ui/GoogleCalendarCard';
import { GCAL_UI_ENABLED } from '@/features/google-calendar/ui/googleCalendarClient';
import Link from 'next/link';
import { verificationApi } from '@/features/vendor-verification/ui/verificationClient';

export default function ParametresPage() {
  const { user, signOut } = useAuth();
  const [tab, setTab] = useState<'profil' | 'securite' | 'verification' | 'agenda'>('profil');
  const [pwForm, setPwForm] = useState({ current: '', next: '', confirm: '' });
  const [showPwd, setShowPwd] = useState(false);
  const [saving, setSaving] = useState(false);
  const [phone, setPhone] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [verifStatus, setVerifStatus] = useState<string | null>(null);
  useEffect(() => { verificationApi.get().then((r) => setVerifStatus(r.verification.status)).catch(() => {}); }, []);
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    if (!user?.uid || profileLoaded) return;
    getDocument('profiles', user.uid).then(doc => {
      if (doc?.phone) setPhone(String(doc.phone));
      if (doc?.name) setDisplayName(String(doc.name));
      setProfileLoaded(true);
    }).catch(() => setProfileLoaded(true));
    setDisplayName(prev => prev || user.displayName || '');
  }, [user?.uid, user?.displayName, profileLoaded]);

  const handleProfileSave = async () => {
    if (!user?.uid || !auth.currentUser) return;
    const cleanedPhone = phone.trim();
    const cleanedName = displayName.trim();
    if (cleanedPhone && !/^\+?[0-9\s().-]{6,20}$/.test(cleanedPhone)) {
      toast.error('Numéro de téléphone invalide');
      return;
    }
    setSavingProfile(true);
    try {
      await updateDocument('profiles', user.uid, {
        phone: cleanedPhone || null,
        name: cleanedName || null,
      });
      await updateDocument('vendors', user.uid, {
        email: user.email || null,
        phone: cleanedPhone || null,
      }).catch(() => {});
      if (cleanedName && cleanedName !== auth.currentUser.displayName) {
        await updateProfile(auth.currentUser, { displayName: cleanedName });
      }
      toast.success('Profil enregistré');
    } catch {
      toast.error('Erreur lors de l\'enregistrement');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = async () => {
    if (!auth.currentUser || !user?.email) return;
    if (pwForm.next !== pwForm.confirm) { toast.error('Les mots de passe ne correspondent pas'); return; }
    if (pwForm.next.length < 6) { toast.error('Le mot de passe doit contenir au moins 6 caractères'); return; }
    setSaving(true);
    try {
      const cred = EmailAuthProvider.credential(user.email, pwForm.current);
      await reauthenticateWithCredential(auth.currentUser, cred);
      await updatePassword(auth.currentUser, pwForm.next);
      sendEmail({ to: auth.currentUser!.email!, subject: 'Votre mot de passe LeOui.net a été modifié', html: renderPasswordChangedEmail({ name: auth.currentUser!.displayName || 'Prestataire', email: auth.currentUser!.email || '' }) });
      setPwForm({ current: '', next: '', confirm: '' });
      toast.success('Mot de passe mis à jour');
    } catch (e: any) {
      if (e.code === 'auth/wrong-password') toast.error('Mot de passe actuel incorrect');
      else toast.error('Erreur lors de la mise à jour');
    } finally {
      setSaving(false);
    }
  };

  const tabs: { id: 'profil' | 'securite' | 'verification' | 'agenda'; label: string; icon: typeof User }[] = [
    { id: 'profil', label: 'Mon profil', icon: User },
    { id: 'securite', label: 'Sécurité', icon: ShieldCheck },
    { id: 'verification', label: 'Vérification', icon: BadgeCheck },
    ...(GCAL_UI_ENABLED ? [{ id: 'agenda' as const, label: 'Agenda', icon: Calendar }] : []),
  ];

  return (
    <PrestataireDashboardLayout>
      <div className="max-w-4xl">
        <div className="mb-8">
          <h1 className="font-serif text-charcoal-900" style={{ fontSize: 'clamp(1.5rem, 2.5vw, 1.9rem)', fontWeight: 400, letterSpacing: '-0.01em' }}>Paramètres du compte</h1>
        </div>

        <div className="flex flex-col md:flex-row md:gap-10">
          {/* Navigation — onglets fins soulignés sur mobile, colonne sur desktop */}
          <nav className="md:w-52 shrink-0 mb-6 md:mb-0">
            {/* Mobile : underline tabs */}
            <div className="flex md:hidden gap-5 overflow-x-auto subtle-scroll border-b border-charcoal-100 -mx-1 px-1">
              {tabs.map(t => (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`pb-2.5 text-[13px] whitespace-nowrap shrink-0 border-b-2 -mb-px transition-colors ${
                    tab === t.id ? 'border-rose-600 text-charcoal-900 font-medium' : 'border-transparent text-charcoal-400 hover:text-charcoal-700'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            {/* Desktop : colonne */}
            <div className="hidden md:flex md:flex-col gap-0.5">
              {tabs.map(t => (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm text-left transition-colors ${
                    tab === t.id ? 'bg-charcoal-100 text-charcoal-900 font-medium' : 'text-charcoal-500 hover:text-charcoal-800 hover:bg-charcoal-50'
                  }`}
                >
                  <t.icon className={`w-4 h-4 ${tab === t.id ? 'text-charcoal-700' : 'text-charcoal-400'}`} />
                  {t.label}
                </button>
              ))}
            </div>
          </nav>

          {/* Contenu */}
          <div className="flex-1 min-w-0 space-y-6">

        {tab === 'profil' && (
          <div className="bg-white border border-charcoal-100 rounded-2xl p-6 shadow-soft space-y-5">
            <h2 className="font-display text-heading-sm text-charcoal-900">Informations du compte</h2>
            <div>
              <label className="block text-sm font-medium text-charcoal-700 mb-1.5">Email</label>
              <input
                type="email"
                value={user?.email || ''}
                readOnly
                className="w-full px-4 py-2.5 border border-charcoal-200 rounded-xl text-sm bg-charcoal-50 text-charcoal-500 cursor-not-allowed"
              />
              <p className="text-xs text-charcoal-400 mt-1">L'email ne peut pas être modifié.</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-charcoal-700 mb-1.5">Nom affiché</label>
              <input
                type="text"
                value={displayName}
                onChange={e => setDisplayName(e.target.value)}
                className="w-full px-4 py-2.5 border border-charcoal-200 rounded-xl text-sm bg-ivory-50 focus:outline-none focus:border-rose-400 transition-all"
                placeholder="Nom de votre entreprise"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-charcoal-700 mb-1.5">Téléphone</label>
              <input
                type="tel"
                value={phone}
                onChange={e => setPhone(e.target.value)}
                className="w-full px-4 py-2.5 border border-charcoal-200 rounded-xl text-sm bg-ivory-50 focus:outline-none focus:border-rose-400 transition-all"
                placeholder="+33 6 12 34 56 78"
              />
            </div>
            <button
              onClick={handleProfileSave}
              disabled={savingProfile || !profileLoaded}
              className="flex items-center gap-2 px-5 py-2.5 bg-rose-600 text-white rounded-xl text-sm font-semibold hover:bg-rose-700 disabled:opacity-50 transition-all"
            >
              <Save className="w-4 h-4" />
              {savingProfile ? 'Enregistrement…' : 'Enregistrer'}
            </button>
            <div className="pt-2 border-t border-charcoal-100">
              <p className="text-xs text-charcoal-400">
                Pour modifier les informations de votre annonce publique (photos, description, tarifs), rendez-vous dans{' '}
                <a href="/espace-prestataire/mon-annonce" className="text-rose-600 hover:underline">Mon annonce</a>.
              </p>
            </div>
          </div>
        )}

        {tab === 'securite' && (
          <div className="bg-white border border-charcoal-100 rounded-2xl p-6 shadow-soft space-y-5">
            <div className="flex items-center gap-2">
              <Lock className="w-5 h-5 text-charcoal-400" />
              <h2 className="font-display text-heading-sm text-charcoal-900">Changer le mot de passe</h2>
            </div>
            {[
              { key: 'current', label: 'Mot de passe actuel', placeholder: '••••••••' },
              { key: 'next', label: 'Nouveau mot de passe', placeholder: '8 caractères minimum' },
              { key: 'confirm', label: 'Confirmer le nouveau mot de passe', placeholder: '••••••••' },
            ].map(f => (
              <div key={f.key}>
                <label className="block text-sm font-medium text-charcoal-700 mb-1.5">{f.label}</label>
                <div className="relative">
                  <input
                    type={showPwd ? 'text' : 'password'}
                    value={pwForm[f.key as keyof typeof pwForm]}
                    onChange={e => setPwForm(p => ({ ...p, [f.key]: e.target.value }))}
                    className="w-full px-4 py-2.5 pr-10 border border-charcoal-200 rounded-xl text-sm bg-ivory-50 focus:outline-none focus:border-rose-400 transition-all"
                    placeholder={f.placeholder}
                  />
                  <button type="button" onClick={() => setShowPwd(s => !s)} aria-label={showPwd ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-charcoal-400 hover:text-charcoal-600 transition-colors">
                    {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            ))}
            <button
              onClick={handlePasswordChange}
              disabled={saving || !pwForm.current || !pwForm.next || !pwForm.confirm}
              className="flex items-center gap-2 px-5 py-2.5 bg-rose-600 text-white rounded-xl text-sm font-semibold hover:bg-rose-700 disabled:opacity-50 transition-all"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Mise à jour…' : 'Mettre à jour'}
            </button>
          </div>
        )}

        {tab === 'verification' && (
          <div className="bg-white border border-charcoal-100 rounded-2xl p-6 shadow-soft space-y-5">
            <div className="flex items-center gap-2">
              <BadgeCheck className="w-5 h-5 text-charcoal-400" />
              <h2 className="font-display text-heading-sm text-charcoal-900">Vérification de l'entreprise</h2>
            </div>
            {verifStatus === 'validated' ? (
              <div className="flex items-start gap-3 p-4 bg-emerald-50 border border-emerald-200 rounded-xl">
                <BadgeCheck className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-emerald-800">Compte professionnel validé</p>
                  <p className="text-xs text-emerald-700 mt-0.5">Votre dossier est vérifié : votre fiche affiche le badge de confiance et apparaît dans l'annuaire.</p>
                </div>
              </div>
            ) : verifStatus === 'submitted' ? (
              <div className="flex items-start gap-3 p-4 bg-amber-50 border border-amber-200 rounded-xl">
                <BadgeCheck className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-amber-800">Dossier en cours de vérification</p>
                  <p className="text-xs text-amber-700 mt-0.5">Notre équipe étudie votre dossier. Vous recevrez un e-mail dès que c'est terminé.</p>
                </div>
              </div>
            ) : (
              <div className="flex items-start gap-3 p-4 bg-rose-50 border border-rose-200 rounded-xl">
                <BadgeCheck className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-rose-800">
                    {verifStatus === 'changes_requested' ? 'Des corrections sont demandées' : verifStatus === 'rejected' ? 'Dossier refusé' : 'Votre compte n’est pas encore vérifié'}
                  </p>
                  <p className="text-xs text-rose-700 mt-0.5">
                    {verifStatus === 'changes_requested' || verifStatus === 'rejected'
                      ? 'Consultez votre dossier pour voir les éléments à corriger.'
                      : 'Complétez votre dossier pour afficher le badge « Vérifié » et apparaître dans l’annuaire auprès des futurs mariés.'}
                  </p>
                </div>
              </div>
            )}
            <Link
              href="/espace-prestataire/verification"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-rose-600 text-white rounded-xl text-sm font-semibold hover:bg-rose-700 transition-all"
            >
              <BadgeCheck className="w-4 h-4" />
              {verifStatus === 'validated' ? 'Voir mon dossier' : 'Accéder à la vérification'}
            </Link>
          </div>
        )}

        {GCAL_UI_ENABLED && tab === 'agenda' && (
          <GoogleCalendarCard backPath="/espace-prestataire/parametres" />
        )}

            {/* Déconnexion */}
            <div className="bg-white border border-charcoal-100 rounded-2xl p-6 shadow-soft">
              <h3 className="font-display text-heading-sm text-charcoal-900 mb-1">Déconnexion</h3>
              <p className="text-xs text-charcoal-500 mb-4">Vous serez redirigé vers la page de connexion.</p>
              <button
                onClick={signOut}
                className="flex items-center gap-2 px-4 py-2.5 border border-charcoal-200 text-charcoal-700 rounded-xl text-sm font-medium hover:border-rose-400 hover:text-rose-700 transition-colors"
              >
                <LogOut className="w-4 h-4" /> Se déconnecter
              </button>
            </div>
          </div>
        </div>
      </div>
    </PrestataireDashboardLayout>
  );
}
