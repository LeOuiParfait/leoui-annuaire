import Link from 'next/link';

// Coque commune des portails Market (connexion / inscription).
// Le panneau photo reste fixe à la hauteur de l'écran : il ne s'étire plus
// (et ne zoome plus) quand le formulaire est long.
export default function MarketAuthShell({
  eyebrow,
  title,
  subtitle,
  children,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex bg-white">
      <aside className="hidden lg:block lg:w-[46%] flex-shrink-0 self-start sticky top-0 h-screen overflow-hidden bg-charcoal-900">
        <img
          src="/mariage%20(4).jpg"
          alt=""
          className="absolute inset-0 w-full h-full object-cover"
          style={{ objectPosition: '52% center' }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-black/25" />

        <div className="relative z-10 h-full flex flex-col justify-between p-12 text-white">
          <Link href="/" className="flex items-center gap-2.5 w-fit group">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo%20leoui.net%20annuaire%20de%20mariages%20organisation%20de%20mariage%20prestataires%20de%20mariages%20blanc.png" alt="LeOui.net" className="h-8 w-auto" />
          </Link>

          <div className="max-w-sm">
            <p className="label-xs text-white/70 mb-4">LeOui Market</p>
            <h2 className="font-serif leading-[1.08] mb-4" style={{ fontSize: 'clamp(2rem, 3vw, 2.75rem)', fontWeight: 400 }}>
              La seconde vie des <em className="italic">beaux mariages</em>
            </h2>
            <p className="text-sm text-white/80 leading-relaxed">
              Achetez et revendez décoration, mobilier et tenues entre particuliers, en toute confiance.
            </p>
          </div>
        </div>
      </aside>

      <main className="flex-1 flex flex-col lg:justify-center px-6 sm:px-10 lg:px-14 py-10">
        <div className="lg:hidden relative -mx-6 sm:-mx-10 -mt-10 mb-8 h-44 overflow-hidden">
          <img src="/mariage%20(4).jpg" alt="" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-black/25" />
          <Link href="/" className="absolute bottom-4 left-5 flex items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo%20leoui.net%20annuaire%20de%20mariages%20organisation%20de%20mariage%20prestataires%20de%20mariages%20blanc.png" alt="LeOui.net" className="h-7 w-auto" />
          </Link>
          <Link href="/occasions-mariage" className="absolute bottom-4 right-5 label-xs text-white/80 hover:text-white">
            Market
          </Link>
        </div>

        <div className="max-w-md w-full mx-auto">
          <p className="label-xs text-rose-600 mb-3">{eyebrow}</p>
          <h1 className="font-serif text-[2rem] leading-tight text-charcoal-900 mb-2">{title}</h1>
          <p className="text-charcoal-500 text-sm mb-8">{subtitle}</p>
          {children}
        </div>
      </main>
    </div>
  );
}
