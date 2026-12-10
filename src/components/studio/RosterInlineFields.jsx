import React, { useMemo, useState } from 'react';
import { ChevronDown, Eye, Plus, Trash2 } from 'lucide-react';
import {
  GLOVE_PAIR_UNIT_PRICE,
  GLOVE_SIZE_OPTIONS,
  ROSTER_CUT_OPTIONS,
  ROSTER_SIZE_OPTIONS,
  VOLUME_TIERS,
  calculateStudioGrandTotal,
  parseRosterQuickLines,
  sortRosterForDisplay,
} from '../../engine/core/designStore';

/**
 * Editor reutilizable de Lista de Jugadores, Nombres, Números, Tallas, Rol Portero (Manga Larga)
 * y Guantes 3D, compartido entre Paso 1 sin visor 3D y RosterWindowModal.
 */
export default function RosterInlineFields({
  product,
  genderModule = 'men',
  roster = [],
  onUpdateRoster,
  activeRosterIndex = 0,
  onSelectRosterIndex,
  onSwitchKitRole,
  includeGloves = false,
  glovesUnitPrice = GLOVE_PAIR_UNIT_PRICE,
  onToggleIncludeGloves,
  showStagePreviewBtn = false,
  maxListHeightClass = 'max-h-[38dvh]',
  onToast,
}) {
  const [isAdvancedOpen, setIsAdvancedOpen] = useState(false);
  const [csvQuickInput, setCsvQuickInput] = useState('');

  const rawUnits = useMemo(
    () => roster.reduce((sum, r) => sum + Math.max(1, Number(r?.qty) || 1), 0),
    [roster]
  );
  const currentTier = useMemo(
    () => VOLUME_TIERS.find((t) => rawUnits >= t.min && rawUnits <= t.max) || VOLUME_TIERS[0],
    [rawUnits]
  );
  const basePrice = Number(product?.basePrice) || 34;
  const resolvedUnitPrice = +(basePrice * (1 - currentTier.discountPct / 100)).toFixed(2);

  const totals = useMemo(
    () =>
      calculateStudioGrandTotal({
        roster,
        product,
        unitPrice: resolvedUnitPrice,
        includeGloves,
        glovesUnitPrice,
      }),
    [roster, product, resolvedUnitPrice, includeGloves, glovesUnitPrice]
  );

  const isSoccerProduct = totals.isSoccer;
  const orderedRoster = useMemo(
    () => sortRosterForDisplay(roster, isSoccerProduct),
    [roster, isSoccerProduct]
  );

  const addRosterRow = (role = 'Jugador') => {
    const nextIdx = roster.length;
    const isKeeper = role === 'Portero';
    onUpdateRoster?.([
      ...roster,
      {
        id: `${isKeeper ? 'pk' : 'p'}_${Date.now()}_${nextIdx}`,
        name: '',
        number: '',
        size: 'L',
        cut: genderModule === 'women' ? 'WOMEN_FIT' : 'MEN_PRO_SLIM',
        qty: 1,
        role: isKeeper ? 'Portero' : 'Jugador',
        ...(isKeeper ? { gloveSize: '9' } : {}),
      },
    ]);
    if (isSoccerProduct) {
      onSwitchKitRole?.(isKeeper ? 'goalkeeper' : 'field');
    }
    onSelectRosterIndex?.(nextIdx);
    onToast?.(isKeeper ? 'Portero (Manga Larga) añadido a la lista' : 'Jugador añadido a la lista');
  };

  const handleImportCsvRoster = () => {
    const defaultCut = genderModule === 'women' ? 'WOMEN_FIT' : 'MEN_PRO_SLIM';
    const parsed = parseRosterQuickLines(csvQuickInput, defaultCut);
    if (parsed.length === 0) return;
    onUpdateRoster?.([...roster, ...parsed]);
    setCsvQuickInput('');
    onToast?.(`${parsed.length} filas importadas a la lista`);
  };

  return (
    <div className="space-y-3">
      {/* Resumen Jugadores vs Portero Manga Larga + Tarifa */}
      <div className="p-2.5 sm:p-3 rounded-2xl bg-slate-50 border border-slate-200/90 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-950 font-black tabular-nums-pro">
            {isSoccerProduct
              ? `${totals.playerUnits} ${totals.playerUnits === 1 ? 'Jugador' : 'Jugadores'}`
              : `${totals.totalUnits} ${totals.totalUnits === 1 ? 'Prenda' : 'Prendas'}`}
          </span>
          {isSoccerProduct && (
            <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-950 border border-amber-300 font-black tabular-nums-pro">
              {totals.keeperUnits} Portero M.L.
            </span>
          )}
          {isSoccerProduct && totals.glovePairs > 0 && (
            <span className="px-2.5 py-0.5 rounded-full bg-slate-900 text-white font-black tabular-nums-pro">
              +{totals.glovePairs} Guantes
            </span>
          )}
        </div>
        <div className="text-right">
          <span className="text-xs font-black text-slate-900 tabular-nums-pro block">
            ${totals.grandTotal.toFixed(2)} USD
          </span>
          <span className="text-[10px] font-semibold text-slate-500">
            {currentTier.label} · ${resolvedUnitPrice.toFixed(2)} c/u
          </span>
        </div>
      </div>

      {isSoccerProduct && totals.keeperUnits > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-amber-50/80 border border-amber-200 text-xs font-bold text-amber-950">
          <label className="flex items-center gap-2 cursor-pointer flex-1 min-w-0">
            <input
              type="checkbox"
              checked={includeGloves}
              onChange={(e) => onToggleIncludeGloves?.(e.target.checked)}
              className="w-4 h-4 accent-[#fa5400] cursor-pointer shrink-0"
            />
            <span className="truncate">
              Incluir Guantes 3D de Portero (+${GLOVE_PAIR_UNIT_PRICE} USD / par)
            </span>
          </label>
          {includeGloves && (
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="text-[10px] font-bold uppercase text-amber-900">Talla:</span>
              <select
                aria-label="Talla guantes portero"
                value={
                  roster.find((r) => (r?.role || '').toLowerCase() === 'portero')?.gloveSize || '9'
                }
                onChange={(e) => {
                  const nextSize = e.target.value;
                  onUpdateRoster?.(
                    roster.map((r) =>
                      (r?.role || '').toLowerCase() === 'portero'
                        ? { ...r, gloveSize: nextSize }
                        : r
                    )
                  );
                }}
                className="h-7 px-1.5 rounded-lg bg-white border border-amber-300 text-[11px] font-black text-amber-950 cursor-pointer"
              >
                {GLOVE_SIZE_OPTIONS.map((gs) => (
                  <option key={gs} value={gs}>
                    T{gs}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      )}

      {/* Lista responsiva: apila limpio en 390px y mantiene 1 sola hilera compacta en pantallas >=640px */}
      <div className={`space-y-2 sm:space-y-1.5 ${maxListHeightClass} overflow-y-auto pr-0.5`}>
        <div className="hidden sm:flex items-center gap-1.5 px-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">
          <span className="w-20 lg:w-24 shrink-0">Participante</span>
          <span className="flex-1">Nombre</span>
          <span className="w-14 shrink-0 text-center">Nº</span>
          <span className="w-[70px] shrink-0">Talla</span>
          {isSoccerProduct && <span className="w-[90px] shrink-0 text-center">Rol</span>}
          <span className="w-16 shrink-0 text-right">{showStagePreviewBtn ? 'Vista' : 'Quitar'}</span>
        </div>

        {orderedRoster.map(({ row, origIdx, isKeeper, displayLabel }) => {
          const isPreviewed = showStagePreviewBtn && origIdx === activeRosterIndex;
          return (
            <div
              key={row.id || origIdx}
              className={`flex flex-wrap sm:flex-nowrap items-center gap-2 sm:gap-1.5 p-2.5 sm:p-2 rounded-xl border transition-colors ${
                isKeeper
                  ? 'bg-amber-50/75 border-amber-300'
                  : isPreviewed
                  ? 'bg-emerald-50/50 border-emerald-400'
                  : 'bg-white border-slate-200'
              }`}
            >
              <span
                className={`order-1 sm:order-1 w-24 sm:w-20 lg:w-24 shrink-0 text-[11px] font-black truncate ${
                  isKeeper ? 'text-[#C24100]' : 'text-slate-700'
                }`}
              >
                {displayLabel}
              </span>

              <input
                type="text"
                aria-label={`Nombre ${displayLabel}`}
                value={row.name || ''}
                onFocus={() => onSelectRosterIndex?.(origIdx)}
                onChange={(e) =>
                  onUpdateRoster?.(
                    roster.map((r, i) =>
                      i === origIdx ? { ...r, name: e.target.value.toUpperCase() } : r
                    )
                  )
                }
                placeholder="En blanco"
                className="order-2 sm:order-2 flex-1 min-w-[125px] sm:min-w-0 px-2.5 h-10 sm:h-9 rounded-lg bg-white border border-slate-300 text-xs font-extrabold uppercase text-slate-900 placeholder:normal-case placeholder:font-medium placeholder:text-slate-400"
              />

              <div className="order-3 sm:order-6 shrink-0 flex items-center justify-end gap-1 ml-auto sm:ml-0 sm:w-16">
                {showStagePreviewBtn && (
                  <button
                    type="button"
                    title="Ver en visor 3D"
                    aria-label={`Ver ${displayLabel} en 3D`}
                    onClick={() => {
                      onSelectRosterIndex?.(origIdx);
                      if (isSoccerProduct) {
                        onSwitchKitRole?.(isKeeper ? 'goalkeeper' : 'field');
                      }
                    }}
                    className={`min-w-8 min-h-8 sm:min-w-7 sm:min-h-7 p-1.5 rounded-lg inline-flex items-center justify-center cursor-pointer ${
                      isPreviewed
                        ? 'bg-emerald-700 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
                {roster.length > 1 && (
                  <button
                    type="button"
                    aria-label={`Eliminar ${displayLabel}`}
                    onClick={() => {
                      const next = roster.filter((_, i) => i !== origIdx);
                      onUpdateRoster?.(next);
                      if (activeRosterIndex >= next.length) {
                        onSelectRosterIndex?.(Math.max(0, next.length - 1));
                      }
                    }}
                    className="min-w-8 min-h-8 sm:min-w-7 sm:min-h-7 p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 inline-flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className="order-4 w-full sm:w-auto flex items-center gap-1.5 sm:contents">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={3}
                  aria-label={`Número ${displayLabel}`}
                  value={row.number || ''}
                  onFocus={() => onSelectRosterIndex?.(origIdx)}
                  onChange={(e) =>
                    onUpdateRoster?.(
                      roster.map((r, i) =>
                        i === origIdx ? { ...r, number: e.target.value.slice(0, 3) } : r
                      )
                    )
                  }
                  placeholder="Nº"
                  className="sm:order-3 w-16 sm:w-14 h-10 sm:h-9 px-1.5 rounded-lg bg-white border border-slate-300 text-xs font-black text-center text-slate-900 placeholder:font-semibold placeholder:text-slate-400 shrink-0"
                />

                <select
                  aria-label={`Talla ${displayLabel}`}
                  value={row.size || 'L'}
                  onChange={(e) =>
                    onUpdateRoster?.(
                      roster.map((r, i) => (i === origIdx ? { ...r, size: e.target.value } : r))
                    )
                  }
                  className="sm:order-4 flex-1 sm:flex-none sm:w-[70px] px-1.5 h-10 sm:h-9 rounded-lg bg-white border border-slate-300 text-xs font-bold text-slate-900 shrink-0 cursor-pointer"
                >
                  {ROSTER_SIZE_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>

                {isSoccerProduct && (
                  <div className="sm:order-5 w-[96px] sm:w-[90px] shrink-0 inline-flex rounded-lg bg-slate-100 p-0.5 border border-slate-200 min-h-9 sm:min-h-8 items-center">
                    <button
                      type="button"
                      aria-pressed={!isKeeper}
                      onClick={() => {
                        onUpdateRoster?.(
                          roster.map((r, i) => (i === origIdx ? { ...r, role: 'Jugador' } : r))
                        );
                        onSwitchKitRole?.('field', origIdx);
                        onSelectRosterIndex?.(origIdx);
                      }}
                      className={`flex-1 py-1.5 rounded-md text-[10px] font-bold cursor-pointer ${
                        !isKeeper ? 'bg-[#111111] text-white' : 'text-slate-600'
                      }`}
                    >
                      Jug.
                    </button>
                    <button
                      type="button"
                      aria-pressed={isKeeper}
                      onClick={() => {
                        onUpdateRoster?.(
                          roster.map((r, i) =>
                            i === origIdx
                              ? { ...r, role: 'Portero', gloveSize: r.gloveSize || '9' }
                              : r
                          )
                        );
                        onSwitchKitRole?.('goalkeeper', origIdx);
                        onSelectRosterIndex?.(origIdx);
                      }}
                      className={`flex-1 py-1.5 rounded-md text-[10px] font-bold cursor-pointer ${
                        isKeeper ? 'bg-[#C24100] text-white' : 'text-slate-600'
                      }`}
                    >
                      Port.
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Botones directos para sumar Jugador o Portero Manga Larga */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => addRosterRow('Jugador')}
          className="px-3.5 min-h-10 rounded-xl arza-pill-glass-green text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>{isSoccerProduct ? 'Añadir Jugador' : 'Añadir Integrante'}</span>
        </button>

        {isSoccerProduct && (
          <button
            type="button"
            onClick={() => addRosterRow('Portero')}
            className="px-3.5 min-h-10 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-950 border border-amber-300 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#C24100]" aria-hidden="true" />
            <span>Añadir Portero (Manga Larga)</span>
          </button>
        )}
      </div>

      {/* Opciones avanzadas colapsadas y montadas bajo demanda */}
      <details
        onToggle={(e) => setIsAdvancedOpen(e.currentTarget.open)}
        className="rounded-2xl border border-slate-200 bg-slate-50/70 p-2.5 group"
      >
        <summary className="cursor-pointer list-none flex items-center justify-between text-xs font-bold text-slate-700">
          <span>Opciones avanzadas (corte, cantidad, guantes o Excel)</span>
          <ChevronDown
            className="w-4 h-4 text-slate-500 transition-transform group-open:rotate-180"
            aria-hidden="true"
          />
        </summary>
        {isAdvancedOpen && (
          <div className="mt-3 space-y-3">
            <div
              tabIndex={0}
              role="region"
              aria-label="Opciones avanzadas de corte, cantidad y guantes"
              className="roster-table-wrapper rounded-xl border border-slate-200 bg-white"
            >
              <table
                className="roster-data-table text-xs text-left"
                style={{
                  '--label-2': '"Corte"',
                  '--label-3': '"Cant."',
                  '--label-4': '"Guante"',
                }}
              >
                <thead className="bg-slate-50 text-slate-700 text-[10px] uppercase border-b border-slate-200">
                  <tr>
                    <th scope="col" className="p-2">Participante</th>
                    <th scope="col" className="p-2">Corte</th>
                    <th scope="col" className="p-2">Cant.</th>
                    {isSoccerProduct && includeGloves && <th scope="col" className="p-2">Guante</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {orderedRoster.map(({ row, origIdx, isKeeper, displayLabel }) => (
                    <tr key={row.id || origIdx}>
                      <th scope="row" className="p-2 font-bold text-slate-800 text-left">{displayLabel}</th>
                      <td className="p-2">
                        <select
                          aria-label={`Corte ${displayLabel}`}
                          value={row.cut}
                          onChange={(e) =>
                            onUpdateRoster?.(
                              roster.map((r, i) =>
                                i === origIdx ? { ...r, cut: e.target.value } : r
                              )
                            )
                          }
                          className="bg-white border border-slate-300 rounded-lg px-2 py-1 text-slate-800"
                        >
                          {ROSTER_CUT_OPTIONS.map((c) => (
                            <option key={c.value} value={c.value}>
                              {c.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="p-2">
                        <input
                          type="number"
                          aria-label={`Cantidad ${displayLabel}`}
                          min="1"
                          max="999"
                          value={row.qty}
                          onChange={(e) =>
                            onUpdateRoster?.(
                              roster.map((r, i) =>
                                i === origIdx
                                  ? { ...r, qty: Math.max(1, Number(e.target.value) || 1) }
                                  : r
                              )
                            )
                          }
                          className="w-14 bg-white border border-slate-300 rounded-lg px-2 py-1 text-slate-800 font-mono"
                        />
                      </td>
                      {isSoccerProduct && includeGloves && (
                        <td className="p-2">
                          {isKeeper ? (
                            <select
                              aria-label={`Talla guante ${displayLabel}`}
                              value={row.gloveSize || '9'}
                              onChange={(e) =>
                                onUpdateRoster?.(
                                  roster.map((r, i) =>
                                    i === origIdx ? { ...r, gloveSize: e.target.value } : r
                                  )
                                )
                              }
                              className="bg-amber-50 border border-amber-300 rounded-lg px-2 py-1 text-amber-950 font-bold"
                            >
                              {GLOVE_SIZE_OPTIONS.map((gs) => (
                                <option key={gs} value={gs}>
                                  T{gs}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="space-y-1.5">
              <span className="text-[11px] font-bold text-slate-700 block">
                Pegado rápido desde Excel / WhatsApp
              </span>
              <div className="flex flex-col sm:flex-row gap-2">
                <textarea
                  rows={2}
                  value={csvQuickInput}
                  onChange={(e) => setCsvQuickInput(e.target.value)}
                  placeholder={'PEREZ, 10, L, Jugador, 1\nLOPEZ, 1, XL, Portero, 1'}
                  className="flex-1 rounded-xl bg-white border border-slate-300 p-2 text-xs font-mono text-slate-800"
                />
                <button
                  type="button"
                  onClick={handleImportCsvRoster}
                  className="px-4 py-2 rounded-xl arza-btn-glass-green font-black text-xs shrink-0 cursor-pointer"
                >
                  Importar Filas
                </button>
              </div>
            </div>
          </div>
        )}
      </details>
    </div>
  );
}
