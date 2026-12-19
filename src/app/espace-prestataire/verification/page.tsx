'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, ExternalLink, FileText, Loader2, ShieldCheck, Upload } from 'lucide-react';
import { toast } from 'sonner';
import PageLoader from '@/components/loaders/PageLoader';
import PrestataireDashboardLayout from '../PrestataireDashboardLayout';
import { verificationApi } from '@/features/vendor-verification/ui/verificationClient';
import { isLocked, validateCompanyField } from '@/features/vendor-verification/domain/rules';
import {
  COMPANY_FIELDS, FIELD_LABELS,
  type CompanyField, type DocKind, type RcProAnswer, type RegistrationType, type ReviewKey, type VendorVerification,
} from '@/features/vendor-verification/domain/types';

const REG_OPTIONS: { value: RegistrationType; label: string }[] = [
  { value: 'kbis', label: 'Extrait Kbis' },
  { value: 'rne', label: 'Justificatif RNE (Registre national des entreprises)' },
  { value: 'sirene', label: 'Avis de situation Sirene (INSEE)' },
];

const RC_OPTIONS: { value: RcProAnswer; label: string }[] = [
  { value: 'yes', label: 'Oui, je dispose d’une assurance RC Pro.' },
  { value: 'no', label: 'Non, je ne dispose pas d’une assurance RC Pro.' },
  { value: 'in_progress', label: 'Mon assurance est en cours de souscription.' },
  { value: 'not_applicable', label: 'Cette assurance n’est pas applicable à mon activité.' },
];

const PLACEHOLDERS: Partial<Record<CompanyField, string>> = {
  representative_name: 'Jean Dupont', legal_name: 'Atelier Lumière', siren: '123 456 789', siret: '123 456 789 00012',
  address: '12 rue des Lilas, 75011 Paris', email: 'contact@entreprise.fr', phone: '06 12 34 56 78', category: 'Photographe',
};

const fieldCls = 'w-full px-4 py-3 rounded-lg bg-[#f6f1ed] border border-transparent text-[15px] text-[#1c1815] placeholder:text-[#a39287] focus:outline-none focus:bg-white focus:border-rose-600 focus:ring-4 focus:ring-rose-600/10 transition disabled:opacity-60 disabled:cursor-not-allowed';

