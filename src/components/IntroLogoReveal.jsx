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
 * 1) Inicia completamente en blanco (#ffffff) durante ~480 ms.
 * 2) Hace aparecer de repente el logotipo oficial ARZA SPORT al centro con resorte atlético.
 * 3) Se disuelve suavemente para revelar la tienda completa ya precargada.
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

    const el = overlayRef.current;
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
        new Promise((resolve) => setTimeout(resolve, 650)),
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

    const blankDelayMs = prefersReduced ? 340 : 550;
    const holdLogoMs = prefersReduced ? 950 : 1450;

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
      onClick={finishIntro}
      className="arza-intro-overlay select-none"
      role="status"
      aria-label="ARZA SPORT"
    >
      <div
        id="arza-intro-logo"
        data-visible={stage !== 'blank' ? 'true' : 'false'}
        aria-hidden={stage === 'blank' ? 'true' : undefined}
        className="arza-intro-logo px-6 text-center"
      >
        <ArzaLogo theme="light" className="h-28 sm:h-36 md:h-40 w-auto" />
      </div>

      {stage === 'logo' && (
        <button
          type="button"
          id="btn-skip-intro"
          onClick={(e) => {
            e.stopPropagation();
            finishIntro();
          }}
          className="fixed bottom-6 right-6 px-3 py-1.5 rounded-full text-[11px] font-semibold text-slate-400 hover:text-[#111111] hover:bg-slate-100 transition-colors cursor-pointer"
        >
          Saltar intro →
        </button>
      )}
    </div>
  );
}
