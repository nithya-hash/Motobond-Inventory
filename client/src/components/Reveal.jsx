import React, { useEffect, useRef, useState } from 'react';

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

export function canAnimateReveal() {
  if (typeof window === 'undefined') return false;
  if (typeof IntersectionObserver === 'undefined') return false;
  if (window.matchMedia && window.matchMedia(REDUCED_MOTION_QUERY).matches) return false;
  return true;
}

/**
 * Observes an element once via IntersectionObserver (without synchronous layout reads)
 * and marks it visible when it enters the viewport.
 */
export function useReveal() {
  const ref = useRef(null);
  const [visible, setVisible] = useState(() => !canAnimateReveal());

  useEffect(() => {
    if (visible) return undefined;
    const el = ref.current;
    if (!el || !canAnimateReveal()) {
      setVisible(true);
      return undefined;
    }

    let rafId = 0;
    let timerId = 0;
    let observer;

    rafId = window.requestAnimationFrame(() => {
      timerId = window.setTimeout(() => {
        observer = new IntersectionObserver(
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
      }, 0);
    });

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      if (observer) observer.disconnect();
    };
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
