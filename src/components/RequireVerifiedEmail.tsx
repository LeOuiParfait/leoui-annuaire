'use client';

import { useEffect, useState } from 'react';
import { auth } from '@/lib/firebase';
import { requestVerificationEmail, markEmailVerified } from '@/lib/email';
import { useAuth } from '@/contexts/AuthContext';
import PageLoader from '@/components/loaders/PageLoader';
import { Mail, RefreshCw, LogOut } from 'lucide-react';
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
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-16 bg-stone-50">
      <div className="w-full max-w-md bg-white rounded-2xl border border-charcoal-100 shadow-soft p-8 text-center">
        <div className="w-14 h-14 rounded-full bg-rose-50 flex items-center justify-center mx-auto mb-5">
          <Mail className="w-7 h-7 text-rose-600" />
        </div>
        <h1 className="font-serif text-2xl text-charcoal-900 mb-3">Vérifiez votre adresse e-mail</h1>
        <p className="text-sm text-charcoal-500 leading-relaxed mb-2">
          Un e-mail de confirmation a été envoyé à{' '}
          <span className="font-semibold text-charcoal-700">{email}</span>.
        </p>
        <p className="text-sm text-charcoal-500 leading-relaxed mb-8">
          Cliquez le lien qu'il contient pour activer votre espace prestataire. L'accès est bloqué
          tant que l'adresse n'est pas confirmée.
        </p>

        <button
          type="button"
          onClick={recheck}
          disabled={checking}
          className="w-full flex items-center justify-center gap-2 h-11 bg-rose-600 hover:bg-rose-700 text-white text-sm font-medium rounded-xl transition-colors disabled:opacity-60 mb-3"
        >
          {checking ? <RefreshCw className="w-4 h-4 animate-spin" /> : null}
          J'ai confirmé mon adresse
        </button>
        <button
          type="button"
          onClick={resend}
          disabled={sending}
          className="w-full h-11 border border-charcoal-200 hover:border-rose-600 text-charcoal-700 hover:text-rose-700 text-sm font-medium rounded-xl transition-colors disabled:opacity-60 mb-6"
        >
          {sending ? 'Envoi…' : "Renvoyer l'e-mail de vérification"}
        </button>

        <p className="text-xs text-charcoal-400 mb-4">
          Pas de mail ? Regardez dans vos spams / courrier indésirable.
        </p>
        <button
          type="button"
          onClick={() => signOut()}
          className="inline-flex items-center gap-1.5 text-xs text-charcoal-400 hover:text-charcoal-600 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" /> Se déconnecter
        </button>
      </div>
    </div>
  );
}
