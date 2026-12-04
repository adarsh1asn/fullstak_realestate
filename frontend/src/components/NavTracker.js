'use client';

import { useEffect } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { markPopNavigation, recordRoute } from '../utils/navHistory';

export default function NavTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const search = searchParams?.toString() || '';

  useEffect(() => {
    const onPopState = () => markPopNavigation();
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const fullPath = search ? `${pathname || '/'}?${search}` : (pathname || '/');
    recordRoute(fullPath);
  }, [pathname, search]);

  return null;
}
