import React, { useState } from 'react';
import { Sparkles } from 'lucide-react';
import {
  CREST_MOTIF_OPTIONS,
  CREST_SHAPE_OPTIONS,
  generateCrestVariations,
} from '../../engine/compositor/crestGeneratorEngine';

/**
 * Generador instantáneo de escudos vectoriales ARZA IA a partir de una descripción del equipo.
 * Genera SVG transparente sin fondo listo para estampar directo al pecho o manga del modelo 3D.
 */
export default function CrestStudioGeneratorCard({
  primaryHex = '#111111',
  secondaryHex = '#fa5400',
  accentHex = '#ffffff',
  onApplyGeneratedCrestFile,
}) {
  const [prompt, setPrompt] = useState('Club Tigres Dorados con corona');
  const [shape, setShape] = useState('shield');
  const [motif, setMotif] = useState('auto');
  const [variants, setVariants] = useState(() =>
    generateCrestVariations({
      prompt: 'Club Tigres Dorados con corona',
      primaryHex,
      secondaryHex,
      accentHex,
      preferredShape: 'shield',
      preferredMotif: 'auto',
    })
  );

  const handleGenerate = (e) => {
    e?.preventDefault?.();
    const list = generateCrestVariations({
      prompt: prompt.trim() || 'ARZA Club Deportivo',
      primaryHex,
      secondaryHex,
      accentHex,
      preferredShape: shape,
      preferredMotif: motif,
    });
    setVariants(list);
  };

  return (
    <details className="rounded-xl bg-white/85 border border-slate-200 p-2.5 group">
      <summary className="cursor-pointer list-none flex items-center justify-between gap-2 text-xs font-black text-slate-900">
        <span className="inline-flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-[#fa5400]" aria-hidden="true" />
          <span>Generar Escudo con IA (sin fondo)</span>
        </span>
        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
          3 propuestas
        </span>
      </summary>

      <div className="mt-2.5 pt-2.5 border-t border-slate-200/70 space-y-2.5">
        <form onSubmit={handleGenerate} className="space-y-2">
          <input
            type="text"
            aria-label="Describe el escudo de tu equipo"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Ej: Águilas del Norte rayo dorado o Club León"
            className="w-full px-3 min-h-9 rounded-xl bg-white border border-slate-300 text-xs font-bold text-slate-900 placeholder:font-normal placeholder:text-slate-400"
          />

          <div className="grid grid-cols-2 gap-1.5">
            <select
              aria-label="Forma del escudo"
              value={shape}
              onChange={(e) => setShape(e.target.value)}
              className="px-2 min-h-8 rounded-lg bg-slate-50 border border-slate-200 text-[11px] font-bold text-slate-800 cursor-pointer"
            >
              {CREST_SHAPE_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>

            <select
              aria-label="Símbolo del escudo"
              value={motif}
              onChange={(e) => setMotif(e.target.value)}
              className="px-2 min-h-8 rounded-lg bg-slate-50 border border-slate-200 text-[11px] font-bold text-slate-800 cursor-pointer"
            >
              {CREST_MOTIF_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            className="w-full min-h-9 px-3 rounded-xl arza-btn-glass-green text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Crear Propuestas con tus Colores</span>
          </button>
        </form>

        <div className="grid grid-cols-3 gap-1.5">
          {variants.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => {
                const safeSlug = v.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
                const svgFile = new File([v.svg], `${safeSlug}.svg`, { type: 'image/svg+xml' });
                onApplyGeneratedCrestFile?.(svgFile, v.title);
              }}
              className="p-2 rounded-xl bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-500 flex flex-col items-center gap-1.5 transition-all cursor-pointer group/card"
            >
              <img
                src={v.dataUrl}
                alt={v.title}
                className="w-12 h-12 object-contain drop-shadow-xs group-hover/card:scale-105 transition-transform"
              />
              <span className="text-[10px] font-bold text-slate-800 text-center leading-tight line-clamp-2">
                Usar escudo
              </span>
            </button>
          ))}
        </div>
      </div>
    </details>
  );
}
