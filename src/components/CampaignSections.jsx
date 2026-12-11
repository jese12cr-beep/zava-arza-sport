import React from 'react';
import { resolveAssetUrl } from '../utils/assetUrl';

export default function CampaignSections({ onSelectProduct }) {
  return (
    <div className="w-full bg-[var(--arza-bg,#ffffff)] text-[var(--arza-ink,#111111)]">
      {/* Bloque Principal: Protagonismo Fútbol + Personalización Directa Baloncesto & Dama */}
      <section
        aria-label="Líneas destacadas ARZA SPORT"
        className="w-full max-w-[1440px] mx-auto lg:px-12 pt-2 sm:pt-4 pb-12 sm:pb-16"
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-0 md:rounded-2xl overflow-hidden shadow-sm">
          {/* Protagonista Principal: Fútbol (Caballero, Dama y Portero) */}
          <div className="md:col-span-7 relative aspect-[4/3] md:aspect-auto md:h-[450px] lg:h-[500px] bg-[#111111] overflow-hidden rounded-none group">
            <img
              src={resolveAssetUrl('assets/showcase/campaign_split_futbol.webp')}
              alt="Equipación profesional de Fútbol ARZA SPORT en acción"
              className="w-full h-full object-cover object-[50%_18%] group-hover:scale-[1.02] transition-transform duration-700 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
              loading="lazy"
              decoding="async"
            />
            <div
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-60 bg-gradient-to-t from-black/85 via-black/45 to-transparent pointer-events-none"
            />
            <div className="absolute bottom-6 left-6 right-6 sm:bottom-10 sm:left-10 sm:right-10 text-white max-w-xl">
              <p className="text-xs sm:text-sm font-semibold uppercase tracking-[0.14em] text-[#FF8533]">
                Línea Protagonista · Fútbol Pro
              </p>
              <h2 className="mt-1 font-display-hero text-2xl sm:text-4xl font-extrabold uppercase tracking-tight">
                TU EQUIPO EN LA CANCHA.
              </h2>
              <p className="mt-1.5 text-xs sm:text-sm text-white/90 max-w-md">
                Personaliza al instante en corte Caballero, Dama y uniforme de Portero. Sin pedido mínimo.
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onSelectProduct?.('futbol_jersey_pro_vneck')}
                  className="arza-btn-light-inverse px-6 py-2.5 text-sm font-medium inline-flex items-center justify-center cursor-pointer"
                >
                  Personalizar Fútbol
                </button>
                <button
                  type="button"
                  onClick={() => onSelectProduct?.('futbol_jersey_f3w_women')}
                  className="px-5 py-2.5 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-sm border border-white/40 text-white text-sm font-medium inline-flex items-center justify-center transition-colors cursor-pointer"
                >
                  Fútbol Corte Dama
                </button>
              </div>
            </div>
          </div>

          {/* Línea Complementaria: Baloncesto & Dama */}
          <div className="md:col-span-5 relative aspect-[4/3] md:aspect-auto md:h-[450px] lg:h-[500px] bg-[#111111] overflow-hidden rounded-none group border-t md:border-t-0 md:border-l border-white/15">
            <img
              src={resolveAssetUrl('assets/showcase/campaign_split_basket.webp')}
              alt="Equipación de Baloncesto ARZA SPORT para duela"
              className="w-full h-full object-cover object-[50%_18%] group-hover:scale-[1.02] transition-transform duration-700 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
              loading="lazy"
              decoding="async"
            />
            <div
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-black/85 via-black/45 to-transparent pointer-events-none"
            />
            <div className="absolute bottom-6 left-6 right-6 sm:bottom-10 sm:left-8 sm:right-8 text-white">
              <p className="text-xs sm:text-sm font-semibold uppercase tracking-[0.14em] text-white/85">
                Baloncesto · Caballero y Dama
              </p>
              <h2 className="mt-1 font-display-hero text-2xl sm:text-3xl font-extrabold uppercase tracking-tight">
                MOVILIDAD EN DUELA
              </h2>
              <p className="mt-1.5 text-xs sm:text-sm text-white/85 max-w-sm">
                Personalización rápida en corte masculino y femenino lista para torneo.
              </p>
              <button
                type="button"
                onClick={() => onSelectProduct?.('basketball_b6_hero')}
                className="mt-4 arza-btn-light-inverse px-6 py-2.5 text-sm font-medium inline-flex items-center justify-center cursor-pointer"
              >
                Personalizar Basket
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
