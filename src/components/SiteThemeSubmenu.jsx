import React, { useState } from 'react';
import { Check, ChevronDown, Lock, Palette } from 'lucide-react';
import { SITE_THEME_PALETTES } from '../data/siteThemes';

export default function SiteThemeSubmenu({
  activeThemeId,
  onSelectTheme,
  onLockAndRemove,
}) {
  const [expanded, setExpanded] = useState(false);
  const current =
    SITE_THEME_PALETTES.find((t) => t.id === activeThemeId) || SITE_THEME_PALETTES[0];

  return (
    <section
      id="site-theme-submenu"
      aria-label="Submenú temporal de paletas de color deportivas"
      className="w-full border-b border-[var(--arza-border,#e5e5e5)] bg-[var(--arza-surface,#f5f5f5)] text-[var(--arza-ink,#111111)]"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-12 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <button
            type="button"
            id="btn-toggle-site-themes"
            aria-expanded={expanded}
            onClick={() => setExpanded((v) => !v)}
            className="inline-flex items-center gap-2 px-3 min-h-9 rounded-full bg-white border border-[var(--arza-border,#e5e5e5)] hover:border-[var(--arza-ink,#111111)] text-xs font-bold text-[var(--arza-ink,#111111)] transition-colors cursor-pointer"
          >
            <Palette className="w-3.5 h-3.5 text-[var(--arza-accent-ink,#c24100)] shrink-0" aria-hidden="true" />
            <span>Paletas Deportivas: {current.name}</span>
            <span className="inline-flex items-center gap-0.5 shrink-0" aria-hidden="true">
              {current.swatches.map((hex, i) => (
                <span
                  key={i}
                  className="w-2.5 h-2.5 rounded-full border border-black/20"
                  style={{ backgroundColor: hex }}
                />
              ))}
            </span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform ${expanded ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
          </button>

          <span className="hidden md:inline text-[11px] text-[var(--arza-muted,#59595c)]">
            Vista previa en vivo ({current.inspiration}) · Al elegir tu definitiva puedes quitar este submenú.
          </span>
        </div>

        <button
          type="button"
          id="btn-lock-remove-theme-submenu"
          onClick={onLockAndRemove}
          className="inline-flex items-center gap-1.5 px-3 min-h-9 rounded-full bg-[var(--arza-primary,#111111)] hover:bg-[var(--arza-primary-hover,#27272a)] text-[var(--arza-primary-ink,#ffffff)] text-[11px] font-bold transition-colors cursor-pointer shrink-0"
        >
          <Lock className="w-3 h-3 shrink-0" aria-hidden="true" />
          <span>Elegir esta y quitar submenú</span>
        </button>
      </div>

      {expanded && (
        <div className="border-t border-[var(--arza-border,#e5e5e5)] bg-white/95">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-12 py-3">
            <div
              role="group"
              aria-label="Combinaciones de color inspiradas en sitios deportivos"
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-2"
            >
              {SITE_THEME_PALETTES.map((palette) => {
                const isSelected = palette.id === activeThemeId;
                return (
                  <button
                    key={palette.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => onSelectTheme(palette.id)}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-1.5 min-h-[74px] ${
                      isSelected
                        ? 'border-2 border-[var(--arza-ink,#111111)] bg-[var(--arza-accent-soft,#fff4ed)] shadow-xs'
                        : 'border-slate-200 bg-white hover:border-slate-400'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5 w-full">
                      <div className="flex items-center gap-1">
                        {palette.swatches.map((hex, i) => (
                          <span
                            key={i}
                            className="w-4 h-4 rounded-full border border-black/15 shrink-0"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                      {isSelected ? (
                        <Check className="w-4 h-4 text-[var(--arza-ink,#111111)] shrink-0" aria-hidden="true" />
                      ) : (
                        <span className="text-[10px] font-semibold text-slate-500 truncate">
                          {palette.badge}
                        </span>
                      )}
                    </div>
                    <div>
                      <div className="text-xs font-extrabold text-slate-950 leading-tight truncate">
                        {palette.name}
                      </div>
                      <div className="text-[10px] font-medium text-slate-500 truncate">
                        {palette.inspiration}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
