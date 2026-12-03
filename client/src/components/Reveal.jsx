import React, { useLayoutEffect, useRef, useState } from 'react';

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

export function canAnimateReveal() {
  if (typeof window === 'undefined') return false;
  if (typeof IntersectionObserver === 'undefined') return false;
  if (window.matchMedia && window.matchMedia(REDUCED_MOTION_QUERY).matches) return false;
  return true;
}

/**
 * Observes an element once and marks it visible when it enters the viewport.
 * Elements already in or above the viewport on mount are marked visible
 * synchronously before paint so they never flash hidden.
 */
export function useReveal() {
  const ref = useRef(null);
  const [visible, setVisible] = useState(() => !canAnimateReveal());

  useLayoutEffect(() => {
    if (visible) return undefined;
    const el = ref.current;
    if (!el || !canAnimateReveal()) {
      setVisible(true);
      return undefined;
    }

    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight) {
      setVisible(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.15, rootMargin: '0px 0px -48px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [visible]);

  return [ref, visible];
}

export default function Reveal({ children, className = '', delay = 0, style }) {
  const [ref, visible] = useReveal();
  const mergedStyle = delay ? { ...style, '--reveal-delay': `${delay}ms` } : style;

  return (
    <div
      ref={ref}
      className={`mb-reveal ${visible ? 'mb-reveal--visible' : ''} ${className}`.trim()}
      style={mergedStyle}
    >
      {children}
    </div>
  );
}
