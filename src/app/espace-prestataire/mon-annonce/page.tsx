'use client';

import ChampagneSpinner from '@/components/loaders/ChampagneSpinner';
import { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import PrestataireDashboardLayout from '../PrestataireDashboardLayout';
import CityAutocompleteInput from '@/components/CityAutocompleteInput';
import { VENDOR_CATEGORY_GROUPS } from '@/lib/vendor-categories';
import { Camera, MapPin, Save, Plus, X, Eye, ExternalLink, Globe, Star, Clock, Euro, CheckCircle, Instagram, Linkedin, Upload, Loader2, Trash2, ChevronDown, ChevronUp, Video, ArrowUp, ArrowDown, Lock, Play, Image as ImageIcon, Pencil } from 'lucide-react';
import { hasActivePlan } from '@/lib/subscription-access';
import { normalizeReportages, reportageCover, formatReportageDate } from '@/lib/reportages';
import { getDocuments, setDocument, updateDocument } from '@/lib/db';
import { uploadFile } from '@/lib/storage';
import { toast } from 'sonner';
import Link from 'next/link';

type Faq = { q: string; a: string };
type TeamMember = { name: string; role: string; bio: string; photo: string };
type Package = { name: string; price: string; items: string[]; popular: boolean };
type Reportage = { title: string; coupleNames: string; location: string; date: string; images: string[]; imageUrl: string; videoUrl?: string };

function RingProgress({ value, max, label, sub, color = '#E11D48' }: { value: number; max: number; label: string; sub: string; color?: string }) {
  const r = 26;
  const circ = 2 * Math.PI * r;
  const dash = (max > 0 ? Math.min(1, value / max) : 0) * circ;
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative w-16 h-16">
        <svg viewBox="0 0 64 64" className="w-full h-full -rotate-90">
          <circle cx="32" cy="32" r={r} fill="none" stroke="#E8E4DF" strokeWidth="5" />
          <circle cx="32" cy="32" r={r} fill="none" stroke={color} strokeWidth="5" strokeDasharray={`${dash} ${circ}`} strokeLinecap="round" style={{ transition: 'stroke-dasharray 0.6s ease' }} />
        </svg>
      </div>
      <div className="text-center">
        <p className="text-xs font-medium text-charcoal-900 leading-tight">{label}</p>
        <p className="text-[0.65rem] text-charcoal-400 mt-0.5">{sub}</p>
      </div>
    </div>
  );
}

