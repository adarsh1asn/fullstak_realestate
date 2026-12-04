'use client';

import { ArrowLeft } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { hasPreviousInAppRoute } from '../utils/navHistory';

export default function BackBar({
  backHref = '/',
  backLabel = 'Back',
  variant = 'default',
}) {
  const router = useRouter();

  function handleBack() {
    if (typeof window !== 'undefined' && window.history.length > 1 && hasPreviousInAppRoute()) {
      router.back();
    } else {
      router.push(backHref);
    }
  }

  const barClass = variant === 'compact'
    ? 'back-bar back-bar-compact'
    : variant === 'form'
      ? 'back-bar back-bar-form'
      : 'back-bar';

  return (
    <div className={barClass}>
      <button type="button" className="alt back-btn icon-btn" onClick={handleBack}>
        <ArrowLeft size={15} />
        <span>{backLabel}</span>
      </button>
    </div>
  );
}
