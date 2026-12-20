'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';

interface Props {
  page: number;
  onChange: (page: number) => void;
  /** Nombre total de pages si connu (affiche les numéros + « … ») */
  total?: number;
  /** Si le total est inconnu : indique simplement qu'une page suivante existe */
  hasNext?: boolean;
  perPage?: number;
  onPerPageChange?: (n: number) => void;
  perPageOptions?: number[];
  className?: string;
}

const windowPages = (page: number, total: number): (number | '…')[] => {
  const out: (number | '…')[] = [];
  const near = new Set([1, 2, total - 1, total, page - 1, page, page + 1]);
  let gap = false;
  for (let i = 1; i <= total; i++) {
    if (near.has(i)) { out.push(i); gap = false; }
    else if (!gap && out.length) { out.push('…'); gap = true; }
  }
  return out;
};

/** Pagination « capsule » : pastille blanche, page active en rond rose, option « n / page ». */
export default function Pagination({ page, onChange, total, hasNext, perPage, onPerPageChange, perPageOptions = [10, 20, 50], className = '' }: Props) {
  const last = total ?? (hasNext ? page + 1 : page);
  const go = (p: number) => onChange(Math.min(Math.max(1, p), last));
  if (last <= 1 && !onPerPageChange) return null;
  const num = (n: number) => (
    <button
      key={n}
      onClick={() => go(n)}
      aria-current={n === page ? 'page' : undefined}
      className={`w-9 h-9 rounded-full text-sm transition-colors ${
        n === page ? 'bg-rose-600 text-white font-semibold' : 'text-charcoal-600 hover:bg-stone-100'
      }`}
    >
      {n}
    </button>
  );
  const arrow = (dir: -1 | 1, disabled: boolean) => (
    <button
      onClick={() => go(page + dir)}
      disabled={disabled}
      aria-label={dir === -1 ? 'Page précédente' : 'Page suivante'}
      className="w-9 h-9 rounded-full flex items-center justify-center text-charcoal-600 hover:bg-stone-100 disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
    >
      {dir === -1 ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
    </button>
  );

  return (
    <div className={`flex items-center justify-center ${className}`}>
      <div className="inline-flex items-center gap-1 bg-white border border-stone-100 shadow-[0_4px_20px_rgba(28,24,21,0.07)] rounded-full pl-2 pr-1.5 py-1.5">
        {arrow(-1, page <= 1)}
        {total
          ? windowPages(page, total).map((p, i) => (p === '…' ? <span key={`e${i}`} className="px-1 text-charcoal-300 select-none">…</span> : num(p)))
          : <span className="w-9 h-9 rounded-full bg-rose-600 text-white text-sm font-semibold flex items-center justify-center">{page}</span>}
        {arrow(1, total ? page >= total : !hasNext)}
        {onPerPageChange && perPage !== undefined && (
          <select
            value={perPage}
            onChange={(e) => onPerPageChange(Number(e.target.value))}
            className="ml-2 h-9 pl-3.5 pr-8 rounded-full border border-stone-200 text-sm text-charcoal-700 bg-white appearance-none cursor-pointer focus:outline-none focus:border-rose-400 bg-no-repeat bg-[length:14px] bg-[right_12px_center]"
            style={{ backgroundImage: "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='%23a8a29e' stroke-width='2'><path d='m6 9 6 6 6-6'/></svg>\")" }}
            aria-label="Résultats par page"
          >
            {perPageOptions.map((o) => <option key={o} value={o}>{o} / page</option>)}
          </select>
        )}
      </div>
    </div>
  );
}
