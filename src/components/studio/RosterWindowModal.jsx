import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  X,
} from 'lucide-react';
import ProductThumb from '../brand/ProductThumb';
import RosterInlineFields from './RosterInlineFields';
import {
  GLOVE_PAIR_UNIT_PRICE,
  VOLUME_TIERS,
  calculateStudioGrandTotal,
  sortRosterForDisplay,
} from '../../engine/core/designStore';

/**
 * Ventana dedicada exclusivamente para configurar la Lista de Jugadores, Portero (Manga Larga)
 * y tallas — reutilizada tanto al elegir un producto en tienda (Paso 1 previo al 3D) como
 * desde el editor dentro del Studio.
 */
export default function RosterWindowModal({
  isOpen,
  onClose,
  mode = 'studio',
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
  onConfirmGoToDesign,
  onToast,
}) {
  const [confirmStep, setConfirmStep] = useState('edit'); // 'edit' | 'confirm' (pre_studio)
  const dialogRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const titleId = useId();
  const isPreStudio = mode === 'pre_studio';

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }

    const handleNativeClose = () => {
      setConfirmStep('edit');
      onCloseRef.current?.();
    };
    dialog.addEventListener('close', handleNativeClose);

    const handleBackdropClick = (event) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const inside =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (!inside) dialog.close();
    };

    if (!('closedBy' in dialog)) {
      dialog.addEventListener('click', handleBackdropClick);
    }

    return () => {
      dialog.removeEventListener('close', handleNativeClose);
      dialog.removeEventListener('click', handleBackdropClick);
    };
  }, [isOpen]);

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

  const handleClose = () => {
    setConfirmStep('edit');
    if (dialogRef.current?.open) {
      dialogRef.current.close();
    } else {
      onClose?.();
    }
  };

  const subtitleText = isPreStudio
    ? confirmStep === 'confirm'
      ? 'Confirmar Paso 1 antes del diseño 3D'
      : 'Paso 1 de 4 · Configura Jugadores antes de diseñar'
    : isSoccerProduct
    ? 'Ventana de Jugadores y Portero (Manga Larga 3D)'
    : 'Ventana de Lista y Tallas';

  const headingText = isPreStudio && confirmStep === 'confirm'
    ? '¿Confirmas tu lista para pasar al Diseño 3D?'
    : isSoccerProduct
    ? `Lista de Jugadores y Portero (${totals.totalUnits} ${totals.totalUnits === 1 ? 'prenda' : 'prendas'})`
    : `Lista de Prendas (${totals.totalUnits} ${totals.totalUnits === 1 ? 'prenda' : 'prendas'})`;

  return (
    <dialog
      ref={dialogRef}
      id={isPreStudio ? 'pre-studio-roster-dialog' : 'studio-roster-dialog'}
      closedby="any"
      onCancel={(e) => {
        e.preventDefault();
        handleClose();
      }}
      aria-labelledby={titleId}
      className="p-0 rounded-3xl bg-white/95 backdrop-blur-xl text-slate-900 border border-slate-200 max-w-2xl w-full shadow-2xl m-auto backdrop:bg-slate-950/50 backdrop:backdrop-blur-xs"
    >
      <div className="p-5 sm:p-6 flex flex-col max-h-[90dvh]">
        <div className="flex items-center justify-between pb-3.5 border-b border-slate-200/80 gap-3">
          <div className="min-w-0">
            <span className="text-[10px] font-mono text-emerald-700 uppercase tracking-widest block font-bold">
              {subtitleText}
            </span>
            <h2 id={titleId} className="text-lg sm:text-xl font-black text-slate-900 leading-tight">
              {headingText}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Cerrar ventana"
            className="p-2 rounded-xl text-slate-400 hover:text-slate-900 hover:bg-slate-100 cursor-pointer transition-colors shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto pt-4">
          {isPreStudio && confirmStep === 'confirm' ? (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                {product && (
                  <div className="flex items-center gap-3 pb-3 border-b border-slate-200/80">
                    <ProductThumb product={product} className="w-12 h-12 rounded-xl shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-black text-slate-900 truncate">{product.name}</div>
                      <div className="text-[11px] text-slate-600">
                        {currentTier.label} · ${resolvedUnitPrice.toFixed(2)} USD c/u
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-sm font-black text-emerald-800 tabular-nums-pro">
                        ${totals.grandTotal.toFixed(2)} USD
                      </div>
                      <div className="text-[10px] font-semibold text-slate-500">
                        {totals.totalUnits} {totals.totalUnits === 1 ? 'prenda' : 'prendas'}
                      </div>
                      {totals.glovePairs > 0 && (
                        <div className="text-[10px] font-bold text-amber-800 tabular-nums-pro">
                          ${Math.max(0, totals.grandTotal - totals.glovePairs * glovesUnitPrice).toFixed(2)} prendas + ${(totals.glovePairs * glovesUnitPrice).toFixed(2)} guantes
                        </div>
                      )}
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap gap-1.5">
                  {orderedRoster.map(({ row, origIdx, isKeeper, displayLabel }) => (
                    <span
                      key={row.id || origIdx}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                        isKeeper
                          ? 'bg-amber-50 text-amber-950 border-amber-300'
                          : 'bg-white text-slate-800 border-slate-200'
                      }`}
                    >
                      {displayLabel} · {row.size || 'L'}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-emerald-50/70 border border-emerald-200 text-xs text-emerald-950">
                <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                <p className="leading-relaxed">
                  Autoriza tu lista de jugadores y tallas para entrar directamente al{' '}
                  <strong>Paso 2: Elegir Diseño</strong> en el estudio 3D. Podrás editar los nombres y tallas después en cualquier momento.
                </p>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  id="btn-prestudio-back-edit"
                  onClick={() => setConfirmStep('edit')}
                  className="flex-1 min-h-11 px-4 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                  <span>Volver a editar lista</span>
                </button>
                <button
                  type="button"
                  id="btn-prestudio-confirm-go-design"
                  onClick={() => {
                    setConfirmStep('edit');
                    onConfirmGoToDesign?.();
                  }}
                  className="flex-1 min-h-11 px-4 rounded-xl arza-btn-glass-green text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>Sí, ir al Diseño 3D (Paso 2)</span>
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3.5">
              {/* Banner del producto seleccionado en Pre-Studio (antes del visor 3D) */}
              {isPreStudio && product && (
                <div className="p-2.5 rounded-2xl bg-emerald-50/60 border border-emerald-200/80 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <ProductThumb product={product} className="w-11 h-11 rounded-xl shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[10px] font-mono font-bold text-emerald-800 uppercase">
                        Producto seleccionado
                      </div>
                      <div className="text-xs font-black text-slate-900 truncate">{product.name}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="px-2.5 py-1 rounded-lg bg-white hover:bg-emerald-50 text-slate-700 border border-slate-300 text-[11px] font-bold shrink-0 cursor-pointer"
                  >
                    Cambiar prenda
                  </button>
                </div>
              )}

              <RosterInlineFields
                product={product}
                genderModule={genderModule}
                roster={roster}
                onUpdateRoster={onUpdateRoster}
                activeRosterIndex={activeRosterIndex}
                onSelectRosterIndex={onSelectRosterIndex}
                onSwitchKitRole={onSwitchKitRole}
                includeGloves={includeGloves}
                glovesUnitPrice={glovesUnitPrice}
                onToggleIncludeGloves={onToggleIncludeGloves}
                showStagePreviewBtn={!isPreStudio}
                maxListHeightClass="max-h-[38dvh]"
                onToast={onToast}
              />

              {isPreStudio ? (
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleClose}
                    className="px-4 min-h-11 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 text-xs font-bold cursor-pointer shrink-0"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    id="btn-prestudio-next-step2"
                    onClick={() => setConfirmStep('confirm')}
                    className="flex-1 min-h-11 px-4 rounded-xl arza-btn-glass-green text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>Siguiente: Elegir Diseño</span>
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  id="btn-confirm-roster-modal"
                  onClick={handleClose}
                  className="w-full min-h-11 rounded-xl arza-btn-glass-green text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>
                    Confirmar Lista ({totals.totalUnits} {totals.totalUnits === 1 ? 'prenda' : 'prendas'})
                  </span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}
