import React, { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { resolveAssetUrl } from '../utils/assetUrl';

const PROMO_MESSAGES = [
  {
    text: 'Pedido mínimo desde 1 pieza personalizada con Grupo Zava.',
    cta: 'Empezar ahora',
    type: 'studio',
  },
  {
    text: 'Aprovecha 3, 6 y 9 MSI con tarjeta de crédito al confirmar tu pedido.',
    cta: 'Personalizar Fútbol',
    type: 'futbol',
  },
];

export default function Hero({ onStartDesigning, onOpenQuoteModal }) {
  const [promoIdx, setPromoIdx] = useState(0);

  const currentPromo = PROMO_MESSAGES[promoIdx];

  const handlePromoAction = () => {
    if (currentPromo.type === 'futbol') {
      onStartDesigning('futbol_jersey_pro_vneck');
      return;
    }
    onStartDesigning(null);
  };

  return (
    <section className="w-full bg-[var(--arza-bg,#ffffff)] text-[var(--arza-ink,#111111)]">
      {/* Tira Promocional superior enlazada a la paleta activa */}
      <div className="w-full bg-[var(--arza-promo-bg,#f5f5f5)] border-b border-[var(--arza-border,#e5e5e5)] px-4 sm:px-6 lg:px-12 py-2.5 flex items-center justify-center gap-3 text-xs sm:text-[13px] text-[var(--arza-promo-ink,#111111)]">
        <button
          type="button"
          onClick={() => setPromoIdx((i) => (i === 0 ? PROMO_MESSAGES.length - 1 : i - 1))}
          aria-label="Aviso anterior"
          className="hidden sm:inline-flex items-center justify-center min-w-8 min-h-8 rounded-full hover:bg-black/10 text-[var(--arza-promo-ink,#111111)] transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" aria-hidden="true" />
        </button>

        <p className="text-center font-normal">
          <span>{currentPromo.text} </span>
          <button
            type="button"
            onClick={handlePromoAction}
            className="font-semibold underline underline-offset-4 hover:opacity-80 cursor-pointer"
          >
            {currentPromo.cta}
          </button>
        </p>

        <button
          type="button"
          onClick={() => setPromoIdx((i) => (i + 1) % PROMO_MESSAGES.length)}
          aria-label="Siguiente aviso"
          className="hidden sm:inline-flex items-center justify-center min-w-8 min-h-8 rounded-full hover:bg-black/10 text-[var(--arza-promo-ink,#111111)] transition-colors cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {/* Fotografía Editorial Full-Bleed directa bajo el encabezado único */}
      <div className="w-full max-w-[1440px] mx-auto lg:px-12 pt-4">
        <div className="w-full bg-[var(--arza-primary,#111111)] overflow-hidden rounded-none sm:rounded-2xl shadow-sm">
          <img
            src={resolveAssetUrl('assets/showcase/campaign_hero_wide.webp')}
            alt="Campaña oficial ARZA SPORT by Grupo Zava — Equipaciones personalizadas de fútbol"
            fetchPriority="high"
            decoding="async"
            className="w-full h-[300px] sm:h-[400px] lg:h-[460px] object-cover object-[50%_18%]"
          />
        </div>
      </div>

      {/* Bloque Tipográfico Centrado sobre fondo limpio */}
      <div className="max-w-4xl mx-auto px-6 pt-7 pb-10 sm:pt-9 sm:pb-12 text-center flex flex-col items-center">
        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--arza-accent-soft,#fff4ed)] border border-[var(--arza-border,#e5e5e5)] text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--arza-accent-ink,#c24100)] mb-3">
          Personaliza tu uniforme ideal · Caballero y Dama
        </span>

        <h1 className="font-display-hero font-extrabold uppercase text-[var(--arza-ink,#111111)] arza-hero-headline">
          TU UNIFORME EN 4 PASOS.
        </h1>

        <p className="mt-3 text-sm sm:text-base text-[var(--arza-muted,#59595c)] font-body-lg max-w-[60ch]">
          Elige tu modelo, combina los colores de tu equipo, agrega nombres y recibe calidad profesional sin mínimo de compra.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => onStartDesigning(null)}
            className="arza-btn-dark px-7 py-2.5 text-sm sm:text-base font-semibold inline-flex items-center justify-center cursor-pointer shadow-sm"
          >
            Diseñar mi Uniforme
          </button>

          <button
            type="button"
            onClick={() => onStartDesigning('futbol_jersey_pro_vneck')}
            className="arza-btn-outline px-7 py-2.5 text-sm sm:text-base font-semibold inline-flex items-center justify-center cursor-pointer"
          >
            Fútbol Pro
          </button>

          {onOpenQuoteModal && (
            <button
              type="button"
              onClick={onOpenQuoteModal}
              className="text-sm font-semibold underline underline-offset-4 text-[var(--arza-ink,#111111)] hover:text-[var(--arza-accent-ink,#c24100)] px-3 py-2 cursor-pointer"
            >
              Cotizar Equipo
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
