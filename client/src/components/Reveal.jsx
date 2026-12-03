import React, { useEffect, useRef, useState } from 'react';

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

export function canAnimateReveal() {
  if (typeof window === 'undefined') return false;
  if (typeof IntersectionObserver === 'undefined') return false;
  if (window.matchMedia && window.matchMedia(REDUCED_MOTION_QUERY).matches) return false;
  return true;
}

/**
 * Schedules non-essential work strictly after the first paint using
 * requestAnimationFrame + requestIdleCallback (with a setTimeout fallback).
 * Returns a cancel function for cleanup.
 */
export function scheduleAfterFirstPaint(fn, idleTimeout = 250) {
  if (typeof window === 'undefined') return () => {};
  let rafId = 0;
  let idleId = 0;
  let timerId = 0;

  rafId = window.requestAnimationFrame(() => {
    if (typeof window.requestIdleCallback === 'function') {
      idleId = window.requestIdleCallback(fn, { timeout: idleTimeout });
    } else {
      timerId = window.setTimeout(fn, 1);
    }
  });

  return () => {
    window.cancelAnimationFrame(rafId);
    if (idleId && typeof window.cancelIdleCallback === 'function') {
      window.cancelIdleCallback(idleId);
    }
    if (timerId) {
      window.clearTimeout(timerId);
    }
  };
}

// Single shared IntersectionObserver for all Reveal elements (zero layout reads).
let sharedObserver = null;
const revealCallbacks = new Map();

function getSharedRevealObserver() {
  if (sharedObserver || typeof IntersectionObserver === 'undefined') {
    return sharedObserver;
  }
  sharedObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const cb = revealCallbacks.get(entry.target);
        revealCallbacks.delete(entry.target);
        sharedObserver.unobserve(entry.target);
        if (cb) cb();
      }
    },
    { threshold: 0.15, rootMargin: '0px 0px -48px 0px' }
  );
  return sharedObserver;
}

/**
 * Observes an element once via the shared IntersectionObserver (without layout reads)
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

    const cancelSchedule = scheduleAfterFirstPaint(() => {
      const observer = getSharedRevealObserver();
      if (!observer) {
        setVisible(true);
        return;
      }
      revealCallbacks.set(el, () => setVisible(true));
      observer.observe(el);
    });

    return () => {
      cancelSchedule();
      revealCallbacks.delete(el);
      if (sharedObserver) {
        sharedObserver.unobserve(el);
      }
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
