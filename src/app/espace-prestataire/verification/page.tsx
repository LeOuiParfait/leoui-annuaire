'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Clock3, ExternalLink, FileCheck2, FileText, Loader2, ShieldCheck, Upload } from 'lucide-react';
import { toast } from 'sonner';
import PageLoader from '@/components/loaders/PageLoader';
import PrestataireDashboardLayout from '../PrestataireDashboardLayout';
import ProPageHero from '@/components/layout/ProPageHero';
import { verificationApi } from '@/features/vendor-verification/ui/verificationClient';
import { isLocked, validateCompanyField } from '@/features/vendor-verification/domain/rules';
import {
  COMPANY_FIELDS, FIELD_LABELS,
  type CompanyField, type DocKind, type RcProAnswer, type RegistrationType, type ReviewKey, type VendorVerification,
} from '@/features/vendor-verification/domain/types';

type SavePatch = Parameters<typeof verificationApi.save>[0];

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

const MAX_FILE = 10 * 1024 * 1024;
const errMsg = (e: unknown, fallback: string) => (e instanceof Error ? e.message : fallback);

const fieldCls = 'w-full px-4 py-3 bg-ivory-50 border border-stone-200 text-[15px] text-charcoal-900 placeholder:text-charcoal-300 focus:outline-none focus:bg-white focus:border-rose-600 transition disabled:opacity-60 disabled:cursor-not-allowed';

