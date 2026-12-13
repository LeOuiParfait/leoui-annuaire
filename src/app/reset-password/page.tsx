'use client';
export const dynamic = 'force-dynamic';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  verifyPasswordResetCode,
  confirmPasswordReset,
  applyActionCode,
} from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { markEmailVerified } from '@/lib/email';
import { Eye, EyeOff, Mail, Lock, ArrowRight, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';

type Stage = 'request' | 'verify' | 'form' | 'done' | 'verified' | 'invalid';

export default function ResetPasswordPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const oobCode = searchParams?.get('oobCode') || '';
  const mode = searchParams?.get('mode') || 'resetPassword';

  const [stage, setStage] = useState<Stage>(oobCode ? 'verify' : 'request');
  const [email, setEmail] = useState('');
  const [targetEmail, setTargetEmail] = useState('');
  const [pwd, setPwd] = useState('');
  const [pwd2, setPwd2] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!oobCode) return;
    if (mode === 'verifyEmail') {
      applyActionCode(auth, oobCode)
        .then(async () => {
          if (auth.currentUser) {
            try { await auth.currentUser.reload(); } catch {}
            markEmailVerified();
          }
          setStage('verified');
        })
        .catch(() => setStage('invalid'));
      return;
    }
    verifyPasswordResetCode(auth, oobCode)
      .then((mail) => {
        setTargetEmail(mail);
        setStage('form');
      })
      .catch(() => setStage('invalid'));
  }, [oobCode, mode]);

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/password-reset-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      if (!res.ok) throw new Error('request failed');
      toast.success('E-mail de réinitialisation envoyé');
      setStage('done');
    } catch {
      setError("Impossible d'envoyer l'e-mail pour le moment. Réessayez dans un instant.");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (pwd.length < 8) { setError('Le mot de passe doit contenir au moins 8 caractères.'); return; }
    if (pwd !== pwd2) { setError('Les mots de passe ne correspondent pas.'); return; }
    setLoading(true);
    try {
      await confirmPasswordReset(auth, oobCode, pwd);
      fetch('/api/auth/password-event', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: targetEmail }),
      }).catch(() => {});
      toast.success('Mot de passe mis à jour');
      setStage('done');
    } catch (err: any) {
      const code = err?.code || '';
      if (code === 'auth/expired-action-code' || code === 'auth/invalid-action-code') {
        setStage('invalid');
      } else if (code === 'auth/weak-password') {
        setError('Mot de passe trop faible. Choisissez-en un plus sûr.');
      } else {
        setError('Une erreur est survenue. Veuillez réessayer.');
      }
    } finally {
      setLoading(false);
    }
  };

  const inputCls =
    'w-full border border-charcoal-200 bg-white px-4 py-3 pl-11 text-sm text-charcoal-900 placeholder-charcoal-400 outline-none transition-colors focus:border-rose-400 focus:ring-2 focus:ring-rose-100';

  return (
    <div className="min-h-screen flex bg-white">
      {/* LEFT - editorial photo panel */}
      <div className="hidden lg:block lg:w-[48%] relative overflow-hidden flex-shrink-0">
        <img
          src="https://images.pexels.com/photos/32795181/pexels-photo-32795181.jpeg"
          alt="Mariage"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 overlay-full" />
        <div className="absolute inset-0 flex flex-col justify-between p-12">
          <Link href="/" className="flex items-center gap-2.5 w-fit group">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo%20leoui.net%20annuaire%20de%20mariages%20organisation%20de%20mariage%20prestataires%20de%20mariages%20blanc.png" alt="LeOui.net" className="h-8 w-auto" />
          </Link>
          <div>
            <div className="flex items-center gap-3 mb-6">
              <span className="h-px w-8 bg-champagne-400/60" />
              <span className="label-xs text-white/40 tracking-[0.14em]">Compte</span>
            </div>
            <blockquote
              className="font-serif text-white leading-snug"
              style={{ fontSize: 'clamp(1.25rem, 2.2vw, 1.625rem)', fontWeight: 300, fontStyle: 'italic', maxWidth: '28ch' }}
            >
              « Votre compte, votre mariage, votre tranquillité. »
            </blockquote>
          </div>
        </div>
      </div>

      {/* RIGHT - form panel */}
      <div className="flex-1 flex flex-col lg:justify-center px-6 sm:px-10 lg:px-14 py-10 bg-white overflow-y-auto">
        <div className="lg:hidden relative -mx-6 sm:-mx-10 -mt-10 mb-8 h-44 overflow-hidden">
          <img
            src="https://images.pexels.com/photos/32795181/pexels-photo-32795181.jpeg"
            alt="Mariage"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 overlay-full" />
          <Link href="/" className="absolute bottom-4 left-5 flex items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo%20leoui.net%20annuaire%20de%20mariages%20organisation%20de%20mariage%20prestataires%20de%20mariages%20blanc.png" alt="LeOui.net" className="h-7 w-auto" />
          </Link>
        </div>

        <div className="max-w-md w-full mx-auto">
          {stage === 'request' && (
            <>
              <h1 className="font-serif text-charcoal-900 mb-2" style={{ fontSize: 'clamp(1.7rem, 3vw, 2.2rem)', fontWeight: 500 }}>
                Mot de passe oublié
              </h1>
              <p className="text-sm text-charcoal-500 mb-8 leading-relaxed">
                Saisissez l&apos;adresse e-mail de votre compte : nous vous enverrons un lien pour définir un nouveau mot de passe.
              </p>
              <form onSubmit={handleRequest} className="space-y-4">
                <div className="relative">
                  <Mail className="w-4 h-4 text-charcoal-400 absolute left-4 top-1/2 -translate-y-1/2" />
                  <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Votre adresse e-mail" className={inputCls} />
                </div>
                {error && <p className="text-sm text-rose-600">{error}</p>}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white font-semibold py-3 px-6 flex items-center justify-center gap-2 transition-colors"
                >
                  {loading ? 'Envoi…' : 'Recevoir le lien'} <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </>
          )}

          {stage === 'verify' && (
            <p className="text-sm text-charcoal-500">Vérification du lien…</p>
          )}

          {stage === 'form' && (
            <>
              <h1 className="font-serif text-charcoal-900 mb-2" style={{ fontSize: 'clamp(1.7rem, 3vw, 2.2rem)', fontWeight: 500 }}>
                Nouveau mot de passe
              </h1>
              <p className="text-sm text-charcoal-500 mb-8 leading-relaxed">
                Définissez un nouveau mot de passe pour <strong className="text-charcoal-700">{targetEmail}</strong>.
              </p>
              <form onSubmit={handleReset} className="space-y-4">
                <div className="relative">
                  <Lock className="w-4 h-4 text-charcoal-400 absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPwd ? 'text' : 'password'} required minLength={8} value={pwd}
                    onChange={(e) => setPwd(e.target.value)} placeholder="Nouveau mot de passe (8 caractères min.)"
                    className={`${inputCls} pr-11`}
                  />
                  <button type="button" onClick={() => setShowPwd((v) => !v)} className="absolute right-4 top-1/2 -translate-y-1/2 text-charcoal-400 hover:text-charcoal-600" aria-label="Afficher le mot de passe">
                    {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-charcoal-400 absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPwd ? 'text' : 'password'} required minLength={8} value={pwd2}
                    onChange={(e) => setPwd2(e.target.value)} placeholder="Confirmer le mot de passe"
                    className={inputCls}
                  />
                </div>
                {error && <p className="text-sm text-rose-600">{error}</p>}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white font-semibold py-3 px-6 flex items-center justify-center gap-2 transition-colors"
                >
                  {loading ? 'Mise à jour…' : 'Enregistrer le mot de passe'} <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </>
          )}

          {stage === 'done' && (
            <div className="text-center">
              <CheckCircle2 className="w-12 h-12 text-rose-600 mx-auto mb-5" />
              <h1 className="font-serif text-charcoal-900 mb-3" style={{ fontSize: 'clamp(1.6rem, 3vw, 2rem)', fontWeight: 500 }}>
                {oobCode ? 'Mot de passe mis à jour' : 'E-mail envoyé'}
              </h1>
              <p className="text-sm text-charcoal-500 leading-relaxed mb-8">
                {oobCode
                  ? 'Votre mot de passe a bien été modifié. Un e-mail de confirmation vient de vous être adressé. Vous pouvez maintenant vous connecter.'
                  : 'Si un compte correspond à cette adresse, un lien de réinitialisation vient de vous être envoyé. Vérifiez votre boîte de réception (et les spams).'}
              </p>
              <button
                onClick={() => router.push('/login')}
                className="w-full bg-rose-600 hover:bg-rose-700 text-white font-semibold py-3 px-6 flex items-center justify-center gap-2 transition-colors"
              >
                Se connecter <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {stage === 'verified' && (
            <div className="text-center">
              <CheckCircle2 className="w-12 h-12 text-rose-600 mx-auto mb-5" />
              <h1 className="font-serif text-charcoal-900 mb-3" style={{ fontSize: 'clamp(1.6rem, 3vw, 2rem)', fontWeight: 500 }}>
                Adresse e-mail vérifiée
              </h1>
              <p className="text-sm text-charcoal-500 leading-relaxed mb-8">
                Votre adresse e-mail est confirmée. Votre compte LeOui.net est pleinement actif.
              </p>
              <button
                onClick={() => router.push('/espace-couple')}
                className="w-full bg-rose-600 hover:bg-rose-700 text-white font-semibold py-3 px-6 flex items-center justify-center gap-2 transition-colors"
              >
                Accéder à mon espace <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {stage === 'invalid' && (
            <div className="text-center">
              <h1 className="font-serif text-charcoal-900 mb-3" style={{ fontSize: 'clamp(1.6rem, 3vw, 2rem)', fontWeight: 500 }}>
                Lien expiré ou invalide
              </h1>
              <p className="text-sm text-charcoal-500 leading-relaxed mb-8">
                Ce lien de réinitialisation a déjà été utilisé ou a expiré. Demandez-en un nouveau.
              </p>
              <button
                onClick={() => { setStage('request'); setError(''); router.replace('/reset-password'); }}
                className="w-full bg-rose-600 hover:bg-rose-700 text-white font-semibold py-3 px-6 flex items-center justify-center gap-2 transition-colors"
              >
                Renvoyer un lien <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          <p className="mt-8 text-center text-sm text-charcoal-400">
            <Link href="/login" className="text-rose-600 hover:text-rose-700 font-medium">Retour à la connexion</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
