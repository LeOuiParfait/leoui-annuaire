'use client';

import { useParams } from 'next/navigation';
import VendorProfilePageClient from '@/components/VendorProfilePageClient';

export default function VendorProfilePage() {
  const params = useParams();
  return <VendorProfilePageClient routeParam={params?.id as string} />;
}