export default function VerificationPage() {
  const [v, setV] = useState<VendorVerification | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploadsEnabled, setUploadsEnabled] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout>>();

  const load = useCallback(async () => {
    try {
      const r = await verificationApi.get();
      setV(r.verification);
      setUploadsEnabled(r.uploadsEnabled);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Chargement impossible');
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  if (loading || !v) return <PrestataireDashboardLayout><PageLoader variant="toast" className="!py-12" /></PrestataireDashboardLayout>;

  const readOnly = v.status === 'submitted' || v.status === 'validated' || v.status === 'rejected';
  const locked = (k: ReviewKey) => isLocked(v, k);
  const mark = (k: ReviewKey) => v.review[k];

  const persist = (patch: Parameters<typeof verificationApi.save>[0]) => {
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => verificationApi.save(patch).catch((e) => toast.error(e.message)), 600);
  };

  const setCompany = (f: CompanyField, value: string) => {
    setV({ ...v, company: { ...v.company, [f]: value } });
    setErrors((e) => ({ ...e, [f]: '' }));
    persist({ company: { [f]: value } });
  };

  const upload = async (kind: DocKind, file?: File) => {
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) return toast.error('Fichier trop lourd (10 Mo maximum).');
    setBusy(kind);
    try {
      setV((await verificationApi.uploadDocument(kind, file)).verification);
      toast.success('Document envoyé de façon sécurisée');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Envoi impossible');
    } finally {
      setBusy(null);
    }
  };

  const submit = async () => {
    const next: Record<string, string> = {};
    COMPANY_FIELDS.forEach((f) => { const m = validateCompanyField(f, v.company[f]); if (m) next[f] = m; });
    if (!v.documents.identity) next.identity = 'Document obligatoire';
    if (!v.documents.registration) next.registration = 'Document obligatoire';
    if (!v.registration_type) next.registration_type = 'Choisissez le type de justificatif';
    if (!v.rc_pro) next.rc_pro = 'Merci de répondre à cette question';
    setErrors(next);
    if (Object.keys(next).length) return toast.error('Certains éléments sont manquants ou invalides.');
    setBusy('submit');
    try {
      await verificationApi.save({ company: v.company as Record<string, string>, registration_type: v.registration_type, rc_pro: v.rc_pro });
      setV((await verificationApi.submit()).verification);
      toast.success('Dossier envoyé : nous revenons vers vous très vite.');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Envoi impossible');
    } finally {
      setBusy(null);
    }
  };

  const badge = (k: ReviewKey) => {
    const m = mark(k);
    if (!m || v.status === 'submitted' && m.status !== 'approved') return null;
    return m.status === 'approved'
      ? <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700"><CheckCircle2 className="w-3.5 h-3.5" /> Validé</span>
      : <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700"><AlertCircle className="w-3.5 h-3.5" /> À corriger</span>;
  };
  const note = (k: ReviewKey) => mark(k)?.status === 'to_fix' && mark(k)?.note ? <p className="mt-1.5 text-[13px] text-rose-700 bg-rose-50 px-3 py-2 rounded-md">{mark(k)!.note}</p> : null;

  const docCard = (kind: 'identity' | 'registration' | 'insurance', hint: string) => {
    const d = v.documents[kind];
    const disabled = readOnly || locked(kind) || busy === kind;
    return (
      <div className={`rounded-xl border p-4 ${mark(kind)?.status === 'to_fix' ? 'border-rose-300 bg-rose-50/40' : 'border-[#e6ddd6] bg-white'}`}>
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="min-w-0">
            <p className="text-sm font-medium text-charcoal-900">{FIELD_LABELS[kind]}</p>
            <p className="text-xs text-charcoal-500 mt-0.5">{hint}</p>
          </div>
          {badge(kind)}
        </div>
        {d && (
          <p className="mt-3 inline-flex items-center gap-2 text-sm text-charcoal-700 bg-[#f6f1ed] px-3 py-2 rounded-md max-w-full">
            <FileText className="w-4 h-4 flex-shrink-0 text-rose-600" /> <span className="truncate">{d.original_name}</span>
          </p>
        )}
        {note(kind)}
        {errors[kind] && <p className="mt-2 text-xs text-rose-600">{errors[kind]}</p>}
        {!disabled && (
          <label className="mt-3 inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border border-charcoal-300 hover:border-rose-500 hover:text-rose-700 cursor-pointer transition-colors">
            {busy === kind ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
            {d ? 'Remplacer le fichier' : 'Choisir un fichier'}
            <input type="file" className="sr-only" accept="image/*,application/pdf" disabled={!uploadsEnabled} onChange={(e) => { upload(kind, e.target.files?.[0]); e.target.value = ''; }} />
          </label>
        )}
        {!uploadsEnabled && <p className="mt-2 text-xs text-amber-700">L’envoi de documents sera disponible très prochainement.</p>}
      </div>
    );
  };

  const banner =
    v.status === 'validated' ? { tone: 'bg-emerald-50 border-emerald-200 text-emerald-900', title: 'Compte professionnel validé', text: 'Votre dossier est vérifié : toutes les fonctionnalités de votre espace sont débloquées.' }
    : v.status === 'submitted' ? { tone: 'bg-amber-50 border-amber-200 text-amber-900', title: 'Dossier en cours de vérification', text: 'Notre équipe étudie votre dossier. Vous recevrez un e-mail dès que c’est terminé.' }
    : v.status === 'changes_requested' ? { tone: 'bg-rose-50 border-rose-200 text-rose-900', title: 'Quelques ajustements à faire', text: v.admin_message || 'Les éléments déjà validés sont verrouillés : corrigez uniquement ce qui est signalé.' }
    : v.status === 'rejected' ? { tone: 'bg-rose-50 border-rose-200 text-rose-900', title: 'Dossier refusé', text: v.admin_message || '' }
    : null;

  return (
    <PrestataireDashboardLayout>
    <div className="max-w-3xl space-y-8 pb-10">
      <header>
        <p className="text-[11px] font-bold tracking-[0.18em] uppercase text-rose-600">Profil professionnel</p>
        <h1 className="font-serif text-charcoal-900 mt-1" style={{ fontSize: 'clamp(1.7rem, 3vw, 2.3rem)', fontWeight: 400 }}>Vérification de votre entreprise</h1>
        <p className="text-sm text-charcoal-500 mt-2 max-w-xl">Quelques informations et deux justificatifs nous permettent de vérifier l’existence légale de votre activité. Vos documents sont chiffrés, privés et consultables uniquement par notre équipe.</p>
      </header>

      {banner && (
        <div className={`flex gap-3 p-4 border rounded-xl ${banner.tone}`}>
          <ShieldCheck className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <div><p className="font-semibold text-sm">{banner.title}</p><p className="text-sm mt-0.5 opacity-90">{banner.text}</p></div>
        </div>
      )}

      <section className="space-y-5">
        <h2 className="font-serif text-2xl text-charcoal-900 pb-2 border-b border-charcoal-900">Informations de l’entreprise</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          {COMPANY_FIELDS.map((f) => (
            <div key={f} className={f === 'address' || f === 'representative_name' ? 'sm:col-span-2' : ''}>
              <div className="flex items-center justify-between mb-1.5 gap-2">
                <label htmlFor={f} className="block text-sm font-medium text-charcoal-900">{FIELD_LABELS[f]} *</label>
                {badge(f)}
              </div>
              <input
                id={f}
                value={v.company[f] || ''}
                onChange={(e) => setCompany(f, e.target.value)}
                disabled={readOnly || locked(f)}
                placeholder={PLACEHOLDERS[f]}
                inputMode={f === 'siren' || f === 'siret' || f === 'phone' ? 'numeric' : undefined}
                className={`${fieldCls} ${mark(f)?.status === 'to_fix' ? '!border-rose-400 !bg-rose-50/50' : ''}`}
              />
              {note(f)}
              {errors[f] && <p className="mt-1 text-xs text-rose-600">{errors[f]}</p>}
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-5">
        <h2 className="font-serif text-2xl text-charcoal-900 pb-2 border-b border-charcoal-900">Justificatifs</h2>
        {docCard('identity', 'Carte d’identité ou passeport du représentant légal (image ou PDF, 10 Mo max).')}

        <div>
          <p className="text-sm font-medium text-charcoal-900 mb-2">Type de justificatif d’immatriculation *</p>
          <div className="space-y-2">
            {REG_OPTIONS.map((o) => (
              <label key={o.value} className={`flex items-center gap-3 px-4 py-3 rounded-lg border cursor-pointer transition-colors ${v.registration_type === o.value ? 'border-rose-500 bg-rose-50/50' : 'border-[#e6ddd6] bg-white hover:border-charcoal-400'} ${readOnly || locked('registration') ? 'opacity-60 pointer-events-none' : ''}`}>
                <input type="radio" name="reg" className="accent-rose-600" checked={v.registration_type === o.value}
                  onChange={() => { setV({ ...v, registration_type: o.value }); setErrors((e) => ({ ...e, registration_type: '' })); verificationApi.save({ registration_type: o.value }).catch(() => {}); }} />
                <span className="text-sm text-charcoal-800">{o.label}</span>
              </label>
            ))}
          </div>
          {errors.registration_type && <p className="mt-1 text-xs text-rose-600">{errors.registration_type}</p>}
          <div className="mt-3 p-4 rounded-xl bg-[#fff1f3] text-sm text-charcoal-700">
            <p className="font-medium text-charcoal-900">Vous n’avez pas de justificatif d’immatriculation ?</p>
            <p className="mt-1">Vous pouvez obtenir gratuitement votre avis de situation Sirene auprès de l’INSEE : il suffit de renseigner votre numéro SIREN.</p>
            <a href="https://avis-situation-sirene.insee.fr/" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 mt-2 font-semibold text-rose-700 hover:text-rose-800">
              Obtenir mon avis de situation Sirene <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
        {docCard('registration', 'Extrait Kbis, justificatif RNE ou avis de situation Sirene (image ou PDF).')}
      </section>

      <section className="space-y-4">
        <h2 className="font-serif text-2xl text-charcoal-900 pb-2 border-b border-charcoal-900">Assurance professionnelle</h2>
        <p className="text-sm text-charcoal-600">Disposez-vous d’une assurance Responsabilité Civile Professionnelle (RC Pro) couvrant votre activité ? Cette déclaration n’est pas bloquante pour la validation de votre profil : elle nous permet de mieux connaître la situation des professionnels référencés.</p>
        <div className="space-y-2">
          {RC_OPTIONS.map((o) => (
            <label key={o.value} className={`flex items-center gap-3 px-4 py-3 rounded-lg border cursor-pointer transition-colors ${v.rc_pro === o.value ? 'border-rose-500 bg-rose-50/50' : 'border-[#e6ddd6] bg-white hover:border-charcoal-400'} ${readOnly ? 'opacity-60 pointer-events-none' : ''}`}>
              <input type="radio" name="rc" className="accent-rose-600" checked={v.rc_pro === o.value}
                onChange={() => { setV({ ...v, rc_pro: o.value }); setErrors((e) => ({ ...e, rc_pro: '' })); verificationApi.save({ rc_pro: o.value }).catch(() => {}); }} />
              <span className="text-sm text-charcoal-800">{o.label}</span>
            </label>
          ))}
        </div>
        {errors.rc_pro && <p className="text-xs text-rose-600">{errors.rc_pro}</p>}
        {v.rc_pro === 'yes' && docCard('insurance', 'Facultatif : joignez votre attestation d’assurance (image ou PDF).')}
      </section>

      {!readOnly && (
        <div className="pt-2">
          <button
            type="button"
            onClick={submit}
            disabled={busy === 'submit'}
            className="inline-flex items-center justify-center gap-2 h-14 px-10 bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-sm font-medium tracking-[0.07em] uppercase transition-colors"
          >
            {busy === 'submit' && <Loader2 className="w-4 h-4 animate-spin" />}
            {v.status === 'changes_requested' ? 'Renvoyer mon dossier' : 'Envoyer mon dossier'}
          </button>
          <p className="text-xs text-charcoal-400 mt-3">Vos informations sont enregistrées automatiquement : vous pouvez revenir plus tard.</p>
        </div>
      )}
    </div>
    </PrestataireDashboardLayout>
  );
}
