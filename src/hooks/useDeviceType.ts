import { useEffect, useState } from 'react';
import { isMobileTouchViewport } from '../game/gameSettings';

function detectMobileViewport(): boolean {
  if (typeof window === 'undefined') return false;
  const width = window.innerWidth;
  const hasMatchMedia = typeof window.matchMedia === 'function';
  const coarsePointer = hasMatchMedia
    ? window.matchMedia('(pointer: coarse)').matches
    : false;
  const hasFinePointer = hasMatchMedia
    ? window.matchMedia('(any-pointer: fine)').matches
    : !('ontouchstart' in window);
  return isMobileTouchViewport(width, coarsePointer, hasFinePointer);
}

export function useDeviceType(): { isMobile: boolean } {
  const [isMobile, setIsMobile] = useState<boolean>(() => detectMobileViewport());

  useEffect(() => {
    const handleUpdate = () => {
      setIsMobile(detectMobileViewport());
    };
    handleUpdate();
    window.addEventListener('resize', handleUpdate);
    const coarseMq =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(pointer: coarse)')
        : null;
    const fineMq =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(any-pointer: fine)')
        : null;
    coarseMq?.addEventListener?.('change', handleUpdate);
    fineMq?.addEventListener?.('change', handleUpdate);
    return () => {
      window.removeEventListener('resize', handleUpdate);
      coarseMq?.removeEventListener?.('change', handleUpdate);
      fineMq?.removeEventListener?.('change', handleUpdate);
    };
  }, []);

  return { isMobile };
}
