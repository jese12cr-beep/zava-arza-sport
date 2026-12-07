import React, { useMemo } from 'react';

function hexToHsl(hex = '#fa5400') {
  const clean = String(hex || '#fa5400').replace('#', '').padEnd(6, '0');
  const r = Math.min(255, Math.max(0, parseInt(clean.slice(0, 2), 16) || 0)) / 255;
  const g = Math.min(255, Math.max(0, parseInt(clean.slice(2, 4), 16) || 0)) / 255;
  const b = Math.min(255, Math.max(0, parseInt(clean.slice(4, 6), 16) || 0)) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      default:
        h = (r - g) / d + 4;
        break;
    }
    h /= 6;
  }

  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

function hslToHex(h, s, l) {
  const hue = (((Number(h) || 0) % 360) + 360) % 360;
  const sat = Math.max(0, Math.min(100, Number(s) || 0)) / 100;
  const light = Math.max(0, Math.min(100, Number(l) || 0)) / 100;

  const a = sat * Math.min(light, 1 - light);
  const f = (n) => {
    const k = (n + hue / 30) % 12;
    const color = light - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`.toUpperCase();
}

/**
 * Selector interactivo HSL (Matiz, Saturación, Luminosidad) sincronizado a Hex
 * para ajustar cualquier color personalizado libremente sin depender solo de presets.
 */
export default function StepColorHslPicker({
  inputId,
  valueHex = '#fa5400',
  colorName = 'Color personalizado',
  onChangeHex,
}) {
  const hsl = useMemo(() => hexToHsl(valueHex), [valueHex]);

  const handleHslChange = (channel, rawVal) => {
    const next = { ...hsl, [channel]: Number(rawVal) };
    const nextHex = hslToHex(next.h, next.s, next.l);
    onChangeHex?.(nextHex, `HSL (${next.h}°, ${next.s}%, ${next.l}%)`);
  };

  return (
    <div className="pt-2.5 border-t border-slate-200/70 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <label htmlFor={inputId} className="text-xs font-bold text-slate-800 block">
            Paleta HSL Libre (tono exacto)
          </label>
          <span className="text-[10px] font-mono text-slate-500 block truncate">
            {colorName} · {(valueHex || '#FA5400').toUpperCase()}
          </span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-[10px] font-mono font-bold text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded">
            H{hsl.h}° S{hsl.s}% L{hsl.l}%
          </span>
          <input
            id={inputId}
            type="color"
            value={valueHex || '#fa5400'}
            onChange={(e) => onChangeHex?.(e.target.value, 'Color Personalizado')}
            className="w-9 h-7 rounded-lg border border-slate-300 cursor-pointer bg-white shrink-0"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="flex items-center gap-2 text-[10px] font-bold text-slate-700">
          <span className="w-12 shrink-0">Matiz H</span>
          <input
            type="range"
            min="0"
            max="359"
            aria-label="Matiz HSL"
            value={hsl.h}
            onChange={(e) => handleHslChange('h', e.target.value)}
            className="flex-1 h-2 rounded-full appearance-none cursor-pointer"
            style={{
              background:
                'linear-gradient(to right, #ff0000 0%, #ffff00 17%, #00ff00 33%, #00ffff 50%, #0000ff 67%, #ff00ff 83%, #ff0000 100%)',
            }}
          />
          <span className="w-9 text-right font-mono tabular-nums">{hsl.h}°</span>
        </label>

        <label className="flex items-center gap-2 text-[10px] font-bold text-slate-700">
          <span className="w-12 shrink-0">Satur.</span>
          <input
            type="range"
            min="0"
            max="100"
            aria-label="Saturación HSL"
            value={hsl.s}
            onChange={(e) => handleHslChange('s', e.target.value)}
            className="flex-1 h-2 rounded-full appearance-none cursor-pointer"
            style={{
              background: `linear-gradient(to right, ${hslToHex(hsl.h, 0, hsl.l)}, ${hslToHex(hsl.h, 100, hsl.l)})`,
            }}
          />
          <span className="w-9 text-right font-mono tabular-nums">{hsl.s}%</span>
        </label>

        <label className="flex items-center gap-2 text-[10px] font-bold text-slate-700">
          <span className="w-12 shrink-0">Luz L</span>
          <input
            type="range"
            min="5"
            max="96"
            aria-label="Luminosidad HSL"
            value={hsl.l}
            onChange={(e) => handleHslChange('l', e.target.value)}
            className="flex-1 h-2 rounded-full appearance-none cursor-pointer"
            style={{
              background: `linear-gradient(to right, #111111, ${hslToHex(hsl.h, hsl.s, 50)}, #ffffff)`,
            }}
          />
          <span className="w-9 text-right font-mono tabular-nums">{hsl.l}%</span>
        </label>
      </div>
    </div>
  );
}
