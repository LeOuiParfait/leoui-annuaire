import { NextResponse, type NextRequest } from 'next/server';
import { LISTING_BASE, resolveCategoryName, slugify } from '@/lib/vendor-slugs';

/** Anciens liens /vendors?cat=Photographes : redirection 308 vers la page catégorie dédiée. */
export function middleware(req: NextRequest) {
  const cat = req.nextUrl.searchParams.get('cat');
  const name = cat ? resolveCategoryName(cat) : null;
  if (!name) return NextResponse.next();
  const url = req.nextUrl.clone();
  url.pathname = `${LISTING_BASE}/${slugify(name)}`;
  url.searchParams.delete('cat');
  return NextResponse.redirect(url, 308);
}

export const config = { matcher: ['/prestataires-mariage'] };
