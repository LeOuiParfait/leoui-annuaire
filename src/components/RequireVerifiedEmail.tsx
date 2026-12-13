'use client';

import { useEffect, useState } from 'react';
import { auth } from '@/lib/firebase';
import { requestVerificationEmail, markEmailVerified } from '@/lib/email';
import { useAuth } from '@/contexts/AuthContext';
import PageLoader from '@/components/loaders/PageLoader';
import Link from 'next/link';
import { Mail, RefreshCw, LogOut, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';

export default function RequireVerifiedEmail({ children }: { children: React.ReactNode }) {
  const { signOut } = useAuth();
  const [verified, setVerified] = useState<boolean | null>(null);
  const [sending, setSending] = useState(false);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    const ok = !!auth.currentUser?.emailVerified;
    setVerified(ok);
    if (ok) markEmailVerified();
  }, []);

  const resend = async () => {
    setSending(true);
    try {
      const ok = await requestVerificationEmail();
      if (ok) toast.success('E-mail de vérification envoyé — pensez à vérifier vos spams');
      else toast.error("Envoi impossible pour le moment");
    } finally {
      setSending(false);
    }
  };

  const recheck = async () => {
    const fu = auth.currentUser;
    if (!fu) return;
    setChecking(true);
    try {
      await fu.reload();
      if (fu.emailVerified) {
        setVerified(true);
        markEmailVerified();
        toast.success('Adresse e-mail confirmée, bienvenue !');
      } else {
        toast.error("Adresse pas encore confirmée — cliquez le lien reçu par e-mail");
      }
    } catch {
      toast.error('Vérification impossible pour le moment');
    } finally {
      setChecking(false);
    }
  };

  if (verified === null) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <PageLoader variant="toast" className="!py-8" />
      </div>
    );
  }

  if (verified) return <>{children}</>;

  const email = auth.currentUser?.email || '';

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
          <Link href="/" className="flex items-center gap-2.5 w-fit">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo%20leoui.net%20annuaire%20de%20mariages%20organisation%20de%20mariage%20prestataires%20de%20mariages%20blanc.png" alt="LeOui.net" className="h-8 w-auto" />
          </Link>
          <div>
            <div className="flex items-center gap-3 mb-6">
              <span className="h-px w-8 bg-champagne-400/60" />
              <span className="label-xs text-white/40 tracking-[0.14em]">Dernière étape</span>
            </div>
            <blockquote
              className="font-serif text-white leading-snug"
              style={{ fontSize: 'clamp(1.25rem, 2.2vw, 1.625rem)', fontWeight: 300, fontStyle: 'italic', maxWidth: '28ch' }}
            >
              « Votre espace prestataire n'attend plus que vous. »
            </blockquote>
          </div>
        </div>
      </div>

      {/* RIGHT - content panel */}
      <div className="flex-1 flex flex-col lg:justify-center px-6 sm:px-10 lg:px-14 py-10 bg-white overflow-y-auto">
        {/* Mobile photo banner */}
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
          <div className="w-12 h-12 flex items-center justify-center bg-rose-50 mb-6">
            <Mail className="w-6 h-6 text-rose-600" />
          </div>
          <h1 className="font-display text-[2rem] leading-tight text-charcoal-900 mb-2">
            Vérifiez votre adresse e-mail
          </h1>
          <p className="text-charcoal-500 text-sm leading-relaxed mb-1.5">
            Un e-mail de confirmation a été envoyé à{' '}
            <span className="font-semibold text-charcoal-700">{email}</span>.
          </p>
          <p className="text-charcoal-500 text-sm leading-relaxed mb-7">
            Cliquez le lien qu'il contient pour activer votre espace prestataire. L'accès est bloqué
            tant que l'adresse n'est pas confirmée.
          </p>

          <button
            type="button"
            onClick={recheck}
            disabled={checking}
            className="w-full bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white font-semibold py-3.5 transition-colors flex items-center justify-center gap-2"
          >
            {checking ? <RefreshCw className="w-4 h-4 animate-spin" /> : (<>J'ai confirmé mon adresse <ArrowRight className="w-4 h-4" /></>)}
          </button>

          <div className="flex items-center gap-3 my-5">
            <div className="flex-1 h-px bg-charcoal-100" />
            <span className="text-xs text-charcoal-400 uppercase tracking-wider">ou</span>
            <div className="flex-1 h-px bg-charcoal-100" />
          </div>

          <button
            type="button"
            onClick={resend}
            disabled={sending}
            className="w-full flex items-center justify-center gap-3 px-4 py-3 border border-charcoal-200 hover:bg-charcoal-50 transition-colors text-sm font-medium text-charcoal-700 disabled:opacity-60"
          >
            {sending ? 'Envoi…' : "Renvoyer l'e-mail de vérification"}
          </button>

          <p className="text-center text-xs text-charcoal-400 mt-6">
            Pas de mail ? Regardez dans vos spams / courrier indésirable.
          </p>
          <p className="text-center mt-3">
            <button
              type="button"
              onClick={() => signOut()}
              className="inline-flex items-center gap-1.5 text-xs text-charcoal-400 hover:text-charcoal-600 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" /> Se déconnecter
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
