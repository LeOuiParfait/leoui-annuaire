export interface Article {
  id: string;
  title: string;
  excerpt: string;
  content: string;
  contentFormat?: 'html' | 'text';
  imageUrl: string;
  category: string;
  readTime: string;
  date: string;
  published_at: string;
  author: string;
  authorRole: string;
  authorPhoto: string;
  featured: boolean;
  tags: string[];
  gallery: string[];
  quote?: string;
  quoteAuthor?: string;
  vendorsCredit?: { role: string; name: string }[];
  status: 'published' | 'draft';
  created_at: string;
  updated_at: string;
}
