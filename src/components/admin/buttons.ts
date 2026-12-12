const base = 'inline-flex items-center justify-center gap-2 h-10 px-5 text-[13px] font-medium rounded-sm border transition-colors whitespace-nowrap disabled:opacity-40 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-300 focus-visible:ring-offset-1';

/** Action principale : fond rose. */
export const btnPrimary = `${base} bg-rose-600 border-rose-600 text-white hover:bg-rose-700 hover:border-rose-700`;
/** Action secondaire : fond blanc, contour visible. */
export const btnOutline = `${base} bg-white border-stone-300 text-charcoal-800 hover:border-rose-400 hover:text-rose-700 hover:bg-rose-50/40`;
/** Action de confirmation positive (ex. remettre en ligne, marquer résolu). */
export const btnSuccess = `${base} bg-white border-emerald-600 text-emerald-700 hover:bg-emerald-50`;
/** Action sensible (désactiver, supprimer) : contour rouge. */
export const btnDanger = `${base} bg-white border-rose-300 text-rose-700 hover:bg-rose-50 hover:border-rose-500`;
/** Variante compacte pour les lignes de tableau et de liste. */
export const small = 'h-8 px-3.5 text-xs';