export default function VerificationPage() {
  const [v, setV] = useState<VendorVerification | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [uploadsEnabled, setUploadsEnabled] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);

  // Patch en attente : on FUSIONNE les modifications au lieu d'écraser la précédente.
  const saveTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const pending = useRef<SavePatch>({} as SavePatch);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadFailed(false);
    try {
      const r = await verificationApi.get();
      setV(r.verification);
      setUploadsEnabled(r.uploadsEnabled);
    } catch (e) {
      setLoadFailed(true);
      toast.error(errMsg(e, 'Chargement impossible'));
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const flush = useCallback(async () => {
    clearTimeout(saveTimer.current);
    const patch = pending.current;
    pending.current = {} as SavePatch;
    if (!Object.keys(patch).length) return;
    try {
      await verificationApi.save(patch);
    } catch (e) {
      toast.error(errMsg(e, 'Enregistrement impossible'));
    }
  }, []);

  // Enregistre ce qui reste si l'utilisateur quitte la page pendant le délai.
  useEffect(() => () => { void flush(); }, [flush]);

  const persist = (patch: SavePatch) => {
    const p = pending.current as Record<string, unknown>;
    const next = patch as Record<string, unknown>;
    for (const k of Object.keys(next)) {
      p[k] = k === 'company' ? { ...(p.company as object), ...(next.company as object) } : next[k];
    }
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => { void flush(); }, 600);
  };

  if (loading) return <PrestataireDashboardLayout><PageLoader variant="toast" className="!py-12" /></PrestataireDashboardLayout>;
  if (loadFailed || !v) {
    return (
      <PrestataireDashboardLayout>
        <div className="max-w-md py-12 space-y-4">
          <p className="text-sm text-charcoal-700">Nous n’avons pas pu charger votre dossier.</p>
          <button type="button" onClick={load} className="inline-flex items-center h-10 px-5 text-[13px] font-medium border border-charcoal-300 rounded-sm hover:border-rose-600 hover:text-rose-700 transition-colors">Réessayer</button>
        </div>
      </PrestataireDashboardLayout>
    );
  }

  const readOnly = v.status === 'submitted' || v.status === 'validated' || v.status === 'rejected';
  const locked = (k: ReviewKey) => isLocked(v, k);
  const mark = (k: ReviewKey) => v.review[k];

  // Mises à jour fonctionnelles : pas de valeur périmée si un envoi de fichier se termine entre-temps.
  const setCompany = (f: CompanyField, value: string) => {
    setV((cur) => (cur ? { ...cur, company: { ...cur.company, [f]: value } } : cur));
    setErrors((e) => ({ ...e, [f]: '' }));
    persist({ company: { [f]: value } } as SavePatch);
  };

  const setRegistrationType = (value: RegistrationType) => {
    setV((cur) => (cur ? { ...cur, registration_type: value } : cur));
    setErrors((e) => ({ ...e, registration_type: '' }));
    persist({ registration_type: value } as SavePatch);
  };

  const setRcPro = (value: RcProAnswer) => {
    setV((cur) => (cur ? { ...cur, rc_pro: value } : cur));
    setErrors((e) => ({ ...e, rc_pro: '' }));
    persist({ rc_pro: value } as SavePatch);
  };

  const upload = async (kind: DocKind, file?: File) => {
    if (!file) return;
    if (file.size > MAX_FILE) return toast.error('Fichier trop lourd (10 Mo maximum).');
    if (!(file.type.startsWith('image/') || file.type === 'application/pdf')) return toast.error('Format accepté : image ou PDF.');
    setBusy(kind);
    try {
      const r = await verificationApi.uploadDocument(kind, file);
      setV((cur) => (cur ? { ...cur, documents: r.verification.documents, review: r.verification.review, status: r.verification.status } : r.verification));
      setErrors((e) => ({ ...e, [kind]: '' }));
      toast.success('Document envoyé de façon sécurisée');
    } catch (e) {
      toast.error(errMsg(e, 'Envoi impossible'));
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
    if (Object.keys(next).length) {
      toast.error('Certains éléments sont manquants ou invalides.');
      document.getElementById(Object.keys(next)[0])?.focus();
      return;
    }
    setBusy('submit');
    try {
      clearTimeout(saveTimer.current);
      pending.current = {} as SavePatch; // tout est renvoyé juste en dessous
      await verificationApi.save({ company: v.company as Record<string, string>, registration_type: v.registration_type, rc_pro: v.rc_pro });
      setV((await verificationApi.submit()).verification);
      toast.success('Dossier envoyé : nous revenons vers vous très vite.');
    } catch (e) {
      toast.error(errMsg(e, 'Envoi impossible'));
    } finally {
      setBusy(null);
    }
  };

  const badge = (k: ReviewKey) => {
    const m = mark(k);
    if (!m || (v.status === 'submitted' && m.status !== 'approved')) return null;
    return m.status === 'approved'
      ? <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700"><CheckCircle2 className="w-3.5 h-3.5" /> Validé</span>
      : <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700"><AlertCircle className="w-3.5 h-3.5" /> À corriger</span>;
  };
  const note = (k: ReviewKey) => {
    const m = mark(k);
    return m?.status === 'to_fix' && m.note ? <p className="mt-1.5 text-[13px] text-rose-700 bg-rose-50 px-3 py-2">{m.note}</p> : null;
  };

  const docRow = (kind: 'identity' | 'registration' | 'insurance', hint: string) => {
    const d = v.documents[kind];
    const disabled = readOnly || locked(kind) || busy === kind;
    const toFix = mark(kind)?.status === 'to_fix';
    return (
      <div className={`border p-4 sm:p-5 ${toFix ? 'border-rose-300 bg-rose-50/40' : 'border-stone-200 bg-white'}`}>
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="flex items-start gap-3.5 min-w-0">
            <span className={`mt-0.5 flex-shrink-0 ${d ? 'text-emerald-600' : 'text-charcoal-300'}`}>
              {d ? <FileCheck2 className="w-5 h-5" /> : <Upload className="w-5 h-5" />}
            </span>
            <div className="min-w-0">
              <p id={kind} tabIndex={-1} className="text-sm font-semibold text-charcoal-900">{FIELD_LABELS[kind]}</p>
              <p className="text-xs text-charcoal-400 mt-0.5">{hint}</p>
              {d && (
                <p className="mt-2.5 inline-flex items-center gap-2 text-[13px] text-charcoal-700 bg-ivory-50 border border-stone-200 px-3 py-1.5 max-w-full">
                  <FileText className="w-3.5 h-3.5 flex-shrink-0 text-rose-600" /> <span className="truncate">{d.original_name}</span>
                </p>
              )}
              {note(kind)}
              {errors[kind] && <p role="alert" className="mt-2 text-xs text-rose-600">{errors[kind]}</p>}
              {!uploadsEnabled && <p className="mt-2 text-xs text-amber-700">L’envoi de documents sera disponible très prochainement.</p>}
            </div>
          </div>
          <div className="flex items-center gap-3 flex-shrink-0">
            {badge(kind)}
            {!readOnly && !locked(kind) && (
              <label className={`inline-flex items-center gap-2 h-9 px-4 text-[13px] font-medium border transition-colors focus-within:ring-1 focus-within:ring-rose-600 ${disabled || !uploadsEnabled ? 'opacity-50 cursor-not-allowed border-charcoal-300 text-charcoal-700' : 'border-charcoal-300 text-charcoal-800 hover:border-rose-600 hover:text-rose-700 cursor-pointer'}`}>
                {busy === kind ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                {d ? 'Remplacer' : 'Choisir un fichier'}
                <input type="file" className="sr-only" accept="image/*,application/pdf" disabled={disabled || !uploadsEnabled}
                  onChange={(e) => { upload(kind, e.target.files?.[0]); e.target.value = ''; }} />
              </label>
            )}
          </div>
        </div>
      </div>
    );
  };

  const radioRow = (checked: boolean, label: string, off: boolean, onPick: () => void, name: string) => (
    <label className={`flex items-center gap-3 px-4 py-3 border transition-colors focus-within:ring-1 focus-within:ring-rose-600 ${checked ? 'border-rose-600 bg-rose-50/50' : 'border-stone-200 bg-white hover:border-charcoal-300'} ${off ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}`}>
      <span className={`w-4 h-4 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-colors ${checked ? 'border-rose-600' : 'border-charcoal-300'}`}>
        {checked && <span className="w-1.5 h-1.5 rounded-full bg-rose-600" />}
      </span>
      <input type="radio" name={name} className="sr-only" disabled={off} checked={checked} onChange={onPick} />
      <span className="text-sm text-charcoal-800">{label}</span>
    </label>
  );

  const status =
    v.status === 'validated' ? { label: 'Compte validé', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' }
    : v.status === 'submitted' ? { label: 'Dossier en cours de vérification', cls: 'bg-amber-50 text-amber-700 border-amber-200' }
    : v.status === 'changes_requested' ? { label: 'Corrections demandées', cls: 'bg-rose-50 text-rose-700 border-rose-200' }
    : v.status === 'rejected' ? { label: 'Dossier refusé', cls: 'bg-rose-50 text-rose-700 border-rose-200' }
    : null;

  const numeric = (f: CompanyField) => f === 'siren' || f === 'siret';

  const parts = [
    ...COMPANY_FIELDS.map((f) => !!(v.company[f] || '').trim()),
    !!v.documents.identity, !!v.registration_type, !!v.documents.registration, !!v.rc_pro,
  ];
  const pct = Math.round((parts.filter(Boolean).length / parts.length) * 100);
  const steps = [
    { label: 'Informations', done: COMPANY_FIELDS.every((f) => (v.company[f] || '').trim()) },
    { label: 'Justificatifs', done: !!v.documents.identity && !!v.registration_type && !!v.documents.registration },
    { label: 'Assurance', done: !!v.rc_pro },
  ];

  return (
    <PrestataireDashboardLayout>
      <ProPageHero
        kicker="Profil professionnel"
        title={<>Vérification de<br />votre entreprise</>}
        subtitle="Quelques informations et deux justificatifs suffisent à prouver l’existence légale de votre activité. Documents privés, consultables uniquement par notre équipe."
        image="https://images.pexels.com/photos/27307453/pexels-photo-27307453.png?auto=compress&cs=tinysrgb&w=1200"
        position="center 25%"
      >
        <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
          {status && (
            <span className={`inline-flex items-center gap-1.5 text-[12px] font-semibold px-3 py-1.5 border ${status.cls}`}>
              {v.status === 'validated' ? <ShieldCheck className="w-3.5 h-3.5" /> : v.status === 'submitted' ? <Clock3 className="w-3.5 h-3.5" /> : <AlertCircle className="w-3.5 h-3.5" />}
              {status.label}
            </span>
          )}
          {!readOnly && (
            <div className="flex items-center gap-4 flex-1 min-w-[240px]">
              <div className="flex-1 h-1 bg-stone-100"><div className="h-full bg-rose-600 transition-all duration-500" style={{ width: `${pct}%` }} /></div>
              <span className="text-[11px] font-semibold tracking-[0.14em] uppercase text-charcoal-500">{pct} %</span>
              <div className="hidden md:flex items-center gap-4">
                {steps.map((s) => (
                  <span key={s.label} className={`inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.08em] uppercase ${s.done ? 'text-emerald-700' : 'text-charcoal-400'}`}>
                    {s.done && <CheckCircle2 className="w-3.5 h-3.5" />}{s.label}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
        {v.admin_message && (v.status === 'changes_requested' || v.status === 'rejected') && (
          <p className="mt-4 text-[13px] text-rose-700 bg-rose-50 border-l-2 border-rose-400 px-4 py-2.5 max-w-2xl">{v.admin_message}</p>
        )}
      </ProPageHero>

      <div className="space-y-10 max-w-3xl">

        {/* ── 01 · INFORMATIONS ── */}
        <section className="bg-white shadow-sm p-6 sm:p-8">
          <p className="text-[10px] font-semibold tracking-[0.22em] uppercase text-rose-600">01 — Votre entreprise</p>
          <h2 className="font-serif text-charcoal-900 text-2xl mt-1 mb-1.5">Informations légales</h2>
          <p className="text-sm text-charcoal-500 mb-6">Enregistrement automatique : vous pouvez revenir plus tard.</p>
          <div className="grid sm:grid-cols-2 gap-x-5 gap-y-4">
            {COMPANY_FIELDS.map((f) => (
              <div key={f} className={f === 'address' || f === 'representative_name' ? 'sm:col-span-2' : ''}>
                <div className="flex items-center justify-between mb-1.5 gap-2">
                  <label htmlFor={f} className="block text-[13px] font-medium text-charcoal-800">{FIELD_LABELS[f]} <span className="text-rose-600">*</span></label>
                  {badge(f)}
                </div>
                <input
                  id={f}
                  value={v.company[f] || ''}
                  onChange={(e) => setCompany(f, e.target.value)}
                  disabled={readOnly || locked(f)}
                  placeholder={PLACEHOLDERS[f]}
                  type={f === 'email' ? 'email' : f === 'phone' ? 'tel' : 'text'}
                  inputMode={numeric(f) ? 'numeric' : undefined}
                  autoComplete={f === 'email' ? 'email' : f === 'phone' ? 'tel' : f === 'address' ? 'street-address' : 'off'}
                  aria-invalid={errors[f] ? true : undefined}
                  aria-describedby={errors[f] ? `${f}-err` : undefined}
                  className={`${fieldCls} ${mark(f)?.status === 'to_fix' ? '!border-rose-400 !bg-rose-50/50' : ''}`}
                />
                {note(f)}
                {errors[f] && <p id={`${f}-err`} role="alert" className="mt-1 text-xs text-rose-600">{errors[f]}</p>}
              </div>
            ))}
          </div>
        </section>

        {/* ── 02 · JUSTIFICATIFS ── */}
        <section className="bg-white shadow-sm p-6 sm:p-8">
          <p className="text-[10px] font-semibold tracking-[0.22em] uppercase text-rose-600">02 — Vos justificatifs</p>
          <h2 className="font-serif text-charcoal-900 text-2xl mt-1 mb-1.5">Documents officiels</h2>
          <p className="text-sm text-charcoal-500 mb-6">Image ou PDF, 10 Mo maximum. Jamais affichés publiquement.</p>
          <div className="space-y-4">
            {docRow('identity', 'Carte d’identité ou passeport du représentant légal.')}

            <fieldset id="registration_type" tabIndex={-1}>
              <legend className="text-[13px] font-semibold text-charcoal-800 mb-2">Type de justificatif d’immatriculation <span className="text-rose-600">*</span></legend>
              <div className="space-y-2">
                {REG_OPTIONS.map((o) => {
                  const off = readOnly || locked('registration');
                  return radioRow(v.registration_type === o.value, o.label, off, () => setRegistrationType(o.value), 'reg');
                })}
              </div>
              {errors.registration_type && <p role="alert" className="mt-1.5 text-xs text-rose-600">{errors.registration_type}</p>}
              <p className="mt-3 text-[13px] text-charcoal-500">
                Pas de justificatif d’immatriculation ?{' '}
                <a href="https://avis-situation-sirene.insee.fr/" target="_blank" rel="noopener noreferrer" className="font-semibold text-rose-700 hover:underline">
                  Obtenez gratuitement votre avis de situation Sirene (INSEE) <ExternalLink className="inline w-3 h-3 -mt-0.5" />
                </a>
              </p>
            </fieldset>
            {docRow('registration', 'Extrait Kbis, justificatif RNE ou avis de situation Sirene.')}
          </div>
        </section>

        {/* ── 03 · ASSURANCE ── */}
        <section className="bg-white shadow-sm p-6 sm:p-8">
          <p className="text-[10px] font-semibold tracking-[0.22em] uppercase text-rose-600">03 — Votre assurance</p>
          <h2 className="font-serif text-charcoal-900 text-2xl mt-1 mb-1.5">Responsabilité Civile Pro</h2>
          <p className="text-sm text-charcoal-500 mb-6">Déclaration non bloquante : elle nous permet de mieux connaître votre situation.</p>
          <fieldset id="rc_pro" tabIndex={-1} className="space-y-2">
            <legend className="sr-only">Disposez-vous d’une assurance RC Pro couvrant votre activité ?</legend>
            {RC_OPTIONS.map((o) => radioRow(v.rc_pro === o.value, o.label, readOnly, () => setRcPro(o.value), 'rc'))}
          </fieldset>
          {errors.rc_pro && <p role="alert" className="mt-1.5 text-xs text-rose-600">{errors.rc_pro}</p>}
          {v.rc_pro === 'yes' && <div className="mt-4">{docRow('insurance', 'Facultatif : joignez votre attestation d’assurance.')}</div>}
        </section>

        {!readOnly && (
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={submit}
              disabled={busy === 'submit'}
              className="inline-flex items-center justify-center gap-2 h-11 px-8 bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-[13px] font-medium rounded-sm transition-colors"
            >
              {busy === 'submit' && <Loader2 className="w-4 h-4 animate-spin" />}
              {v.status === 'changes_requested' ? 'Renvoyer mon dossier' : 'Envoyer mon dossier'}
            </button>
            <p className="text-xs text-charcoal-400">Une fois envoyé, notre équipe étudie votre dossier et vous répond par e-mail.</p>
          </div>
        )}
      </div>
    </PrestataireDashboardLayout>
  );
}
