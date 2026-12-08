import React, { useCallback, useEffect, useRef, useState } from 'react';
import ArzaLogo from './brand/ArzaLogo';

let cachedSupportsDisplayTransition;

function canTransitionDisplay() {
  if (cachedSupportsDisplayTransition !== undefined) return cachedSupportsDisplayTransition;
  if (
    typeof window === 'undefined' ||
    !window.CSS?.supports?.('transition-behavior', 'allow-discrete') ||
    !document.body
  ) {
    return false;
  }
  const probe = document.createElement('div');
  probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
  document.body.appendChild(probe);
  void getComputedStyle(probe).display;
  probe.style.display = 'none';
  cachedSupportsDisplayTransition = getComputedStyle(probe).display === 'block';
  probe.remove();
  return cachedSupportsDisplayTransition;
}

/**
 * Pantalla de apertura inicial:
 * 1) Inicia completamente en negro (#000000) durante ~650 ms.
 * 2) Hace aparecer de repente el logotipo oficial ARZA SPORT (claro sobre negro) al centro.
 * 3) Mantiene presentado el logotipo al menos 4 segundos (~4.25 s) antes de revelar la tienda.
 */
export default function IntroLogoReveal({ onComplete }) {
  const [stage, setStage] = useState('blank'); // 'blank' | 'logo' | 'closing'
  const overlayRef = useRef(null);
  const isClosingRef = useRef(false);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  const finishIntro = useCallback(async () => {
    if (isClosingRef.current) return;
    isClosingRef.current = true;
    setStage('closing');

    try {
      if (typeof window !== 'undefined' && window.sessionStorage) {
        window.sessionStorage.setItem('arza_intro_seen', '1');
      }
    } catch {}

    const el = overlayRef.current;
    if (typeof document !== 'undefined') {
      document.documentElement.removeAttribute('data-arza-intro');
    }
    if (!el) {
      onCompleteRef.current?.();
      return;
    }

    if (canTransitionDisplay()) {
      el.setAttribute('data-state', 'hidden');
    } else {
      el.setAttribute('data-closing', '');
    }

    const animations = typeof el.getAnimations === 'function' ? el.getAnimations() : [];
    if (animations.length > 0) {
      await Promise.race([
        Promise.allSettled(animations.map((a) => a.finished)),
        new Promise((resolve) => setTimeout(resolve, 750)),
      ]);
    }

    el.setAttribute('data-state', 'hidden');
    el.removeAttribute('data-closing');
    onCompleteRef.current?.();
  }, []);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

    const blankDelayMs = prefersReduced ? 40 : 650;
    const holdLogoMs = prefersReduced ? 140 : 4250;

    const showLogoTimer = setTimeout(() => {
      if (!isClosingRef.current) {
        setStage('logo');
      }
    }, blankDelayMs);

    const exitTimer = setTimeout(() => {
      finishIntro();
    }, blankDelayMs + holdLogoMs);

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') {
        finishIntro();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      clearTimeout(showLogoTimer);
      clearTimeout(exitTimer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [finishIntro]);

  return (
    <div
      id="arza-intro-overlay"
      ref={overlayRef}
      data-intro-stage={stage}
      className="arza-intro-overlay select-none"
      aria-label="Presentación ARZA SPORT"
    >
      <span role="status" className="visually-hidden">
        Cargando tienda oficial ARZA SPORT
      </span>
      <button
        type="button"
        aria-label="Entrar directo a la tienda"
        onClick={finishIntro}
        className="absolute inset-0 w-full h-full bg-transparent cursor-pointer"
      />
      <div
        id="arza-intro-logo"
        data-visible={stage !== 'blank' ? 'true' : 'false'}
        aria-hidden={stage === 'blank' ? 'true' : undefined}
        className="arza-intro-logo relative z-10 pointer-events-none px-6 text-center"
      >
        <ArzaLogo theme="dark" className="h-28 sm:h-36 md:h-44 w-auto" />
      </div>

      <button
        type="button"
        id="btn-skip-intro"
        onClick={finishIntro}
        className="fixed bottom-6 right-6 z-20 px-3.5 py-2 rounded-full text-xs font-semibold text-neutral-300 hover:text-white hover:bg-white/15 border border-white/15 transition-colors cursor-pointer"
      >
        Saltar intro →
      </button>
    </div>
  );
}
