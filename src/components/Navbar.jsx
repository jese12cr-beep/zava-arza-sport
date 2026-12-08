import React, { useEffect, useId, useRef, useState } from 'react';
import {
  ShoppingBag,
  Heart,
  Menu,
  FileText,
  Package,
} from 'lucide-react';
import ArzaLogo from './brand/ArzaLogo';

export default function Navbar({
  cartCount = 0,
  onOpenCart,
  onOpenStudio,
  galleryCount = 0,
  orderCount = 0,
  onOpenGallery,
  onOpenQuoteModal,
  onOpenSizeGuide,
  onOpenOrderTracking,
  onSelectCategory,
}) {
  const menuId = useId();
  const headerRef = useRef(null);
  const sentinelRef = useRef(null);
  const innerRef = useRef(null);
  const navListRef = useRef(null);
  const [isWide, setIsWide] = useState(false);
  const [fallbackOpen, setFallbackOpen] = useState(false);
  const [navHidden, setNavHidden] = useState(false);
  const lastScrollY = useRef(0);

  const supportsPopover =
    typeof HTMLElement !== 'undefined' && Object.hasOwn(HTMLElement.prototype, 'popover');

  useEffect(() => {
    const header = headerRef.current;
    const inner = innerRef.current;
    const list = navListRef.current;
    if (!header || !inner || !list) return undefined;

    let rafId = 0;

    const measureLayout = () => {
      const wasPopoverOpen =
        supportsPopover && typeof list.matches === 'function' && list.matches(':popover-open');

      header.classList.add('is-measuring');
      list.removeAttribute('popover');
      header.classList.add('is-wide');

      const fitsInline = inner.scrollWidth <= inner.clientWidth + 1;

      header.classList.toggle('is-wide', fitsInline);
      if (fitsInline) {
        list.removeAttribute('popover');
        setFallbackOpen(false);
      } else if (supportsPopover) {
        list.setAttribute('popover', 'auto');
        if (wasPopoverOpen) {
          try {
            list.showPopover();
          } catch {}
        }
      }

      setIsWide(fitsInline);

      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        header.classList.remove('is-measuring');
      });
    };

    measureLayout();

    const ro = new ResizeObserver(() => {
      measureLayout();
    });
    ro.observe(inner);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [supportsPopover]);

  useEffect(() => {
    const header = headerRef.current;
    const sentinel = sentinelRef.current;
    if (!header || !sentinel || typeof IntersectionObserver === 'undefined') return undefined;

    if (typeof CSS !== 'undefined' && CSS.supports('container-type: scroll-state')) {
      return undefined;
    }

    const obs = new IntersectionObserver(
      ([entry]) => {
        header.classList.toggle('is-stuck', !entry.isIntersecting);
      },
      { threshold: 0 }
    );
    obs.observe(sentinel);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      const list = navListRef.current;
      const menuOpen =
        fallbackOpen || (supportsPopover && list && list.matches(':popover-open'));

      if (menuOpen || y < 140) {
        setNavHidden(false);
      } else if (y > lastScrollY.current + 12) {
        setNavHidden(true);
      } else if (y < lastScrollY.current - 12) {
        setNavHidden(false);
      }
      lastScrollY.current = y;
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [fallbackOpen, supportsPopover]);

  const handleCloseCollapsedMenu = () => {
    const list = navListRef.current;
    if (supportsPopover && list && list.matches(':popover-open')) {
      try {
        list.hidePopover();
      } catch {}
    }
    setFallbackOpen(false);
  };

  const handleCategoryNav = (sport, gender) => {
    handleCloseCollapsedMenu();
    if (onSelectCategory) {
      onSelectCategory(sport, gender);
    }
  };

  const navItems = [
    { label: 'Caballero', sport: 'all', gender: 'men' },
    { label: 'Dama', sport: 'all', gender: 'women' },
    { label: 'Fútbol', sport: 'Fútbol', gender: 'all' },
    { label: 'Baloncesto', sport: 'Baloncesto', gender: 'all' },
    { label: 'Chaquetas', sport: 'Chaquetas', gender: 'all' },
    { label: 'E-Sports', sport: 'E-Sports', gender: 'all' },
    { label: 'Personalizar', isStudio: true },
  ];

  const handleNavClick = (item) => {
    if (item.isStudio) {
      handleCloseCollapsedMenu();
      onOpenStudio?.();
      return;
    }
    handleCategoryNav(item.sport, item.gender);
  };

  return (
    <>
      <div ref={sentinelRef} aria-hidden="true" className="h-px w-full -mb-px pointer-events-none" />
      <header
        ref={headerRef}
        className={`arza-site-header ${isWide ? 'is-wide' : ''} ${
          navHidden ? 'is-nav-hidden' : ''
        }`}
      >
        <div className="arza-header-surface">
          <div
            ref={innerRef}
            className="arza-header-inner max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-12 min-h-[60px] flex items-center justify-between gap-3 sm:gap-4"
          >
            {/* Marca ARZA SPORT a la izquierda sin recuadro */}
            <a
              href="#"
              aria-label="ARZA SPORT by Grupo Zava — Inicio"
              className="inline-flex items-center gap-2 shrink-0 py-1 group"
            >
              <ArzaLogo
                theme="light"
                variant="mark"
                decorative
                className="h-6 sm:h-7 w-auto shrink-0 transition-transform duration-200 group-hover:scale-105"
              />
              <span className="font-display-hero text-base sm:text-xl font-extrabold tracking-tight text-[var(--arza-ink,#111111)] uppercase">
                ARZA <span className="text-[var(--arza-accent-ink,#c24100)]">SPORT</span>
              </span>
            </a>

            {/* Navegación principal centrada (árbol único responsive) */}
            <nav aria-label="Navegación principal" className="flex items-center gap-1 sm:gap-2">
              <ul
                ref={navListRef}
                id={menuId}
                className={`arza-site-menu rounded-none sm:rounded-xl lg:rounded-none bg-white border border-[var(--arza-border,#e5e5e5)] lg:border-0 shadow-2xl lg:shadow-none p-4 lg:p-0 gap-1 text-[15px] font-medium text-[var(--arza-ink,#111111)] ${
                  !isWide && fallbackOpen ? 'is-fallback-open' : ''
                }`}
              >
                {navItems.map((item) => (
                  <li key={item.label}>
                    <button
                      type="button"
                      onClick={() => handleNavClick(item)}
                      className="w-full lg:w-auto text-left px-3 lg:px-1 min-h-11 lg:min-h-[60px] hover:text-[var(--arza-nav-hover,#c24100)] lg:border-b-2 lg:border-transparent lg:hover:border-[var(--arza-ink,#111111)] flex items-center transition-colors cursor-pointer"
                    >
                      {item.label}
                    </button>
                  </li>
                ))}

                {onOpenQuoteModal && (
                  <li className="arza-collapsed-only pt-2 mt-2 border-t border-[#E5E5E5] space-y-2">
                    <button
                      type="button"
                      onClick={() => {
                        handleCloseCollapsedMenu();
                        onOpenSizeGuide?.('sizes');
                      }}
                      className="w-full px-3 min-h-10 bg-[#F5F5F5] text-[#111111] text-sm font-medium rounded-full flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <span>Guía de Tallas XS–3XL</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        handleCloseCollapsedMenu();
                        onOpenOrderTracking?.();
                      }}
                      className="w-full px-3 min-h-10 bg-[#F5F5F5] text-[#111111] text-sm font-medium rounded-full flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Package className="w-4 h-4" aria-hidden="true" />
                      <span>Mis Pedidos{orderCount > 0 ? ` (${orderCount})` : ''}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        handleCloseCollapsedMenu();
                        onOpenQuoteModal();
                      }}
                      className="w-full px-3 min-h-11 bg-[#111111] text-white text-sm font-medium rounded-full flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <FileText className="w-4 h-4" aria-hidden="true" />
                      <span>Cotización de Club</span>
                    </button>
                  </li>
                )}
              </ul>
            </nav>

            {/* Controles derecha limpios: Mis Pedidos + Guardados + Bolsa + Menú móvil */}
            <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
              {onOpenOrderTracking && (
                <button
                  type="button"
                  onClick={onOpenOrderTracking}
                  aria-label={`Mis Pedidos (${orderCount})`}
                  title="Mis Pedidos"
                  className="hidden sm:inline-flex relative min-w-10 min-h-10 rounded-full items-center justify-center hover:bg-[#F5F5F5] text-[#111111] transition-colors cursor-pointer"
                >
                  <Package className="w-5 h-5" aria-hidden="true" />
                  {orderCount > 0 && (
                    <span className="absolute top-1 right-0.5 bg-[#FA5400] text-white text-[10px] font-bold w-4 h-4 flex items-center justify-center rounded-full tabular-nums-pro">
                      {orderCount}
                    </span>
                  )}
                </button>
              )}

              {onOpenGallery && (
                <button
                  type="button"
                  onClick={onOpenGallery}
                  aria-label={`Diseños guardados (${galleryCount})`}
                  className="relative min-w-10 min-h-10 rounded-full inline-flex items-center justify-center hover:bg-[#F5F5F5] text-[#111111] transition-colors cursor-pointer"
                >
                  <Heart className="w-5 h-5" aria-hidden="true" />
                  {galleryCount > 0 && (
                    <span className="absolute top-1 right-0.5 bg-[#111111] text-white text-[10px] font-bold w-4 h-4 flex items-center justify-center rounded-full tabular-nums-pro">
                      {galleryCount}
                    </span>
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={onOpenCart}
                aria-label={`Bolsa de pedido (${cartCount} artículos)`}
                className="relative min-w-10 min-h-10 rounded-full inline-flex items-center justify-center hover:bg-[#F5F5F5] text-[#111111] transition-colors cursor-pointer"
              >
                <ShoppingBag className="w-5 h-5" aria-hidden="true" />
                {cartCount > 0 && (
                  <span className="absolute top-1 right-0.5 bg-[#111111] text-white text-[10px] font-bold w-4 h-4 flex items-center justify-center rounded-full tabular-nums-pro">
                    {cartCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                popoverTarget={supportsPopover ? menuId : undefined}
                popoverTargetAction={supportsPopover ? 'toggle' : undefined}
                aria-controls={menuId}
                aria-expanded={!supportsPopover ? fallbackOpen : undefined}
                aria-label="Menú"
                onClick={() => {
                  if (!supportsPopover) {
                    setFallbackOpen((v) => !v);
                  }
                }}
                className="arza-menu-button min-w-10 min-h-10 rounded-full inline-flex items-center justify-center hover:bg-[#F5F5F5] text-[#111111] cursor-pointer"
              >
                <Menu className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </header>
    </>
  );
}
