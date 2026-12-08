import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  FolderHeart,
  Plus,
  Play,
  Copy,
  Trash2,
  Download,
  Calendar,
  Sparkles,
  Search,
  Check,
  Shirt,
  X,
} from 'lucide-react';
import {
  loadUserGallery,
  saveDesignToGallery,
  deleteDesignFromGallery,
  duplicateDesignInGallery,
} from '../../utils/userGalleryStore';
import {
  captureCanvasSnapshot,
  renderFallbackKitThumbnail,
} from '../../utils/orderHistoryStore';

export default function UserDesignGalleryModal({
  isOpen,
  onClose,
  currentDesign,
  currentProduct,
  currentRoster,
  unitPrice,
  totalUnits,
  totalPrice,
  onLoadDesignFromGallery,
  canvasSnapshotRef,
}) {
  const [gallery, setGallery] = useState([]);
  const [activeCategory, setActiveCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSavingCurrent, setIsSavingCurrent] = useState(false);
  const [customNameInput, setCustomNameInput] = useState('');
  const [savedSuccessMessage, setSavedSuccessMessage] = useState(null);
  const dialogRef = useRef(null);
  const uid = useId();

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (isOpen) {
      if (!dlg.open) dlg.showModal();
    } else if (dlg.open) {
      dlg.close();
    }
    const handleNativeClose = () => {
      if (isOpen) onClose?.();
    };
    const handleBackdropClick = (event) => {
      if (event.target !== dlg) return;
      const rect = dlg.getBoundingClientRect();
      const inside =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (!inside) dlg.close();
    };
    dlg.addEventListener('close', handleNativeClose);
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      dlg.addEventListener('click', handleBackdropClick);
    }
    return () => {
      dlg.removeEventListener('close', handleNativeClose);
      dlg.removeEventListener('click', handleBackdropClick);
    };
  }, [isOpen, onClose]);

  // Cargar galería al abrir o cuando ocurra un evento
  const refreshGallery = () => {
    setGallery(loadUserGallery());
  };

  useEffect(() => {
    if (isOpen) {
      refreshGallery();
      setCustomNameInput(
        `Mi ${currentProduct?.name || 'Equipación'} - ${new Date().toLocaleDateString('es-MX', {
          day: '2-digit',
          month: 'short',
        })}`
      );
    }
  }, [isOpen, currentProduct]);

  useEffect(() => {
    const handleUpdate = () => refreshGallery();
    window.addEventListener('arza_gallery_updated', handleUpdate);
    return () => window.removeEventListener('arza_gallery_updated', handleUpdate);
  }, []);

  const filteredItems = useMemo(() => {
    return gallery.filter((item) => {
      const matchCat = activeCategory === 'all' || item.category === activeCategory;
      const matchQuery =
        !searchQuery ||
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.productName.toLowerCase().includes(searchQuery.toLowerCase());
      return matchCat && matchQuery;
    });
  }, [gallery, activeCategory, searchQuery]);

  const handleSaveLiveKit = () => {
    let thumb = captureCanvasSnapshot(canvasSnapshotRef);
    if (!thumb) {
      thumb = renderFallbackKitThumbnail({
        title: customNameInput || currentProduct?.name || 'Equipación ARZA',
        productName: currentProduct?.name || 'Jersey Técnico',
        patternName: currentDesign?.patternId || 'Personalizado',
        colors: [
          currentDesign?.colorZones?.primary?.hex,
          currentDesign?.colorZones?.secondary?.hex,
          currentDesign?.colorZones?.accents?.hex,
        ],
      });
    }

    const sportRaw = (currentProduct?.sport || '').toLowerCase();
    const mappedCategory = sportRaw.includes('basket')
      ? 'basket'
      : sportRaw.includes('e-sport')
      ? 'esports'
      : sportRaw.includes('chaqueta')
      ? 'chaquetas'
      : 'futbol';

    const saved = saveDesignToGallery({
      name: customNameInput,
      design: currentDesign,
      productModelId: currentProduct?.id,
      productName: currentProduct?.name,
      category: currentProduct?.category || mappedCategory,
      roster: currentRoster,
      unitPrice,
      totalUnits,
      totalPrice,
      thumbnail: thumb,
    });

    if (saved) {
      setIsSavingCurrent(false);
      setSavedSuccessMessage('¡Equipación guardada en tu galería!');
      setTimeout(() => setSavedSuccessMessage(null), 3000);
      refreshGallery();
    }
  };

  const handleDuplicate = (id) => {
    duplicateDesignInGallery(id);
    refreshGallery();
  };

  const handleDelete = (id, name) => {
    deleteDesignFromGallery(id);
    refreshGallery();
    setSavedSuccessMessage(`Diseño "${name}" eliminado.`);
    setTimeout(() => setSavedSuccessMessage(null), 2500);
  };

  const handleDownloadPoster = (item) => {
    const url =
      item.thumbnail ||
      renderFallbackKitThumbnail({
        title: item.name,
        productName: item.productName,
        patternName: item.design?.patternId || 'Personalizado',
        colors: item.colorPalette || ['#111111', '#fa5400', '#ffffff'],
      });
    if (!url) return;
    const a = document.createElement('a');
    a.download = `ARZA_SPORT_${item.name.replace(/\s+/g, '_')}.png`;
    a.href = url;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      onCancel={(e) => {
        e.preventDefault();
        e.currentTarget?.close();
        onClose?.();
      }}
      aria-labelledby={`${uid}-gallery-title`}
      className="p-0 w-[min(95vw,64rem)] h-[90dvh] bg-white text-slate-900 rounded-3xl shadow-2xl border border-slate-200 m-auto overflow-hidden backdrop:bg-slate-950/75 backdrop:backdrop-blur-xs"
    >
      <div className="h-full flex flex-col overflow-hidden">
        {/* Cabecera clara coherente con la tienda ARZA SPORT */}
        <div className="px-4 sm:px-6 py-4 bg-white border-b border-slate-200 flex items-center justify-between shrink-0 gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl arza-btn-glass-green flex items-center justify-center shrink-0">
              <FolderHeart className="w-5 h-5 text-white" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 id={`${uid}-gallery-title`} className="text-base sm:text-lg font-black tracking-tight text-slate-900 uppercase truncate">
                  Mi Galería de Diseños
                </h2>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 border border-emerald-200">
                  {gallery.length} {gallery.length === 1 ? 'Guardado' : 'Guardados'}
                </span>
              </div>
              <p className="text-xs text-slate-600 hidden sm:block truncate">
                Tus equipaciones personalizadas guardadas con memoria de colores, escudos y tallas.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsSavingCurrent(true)}
              className="px-3.5 py-2 rounded-xl arza-btn-glass-green text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">Guardar diseño actual</span>
              <span className="sm:hidden">Guardar</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar galería de diseños"
              className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-950 flex items-center justify-center transition-colors cursor-pointer"
              title="Cerrar galería"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Notificación Toast */}
        {savedSuccessMessage && (
          <div className="px-4 py-2 bg-emerald-600 text-white font-bold text-xs flex items-center justify-center gap-2 shrink-0">
            <Check className="w-4 h-4" aria-hidden="true" />
            <span>{savedSuccessMessage}</span>
          </div>
        )}

        {/* Formulario desplegable para guardar el diseño activo */}
        {isSavingCurrent && (
          <div className="px-4 sm:px-6 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
            <div className="flex-1">
              <label htmlFor={`${uid}-save-name`} className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block mb-1">
                Nombre de esta equipación:
              </label>
              <input
                id={`${uid}-save-name`}
                type="text"
                value={customNameInput}
                onChange={(e) => setCustomNameInput(e.target.value)}
                placeholder="Ej. Kit Titular Torneo 2026..."
                className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-900 text-xs font-bold placeholder-slate-400 focus:outline-hidden focus:border-emerald-600"
              />
            </div>
            <div className="flex items-center gap-2 pt-2 sm:pt-4">
              <button
                type="button"
                onClick={handleSaveLiveKit}
                className="flex-1 sm:flex-initial px-4 py-2 rounded-xl arza-btn-glass-green text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4" aria-hidden="true" />
                <span>Confirmar y Guardar</span>
              </button>
              <button
                type="button"
                onClick={() => setIsSavingCurrent(false)}
                className="px-3 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          </div>
        )}

        {/* Filtros y buscador */}
        <div className="px-4 sm:px-6 py-3 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
            {[
              { id: 'all', label: 'Todos' },
              { id: 'futbol', label: 'Fútbol' },
              { id: 'basket', label: 'Baloncesto' },
              { id: 'esports', label: 'E-Sports' },
              { id: 'chaquetas', label: 'Chaquetas' },
            ].map((cat) => (
              <button
                key={cat.id}
                type="button"
                aria-pressed={activeCategory === cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  activeCategory === cat.id
                    ? 'arza-btn-glass-green'
                    : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
            <input
              type="text"
              aria-label="Buscar en mis diseños"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar en mis diseños..."
              className="w-full sm:w-64 pl-9 pr-3 py-1.5 rounded-xl bg-white border border-slate-300 text-xs text-slate-900 placeholder-slate-400 focus:outline-hidden focus:border-emerald-600"
            />
          </div>
        </div>

        {/* Grid de diseños */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-100/70">
          {filteredItems.length === 0 ? (
            <div className="h-full min-h-[300px] flex flex-col items-center justify-center text-center p-6 space-y-4">
              <div className="w-20 h-20 rounded-3xl bg-white border border-slate-200 flex items-center justify-center shadow-xs">
                <Shirt className="w-10 h-10 text-emerald-700" aria-hidden="true" />
              </div>
              <div className="max-w-md space-y-1.5">
                <h3 className="text-base font-black text-slate-900 uppercase tracking-wide">
                  Tu vestidor está vacío
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Crea tu primera equipación personalizada en el configurador 3D y pulsa «Guardar diseño actual» para tenerla siempre a mano.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsSavingCurrent(true)}
                className="px-5 py-2.5 rounded-xl arza-btn-glass-green text-xs font-bold uppercase tracking-wider flex items-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Guardar la prenda actual</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {filteredItems.map((item) => {
                const thumbSrc =
                  item.thumbnail ||
                  renderFallbackKitThumbnail({
                    title: item.name,
                    productName: item.productName,
                    patternName: item.design?.patternId || 'Personalizado',
                    colors: item.colorPalette || ['#111111', '#fa5400', '#ffffff'],
                  });
                return (
                <div
                  key={item.id}
                  className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-xs hover:border-emerald-400 transition-all flex flex-col group"
                >
                  {/* Escenario de Miniatura */}
                  <div className="relative aspect-4/3 bg-gradient-to-b from-slate-50 to-slate-100 border-b border-slate-200 flex items-center justify-center p-3 overflow-hidden">
                    <img
                      src={thumbSrc}
                      alt={item.name}
                      className="max-h-full max-w-full object-contain drop-shadow-md transition-transform duration-300 group-hover:scale-105"
                    />

                    {/* Paleta de Colores en miniatura */}
                    <div className="absolute bottom-2 left-2 flex items-center gap-1 bg-white/90 backdrop-blur-sm p-1 rounded-lg border border-slate-200 shadow-2xs">
                      {(item.colorPalette || []).map((hex, i) => (
                        <span
                          key={i}
                          style={{ backgroundColor: hex }}
                          className="w-3.5 h-3.5 rounded-full border border-black/20 inline-block"
                        />
                      ))}
                    </div>

                    {/* Tag de Categoría */}
                    <span className="absolute top-2 right-2 px-2 py-0.5 rounded-md bg-slate-900 text-white text-[10px] font-bold uppercase">
                      {item.category}
                    </span>
                  </div>

                  {/* Datos del Diseño */}
                  <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                    <div>
                      <h3 className="text-sm font-black text-slate-900 leading-tight truncate" title={item.name}>
                        {item.name}
                      </h3>
                      <p className="text-[11px] text-slate-600 mt-0.5 truncate">
                        {item.productName}
                      </p>
                      <div className="flex items-center gap-2 mt-2 text-[10px] text-slate-500">
                        <span className="flex items-center gap-1 font-mono">
                          <Calendar className="w-3 h-3 text-slate-400" aria-hidden="true" />
                          {new Date(item.savedAt).toLocaleDateString('es-MX', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </span>
                        <span aria-hidden="true">•</span>
                        <span className="font-bold text-slate-700">
                          {item.totalUnits} {item.totalUnits === 1 ? 'ud.' : 'uds.'}
                        </span>
                      </div>
                    </div>

                    {/* Acciones del Diseño */}
                    <div className="space-y-2 pt-1 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => {
                          onLoadDesignFromGallery?.(item);
                          onClose();
                        }}
                        className="w-full py-2.5 px-3 rounded-xl arza-btn-glass-green font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                        <span>Cargar en Visor 3D</span>
                      </button>

                      <div className="grid grid-cols-3 gap-1">
                        <button
                          type="button"
                          onClick={() => handleDuplicate(item.id)}
                          className="py-1.5 px-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer transition-colors"
                          title="Duplicar este diseño"
                        >
                          <Copy className="w-3 h-3" aria-hidden="true" />
                          <span>Copiar</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownloadPoster(item)}
                          className="py-1.5 px-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer transition-colors"
                          title="Descargar captura del uniforme"
                        >
                          <Download className="w-3 h-3" aria-hidden="true" />
                          <span>Póster</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id, item.name)}
                          className="py-1.5 px-2 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer transition-colors"
                          title="Eliminar de mi galería"
                        >
                          <Trash2 className="w-3 h-3" aria-hidden="true" />
                          <span>Borrar</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer Informativo */}
        <div className="px-4 sm:px-6 py-2.5 bg-white border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-600 shrink-0">
          <span className="flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#C24100]" aria-hidden="true" />
            <span>Almacenamiento local persistente • Tus bocetos se conservan en este navegador</span>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="text-emerald-800 hover:underline font-bold cursor-pointer"
          >
            Volver al Estudio
          </button>
        </div>

      </div>
    </dialog>
  );
}
