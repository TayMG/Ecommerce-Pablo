import { useEffect, useRef } from 'react';

export function useClickOutside<T extends HTMLElement>(
  onOutsideClick: () => void,
  enabled = true,
) {
  const ref = useRef<T>(null);

  useEffect(() => {
    if (!enabled) return;

    function handlePointerDown(event: MouseEvent | TouchEvent) {
      const target = event.target;
      if (ref.current && target instanceof Node && !ref.current.contains(target)) {
        onOutsideClick();
      }
    }

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
    };
  }, [enabled, onOutsideClick]);

  return ref;
}