function AnnuairePreview({ form, rating = 0, reviewCount = 0 }: { form: { name: string; tagline?: string; category: string; location: string; description: string; startingPrice: string; responseTime: string; tags: string[]; images: string[] }; rating?: number; reviewCount?: number }) {
  const mainImage = form.images[0];
  return (
    <div className="bg-white rounded-2xl border border-stone-100 overflow-hidden">
      <div className="relative h-44 bg-stone-100">
        {mainImage ? (
          <img src={mainImage} alt="" className="w-full h-full object-cover" onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-rose-50 to-stone-100">
            <Camera className="w-8 h-8 text-stone-300 mb-1" />
            <span className="text-xs text-stone-400">Ajoutez des photos</span>
          </div>
        )}
        {form.category && (
          <span className="absolute top-2.5 left-2.5 px-2.5 py-1 bg-white/95 text-charcoal-700 text-[11px] font-medium rounded-full shadow-sm">{form.category}</span>
        )}
      </div>
      <div className="p-4">
        <div className="flex items-start justify-between gap-2 mb-1.5">
          <h3 className="font-serif text-charcoal-900 text-base leading-tight">{form.name || 'Nom de votre entreprise'}</h3>
          <div className="flex items-center gap-0.5 text-xs flex-shrink-0">
            {rating > 0 ? (
              <>
                <Star className="w-3 h-3 fill-champagne-500 text-champagne-500" />
                <span className="font-medium ml-0.5 text-champagne-600">{rating.toFixed(1)}</span>
                {reviewCount > 0 && <span className="text-charcoal-400 ml-0.5">({reviewCount})</span>}
              </>
            ) : (
              <span className="text-[10px] text-charcoal-400 italic">Nouveau</span>
            )}
          </div>
        </div>
        {form.location && (
          <div className="flex items-center gap-1 text-xs text-charcoal-500 mb-2">
            <MapPin className="w-3 h-3 text-rose-400" />{form.location}
          </div>
        )}
        {form.description && (
          <p className="text-xs text-charcoal-500 mb-2.5 line-clamp-2">{form.description}</p>
        )}
        {form.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-3">
            {form.tags.slice(0, 3).map((t: string) => (
              <span key={t} className="px-2 py-0.5 bg-rose-50 text-rose-700 text-[10px] rounded-full">{t}</span>
            ))}
            {form.tags.length > 3 && <span className="px-2 py-0.5 bg-stone-100 text-charcoal-400 text-[10px] rounded-full">+{form.tags.length - 3}</span>}
          </div>
        )}
        <div className="flex items-center justify-between pt-2.5 border-t border-stone-100">
          <p className="text-xs text-charcoal-500">
            {form.startingPrice ? <>À partir de <span className="font-semibold text-charcoal-900">{form.startingPrice}</span></> : <span className="text-charcoal-300">Prix sur demande</span>}
          </p>
          <div className="flex items-center gap-1 text-[10px] text-charcoal-400">
            <Clock className="w-2.5 h-2.5" />Répond en {form.responseTime}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function MonAnnoncePage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [announcementId, setAnnouncementId] = useState<string | null>(null);
  const [reviewStats, setReviewStats] = useState<{ rating: number; reviewCount: number }>({ rating: 0, reviewCount: 0 });
  const [planActive, setPlanActive] = useState(false);
  const [form, setForm] = useState({
    name: '',
    tagline: '',
    category: '',
    location: '',
    description: '',
    experience: '',
    weddingsCompleted: 0,
    startingPrice: '',
    responseTime: '24h',
    website: '',
    instagram: '',
    linkedin: '',
    tags: [] as string[],
    images: [] as string[],
    videos: [] as string[],
    videoPoster: '',
    portfolioVideos: [] as string[],
    faqs: [] as Faq[],
    team: [] as TeamMember[],
    packages: [] as Package[],
    reportages: [] as Reportage[],
  });
  const [newTag, setNewTag] = useState('');
  const [newImage, setNewImage] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const photoInputRef = useRef<HTMLInputElement>(null);
  // Videos
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingPortfolioVideo, setUploadingPortfolioVideo] = useState(false);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const portfolioVideoInputRef = useRef<HTMLInputElement>(null);
  const MAX_VIDEOS = 1;
  const MAX_VIDEO_SIZE_MB = 50; // 50MB max
  const [draggedVideoIndex, setDraggedVideoIndex] = useState<number | null>(null);
  const [dragOverVideoIndex, setDragOverVideoIndex] = useState<number | null>(null);
  // FAQ
  const [newFaq, setNewFaq] = useState<Faq>({ q: '', a: '' });
  const [editFaqIndex, setEditFaqIndex] = useState<number | null>(null);
  const [editFaq, setEditFaq] = useState<Faq>({ q: '', a: '' });
  // Team
  const [newMember, setNewMember] = useState<TeamMember>({ name: '', role: '', bio: '', photo: '' });
  const [uploadingMemberPhoto, setUploadingMemberPhoto] = useState(false);
  // Packages
  const [newPkg, setNewPkg] = useState<Package>({ name: '', price: '', items: [], popular: false });
  const [newPkgItem, setNewPkgItem] = useState('');
  // Reportages
  const [newReport, setNewReport] = useState<Reportage>({ title: '', coupleNames: '', location: '', date: '', images: [], imageUrl: '' });
  const [uploadingReportImg, setUploadingReportImg] = useState(false);
  // Section expand
  const [sections, setSections] = useState({ photos: true, videos: false, portfolioVideos: false, tags: false, links: false, faqs: false, team: false, packages: false, reportages: false });
  const toggleSection = (s: keyof typeof sections) => setSections(p => ({ ...p, [s]: !p[s] }));

  // Drag and drop state
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      try {
        const docs = await getDocuments('vendors', [
          { field: 'uid', operator: '==', value: user.uid },
        ]);
        if (docs.length > 0) {
          const d = docs[0] as any;
          setAnnouncementId(d.id);
          setForm({
            name: d.name || '',
            tagline: d.tagline || '',
            category: d.category || '',
            location: d.location || '',
            description: d.description || '',
            experience: d.experience || '',
            weddingsCompleted: d.weddingsCompleted || 0,
            startingPrice: d.startingPrice || '',
            responseTime: d.responseTime || '24h',
            website: d.website || '',
            instagram: d.instagram || '',
            linkedin: d.linkedin || '',
            tags: d.tags || [],
            images: d.images || [],
            videos: d.videos || [],
            videoPoster: d.videoPoster || '',
            portfolioVideos: d.portfolioVideos || [],
            faqs: d.faqs || [],
            team: d.team || [],
            packages: d.packages || [],
            reportages: normalizeReportages(d.reportages),
          });
          setReviewStats({ rating: Number(d.rating) || 0, reviewCount: Number(d.reviewCount) || 0 });
          setPlanActive(hasActivePlan(d));
        } else {
          setForm(prev => ({ ...prev, name: user.displayName || '' }));
        }
      } catch {
        // ignore
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user]);

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    try {
      const data = {
        ...form,
        uid: user.uid,
        email: user.email,
        updatedAt: new Date().toISOString(),
      };
      if (announcementId) {
        await updateDocument('vendors', announcementId, data);
      } else {
        await setDocument('vendors', user.uid, { ...data, createdAt: new Date().toISOString() });
        setAnnouncementId(user.uid);
      }
      toast.success('Annonce mise à jour avec succès');
    } catch {
      toast.error('Erreur lors de la sauvegarde');
    } finally {
      setSaving(false);
    }
  };

  const addTag = () => {
    if (newTag.trim() && !form.tags.includes(newTag.trim())) {
      setForm(p => ({ ...p, tags: [...p.tags, newTag.trim()] }));
      setNewTag('');
    }
  };
  const removeTag = (t: string) => setForm(p => ({ ...p, tags: p.tags.filter(x => x !== t) }));

  const addImage = () => {
    if (newImage.trim()) {
      setForm(p => ({ ...p, images: [...p.images, newImage.trim()] }));
      setNewImage('');
    }
  };
  const removeImage = (url: string) => setForm(p => ({ ...p, images: p.images.filter(x => x !== url) }));

  const addVideo = async (file: File) => {
    if (!file) return;
    
    // Check file size
    const fileSizeMB = file.size / (1024 * 1024);
    if (fileSizeMB > MAX_VIDEO_SIZE_MB) {
      toast.error(`La vidéo est trop lourde (${fileSizeMB.toFixed(1)}MB). Maximum ${MAX_VIDEO_SIZE_MB}MB.`);
      return;
    }
    
    // Check max videos
    if (form.videos.length >= MAX_VIDEOS) {
      toast.error(`Maximum ${MAX_VIDEOS} vidéo${MAX_VIDEOS > 1 ? 's' : ''} autorisée${MAX_VIDEOS > 1 ? 's' : ''}.`);
      return;
    }
    
    setUploadingVideo(true);
    try {
      const url = await uploadFile(file, 'vendors/videos');
      setForm(p => ({ ...p, videos: [...p.videos, url] }));
      toast.success('Vidéo ajoutée avec succès');
    } catch {
      toast.error('Erreur lors de l\'upload de la vidéo');
    } finally {
      setUploadingVideo(false);
    }
  };

  const removeVideo = (url: string) => setForm(p => ({ ...p, videos: p.videos.filter(x => x !== url) }));

  const uploadCover = async (file: File | undefined) => {
    if (!file) return;
    setUploadingCover(true);
    try {
      const url = await uploadFile(file, 'vendors/video-covers');
      setForm(p => ({ ...p, videoPoster: url }));
      toast.success('Couverture mise à jour');
    } catch {
      toast.error('Erreur lors de l\'upload de la couverture');
    } finally {
      setUploadingCover(false);
    }
  };

  const addPortfolioVideos = async (files: FileList | File[] | null | undefined) => {
    const list = files ? Array.from(files) : [];
    if (!list.length) return;
    const valid: File[] = [];
    for (const file of list) {
      const fileSizeMB = file.size / (1024 * 1024);
      if (fileSizeMB > MAX_VIDEO_SIZE_MB) {
        toast.error(`« ${file.name} » est trop lourde (${fileSizeMB.toFixed(1)}MB). Maximum ${MAX_VIDEO_SIZE_MB}MB.`);
      } else {
        valid.push(file);
      }
    }
    if (!valid.length) return;
    setUploadingPortfolioVideo(true);
    try {
      const urls: string[] = [];
      for (const file of valid) {
        urls.push(await uploadFile(file, 'vendors/portfolio-videos'));
      }
      setForm(p => ({ ...p, portfolioVideos: [...p.portfolioVideos, ...urls] }));
      toast.success(`${urls.length} vidéo${urls.length > 1 ? 's' : ''} de réalisation ajoutée${urls.length > 1 ? 's' : ''}`);
    } catch {
      toast.error('Erreur lors de l\'upload des vidéos');
    } finally {
      setUploadingPortfolioVideo(false);
    }
  };

  const removePortfolioVideo = (url: string) => setForm(p => ({ ...p, portfolioVideos: p.portfolioVideos.filter(x => x !== url) }));

  const handleVideoDrop = async (e: React.DragEvent, dropIndex: number) => {
    e.preventDefault();
    if (draggedVideoIndex === null || draggedVideoIndex === dropIndex) {
      setDraggedVideoIndex(null);
      setDragOverVideoIndex(null);
      return;
    }
    const newVideos = [...form.portfolioVideos];
    const [dragged] = newVideos.splice(draggedVideoIndex, 1);
    newVideos.splice(dropIndex, 0, dragged);
    setForm(p => ({ ...p, portfolioVideos: newVideos }));
    setDraggedVideoIndex(null);
    setDragOverVideoIndex(null);
    if (user && announcementId) {
      try {
        await updateDocument('vendors', announcementId, { portfolioVideos: newVideos, updatedAt: new Date().toISOString() });
        toast.success('Ordre des vidéos mis à jour');
      } catch {
        toast.error('Erreur lors de la sauvegarde de l\'ordre');
      }
    }
  };

  // Drag and drop handlers
  const handleDragStart = (index: number) => {
    setDraggedIndex(index);
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    setDragOverIndex(index);
  };

  const handleDragLeave = () => {
    setDragOverIndex(null);
  };

  const handleDrop = async (e: React.DragEvent, dropIndex: number) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === dropIndex) {
      setDraggedIndex(null);
      setDragOverIndex(null);
      return;
    }

    // Reorder images
    const newImages = [...form.images];
    const [draggedImage] = newImages.splice(draggedIndex, 1);
    newImages.splice(dropIndex, 0, draggedImage);

    setForm(p => ({ ...p, images: newImages }));
    setDraggedIndex(null);
    setDragOverIndex(null);

    // Auto-save after reordering
    if (user && announcementId) {
      try {
        await updateDocument('vendors', announcementId, { images: newImages, updatedAt: new Date().toISOString() });
        toast.success('Ordre des photos mis à jour');
      } catch {
        toast.error('Erreur lors de la sauvegarde de l\'ordre');
      }
    }
  };

  const handlePhotoUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadingPhoto(true);
    try {
      const urls = await Promise.all(Array.from(files).map(f => uploadFile(f, 'vendors/photos')));
      setForm(p => ({ ...p, images: [...p.images, ...urls] }));
      toast.success(`${urls.length} photo${urls.length > 1 ? 's' : ''} ajoutée${urls.length > 1 ? 's' : ''}`);
    } catch {
      toast.error('Erreur lors de l’upload');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleMemberPhotoUpload = async (file: File) => {
    setUploadingMemberPhoto(true);
    try {
      const url = await uploadFile(file, 'vendors/team');
      setNewMember(p => ({ ...p, photo: url }));
    } catch {
      toast.error('Erreur upload photo membre');
    } finally {
      setUploadingMemberPhoto(false);
    }
  };

  const handleReportImgUpload = async (files: FileList | null) => {
    const list = files ? Array.from(files) : [];
    if (!list.length) return;
    setUploadingReportImg(true);
    try {
      const urls: string[] = [];
      for (const file of list) {
        urls.push(await uploadFile(file, 'vendors/reportages'));
      }
      setNewReport(p => ({ ...p, images: [...p.images, ...urls] }));
    } catch {
      toast.error('Erreur upload image');
    } finally {
      setUploadingReportImg(false);
    }
  };

  const toggleReportImage = (url: string) =>
    setNewReport(p => ({
      ...p,
      images: p.images.includes(url) ? p.images.filter(x => x !== url) : [...p.images, url],
    }));

  const removeReportImage = (url: string) =>
    setNewReport(p => ({ ...p, images: p.images.filter(x => x !== url) }));

  const addFaq = () => {
    if (newFaq.q.trim() && newFaq.a.trim()) {
      setForm(p => ({ ...p, faqs: [...p.faqs, { ...newFaq }] }));
      setNewFaq({ q: '', a: '' });
    }
  };
  const removeFaq = (i: number) => { setEditFaqIndex(null); setForm(p => ({ ...p, faqs: p.faqs.filter((_, idx) => idx !== i) })); };
  const startEditFaq = (i: number) => { setEditFaqIndex(i); setEditFaq({ ...form.faqs[i] }); };
  const saveEditFaq = () => {
    if (editFaqIndex === null || !editFaq.q.trim() || !editFaq.a.trim()) return;
    setForm(p => ({ ...p, faqs: p.faqs.map((f, idx) => (idx === editFaqIndex ? { q: editFaq.q.trim(), a: editFaq.a.trim() } : f)) }));
    setEditFaqIndex(null);
  };
  const moveFaq = (i: number, dir: -1 | 1) => setForm(p => {
    const j = i + dir;
    if (j < 0 || j >= p.faqs.length) return p;
    const faqs = [...p.faqs];
    [faqs[i], faqs[j]] = [faqs[j], faqs[i]];
    return { ...p, faqs };
  });

  const addTeamMember = () => {
    if (newMember.name.trim()) {
      setForm(p => ({ ...p, team: [...p.team, { ...newMember }] }));
      setNewMember({ name: '', role: '', bio: '', photo: '' });
    }
  };
  const removeTeamMember = (i: number) => setForm(p => ({ ...p, team: p.team.filter((_, idx) => idx !== i) }));

  const addPkgItem = () => {
    if (newPkgItem.trim()) {
      setNewPkg(p => ({ ...p, items: [...p.items, newPkgItem.trim()] }));
      setNewPkgItem('');
    }
  };
  const addPackage = () => {
    if (newPkg.name.trim()) {
      setForm(p => ({ ...p, packages: [...p.packages, { ...newPkg }] }));
      setNewPkg({ name: '', price: '', items: [], popular: false });
      setNewPkgItem('');
    }
  };
  const removePackage = (i: number) => setForm(p => ({ ...p, packages: p.packages.filter((_, idx) => idx !== i) }));

  const addReportage = () => {
    if (newReport.title.trim() && newReport.images.length) {
      setForm(p => ({ ...p, reportages: [...p.reportages, { ...newReport, imageUrl: newReport.images[0] }] }));
      setNewReport({ title: '', coupleNames: '', location: '', date: '', images: [], imageUrl: '' });
    }
  };
  const removeReportage = (i: number) => setForm(p => ({ ...p, reportages: p.reportages.filter((_, idx) => idx !== i) }));

  if (loading) {
    return (
      <PrestataireDashboardLayout>
        <div className="space-y-4">
          {[1,2,3].map(i => <div key={i} className="h-24 bg-charcoal-100 rounded-2xl animate-pulse" />)}
        </div>
      </PrestataireDashboardLayout>
    );
  }

  const completionItems = [
    { label: "Nom de l'entreprise", done: !!form.name },
    { label: 'Catégorie', done: !!form.category },
    { label: 'Localisation', done: !!form.location },
    { label: 'Description (30+ car.)', done: form.description.length > 30 },
    { label: 'Photo principale', done: form.images.length > 0 },
    { label: 'Spécialités (tags)', done: form.tags.length > 0 },
    { label: 'Tarif indicatif', done: !!form.startingPrice },
    { label: 'FAQ', done: form.faqs.length > 0 },
    { label: 'Formules / Packages', done: form.packages.length > 0 },
  ];
  const completionPct = Math.round(completionItems.filter(i => i.done).length / completionItems.length * 100);

  return (
    <PrestataireDashboardLayout>
      <div className="max-w-5xl mx-auto">
        {/* Carte profil */}
        <div className="bg-white rounded-2xl border border-charcoal-100 shadow-soft overflow-hidden mb-6">
          <div className="flex flex-col sm:flex-row">
            <div className="relative sm:w-44 h-40 sm:h-auto flex-shrink-0 overflow-hidden bg-stone-100">
              {form.images[0] ? (
                <img src={form.images[0]} alt={form.name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-rose-50 to-stone-100">
                  <Camera className="w-8 h-8 text-stone-300 mb-1" />
                  <span className="text-xs text-stone-400">Ajoutez des photos</span>
                </div>
              )}
            </div>
            <div className="flex-1 px-5 sm:px-6 py-5">
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold tracking-[0.24em] uppercase text-rose-600">Ma fiche dans l&apos;annuaire</p>
                  <h1 className="font-serif text-charcoal-900 mt-1" style={{ fontSize: 'clamp(1.35rem, 2.6vw, 1.9rem)', fontWeight: 400 }}>
                    {form.name || 'Votre entreprise'}
                  </h1>
                  <div className="flex items-center gap-2 text-sm text-charcoal-500 mt-1 flex-wrap">
                    {form.category && <span>{form.category}</span>}
                    {form.category && form.location && <span className="text-charcoal-300">,</span>}
                    {form.location && <span className="text-rose-600">{form.location}</span>}
                    {!form.category && !form.location && <span className="italic text-charcoal-400">Complétez votre fiche ci-dessous</span>}
                  </div>
                </div>
                <div className="flex items-center gap-2.5 w-full sm:w-auto">
                  {announcementId && (
                    <Link href={`/vendors/${announcementId}`} target="_blank"
                      className="flex-1 sm:flex-none flex items-center justify-center gap-2 whitespace-nowrap text-sm text-charcoal-600 hover:text-rose-600 border border-charcoal-200 hover:border-rose-300 px-3.5 py-2.5 rounded-xl transition-all">
                      <Eye className="w-4 h-4 flex-shrink-0" /> Voir ma fiche <ExternalLink className="w-3 h-3 flex-shrink-0" />
                    </Link>
                  )}
                  <button onClick={handleSave} disabled={saving}
                    className="flex-1 sm:flex-none flex items-center justify-center gap-2 whitespace-nowrap px-4 py-2.5 bg-rose-600 text-white rounded-xl text-sm font-medium hover:bg-rose-700 disabled:opacity-50 transition-colors">
                    <Save className="w-4 h-4 flex-shrink-0" />{saving ? 'Sauvegarde…' : 'Sauvegarder'}
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-5">
                <RingProgress value={completionPct} max={100} label="Fiche complétée" sub={`${completionPct} %`} />
                <RingProgress value={Math.min(form.images.length, 5)} max={5} label="Photos" sub={`${form.images.length} ajoutée${form.images.length > 1 ? 's' : ''}`} />
                <RingProgress value={Math.min(form.tags.length, 5)} max={5} label="Spécialités" sub={`${form.tags.length} renseignée${form.tags.length > 1 ? 's' : ''}`} color="#DD6B8D" />
                <RingProgress value={Math.min(form.packages.length, 3)} max={3} label="Formules" sub={`${form.packages.length} proposée${form.packages.length > 1 ? 's' : ''}`} color="#DD6B8D" />
              </div>
            </div>
          </div>
        </div>

        {/* 2-column layout */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-6">

          {/* ── Left: Form ── */}
          <div className="space-y-5">

            {/* Infos générales */}
            <div className="bg-white rounded-2xl shadow-sm p-6">
              <h2 className="text-xs font-semibold text-charcoal-500 uppercase tracking-wider mb-4">Informations générales</h2>
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-charcoal-700 mb-1.5">Nom de votre entreprise *</label>
                    <input type="text" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                      className="w-full px-4 py-2.5 border border-charcoal-200 rounded-xl text-sm text-charcoal-900 bg-stone-50 focus:outline-none focus:border-rose-400 focus:ring-2 focus:ring-rose-100 transition-all"
                      placeholder="Ex: Atelier Lumière" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-charcoal-700 mb-1.5">Accroche (tagline)</label>
                    <input type="text" value={form.tagline} onChange={e => setForm(p => ({ ...p, tagline: e.target.value }))}
                      className="w-full px-4 py-2.5 border border-charcoal-200 rounded-xl text-sm bg-stone-50 focus:outline-none focus:border-rose-400 transition-all"
                      placeholder="Ex: Photographes passionnés · Paris" />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-charcoal-700 mb-1.5">Catégorie *</label>
                    <select value={form.category} onChange={e => setForm(p => ({ ...p, category: e.target.value }))}
                      className="w-full px-4 py-2.5 border border-charcoal-200 rounded-xl text-sm bg-stone-50 focus:outline-none focus:border-rose-400 transition-all">
                      <option value="">Choisir une catégorie</option>
                      {VENDOR_CATEGORY_GROUPS.map(group => (
                        <optgroup key={group.label} label={group.label}>
                          {group.items.map(c => <option key={c} value={c}>{c}</option>)}
                        </optgroup>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-charcoal-700 mb-1.5">Ville / Région *</label>
                    <CityAutocompleteInput
                      value={form.location}
                      onChange={v => setForm(p => ({ ...p, location: v }))}
                      placeholder="Ex: Paris, Île-de-France"
                      showPostalCode={false}
                      icon={false}
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-charcoal-700 mb-1.5">Description *</label>
                  <textarea value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} rows={4}
                    className="w-full px-4 py-2.5 border border-charcoal-200 rounded-xl text-sm bg-stone-50 focus:outline-none focus:border-rose-400 focus:ring-2 focus:ring-rose-100 transition-all resize-none"
                    placeholder="Décrivez votre activité, votre style, vos points forts…" />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-charcoal-700 mb-1.5">Tarif à partir de</label>
                    <div className="relative">
                      <Euro className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-charcoal-400" />
                      <input type="text" value={form.startingPrice} onChange={e => setForm(p => ({ ...p, startingPrice: e.target.value }))}
                        className="w-full pl-9 pr-4 py-2.5 border border-charcoal-200 rounded-xl text-sm bg-stone-50 focus:outline-none focus:border-rose-400 transition-all"
                        placeholder="1 500€" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-charcoal-700 mb-1.5">Délai réponse</label>
                    <select value={form.responseTime} onChange={e => setForm(p => ({ ...p, responseTime: e.target.value }))}
                      className="w-full px-4 py-2.5 border border-charcoal-200 rounded-xl text-sm bg-stone-50 focus:outline-none focus:border-rose-400 transition-all">
                      {['12h', '24h', '48h', '72h'].map(v => <option key={v} value={v}>{v}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-charcoal-700 mb-1.5">Expérience</label>
                    <input type="text" value={form.experience} onChange={e => setForm(p => ({ ...p, experience: e.target.value }))}
                      className="w-full px-4 py-2.5 border border-charcoal-200 rounded-xl text-sm bg-stone-50 focus:outline-none focus:border-rose-400 transition-all"
                      placeholder="Ex: 8 ans" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-charcoal-700 mb-1.5">Mariages réalisés</label>
                    <input type="number" min={0} value={form.weddingsCompleted} onChange={e => setForm(p => ({ ...p, weddingsCompleted: parseInt(e.target.value) || 0 }))}
                      className="w-full px-4 py-2.5 border border-charcoal-200 rounded-xl text-sm bg-stone-50 focus:outline-none focus:border-rose-400 transition-all"
                      placeholder="150" />
                  </div>
                </div>
              </div>
            </div>

            {/* Photos */}
            <div className="bg-white rounded-2xl shadow-sm p-6">
              <button onClick={() => toggleSection('photos')} className="w-full flex items-center justify-between mb-1">
                <h2 className="text-xs font-semibold text-charcoal-500 uppercase tracking-wider">Photos de réalisations</h2>
                {sections.photos ? <ChevronUp className="w-4 h-4 text-charcoal-400" /> : <ChevronDown className="w-4 h-4 text-charcoal-400" />}
              </button>
              {sections.photos && (
                <>
                  <p className="text-xs text-charcoal-400 mb-4">Glissez-déposez pour réorganiser. La première image sera la photo principale. Importez depuis votre appareil ou collez une URL.</p>
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 mb-4">
                    {form.images.map((img, i) => (
                      <div
                        key={img + i}
                        draggable
                        onDragStart={() => handleDragStart(i)}
                        onDragOver={(e) => handleDragOver(e, i)}
                        onDragLeave={handleDragLeave}
                        onDrop={(e) => handleDrop(e, i)}
                        className={`relative group aspect-square rounded-xl overflow-hidden bg-stone-100 cursor-move border-2 transition-all ${
                          dragOverIndex === i ? 'border-rose-500 scale-105' : 'border-transparent'
                        } ${draggedIndex === i ? 'opacity-50' : 'opacity-100'}`}
                      >
                        <img src={img} alt="" className="w-full h-full object-cover pointer-events-none" onError={e => { (e.target as HTMLImageElement).style.display='none'; }} />
                        {i === 0 && <span className="absolute bottom-1 left-1 px-1.5 py-0.5 bg-black/60 text-white text-[10px] rounded-md">Principale</span>}
                        <div className="absolute top-1 left-1 w-5 h-5 bg-black/60 text-white rounded-full flex items-center justify-center text-[10px] font-medium">
                          {i + 1}
                        </div>
                        <button onClick={() => removeImage(img)} className="absolute top-1 right-1 w-5 h-5 bg-black/60 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600">
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                    <button onClick={() => photoInputRef.current?.click()}
                      className="aspect-square rounded-xl border-2 border-dashed border-charcoal-200 flex flex-col items-center justify-center hover:border-rose-400 hover:bg-rose-50 transition-colors cursor-pointer">
                      {uploadingPhoto ? <ChampagneSpinner className="w-5 h-5 text-rose-400" /> : <><Camera className="w-5 h-5 text-charcoal-300 mb-1" /><span className="text-[10px] text-charcoal-400">Importer</span></>}
                    </button>
                  </div>
                  <input ref={photoInputRef} type="file" accept="image/*" multiple className="hidden"
                    onChange={e => handlePhotoUpload(e.target.files)} />
                  <div className="flex items-center gap-2 mb-2">
                    <div className="flex-1 h-px bg-charcoal-100" />
                    <span className="text-[10px] text-charcoal-400 uppercase tracking-wider">ou URL</span>
                    <div className="flex-1 h-px bg-charcoal-100" />
                  </div>
                  <div className="flex gap-2">
                    <input type="url" value={newImage} onChange={e => setNewImage(e.target.value)} onKeyDown={e => e.key === 'Enter' && addImage()}
                      className="flex-1 px-3 py-2 border border-charcoal-200 rounded-xl text-sm bg-stone-50 focus:outline-none focus:border-rose-400 transition-all"
                      placeholder="https://... coller une URL" />
                    <button onClick={addImage} className="px-4 py-2 bg-rose-700 text-white rounded-xl text-sm hover:bg-rose-600 transition-colors"><Plus className="w-4 h-4" /></button>
                  </div>
                </>
              )}
            </div>

            {/* Vidéos de réalisations */}
            <div className="bg-white rounded-2xl shadow-sm p-6">
              <button onClick={() => toggleSection('portfolioVideos')} className="w-full flex items-center justify-between mb-1">
                <div className="flex items-center gap-2">
                  <h2 className="text-xs font-semibold text-charcoal-500 uppercase tracking-wider">Vidéos de réalisations</h2>
                  {!planActive && <span className="px-2 py-0.5 bg-rose-100 text-rose-600 text-[10px] font-medium rounded-full">Formules</span>}
                </div>
                {sections.portfolioVideos ? <ChevronUp className="w-4 h-4 text-charcoal-400" /> : <ChevronDown className="w-4 h-4 text-charcoal-400" />}
              </button>
              {sections.portfolioVideos && !planActive && (
                <div className="rounded-xl border border-charcoal-200 bg-stone-50/80 p-5 mt-3">
                  <div className="flex items-start gap-3.5">
                    <div className="w-9 h-9 rounded-full bg-rose-100 flex items-center justify-center flex-shrink-0">
                      <Lock className="w-4 h-4 text-rose-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-charcoal-900">Fonctionnalité réservée aux formules</p>
                      <p className="text-[13px] text-charcoal-600 leading-relaxed mt-1.5">
                        <strong className="text-charcoal-800">Montrez vos plus beaux mariages en mouvement.</strong>{' '}
                        Une vidéo de réalisation, l'entrée de la mariée, la première danse, l'ambiance du dîner,
                        fait voyager les couples dans vos prestations bien plus loin qu'une photo.
                      </p>
                      <p className="text-[13px] text-charcoal-600 leading-relaxed mt-2">
                        Les prestataires qui exposent leurs réalisations en vidéo rassurent et séduisent :
                        les couples se projettent et contactent déjà conquis.
                      </p>
                      <Link href="/espace-prestataire/abonnement"
                        className="mt-3.5 inline-flex items-center gap-2 px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white text-sm font-medium rounded-xl transition-colors">
                        Découvrir les formules
                      </Link>
                      <p className="text-[11px] text-charcoal-400 mt-2">Disponible dès la formule Le Oui Essentiel.</p>
                      {form.portfolioVideos.length > 0 && (
                        <p className="text-xs text-amber-700 mt-3 pt-3 border-t border-charcoal-100">
                          {form.portfolioVideos.length} vidéo{form.portfolioVideos.length > 1 ? 's' : ''} en ligne, masquée{form.portfolioVideos.length > 1 ? 's' : ''} publiquement tant qu'aucune formule n'est active.
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}
              {sections.portfolioVideos && planActive && (
                <>
                  <p className="text-xs text-charcoal-400 mb-4">Glissez-déposez pour réorganiser. La première vidéo est mise en avant sur votre fiche. Maximum {MAX_VIDEO_SIZE_MB}MB par vidéo.</p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-4">
                    {form.portfolioVideos.map((v, i) => (
                      <div
                        key={v + i}
                        draggable
                        onDragStart={() => setDraggedVideoIndex(i)}
                        onDragOver={(e) => { e.preventDefault(); setDragOverVideoIndex(i); }}
                        onDragLeave={() => setDragOverVideoIndex(null)}
                        onDrop={(e) => handleVideoDrop(e, i)}
                        className={`relative group aspect-video rounded-xl overflow-hidden bg-charcoal-900 cursor-move border-2 transition-all ${
                          dragOverVideoIndex === i ? 'border-rose-500 scale-105' : 'border-transparent'
                        } ${draggedVideoIndex === i ? 'opacity-50' : 'opacity-100'}`}
                      >
                        <video src={v} className="w-full h-full object-cover pointer-events-none" preload="metadata" muted playsInline />
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                          <Play className="w-6 h-6 text-white/80 fill-white/80" />
                        </div>
                        {i === 0 && <span className="absolute bottom-1 left-1 px-1.5 py-0.5 bg-black/60 text-white text-[10px] rounded-md">En avant</span>}
                        <div className="absolute top-1 left-1 w-5 h-5 bg-black/60 text-white rounded-full flex items-center justify-center text-[10px] font-medium">
                          {i + 1}
                        </div>
                        <button onClick={() => removePortfolioVideo(v)} className="absolute top-1 right-1 w-5 h-5 bg-black/60 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600" aria-label="Supprimer la vidéo">
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                    <button onClick={() => portfolioVideoInputRef.current?.click()} disabled={uploadingPortfolioVideo}
                      className="aspect-video rounded-xl border-2 border-dashed border-charcoal-200 flex flex-col items-center justify-center hover:border-rose-400 hover:bg-rose-50 transition-colors cursor-pointer disabled:opacity-50">
                      {uploadingPortfolioVideo ? <ChampagneSpinner className="w-5 h-5 text-rose-400" /> : <><Video className="w-5 h-5 text-charcoal-300 mb-1" /><span className="text-[10px] text-charcoal-400">Importer</span></>}
                    </button>
                  </div>
                  <input ref={portfolioVideoInputRef} type="file" accept="video/*" multiple className="hidden"
                    onChange={e => { addPortfolioVideos(e.target.files); e.target.value = ''; }} />
                </>
              )}
            </div>

            {/* Vidéos */}
            <div className="bg-white rounded-2xl shadow-sm p-6">
              <button onClick={() => toggleSection('videos')} className="w-full flex items-center justify-between mb-1">
                <div className="flex items-center gap-2">
                  <h2 className="text-xs font-semibold text-charcoal-500 uppercase tracking-wider">Vidéos de présentation</h2>
                  {!planActive && <span className="px-2 py-0.5 bg-rose-100 text-rose-600 text-[10px] font-medium rounded-full">Formules</span>}
                </div>
                {sections.videos ? <ChevronUp className="w-4 h-4 text-charcoal-400" /> : <ChevronDown className="w-4 h-4 text-charcoal-400" />}
              </button>
              {sections.videos && !planActive && (
                <div className="rounded-xl border border-charcoal-200 bg-stone-50/80 p-5 mt-3">
                  <div className="flex items-start gap-3.5">
                    <div className="w-9 h-9 rounded-full bg-rose-100 flex items-center justify-center flex-shrink-0">
                      <Lock className="w-4 h-4 text-rose-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-charcoal-900">Fonctionnalité réservée aux formules</p>
                      <p className="text-[13px] text-charcoal-600 leading-relaxed mt-1.5">
                        <strong className="text-charcoal-800">Une photo raconte, une vidéo émeut.</strong>{' '}
                        Les couples ne choisissent pas seulement un prestataire : ils choisissent une personne à qui
                        confier le plus beau jour de leur vie. Trente secondes de vidéo, votre visage, votre voix,
                        votre façon de travailler, créent cette confiance que vingt photos ne suffisent pas à installer.
                      </p>
                      <p className="text-[13px] text-charcoal-600 leading-relaxed mt-2">
                        Les prestataires qui se présentent en vidéo se démarquent dans les résultats : les couples
                        s'arrêtent, regardent, se projettent, et contactent plus facilement, souvent déjà convaincus.
                      </p>
                      <Link href="/espace-prestataire/abonnement"
                        className="mt-3.5 inline-flex items-center gap-2 px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white text-sm font-medium rounded-xl transition-colors">
                        Découvrir les formules
                      </Link>
                      <p className="text-[11px] text-charcoal-400 mt-2">Disponible dès la formule Le Oui Essentiel.</p>
                      {form.videos.length > 0 && (
                        <p className="text-xs text-amber-700 mt-3 pt-3 border-t border-charcoal-100">
                          {form.videos.length} vidéo{form.videos.length > 1 ? 's' : ''} en ligne, masquée{form.videos.length > 1 ? 's' : ''} publiquement tant qu'aucune formule n'est active.
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}
              {sections.videos && planActive && (
                <>
                  <p className="text-xs text-charcoal-400 mb-4">Une vidéo de présentation (max {MAX_VIDEO_SIZE_MB}MB) et sa couverture, affichés en haut de votre fiche.</p>
                  <input type="file" accept="video/*" ref={videoInputRef} className="hidden"
                    onChange={e => { const f = e.target.files?.[0]; if (f) addVideo(f); e.target.value = ''; }} />
                  <input type="file" accept="image/*" ref={coverInputRef} className="hidden"
                    onChange={e => { uploadCover(e.target.files?.[0]); e.target.value = ''; }} />

                  {form.videos.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                      <div className="relative group rounded-xl overflow-hidden bg-stone-100">
                        <video src={form.videos[0]} poster={form.videoPoster || undefined} className="w-full aspect-video object-cover" controls preload="metadata" />
                        <button onClick={() => removeVideo(form.videos[0])} className="absolute top-2 right-2 w-7 h-7 bg-black/60 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600" aria-label="Supprimer la vidéo">
                          <X className="w-4 h-4" />
                        </button>
                        <span className="absolute bottom-2 left-2 px-2 py-1 bg-black/60 text-white text-[10px] rounded-md">Vidéo de présentation</span>
                      </div>
                      <div className="relative group rounded-xl overflow-hidden bg-stone-100 border-2 border-dashed border-charcoal-200">
                        {form.videoPoster ? (
                          <img src={form.videoPoster} alt="Couverture de la vidéo" className="w-full aspect-video object-cover" />
                        ) : (
                          <div className="w-full aspect-video flex flex-col items-center justify-center text-charcoal-400">
                            <ImageIcon className="w-6 h-6 mb-1" />
                            <span className="text-[11px]">Aucune couverture</span>
                          </div>
                        )}
                        <button onClick={() => coverInputRef.current?.click()} disabled={uploadingCover}
                          className="absolute inset-x-3 bottom-3 py-2 bg-black/60 hover:bg-rose-600 text-white text-xs font-medium rounded-lg transition-colors flex items-center justify-center gap-1.5">
                          {uploadingCover ? <ChampagneSpinner className="w-3.5 h-3.5" /> : <Camera className="w-3.5 h-3.5" />}
                          {form.videoPoster ? 'Changer la couverture' : 'Ajouter une couverture'}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                      <button onClick={() => videoInputRef.current?.click()} disabled={uploadingVideo}
                        className="aspect-video rounded-xl border-2 border-dashed border-charcoal-200 flex flex-col items-center justify-center hover:border-rose-400 hover:bg-rose-50 transition-colors disabled:opacity-50">
                        {uploadingVideo ? <ChampagneSpinner className="w-6 h-6 text-rose-400" /> : <><Video className="w-6 h-6 text-charcoal-300 mb-1.5" /><span className="text-xs text-charcoal-400">Importer la vidéo de présentation</span></>}
                      </button>
                      <div className="aspect-video rounded-xl border-2 border-dashed border-charcoal-100 flex flex-col items-center justify-center text-charcoal-300">
                        <ImageIcon className="w-6 h-6 mb-1.5" />
                        <span className="text-xs">La couverture se règle après l'import</span>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Tags */}
            <div className="bg-white rounded-2xl shadow-sm p-6">
              <button onClick={() => toggleSection('tags')} className="w-full flex items-center justify-between mb-1">
                <h2 className="text-xs font-semibold text-charcoal-500 uppercase tracking-wider">Spécialités & Services</h2>
                {sections.tags ? <ChevronUp className="w-4 h-4 text-charcoal-400" /> : <ChevronDown className="w-4 h-4 text-charcoal-400" />}
              </button>
              {sections.tags && (
                <>
                  <p className="text-xs text-charcoal-400 mb-4">Mots-clés affichés sur votre fiche.</p>
                  <div className="flex flex-wrap gap-2 mb-3">
                    {form.tags.map(t => (
                      <span key={t} className="flex items-center gap-1 px-3 py-1 bg-rose-50 border border-rose-200 text-rose-700 rounded-full text-xs font-medium">
                        {t}<button onClick={() => removeTag(t)} className="hover:text-rose-900"><X className="w-3 h-3" /></button>
                      </span>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input type="text" value={newTag} onChange={e => setNewTag(e.target.value)} onKeyDown={e => e.key === 'Enter' && addTag()}
                      className="flex-1 px-3 py-2 border border-charcoal-200 rounded-xl text-sm bg-stone-50 focus:outline-none focus:border-rose-400 transition-all"
                      placeholder="Ex: Album photo, Séance engagement…" />
                    <button onClick={addTag} className="px-4 py-2 bg-rose-600 text-white rounded-xl text-sm hover:bg-rose-700 transition-colors"><Plus className="w-4 h-4" /></button>
                  </div>
                </>
              )}
            </div>

            {/* Liens */}
            <div className="bg-white rounded-2xl shadow-sm p-6">
              <button onClick={() => toggleSection('links')} className="w-full flex items-center justify-between mb-1">
                <h2 className="text-xs font-semibold text-charcoal-500 uppercase tracking-wider">Liens externes</h2>
                {sections.links ? <ChevronUp className="w-4 h-4 text-charcoal-400" /> : <ChevronDown className="w-4 h-4 text-charcoal-400" />}
              </button>
              {sections.links && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-3">
                  <div>
                    <label className="block text-sm font-medium text-charcoal-700 mb-1.5">Site web</label>
                    <div className="relative">
                      <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-charcoal-400" />
                      <input type="url" value={form.website} onChange={e => setForm(p => ({ ...p, website: e.target.value }))}
                        className="w-full pl-9 pr-4 py-2.5 border border-charcoal-200 rounded-xl text-sm bg-stone-50 focus:outline-none focus:border-rose-400 transition-all"
                        placeholder="https://monsite.com" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-charcoal-700 mb-1.5">Instagram</label>
                    <div className="relative">
                      <Instagram className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-charcoal-400" />
                      <input type="text" value={form.instagram} onChange={e => setForm(p => ({ ...p, instagram: e.target.value }))}
                        className="w-full pl-9 pr-4 py-2.5 border border-charcoal-200 rounded-xl text-sm bg-stone-50 focus:outline-none focus:border-rose-400 transition-all"
                        placeholder="@moncompte" />
                    </div>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium text-charcoal-700 mb-1.5">LinkedIn</label>
                    <div className="relative">
                      <Linkedin className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-charcoal-400" />
                      <input type="url" value={form.linkedin} onChange={e => setForm(p => ({ ...p, linkedin: e.target.value }))}
                        className="w-full pl-9 pr-4 py-2.5 border border-charcoal-200 rounded-xl text-sm bg-stone-50 focus:outline-none focus:border-rose-400 transition-all"
                        placeholder="https://linkedin.com/in/moncompte" />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* FAQ */}
            <div className="bg-white rounded-2xl shadow-sm p-6">
              <button onClick={() => toggleSection('faqs')} className="w-full flex items-center justify-between mb-1">
                <div className="flex items-center gap-2">
                  <h2 className="text-xs font-semibold text-charcoal-500 uppercase tracking-wider">FAQ</h2>
                  {form.faqs.length > 0 && <span className="px-2 py-0.5 bg-rose-100 text-rose-600 text-[10px] font-medium rounded-full">{form.faqs.length}</span>}
                </div>
                {sections.faqs ? <ChevronUp className="w-4 h-4 text-charcoal-400" /> : <ChevronDown className="w-4 h-4 text-charcoal-400" />}
              </button>
              {sections.faqs && (
                <>
                  <p className="text-xs text-charcoal-400 mb-4 mt-1">Questions fréquemment posées par vos futurs clients.</p>
                  <div className="space-y-3 mb-4">
                    {form.faqs.map((faq, i) => (
                      <div key={i} className="bg-stone-50 rounded-xl p-3 border border-charcoal-100">
                        {editFaqIndex === i ? (
                          <div className="space-y-2.5">
                            <input type="text" value={editFaq.q} onChange={e => setEditFaq(p => ({ ...p, q: e.target.value }))}
                              className="w-full px-3 py-2 border border-charcoal-200 rounded-xl text-sm bg-white focus:outline-none focus:border-rose-400 transition-all"
                              placeholder="Question" autoFocus />
                            <textarea rows={2} value={editFaq.a} onChange={e => setEditFaq(p => ({ ...p, a: e.target.value }))}
                              className="w-full px-3 py-2 border border-charcoal-200 rounded-xl text-sm bg-white focus:outline-none focus:border-rose-400 transition-all resize-none"
                              placeholder="Réponse…" />
                            <div className="flex gap-2">
                              <button onClick={saveEditFaq} disabled={!editFaq.q.trim() || !editFaq.a.trim()}
                                className="flex items-center gap-1.5 px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 disabled:opacity-40 text-white text-xs font-medium rounded-lg transition-colors">
                                <CheckCircle className="w-3.5 h-3.5" /> Enregistrer
                              </button>
                              <button onClick={() => setEditFaqIndex(null)}
                                className="px-3.5 py-1.5 border border-charcoal-200 text-charcoal-600 hover:bg-stone-100 text-xs font-medium rounded-lg transition-colors">
                                Annuler
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex-1">
                              <p className="text-sm font-medium text-charcoal-800 mb-1">{faq.q}</p>
                              <p className="text-xs text-charcoal-500">{faq.a}</p>
                            </div>
                            <div className="flex items-center gap-1 flex-shrink-0">
                              <button onClick={() => startEditFaq(i)} title="Modifier"
                                className="p-1 text-charcoal-300 hover:text-rose-600 transition-colors">
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button onClick={() => moveFaq(i, -1)} disabled={i === 0} title="Monter"
                                className="p-1 text-charcoal-300 hover:text-charcoal-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors">
                                <ArrowUp className="w-4 h-4" />
                              </button>
                              <button onClick={() => moveFaq(i, 1)} disabled={i === form.faqs.length - 1} title="Descendre"
                                className="p-1 text-charcoal-300 hover:text-charcoal-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors">
                                <ArrowDown className="w-4 h-4" />
                              </button>
                              <button onClick={() => removeFaq(i)} title="Supprimer" className="text-charcoal-300 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                  <div className="border border-charcoal-200 rounded-xl p-4 space-y-3 bg-stone-50">
                    <p className="text-xs font-medium text-charcoal-600">Ajouter une question</p>
                    <input type="text" value={newFaq.q} onChange={e => setNewFaq(p => ({ ...p, q: e.target.value }))}
                      className="w-full px-3 py-2 border border-charcoal-200 rounded-xl text-sm bg-white focus:outline-none focus:border-rose-400 transition-all"
                      placeholder="Question (ex: Livrez-vous en RAW ?)" />
                    <textarea rows={2} value={newFaq.a} onChange={e => setNewFaq(p => ({ ...p, a: e.target.value }))}
                      className="w-full px-3 py-2 border border-charcoal-200 rounded-xl text-sm bg-white focus:outline-none focus:border-rose-400 transition-all resize-none"
                      placeholder="Réponse…" />
                    <button onClick={addFaq} disabled={!newFaq.q.trim() || !newFaq.a.trim()}
                      className="flex items-center gap-1.5 px-4 py-2 bg-rose-600 hover:bg-rose-700 disabled:opacity-40 text-white text-sm rounded-xl transition-colors">
                      <Plus className="w-3.5 h-3.5" /> Ajouter
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* Packages / Formules */}
            <div className="bg-white rounded-2xl shadow-sm p-6">
              <button onClick={() => toggleSection('packages')} className="w-full flex items-center justify-between mb-1">
                <div className="flex items-center gap-2">
                  <h2 className="text-xs font-semibold text-charcoal-500 uppercase tracking-wider">Formules & Tarifs</h2>
                  {form.packages.length > 0 && <span className="px-2 py-0.5 bg-rose-100 text-rose-600 text-[10px] font-medium rounded-full">{form.packages.length}</span>}
                </div>
                {sections.packages ? <ChevronUp className="w-4 h-4 text-charcoal-400" /> : <ChevronDown className="w-4 h-4 text-charcoal-400" />}
              </button>
              {sections.packages && (
                <>
                  <p className="text-xs text-charcoal-400 mb-4 mt-1">Vos offres tarifaires affichées dans l'onglet Informations.</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                    {form.packages.map((pkg, i) => (
                      <div key={i} className={`rounded-xl p-4 border-2 ${pkg.popular ? 'border-rose-300 bg-rose-50' : 'border-charcoal-200 bg-stone-50'}`}>
                        <div className="flex items-start justify-between">
                          <div>
                            {pkg.popular && <span className="text-[10px] font-semibold bg-rose-600 text-white px-2 py-0.5 rounded-full mb-1 inline-block">Populaire</span>}
                            <p className="font-semibold text-charcoal-900 text-sm">{pkg.name}</p>
                            <p className="text-rose-600 font-medium text-sm">{pkg.price}</p>
                          </div>
                          <button onClick={() => removePackage(i)} className="text-charcoal-300 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>
                        </div>
                        <ul className="mt-2 space-y-0.5">
                          {pkg.items.map((it, j) => <li key={j} className="text-xs text-charcoal-600">• {it}</li>)}
                        </ul>
                      </div>
                    ))}
                  </div>
                  <div className="border border-charcoal-200 rounded-xl p-4 space-y-3 bg-stone-50">
                    <p className="text-xs font-medium text-charcoal-600">Ajouter une formule</p>
                    <div className="grid grid-cols-2 gap-3">
                      <input type="text" value={newPkg.name} onChange={e => setNewPkg(p => ({ ...p, name: e.target.value }))}
                        className="px-3 py-2 border border-charcoal-200 rounded-xl text-sm bg-white focus:outline-none focus:border-rose-400 transition-all"
                        placeholder="Nom (ex: Formule Premium)" />
                      <input type="text" value={newPkg.price} onChange={e => setNewPkg(p => ({ ...p, price: e.target.value }))}
                        className="px-3 py-2 border border-charcoal-200 rounded-xl text-sm bg-white focus:outline-none focus:border-rose-400 transition-all"
                        placeholder="Prix (ex: 2 500 €)" />
                    </div>
                    <div className="flex gap-2">
                      <input type="text" value={newPkgItem} onChange={e => setNewPkgItem(e.target.value)} onKeyDown={e => e.key === 'Enter' && addPkgItem()}
                        className="flex-1 px-3 py-2 border border-charcoal-200 rounded-xl text-sm bg-white focus:outline-none focus:border-rose-400 transition-all"
                        placeholder="Inclus dans la formule…" />
                      <button onClick={addPkgItem} className="px-3 py-2 bg-rose-700 text-white rounded-xl text-sm hover:bg-rose-600 transition-colors"><Plus className="w-4 h-4" /></button>
                    </div>
                    {newPkg.items.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {newPkg.items.map((it, i) => (
                          <span key={i} className="flex items-center gap-1 px-2 py-0.5 bg-white border border-charcoal-200 text-charcoal-600 text-xs rounded-full">
                            {it}<button onClick={() => setNewPkg(p => ({ ...p, items: p.items.filter((_, idx) => idx !== i) }))} className="hover:text-red-500"><X className="w-2.5 h-2.5" /></button>
                          </span>
                        ))}
                      </div>
                    )}
                    <div className="flex items-center justify-between">
                      <label className="flex items-center gap-2 text-xs text-charcoal-600 cursor-pointer">
                        <input type="checkbox" checked={newPkg.popular} onChange={e => setNewPkg(p => ({ ...p, popular: e.target.checked }))}
                          className="rounded border-charcoal-300" />
                        Marquer comme populaire
                      </label>
                      <button onClick={addPackage} disabled={!newPkg.name.trim()}
                        className="flex items-center gap-1.5 px-4 py-2 bg-rose-600 hover:bg-rose-700 disabled:opacity-40 text-white text-sm rounded-xl transition-colors">
                        <Plus className="w-3.5 h-3.5" /> Ajouter formule
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Équipe */}
            <div className="bg-white rounded-2xl shadow-sm p-6">
              <button onClick={() => toggleSection('team')} className="w-full flex items-center justify-between mb-1">
                <div className="flex items-center gap-2">
                  <h2 className="text-xs font-semibold text-charcoal-500 uppercase tracking-wider">Équipe</h2>
                  {form.team.length > 0 && <span className="px-2 py-0.5 bg-rose-100 text-rose-600 text-[10px] font-medium rounded-full">{form.team.length}</span>}
                </div>
                {sections.team ? <ChevronUp className="w-4 h-4 text-charcoal-400" /> : <ChevronDown className="w-4 h-4 text-charcoal-400" />}
              </button>
              {sections.team && (
                <>
                  <p className="text-xs text-charcoal-400 mb-4 mt-1">Présentez les membres de votre équipe.</p>
                  <div className="space-y-3 mb-4">
                    {form.team.map((member, i) => (
                      <div key={i} className="flex items-center gap-3 bg-stone-50 rounded-xl p-3 border border-charcoal-100">
                        {member.photo ? (
                          <img src={member.photo} alt={member.name} className="w-12 h-12 rounded-xl object-cover flex-shrink-0" />
                        ) : (
                          <div className="w-12 h-12 rounded-xl bg-charcoal-100 flex items-center justify-center flex-shrink-0">
                            <span className="font-serif text-lg text-charcoal-400">{member.name.charAt(0)}</span>
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-charcoal-900 text-sm">{member.name}</p>
                          <p className="text-rose-600 text-xs">{member.role}</p>
                        </div>
                        <button onClick={() => removeTeamMember(i)} className="text-charcoal-300 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    ))}
                  </div>
                  <div className="border border-charcoal-200 rounded-xl p-4 space-y-3 bg-stone-50">
                    <p className="text-xs font-medium text-charcoal-600">Ajouter un membre</p>
                    <div className="grid grid-cols-2 gap-3">
                      <input type="text" value={newMember.name} onChange={e => setNewMember(p => ({ ...p, name: e.target.value }))}
                        className="px-3 py-2 border border-charcoal-200 rounded-xl text-sm bg-white focus:outline-none focus:border-rose-400 transition-all"
                        placeholder="Prénom Nom" />
                      <input type="text" value={newMember.role} onChange={e => setNewMember(p => ({ ...p, role: e.target.value }))}
                        className="px-3 py-2 border border-charcoal-200 rounded-xl text-sm bg-white focus:outline-none focus:border-rose-400 transition-all"
                        placeholder="Rôle (ex: Photographe)" />
                    </div>
                    <textarea rows={2} value={newMember.bio} onChange={e => setNewMember(p => ({ ...p, bio: e.target.value }))}
                      className="w-full px-3 py-2 border border-charcoal-200 rounded-xl text-sm bg-white focus:outline-none focus:border-rose-400 transition-all resize-none"
                      placeholder="Courte biographie…" />
                    <div className="flex items-center gap-3">
                      {newMember.photo && <img src={newMember.photo} alt="" className="w-10 h-10 rounded-lg object-cover" />}
                      <label className="flex items-center gap-2 px-3 py-2 border border-charcoal-200 rounded-xl text-sm text-charcoal-600 bg-white cursor-pointer hover:border-rose-300 transition-colors">
                        {uploadingMemberPhoto ? <ChampagneSpinner className="w-4 h-4 text-rose-400" /> : <Upload className="w-4 h-4" />}
                        Photo
                        <input type="file" accept="image/*" className="hidden" onChange={e => e.target.files?.[0] && handleMemberPhotoUpload(e.target.files[0])} />
                      </label>
                      <button onClick={addTeamMember} disabled={!newMember.name.trim()}
                        className="ml-auto flex items-center gap-1.5 px-4 py-2 bg-rose-600 hover:bg-rose-700 disabled:opacity-40 text-white text-sm rounded-xl transition-colors">
                        <Plus className="w-3.5 h-3.5" /> Ajouter
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Reportages */}
            <div className="bg-white rounded-2xl shadow-sm p-6">
              <button onClick={() => toggleSection('reportages')} className="w-full flex items-center justify-between mb-1">
                <div className="flex items-center gap-2">
                  <h2 className="text-xs font-semibold text-charcoal-500 uppercase tracking-wider">Reportages</h2>
                  {form.reportages.length > 0 && <span className="px-2 py-0.5 bg-rose-100 text-rose-600 text-[10px] font-medium rounded-full">{form.reportages.length}</span>}
                </div>
                {sections.reportages ? <ChevronUp className="w-4 h-4 text-charcoal-400" /> : <ChevronDown className="w-4 h-4 text-charcoal-400" />}
              </button>
              {sections.reportages && (
                <>
                  <p className="text-xs text-charcoal-400 mb-4 mt-1">Vos plus beaux mariages racontés en images. Chaque reportage ouvre une page dédiée sur votre fiche publique.</p>
                  <div className="grid grid-cols-2 gap-3 mb-4">
                    {form.reportages.map((r, i) => (
                      <div key={i} className="relative group rounded-xl overflow-hidden h-28 bg-stone-100">
                        {reportageCover(r) ? (
                          <img src={reportageCover(r)} alt={r.title} className="w-full h-full object-cover" />
                        ) : null}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                        <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 bg-black/60 text-white text-[10px] rounded-md flex items-center gap-1">
                          <ImageIcon className="w-3 h-3" /> {r.images.length || (r.imageUrl ? 1 : 0)}
                        </span>
                        <div className="absolute bottom-0 p-2">
                          <p className="text-white text-xs font-medium">{r.title}</p>
                          {r.date && <p className="text-white/70 text-[10px]">{formatReportageDate(r.date)}</p>}
                        </div>
                        <button onClick={() => removeReportage(i)}
                          className="absolute top-1.5 right-1.5 w-5 h-5 bg-black/60 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                  <div className="border border-charcoal-200 rounded-xl p-4 space-y-3 bg-stone-50">
                    <p className="text-xs font-medium text-charcoal-600">Ajouter un reportage</p>
                    <div className="grid grid-cols-2 gap-3">
                      <input type="text" value={newReport.title} onChange={e => setNewReport(p => ({ ...p, title: e.target.value }))}
                        className="px-3 py-2 border border-charcoal-200 rounded-xl text-sm bg-white focus:outline-none focus:border-rose-400 transition-all"
                        placeholder="Titre du reportage" />
                      <input type="text" value={newReport.coupleNames} onChange={e => setNewReport(p => ({ ...p, coupleNames: e.target.value }))}
                        className="px-3 py-2 border border-charcoal-200 rounded-xl text-sm bg-white focus:outline-none focus:border-rose-400 transition-all"
                        placeholder="Mariés (ex: Patricia & Ousman)" />
                      <input type="text" value={newReport.location} onChange={e => setNewReport(p => ({ ...p, location: e.target.value }))}
                        className="px-3 py-2 border border-charcoal-200 rounded-xl text-sm bg-white focus:outline-none focus:border-rose-400 transition-all"
                        placeholder="Lieu (ex: Ris-Orangis, Essonne)" />
                      <input type="date" value={newReport.date} onChange={e => setNewReport(p => ({ ...p, date: e.target.value }))}
                        className="px-3 py-2 border border-charcoal-200 rounded-xl text-sm bg-white focus:outline-none focus:border-rose-400 transition-all"
                        title="Date du reportage" />
                    </div>
                    {newReport.images.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {newReport.images.map((url, i) => (
                          <div key={url + i} className="relative group w-16 h-16 rounded-lg overflow-hidden bg-stone-200">
                            <img src={url} alt="" className="w-full h-full object-cover" />
                            {i === 0 && <span className="absolute bottom-0.5 left-0.5 px-1 py-0.5 bg-black/60 text-white text-[8px] rounded">Couverture</span>}
                            <button onClick={() => removeReportImage(url)}
                              className="absolute top-0.5 right-0.5 w-4 h-4 bg-black/60 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                              <X className="w-2.5 h-2.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                    <label className="flex items-center justify-center gap-1.5 px-3 py-2.5 border-2 border-dashed border-charcoal-200 rounded-xl text-sm text-charcoal-500 bg-white cursor-pointer hover:border-rose-300 transition-colors">
                      {uploadingReportImg ? <ChampagneSpinner className="w-3.5 h-3.5 text-rose-400" /> : <Upload className="w-3.5 h-3.5" />}
                      Importer des images (sélection multiple)
                      <input type="file" accept="image/*" multiple className="hidden" onChange={e => { handleReportImgUpload(e.target.files); e.target.value = ''; }} />
                    </label>
                    {form.images.length > 0 && (
                      <div>
                        <p className="text-[11px] text-charcoal-400 mb-1.5">… ou choisir parmi vos photos de réalisations :</p>
                        <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5 max-h-40 overflow-y-auto">
                          {form.images.map((url) => {
                            const selected = newReport.images.includes(url);
                            return (
                              <button key={url} type="button" onClick={() => toggleReportImage(url)}
                                className={`relative aspect-square rounded-lg overflow-hidden border-2 transition-all ${selected ? 'border-rose-500' : 'border-transparent opacity-80 hover:opacity-100'}`}>
                                <img src={url} alt="" className="w-full h-full object-cover" />
                                {selected && (
                                  <span className="absolute top-0.5 right-0.5 w-4 h-4 bg-rose-600 text-white rounded-full flex items-center justify-center">
                                    <CheckCircle className="w-3 h-3" />
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                    <div className="flex justify-end">
                      <button onClick={addReportage} disabled={!newReport.title.trim() || !newReport.images.length}
                        className="flex items-center gap-1.5 px-4 py-2 bg-rose-600 hover:bg-rose-700 disabled:opacity-40 text-white text-sm rounded-xl transition-colors">
                        <Plus className="w-3.5 h-3.5" /> Ajouter ({newReport.images.length} image{newReport.images.length > 1 ? 's' : ''})
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>

          </div>

          {/* ── Right: Sticky preview + checklist ── */}
          <div className="space-y-4 lg:sticky lg:top-6 h-fit">

            {/* Live preview */}
            <div className="bg-white rounded-2xl shadow-sm p-4">
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs font-semibold text-charcoal-500 uppercase tracking-wider">Aperçu annuaire</p>
                {announcementId && (
                  <Link href={`/vendors/${announcementId}`} target="_blank"
                    className="flex items-center gap-1 text-xs text-rose-600 hover:text-rose-700 transition-colors">
                    Ouvrir <ExternalLink className="w-3 h-3" />
                  </Link>
                )}
              </div>
              <AnnuairePreview form={form} rating={reviewStats.rating} reviewCount={reviewStats.reviewCount} />
            </div>

            {/* Completion checklist */}
            <div className="bg-white rounded-2xl shadow-sm p-4">
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs font-semibold text-charcoal-500 uppercase tracking-wider">Complétude</p>
                <span className="text-sm font-semibold text-charcoal-900">{completionPct}%</span>
              </div>
              <div className="h-1.5 bg-stone-100 rounded-full overflow-hidden mb-4">
                <div className="h-full bg-rose-600 rounded-full transition-all duration-500" style={{ width: `${completionPct}%` }} />
              </div>
              <div className="space-y-2">
                {completionItems.map(item => (
                  <div key={item.label} className="flex items-center gap-2.5">
                    <div className={`w-4 h-4 rounded-full flex-shrink-0 flex items-center justify-center transition-colors ${item.done ? 'bg-green-500' : 'bg-stone-200'}`}>
                      {item.done && <CheckCircle className="w-3 h-3 text-white" />}
                    </div>
                    <span className={`text-xs ${item.done ? 'text-charcoal-700' : 'text-charcoal-400'}`}>{item.label}</span>
                  </div>
                ))}
              </div>
              {completionPct === 100 && (
                <div className="mt-4 p-3 bg-green-50 rounded-xl">
                  <p className="text-xs text-green-700 font-medium text-center">🎉 Fiche complète ! Vous êtes bien référencé.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </PrestataireDashboardLayout>
  );
}
