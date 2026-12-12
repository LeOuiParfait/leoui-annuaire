'use client';

import React, { useRef, useState } from 'react';
import { EditorContent, useEditor, type Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import Link from '@tiptap/extension-link';
import Image from '@tiptap/extension-image';
import TextAlign from '@tiptap/extension-text-align';
import Placeholder from '@tiptap/extension-placeholder';
import Youtube from '@tiptap/extension-youtube';
import { toast } from 'sonner';
import { uploadFile } from '@/lib/storage';

type Props = { value: string; onChange: (html: string) => void };
type Prompt = null | { kind: 'link' | 'youtube' | 'image'; value: string };

const Btn = ({ on, active, disabled, title, children }: { on: () => void; active?: boolean; disabled?: boolean; title: string; children: React.ReactNode }) => (
  <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={on} disabled={disabled} title={title} aria-label={title} aria-pressed={active}
    className={`min-w-[2rem] h-8 px-2 text-[13px] transition-colors disabled:opacity-30 ${active ? 'bg-charcoal-900 text-white' : 'text-charcoal-700 hover:bg-stone-100'}`}>
    {children}
  </button>
);
const Sep = () => <span className="w-px h-5 bg-stone-200 mx-1" aria-hidden />;

function Toolbar({ editor, ask, onUpload, uploading }: { editor: Editor; ask: (k: 'link' | 'youtube' | 'image') => void; onUpload: () => void; uploading: boolean }) {
  const c = () => editor.chain().focus();
  const block = editor.isActive('heading', { level: 2 }) ? 'h2' : editor.isActive('heading', { level: 3 }) ? 'h3' : editor.isActive('heading', { level: 4 }) ? 'h4' : 'p';
  return (
    <div className="flex flex-wrap items-center gap-0.5 px-2 py-1.5 border-b border-stone-200 bg-white sticky top-0 z-10">
      <select value={block} aria-label="Style de paragraphe" className="h-8 text-[13px] border-0 bg-transparent focus:ring-0 pr-6"
        onChange={(e) => {
          const v = e.target.value;
          if (v === 'p') c().setParagraph().run(); else c().toggleHeading({ level: Number(v[1]) as 2 | 3 | 4 }).run();
        }}>
        <option value="p">Paragraphe</option>
        <option value="h2">Titre</option>
        <option value="h3">Sous-titre</option>
        <option value="h4">Intertitre</option>
      </select>
      <Sep />
      <Btn title="Gras" active={editor.isActive('bold')} on={() => c().toggleBold().run()}><strong>G</strong></Btn>
      <Btn title="Italique" active={editor.isActive('italic')} on={() => c().toggleItalic().run()}><em>I</em></Btn>
      <Btn title="Souligné" active={editor.isActive('underline')} on={() => c().toggleUnderline().run()}><u>S</u></Btn>
      <Btn title="Barré" active={editor.isActive('strike')} on={() => c().toggleStrike().run()}><s>B</s></Btn>
      <Sep />
      <Btn title="Liste à puces" active={editor.isActive('bulletList')} on={() => c().toggleBulletList().run()}>Puces</Btn>
      <Btn title="Liste numérotée" active={editor.isActive('orderedList')} on={() => c().toggleOrderedList().run()}>1. 2. 3.</Btn>
      <Btn title="Citation" active={editor.isActive('blockquote')} on={() => c().toggleBlockquote().run()}>Citation</Btn>
      <Sep />
      <Btn title="Aligner à gauche" active={editor.isActive({ textAlign: 'left' })} on={() => c().setTextAlign('left').run()}>Gauche</Btn>
      <Btn title="Centrer" active={editor.isActive({ textAlign: 'center' })} on={() => c().setTextAlign('center').run()}>Centre</Btn>
      <Btn title="Aligner à droite" active={editor.isActive({ textAlign: 'right' })} on={() => c().setTextAlign('right').run()}>Droite</Btn>
      <Sep />
      <Btn title="Lien" active={editor.isActive('link')} on={() => ask('link')}>Lien</Btn>
      <Btn title="Importer une photo" disabled={uploading} on={onUpload}>{uploading ? 'Envoi...' : 'Photo'}</Btn>
      <Btn title="Photo par adresse" on={() => ask('image')}>Photo (URL)</Btn>
      <Btn title="Vidéo YouTube" on={() => ask('youtube')}>Vidéo</Btn>
      <Btn title="Séparateur" on={() => c().setHorizontalRule().run()}>Ligne</Btn>
      <Sep />
      <Btn title="Annuler" disabled={!editor.can().undo()} on={() => c().undo().run()}>Annuler</Btn>
      <Btn title="Rétablir" disabled={!editor.can().redo()} on={() => c().redo().run()}>Rétablir</Btn>
    </div>
  );
}

export default function RichTextEditor({ value, onChange }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [prompt, setPrompt] = useState<Prompt>(null);
  const [uploading, setUploading] = useState(false);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3, 4] }, code: false, codeBlock: false }),
      Underline,
      Link.configure({ openOnClick: false, autolink: true, HTMLAttributes: { rel: 'noopener noreferrer', target: '_blank' } }),
      Image,
      Youtube.configure({ nocookie: true, width: 640, height: 360 }),
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Placeholder.configure({ placeholder: 'Racontez votre histoire. Ajoutez des titres, des photos, des citations...' }),
    ],
    content: value,
    editorProps: { attributes: { class: 'article-body min-h-[460px] px-6 py-5 focus:outline-none' } },
    onUpdate: ({ editor: e }) => onChange(e.isEmpty ? '' : e.getHTML()),
  });

  if (!editor) return <div className="min-h-[520px] bg-white border border-stone-200" />;

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploading(true);
    try {
      for (const f of Array.from(files)) {
        const src = await uploadFile(f, 'articles');
        editor.chain().focus().setImage({ src, alt: f.name.replace(/\.[^.]+$/, '') }).run();
      }
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Envoi impossible'); }
    finally { setUploading(false); if (fileRef.current) fileRef.current.value = ''; }
  };

  const ask = (kind: 'link' | 'youtube' | 'image') =>
    setPrompt({ kind, value: kind === 'link' ? (editor.getAttributes('link').href as string) || '' : '' });

  const apply = () => {
    if (!prompt) return;
    const v = prompt.value.trim();
    const chain = editor.chain().focus();
    if (prompt.kind === 'link') {
      if (!v) chain.unsetLink().run();
      else if (/^(https?:\/\/|mailto:|tel:)/i.test(v)) chain.extendMarkRange('link').setLink({ href: v }).run();
      else return void toast.error('Adresse invalide (https://...)');
    } else if (!/^https:\/\//i.test(v)) {
      return void toast.error('Adresse https:// attendue');
    } else if (prompt.kind === 'image') chain.setImage({ src: v }).run();
    else chain.setYoutubeVideo({ src: v }).run();
    setPrompt(null);
  };

  const labels = { link: 'Adresse du lien', youtube: 'Adresse de la vidéo YouTube', image: 'Adresse de la photo' } as const;

  return (
    <div className="bg-white border border-stone-200">
      <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => upload(e.target.files)} />
      <Toolbar editor={editor} ask={ask} onUpload={() => fileRef.current?.click()} uploading={uploading} />
      {prompt && (
        <div className="flex items-end gap-4 px-4 py-3 bg-stone-50 border-b border-stone-200">
          <label className="flex-1">
            <span className="block text-[10px] font-semibold tracking-[0.18em] uppercase text-charcoal-400">{labels[prompt.kind]}</span>
            <input autoFocus value={prompt.value} onChange={(e) => setPrompt({ ...prompt, value: e.target.value })}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); apply(); } if (e.key === 'Escape') setPrompt(null); }}
              placeholder="https://" className="w-full bg-transparent border-0 border-b border-stone-300 focus:border-rose-600 focus:ring-0 outline-none text-sm py-1.5 px-0" />
          </label>
          <button type="button" onClick={apply} className="text-[13px] text-rose-600 hover:text-rose-800 pb-2">{prompt.kind === 'link' && !prompt.value.trim() ? 'Retirer le lien' : 'Appliquer'}</button>
          <button type="button" onClick={() => setPrompt(null)} className="text-[13px] text-charcoal-400 hover:text-charcoal-900 pb-2">Fermer</button>
        </div>
      )}
      <EditorContent editor={editor} />
    </div>
  );
}
