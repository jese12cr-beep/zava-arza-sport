import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  FolderHeart,
  Layers,
  Lock,
  Plus,
  RefreshCw,
  Shield,
  ShieldCheck,
  Sparkles,
  Trash2,
  Type,
  Upload,
  Users,
  Wand2,
  X,
} from 'lucide-react';
import ArzaLogo from '../brand/ArzaLogo';
import FabricSwatchThumb from '../brand/FabricSwatchThumb';
import ProductThumb from '../brand/ProductThumb';
import FishPatternThumb from './FishPatternThumb';
import RosterInlineFields from './RosterInlineFields';
import StepColorHslPicker from './StepColorHslPicker';
import CrestStudioGeneratorCard from './CrestStudioGeneratorCard';
import { getProductMedia } from '../../data/productMediaRegistry';
import {
  COLOR_HARMONY_SUGGESTIONS,
  ENGINE_PRODUCTS,
  FABRIC_WEAVES,
  GLOVE_CUT_STYLES,
  GLOVE_PAIR_UNIT_PRICE,
  SPORT_FONTS,
  TEXT_EFFECT_PRESETS,
  VECTOR_CREST_PRESETS,
  VOLUME_TIERS,
  ZONE_SURFACE_PATTERNS,
  calculateStudioGrandTotal,
  computeOwayoAutoContrastHex,
  sortRosterForDisplay,
} from '../../engine/core/designStore';
import { getPartSpec } from '../../engine/core/boundingBoxMath';

function wizardRangeVars(val, min, max) {
  return {
    '--attr-min': min,
    '--attr-max': max,
    '--control-value': val,
  };
}

const WIZARD_STEPS = [
  {
    step: 1,
    shortLabel: 'Lista y Modelo',
    title: 'Paso 1 · Jugadores, Nombres, Tallas y Modelo',
    subtitle: 'Arma primero la lista de jugadores, asignación de portero, tallas y confirma tu modelo antes de abrir el modelador 3D.',
  },
  {
    step: 2,
    shortLabel: 'Diseño',
    title: 'Paso 2 · Elegir Diseño y Tela',
    subtitle: 'Escoge el diseño visual, cuello y tela deportiva.',
  },
  {
    step: 3,
    shortLabel: 'Colores',
    title: 'Paso 3 · Paletas y Color HSL',
    subtitle: 'Elige combinaciones listas o ajusta cada color en HSL libre.',
  },
  {
    step: 4,
    shortLabel: 'Logos y Texto',
    title: 'Paso 4 · Logotipos, Tipografías y Pedido',
    subtitle: 'Sube o genera escudos sin fondo, elige efectos de letra y confirma.',
  },
];

const EXTRA_CONCEPT_PILLS = [
  { id: 'Chaquetas', label: 'Chaquetas' },
  { id: 'E-Sports', label: 'E-Sports' },
  { id: 'all', label: 'Ver Todos' },
];

const FONT_CATEGORY_PILLS = [
  'Todas',
  'Fútbol Pro',
  'Basket & Colegial',
  'Stencil & Urbano',
  'Velocidad & Moderno',
  'Futurista & E-Sports',
];

const ACTIVE_APPAREL_PRODUCTS = ENGINE_PRODUCTS.filter(
  (prod) => prod.garmentCategory !== 'accessory'
);

const ACTIVE_FABRIC_WEAVES = FABRIC_WEAVES;

const GENDER_EQUIVALENT_MAP = {
  men: {
    futbol_jersey_f3w_women: 'futbol_jersey_pro_vneck',
    basketball_b7w_epic_women: 'basketball_b6_hero',
    basketball_shorts_bp7w_women: 'basketball_shorts_bp6',
    jacket_softshell_601w_women: 'jacket_softshell_601m_men',
  },
  women: {
    futbol_jersey_pro_vneck: 'futbol_jersey_f3w_women',
    basketball_b6_hero: 'basketball_b7w_epic_women',
    basketball_shorts_bp6: 'basketball_shorts_bp7w_women',
    jacket_softshell_601m_men: 'jacket_softshell_601w_women',
  },
};

const DORSAL_QUICK_COLORS = [
  { hex: '#ffffff', label: 'Blanco' },
  { hex: '#111111', label: 'Carbón' },
  { hex: '#fa5400', label: 'Naranja ARZA' },
  { hex: '#facc15', label: 'Amarillo' },
  { hex: '#059669', label: 'Esmeralda' },
  { hex: '#dc2626', label: 'Rojo' },
];

/**
 * Panel asistente en 4 pasos secuenciales para clientes ARZA SPORT.
 * Renderiza estrictamente solo el paso activo para evitar saturación visual y mantener limpio el orden de tabulación.
 */
export default function GuidedStepWizardPanel({
  wizardStep,
  onStepChange,
  design,
  goalkeeperDesign,
  glovesDesign,
  activeKitRole = 'field',
  includeGloves = true,
  onSwitchKitRole,
  onCommitGlovesDesign,
  onToggleIncludeGloves,
  currentProduct,
  pairedProduct,
  genderModule,
  onChangeGenderModule,
  onSwitchProduct,
  onSyncPairedColors,
  availableFishDesigns,
  patternCategoryFilter,
  onChangePatternCategoryFilter,
  onSelectDesignCut,
  onCommitDesign,
  activeColorZone,
  onChangeActiveColorZone,
  onUpdateColorZone,
  onApplyColorHarmony,
  essentialColors,
  droppablePanels,
  logoDecals,
  textDecals,
  artworkRegistry = {},
  activePlayer,
  roster,
  activeRosterIndex,
  onSelectRosterIndex,
  onUpdateRoster,
  rosterComposition: propRosterComp,
  totalUnits,
  unitPrice,
  totalPrice: _totalPrice,
  glovesTotal = 0,
  grandTotalPrice,
  currentTierLabel: _currentTierLabel,
  onFilesSelected,
  onAddPresetCrest,
  onUpdateDecal,
  onDeleteDecal,
  onUpdateVariableSlot,
  onUpdateVariableSlotsBatch,
  onAddQuickText,
  onOpenRosterModal,
  onSaveDraft,
  onFinishOrder,
  activeCameraPreset,
  onCameraFocus,
  onSwitchToProMode,
  isFullStageStep1 = false,
  onToast,
}) {
  const [conceptOverride, setConceptOverride] = useState(null); // null => sigue deporte del modelo activo, 'all' => ver todos
  const [showAllGenders, setShowAllGenders] = useState(false);
  const [fontCatFilter, setFontCatFilter] = useState('Todas');
  const [customTextDraft, setCustomTextDraft] = useState('');
  const [isDragOverUpload, setIsDragOverUpload] = useState(false);
  const [pendingStepConfirm, setPendingStepConfirm] = useState(null);

  const stepHeadingRef = useRef(null);
  const didUserSwitchStepRef = useRef(false);
  const localFileInputRef = useRef(null);
  const confirmDialogRef = useRef(null);

  const logoInputId = useId();
  const customColorId = useId();
  const dorsalColorId = useId();
  const dorsalColor2Id = useId();
  const sampleNameId = useId();
  const sampleNumberId = useId();
  const customTextInputId = useId();
  const gloveCrestToggleId = useId();
  const gloveStrapNameToggleId = useId();
  const confirmTitleId = useId();
  const isSoccerProduct = !currentProduct || currentProduct.sport === 'Fútbol';
  const activeConcept = conceptOverride === 'all' ? 'all' : currentProduct?.sport || 'Fútbol';
  const isEditingGloves = isSoccerProduct && activeKitRole === 'gloves';
  const isEditingKeeper = isSoccerProduct && activeKitRole === 'goalkeeper';
  const unifiedTotals = useMemo(
    () =>
      calculateStudioGrandTotal({
        roster,
        product: currentProduct,
        unitPrice,
        includeGloves,
        glovesUnitPrice: glovesDesign?.unitPrice || GLOVE_PAIR_UNIT_PRICE,
      }),
    [roster, currentProduct, unitPrice, includeGloves, glovesDesign?.unitPrice]
  );
  const displayGrandTotal = isSoccerProduct
    ? Number.isFinite(grandTotalPrice)
      ? grandTotalPrice
      : unifiedTotals.grandTotal
    : unifiedTotals.grandTotal;

  const isShorts = ['football_shorts', 'basketball_shorts'].includes(currentProduct?.garmentShape);
  const isJacket = currentProduct?.garmentCategory === 'jacket';
  const visibleFabricWeaves = useMemo(
    () =>
      isJacket
        ? ACTIVE_FABRIC_WEAVES
        : ACTIVE_FABRIC_WEAVES.filter((w) => w.id !== 'k_tex_wind'),
    [isJacket]
  );
  const isAccessory = currentProduct?.renderMode === 'FAUX_3D_LAYERED_WEBP';
  const hasCollar =
    !isShorts && !isAccessory && !isJacket && currentProduct?.garmentShape !== 'basketball_tank';
  const hasSleeves =
    Boolean(design?.colorZones?.sleeves) &&
    !['basketball_tank', 'football_shorts', 'basketball_shorts'].includes(
      currentProduct?.garmentShape
    );

  const currentStepMeta = WIZARD_STEPS.find((s) => s.step === wizardStep) || WIZARD_STEPS[0];

  useEffect(() => {
    if (didUserSwitchStepRef.current) {
      didUserSwitchStepRef.current = false;
      stepHeadingRef.current?.focus();
    }
  }, [wizardStep]);

  const requestStepTransition = (nextStep) => {
    const clamped = Math.max(1, Math.min(4, nextStep));
    if (clamped === wizardStep) return;
    if (clamped < wizardStep) {
      didUserSwitchStepRef.current = true;
      onStepChange(clamped);
      if (!isAccessory) {
        onCameraFocus?.(clamped === 4 ? 'front' : 'three_quarter');
      }
      return;
    }
    setPendingStepConfirm({
      targetStep: clamped,
      direction: 'next',
    });
  };

  const executeConfirmedStepTransition = () => {
    if (!pendingStepConfirm) return;
    const clamped = pendingStepConfirm.targetStep;
    const leavingStep1 = wizardStep === 1 && clamped === 2;
    setPendingStepConfirm(null);
    didUserSwitchStepRef.current = true;
    if (leavingStep1 && isSoccerProduct && activeKitRole !== 'field') {
      onSwitchKitRole?.('field');
    }
    onStepChange(clamped);
    if (!isAccessory) {
      onCameraFocus?.(clamped === 4 ? 'front' : 'three_quarter');
    }
  };

  useEffect(() => {
    const dlg = confirmDialogRef.current;
    if (!dlg) return;
    if (pendingStepConfirm) {
      if (!dlg.open) dlg.showModal();
    } else if (dlg.open) {
      dlg.close();
    }
    const handleNativeClose = () => {
      setPendingStepConfirm(null);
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
  }, [pendingStepConfirm]);

  const handleToggleGender = (targetGender) => {
    if (targetGender === 'all') {
      setShowAllGenders(true);
      return;
    }
    setShowAllGenders(false);
    onChangeGenderModule(targetGender);
    const mappedId = GENDER_EQUIVALENT_MAP[targetGender]?.[design.productModelId];
    if (mappedId && mappedId !== design.productModelId) {
      onSwitchProduct(mappedId);
      onToast?.(targetGender === 'women' ? 'Corte Dama aplicado' : 'Corte Caballero aplicado');
    }
  };

  const handleSelectConcept = (conceptId) => {
    setConceptOverride(null);
    setShowAllGenders(false);
    const isWomen = genderModule === 'women';
    if (conceptId === 'Fútbol') {
      onSwitchProduct(isWomen ? 'futbol_jersey_f3w_women' : 'futbol_jersey_pro_vneck');
      onSwitchKitRole?.('field');
      onToast?.('Concepto Fútbol Pro seleccionado');
    } else if (conceptId === 'Baloncesto') {
      onSwitchProduct(isWomen ? 'basketball_b7w_epic_women' : 'basketball_b6_hero');
      onSwitchKitRole?.('field');
      onToast?.('Concepto Baloncesto seleccionado');
    } else if (conceptId === 'Chaquetas') {
      onSwitchProduct(isWomen ? 'jacket_softshell_601w_women' : 'jacket_softshell_601m_men');
      onSwitchKitRole?.('field');
    } else if (conceptId === 'E-Sports') {
      onSwitchProduct('esports_pro_jersey');
      onSwitchKitRole?.('field');
    }
  };

  const genderFilteredProducts = useMemo(
    () =>
      ACTIVE_APPAREL_PRODUCTS.filter((prod) => {
        if (showAllGenders) return true;
        if (prod.sport === 'E-Sports') return true;
        if (genderModule === 'women' && prod.id === 'football_shorts_fp3') return true;
        if (prod.gender && prod.gender !== genderModule) return false;
        return true;
      }),
    [showAllGenders, genderModule]
  );

  const sportCounts = useMemo(() => {
    const counts = { all: genderFilteredProducts.length };
    for (const prod of genderFilteredProducts) {
      counts[prod.sport] = (counts[prod.sport] || 0) + 1;
    }
    return counts;
  }, [genderFilteredProducts]);

  const step1Products = useMemo(() => {
    if (activeConcept === 'all') return genderFilteredProducts;
    return genderFilteredProducts.filter((prod) => prod.sport === activeConcept);
  }, [genderFilteredProducts, activeConcept]);

  const maxClubDiscountPct = VOLUME_TIERS[VOLUME_TIERS.length - 1]?.discountPct || 35;
  const activeProductMedia = getProductMedia(currentProduct?.id);
  const activeClubMinPrice = +(
    (currentProduct?.basePrice || 0) *
    (1 - maxClubDiscountPct / 100)
  ).toFixed(2);

  const step2Categories = useMemo(() => {
    const counts = new Map();
    for (const d of availableFishDesigns) {
      const cat = d.category || 'Clásico';
      counts.set(cat, (counts.get(cat) || 0) + 1);
    }
    const ordered = ['Portero Pro', 'Clásico', 'Moderno', 'Rayas', 'Geométrico', 'Degradado', 'Minimalista'];
    const dynamicCats = [
      ...ordered.filter((c) => counts.has(c)),
      ...[...counts.keys()].filter((c) => !ordered.includes(c)),
    ];
    return [
      { id: 'Todos', label: 'Todos', count: availableFishDesigns.length },
      ...dynamicCats.map((cat) => ({ id: cat, label: cat, count: counts.get(cat) })),
    ];
  }, [availableFishDesigns]);

  const activePatternCategory = step2Categories.some((c) => c.id === patternCategoryFilter)
    ? patternCategoryFilter
    : 'Todos';

  const filteredStep2Designs = useMemo(() => {
    if (activePatternCategory === 'Todos') return availableFishDesigns;
    return availableFishDesigns.filter(
      (d) => (d.category || 'Clásico') === activePatternCategory
    );
  }, [availableFishDesigns, activePatternCategory]);

  const activeFishMeta =
    availableFishDesigns.find((d) => d.id === design.patternId) || availableFishDesigns[0];

  const zoneLetterToHex = (letter) => {
    if (letter === 'A') return design.colorZones?.primary?.hex || '#111111';
    if (letter === 'B') return design.colorZones?.secondary?.hex || '#fa5400';
    if (letter === 'C') return design.colorZones?.accents?.hex || '#ffffff';
    return design.colorZones?.quaternary?.hex || '#757575';
  };

  const garmentShape = currentProduct?.garmentShape;

  const hasFourthZone = Boolean(activeFishMeta?.baseColors?.includes('D'));

  const visibleZoneButtons = useMemo(() => {
    if (isEditingGloves && glovesDesign?.colorZones) {
      const gc = glovesDesign.colorZones;
      return [
        { id: 'palm', label: 'Palma Látex', hex: gc.palm?.hex || '#ffffff' },
        { id: 'primary', label: 'Dorso Guante', hex: gc.primary?.hex || '#111111' },
        { id: 'accents', label: 'Acentos / Dedos', hex: gc.accents?.hex || '#fa5400' },
        { id: 'strap', label: 'Cinta Muñequera', hex: gc.strap?.hex || '#059669' },
        { id: 'strapText', label: 'Texto Cinta', hex: gc.strapText?.hex || '#ffffff' },
      ];
    }
    const list = [
      { id: 'primary', label: 'Principal', hex: design.colorZones.primary?.hex || '#111111' },
      { id: 'secondary', label: 'Segundo color', hex: design.colorZones.secondary?.hex || '#fa5400' },
      { id: 'accents', label: 'Contorno / Detalles', hex: design.colorZones.accents?.hex || '#ffffff' },
    ];
    if (hasFourthZone) {
      list.push({
        id: 'quaternary',
        label: 'Cuarto color',
        hex: design.colorZones.quaternary?.hex || '#757575',
      });
    }
    if (!isShorts) {
      list.push({
        id: 'collar',
        label: garmentShape === 'basketball_tank' ? 'Ribetes / Sisa' : 'Cuello',
        hex:
          design.colorZones.collar?.hex ||
          design.colorZones.accents?.hex ||
          design.colorZones.primary?.hex ||
          '#fa5400',
      });
    }
    if (hasSleeves) {
      list.push({
        id: 'sleeves',
        label: 'Mangas',
        hex: design.colorZones.sleeves?.hex || '#111111',
      });
    }
    return list;
  }, [
    isEditingGloves,
    glovesDesign?.colorZones,
    design.colorZones,
    garmentShape,
    hasSleeves,
    isShorts,
    hasFourthZone,
  ]);

  const safeActiveColorZone = visibleZoneButtons.some((z) => z.id === activeColorZone)
    ? activeColorZone
    : visibleZoneButtons[0]?.id || 'primary';
  const activeZoneColorObj = isEditingGloves
    ? glovesDesign?.colorZones?.[safeActiveColorZone] || glovesDesign?.colorZones?.primary
    : design.colorZones?.[safeActiveColorZone] || design.colorZones?.primary;

  const updateActiveColorZoneUnified = (zoneKey, colorObj, recordHistory = false) => {
    if (isEditingGloves && glovesDesign) {
      onCommitGlovesDesign?.(
        {
          ...glovesDesign,
          colorZones: {
            ...glovesDesign.colorZones,
            [zoneKey]: {
              hex: colorObj.hex,
              pantone: colorObj.pantone || 'PMS Custom',
              code: colorObj.code || colorObj.name || 'Custom',
            },
          },
        },
        recordHistory
      );
      return;
    }
    onUpdateColorZone?.(zoneKey, colorObj, recordHistory);
  };

  const spotOptions = useMemo(() => {
    if (isShorts) {
      return [
        { id: 'leg_right', label: 'Muslo Der.' },
        { id: 'leg_left', label: 'Muslo Izq.' },
        { id: 'side_right', label: 'Costado Der.' },
        { id: 'side_left', label: 'Costado Izq.' },
      ];
    }
    const spots = [
      { id: 'chest_left', label: 'Pecho Izq.' },
      { id: 'chest_center', label: 'Centro' },
      { id: 'back_top', label: 'Espalda' },
    ];
    if (hasSleeves) {
      spots.push({ id: 'sleeve_right', label: 'Manga Der.' });
      spots.push({ id: 'sleeve_left', label: 'Manga Izq.' });
    }
    return spots;
  }, [isShorts, hasSleeves]);

  const placeDecalPresetSpot = (decal, spotKey) => {
    const pickPanel = (preferred) =>
      droppablePanels.some((p) => p.panelId === preferred)
        ? preferred
        : droppablePanels[0]?.panelId || 'front';

    let targetPanel = pickPanel('front');
    let sp = getPartSpec(design.productModelId, targetPanel);
    let u = sp.snapCenterU ?? 0.5;
    let v = sp.defaultPlaceV ?? 0.34;
    let camera = 'front';

    if (spotKey === 'leg_right') {
      targetPanel = pickPanel('right_leg');
      sp = getPartSpec(design.productModelId, targetPanel);
      u = sp.snapAxesU?.[0]?.u ?? sp.snapCenterU ?? 0.749;
      v = sp.defaultPlaceV ?? 0.67;
      camera = 'front';
    } else if (spotKey === 'leg_left') {
      targetPanel = pickPanel('left_leg');
      sp = getPartSpec(design.productModelId, targetPanel);
      u = sp.snapAxesU?.[0]?.u ?? sp.snapCenterU ?? 0.251;
      v = sp.defaultPlaceV ?? 0.67;
      camera = 'front';
    } else if (spotKey === 'side_right') {
      targetPanel = pickPanel('right_leg');
      sp = getPartSpec(design.productModelId, targetPanel);
      u = sp.snapAxesU?.[1]?.u ?? 0.298;
      v = 0.54;
      camera = 'right_sleeve';
    } else if (spotKey === 'side_left') {
      targetPanel = pickPanel('left_leg');
      sp = getPartSpec(design.productModelId, targetPanel);
      u = sp.snapAxesU?.[1]?.u ?? 0.702;
      v = 0.54;
      camera = 'left_sleeve';
    } else if (spotKey === 'chest_center') {
      targetPanel = pickPanel('front');
      sp = getPartSpec(design.productModelId, targetPanel);
      u = sp.snapCenterU ?? 0.5;
      v = 0.44;
      camera = 'front';
    } else if (spotKey === 'back_top') {
      targetPanel = pickPanel('back');
      sp = getPartSpec(design.productModelId, targetPanel);
      u = sp.snapCenterU ?? 0.5;
      v = 0.22;
      camera = 'back';
    } else if (spotKey === 'sleeve_right') {
      targetPanel = pickPanel('right_arm');
      sp = getPartSpec(design.productModelId, targetPanel);
      u = sp.snapCenterU ?? 0.555;
      v = sp.defaultPlaceV ?? 0.56;
      camera = 'right_sleeve';
    } else if (spotKey === 'sleeve_left' || spotKey === 'sleeve') {
      targetPanel = pickPanel('left_arm');
      sp = getPartSpec(design.productModelId, targetPanel);
      u = sp.snapCenterU ?? 0.445;
      v = sp.defaultPlaceV ?? 0.56;
      camera = 'left_sleeve';
    } else {
      targetPanel = droppablePanels.some((p) => p.panelId === 'front_left')
        ? 'front_left'
        : pickPanel('front');
      sp = getPartSpec(design.productModelId, targetPanel);
      u = targetPanel === 'front_left' ? 0.38 : 0.645;
      v = 0.26;
      camera = 'front';
    }

    onUpdateDecal(
      decal.id,
      {
        panel: targetPanel,
        centerMm: {
          x: +(sp.widthMm * u).toFixed(1),
          y: +(sp.heightMm * v).toFixed(1),
        },
      },
      true
    );
    if (!isAccessory) onCameraFocus?.(camera);
  };

  const isSpotActiveForDecal = (decal, spotKey) => {
    const sp = getPartSpec(design.productModelId, decal.panel || 'front');
    const relU = sp?.widthMm ? (decal.centerMm?.x ?? 0) / sp.widthMm : 0.5;
    if (spotKey === 'chest_left') return decal.panel === 'front' && relU > 0.56;
    if (spotKey === 'chest_center') return decal.panel === 'front' && relU <= 0.56;
    if (spotKey === 'back_top') return decal.panel === 'back';
    if (spotKey === 'sleeve_right') return decal.panel === 'right_arm';
    if (spotKey === 'sleeve_left') return decal.panel === 'left_arm';
    if (spotKey === 'leg_right') {
      return decal.panel === 'right_leg' && (!sp?.snapAxesU?.[1] || Math.abs(relU - sp.snapAxesU[0].u) <= Math.abs(relU - sp.snapAxesU[1].u));
    }
    if (spotKey === 'side_right') {
      return decal.panel === 'right_leg' && sp?.snapAxesU?.[1] && Math.abs(relU - sp.snapAxesU[1].u) < Math.abs(relU - sp.snapAxesU[0].u);
    }
    if (spotKey === 'leg_left') {
      return decal.panel === 'left_leg' && (!sp?.snapAxesU?.[1] || Math.abs(relU - sp.snapAxesU[0].u) <= Math.abs(relU - sp.snapAxesU[1].u));
    }
    if (spotKey === 'side_left') {
      return decal.panel === 'left_leg' && sp?.snapAxesU?.[1] && Math.abs(relU - sp.snapAxesU[1].u) < Math.abs(relU - sp.snapAxesU[0].u);
    }
    return false;
  };

  const applyDorsalColor = (hex, recordHistory = true) => {
    const contrastOutline = computeOwayoAutoContrastHex(hex);
    if (onUpdateVariableSlotsBatch) {
      if (isShorts) {
        onUpdateVariableSlotsBatch(
          { playerNumberShorts: { fillHex: hex, outlineHex: contrastOutline } },
          recordHistory
        );
      } else {
        onUpdateVariableSlotsBatch(
          {
            playerNumberBack: { fillHex: hex, outlineHex: contrastOutline },
            playerNameBack: { fillHex: hex, outlineHex: contrastOutline },
            playerNumberFront: { fillHex: hex, outlineHex: contrastOutline },
            playerNumberSleeve: { fillHex: hex, outlineHex: contrastOutline },
          },
          recordHistory
        );
      }
      return;
    }
    const primaryKey = isShorts ? 'playerNumberShorts' : 'playerNumberBack';
    onUpdateVariableSlot(
      primaryKey,
      { ...design.variableSlots?.[primaryKey], fillHex: hex, outlineHex: contrastOutline },
      recordHistory
    );
  };

  const applyDorsalColor2 = (hex, recordHistory = true) => {
    if (onUpdateVariableSlotsBatch) {
      if (isShorts) {
        onUpdateVariableSlotsBatch(
          { playerNumberShorts: { fillHex2: hex } },
          recordHistory
        );
      } else {
        onUpdateVariableSlotsBatch(
          {
            playerNumberBack: { fillHex2: hex },
            playerNameBack: { fillHex2: hex },
            playerNumberFront: { fillHex2: hex },
            playerNumberSleeve: { fillHex2: hex },
          },
          recordHistory
        );
      }
      return;
    }
    const primaryKey = isShorts ? 'playerNumberShorts' : 'playerNumberBack';
    onUpdateVariableSlot(
      primaryKey,
      { ...design.variableSlots?.[primaryKey], fillHex2: hex },
      recordHistory
    );
  };

  const applyDorsalTextEffect = (effectId) => {
    if (onUpdateVariableSlotsBatch) {
      const nextPatch = { textEffect: effectId };
      if (isShorts) {
        onUpdateVariableSlotsBatch({ playerNumberShorts: nextPatch }, true);
      } else {
        onUpdateVariableSlotsBatch(
          {
            playerNumberBack:
              effectId === 'solid' ? { ...nextPatch, inlineHex: '' } : nextPatch,
            playerNameBack: nextPatch,
            playerNumberFront: nextPatch,
            playerNumberSleeve: nextPatch,
          },
          true
        );
      }
      return;
    }
    const primaryKey = isShorts ? 'playerNumberShorts' : 'playerNumberBack';
    onUpdateVariableSlot(
      primaryKey,
      { ...design.variableSlots?.[primaryKey], textEffect: effectId },
      true
    );
  };

  const applyDorsalFont = (family) => {
    if (onUpdateVariableSlotsBatch) {
      if (isShorts) {
        onUpdateVariableSlotsBatch({ playerNumberShorts: { fontFamily: family } }, true);
      } else {
        onUpdateVariableSlotsBatch(
          {
            playerNumberBack: { fontFamily: family },
            playerNameBack: { fontFamily: family },
            playerNumberFront: { fontFamily: family },
            playerNumberSleeve: { fontFamily: family },
          },
          true
        );
      }
      return;
    }
    const primaryKey = isShorts ? 'playerNumberShorts' : 'playerNumberBack';
    onUpdateVariableSlot(
      primaryKey,
      { ...design.variableSlots?.[primaryKey], fontFamily: family },
      true
    );
  };

  const updateRosterPlayerField = (field, nextValue, enableSlotKey) => {
    const nextRoster = [...roster];
    const targetIdx = nextRoster[activeRosterIndex] ? activeRosterIndex : 0;
    if (nextRoster[targetIdx]) {
      nextRoster[targetIdx] = { ...nextRoster[targetIdx], [field]: nextValue };
    }
    onUpdateRoster(nextRoster);
    if (enableSlotKey && design.variableSlots?.[enableSlotKey] && !design.variableSlots[enableSlotKey].enabled) {
      onUpdateVariableSlot(
        enableSlotKey,
        { ...design.variableSlots[enableSlotKey], enabled: true },
        false
      );
    }
  };

  const rosterComposition = useMemo(
    () => (isSoccerProduct && propRosterComp ? propRosterComp : unifiedTotals),
    [isSoccerProduct, propRosterComp, unifiedTotals]
  );
  const orderedRoster = useMemo(
    () => sortRosterForDisplay(roster, isSoccerProduct),
    [roster, isSoccerProduct]
  );
  const rosterSizeSummary = rosterComposition.bySizeLabel;

  const activeDorsalSlot = isShorts
    ? design.variableSlots?.playerNumberShorts
    : design.variableSlots?.playerNumberBack || design.variableSlots?.playerNameBack;
  const activeDorsalFillHex = (activeDorsalSlot?.fillHex || '#ffffff').toUpperCase();
  const activeDorsalFillHex2 = (
    activeDorsalSlot?.fillHex2 ||
    activeDorsalSlot?.inlineHex ||
    design.colorZones?.secondary?.hex ||
    '#fa5400'
  ).toUpperCase();
  const activeDorsalEffect = activeDorsalSlot?.textEffect || 'solid';
  const activeDorsalFont = activeDorsalSlot?.fontFamily || "'Bebas Neue', sans-serif";

  const filteredSportsFonts = useMemo(() => {
    if (fontCatFilter === 'Todas') return SPORT_FONTS;
    return SPORT_FONTS.filter((f) => f.category === fontCatFilter);
  }, [fontCatFilter]);

  const handleSubmitQuickText = (e) => {
    e.preventDefault();
    const cleaned = customTextDraft.trim();
    if (!cleaned) return;
    onAddQuickText({
      text: cleaned,
      fontFamily: activeDorsalFont,
      textEffect: activeDorsalEffect,
      fillHex: activeDorsalFillHex,
      fillHex2: activeDorsalFillHex2,
      outlineHex: activeDorsalSlot?.outlineHex || computeOwayoAutoContrastHex(activeDorsalFillHex),
    });
    setCustomTextDraft('');
  };

  const renderKitRoleBanner = () => {
    if (!isSoccerProduct) return null;
    const roleMeta =
      activeKitRole === 'goalkeeper'
        ? {
            badge: 'Portero · Manga Larga',
            desc: 'Editando uniforme de portero',
            chipClass: 'bg-amber-100 text-amber-950 border-amber-300',
          }
        : activeKitRole === 'gloves'
        ? {
            badge: 'Guantes Pro 3D',
            desc: 'Editando látex, dorso y correa',
            chipClass: 'bg-slate-900 text-white border-slate-900',
          }
        : {
            badge: 'Uniforme Campo',
            desc: 'Editando equipación de jugadores',
            chipClass: 'bg-emerald-100 text-emerald-950 border-emerald-300',
          };
    return (
      <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-slate-100/85 border border-slate-200/80 text-[11px]">
        <div className="flex items-center gap-2 min-w-0">
          <span className={`px-2 py-0.5 rounded-md font-black border shrink-0 ${roleMeta.chipClass}`}>
            {roleMeta.badge}
          </span>
          <span className="text-slate-600 font-medium truncate">{roleMeta.desc}</span>
        </div>
        {onSwitchKitRole && (
          <div className="flex items-center gap-1 shrink-0 text-[10px] font-bold">
            {activeKitRole !== 'field' && (
              <button
                type="button"
                onClick={() => onSwitchKitRole('field')}
                className="px-1.5 py-0.5 rounded bg-white text-slate-700 border border-slate-200 hover:border-slate-400 cursor-pointer"
              >
                Campo
              </button>
            )}
            {activeKitRole !== 'goalkeeper' && (
              <button
                type="button"
                onClick={() => onSwitchKitRole('goalkeeper')}
                className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-900 border border-amber-200 hover:border-amber-400 cursor-pointer"
              >
                Portero
              </button>
            )}
            {activeKitRole !== 'gloves' && (
              <button
                type="button"
                onClick={() => onSwitchKitRole('gloves')}
                className="px-1.5 py-0.5 rounded bg-slate-800 text-white border border-slate-800 hover:bg-black cursor-pointer"
              >
                Guantes
              </button>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* Navegación Progresiva en 4 Pasos (sin recorte horizontal en 390px) */}
      <div className="shrink-0 px-2.5 sm:px-4 pt-2.5 pb-2 border-b border-slate-200/75 bg-white/55 backdrop-blur-md space-y-2">
        <nav aria-label="Pasos de personalización">
          <ol className="grid grid-cols-4 gap-1 sm:gap-1.5" role="list">
            {WIZARD_STEPS.map((s) => {
              const isActive = s.step === wizardStep;
              const isCompleted = s.step < wizardStep;
              const isAhead = s.step > wizardStep;
              return (
                <li key={s.step} className="min-w-0">
                  <button
                    type="button"
                    aria-current={isActive ? 'step' : undefined}
                    onClick={() => requestStepTransition(s.step)}
                    className={`w-full min-h-9 px-1 sm:px-1.5 py-1 rounded-xl text-[10px] sm:text-[11px] flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer border overflow-hidden ${
                      isActive
                        ? 'arza-btn-glass-green font-black shadow-xs'
                        : isCompleted
                        ? 'arza-pill-glass-green font-bold'
                        : 'bg-white/75 border-slate-200 text-slate-600 hover:border-slate-300 font-semibold'
                    }`}
                  >
                    <span className="inline-flex items-center justify-center gap-1 leading-none max-w-full">
                      {isCompleted ? (
                        <Check className="w-3 h-3 shrink-0" aria-hidden="true" />
                      ) : isAhead ? (
                        <Lock className="w-2.5 h-2.5 text-slate-400 shrink-0" aria-hidden="true" />
                      ) : (
                        <span className="font-mono text-[10px] shrink-0">{s.step}</span>
                      )}
                      <span className="truncate min-w-0">{s.shortLabel}</span>
                    </span>
                    {isCompleted && <span className="visually-hidden"> (completado)</span>}
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        <div>
          <h2
            ref={stepHeadingRef}
            tabIndex={-1}
            className="text-sm sm:text-base font-black text-slate-900 tracking-tight outline-none"
          >
            {currentStepMeta.title}
          </h2>
          <p className="text-[11px] text-slate-600 font-medium leading-snug">
            {currentStepMeta.subtitle}
          </p>
        </div>
      </div>

      {/* Contenido Exclusivo del Paso Activo */}
      <div className="flex-1 overflow-y-auto p-3 sm:p-5 space-y-3">
        {/* ==================== PASO 1 SIN MODELADOR 3D: JUGADORES, PORTERO, NOMBRES, TALLAS Y MODELO ==================== */}
        {wizardStep === 1 && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* 1A (Principal): Lista completa de Jugadores, Nombres, Tallas y Portero M.L. */}
            <div className="lg:col-span-7 p-3.5 sm:p-4 rounded-2xl arza-glass-card border border-emerald-200/90 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200/70">
                <div>
                  <span className="text-xs sm:text-sm font-black text-slate-900 block">
                    {isSoccerProduct
                      ? '1. Lista de Jugadores, Nombres, Tallas y Portero'
                      : '1. Lista de Integrantes, Nombres y Tallas'}
                  </span>
                  <span className="text-[11px] font-medium text-slate-600">
                    Configura cada prenda antes de abrir el modelador 3D.
                  </span>
                </div>
                <button
                  type="button"
                  id="btn-open-roster-modal"
                  onClick={onOpenRosterModal}
                  className="px-2.5 py-1 rounded-lg bg-white hover:bg-emerald-50 border border-slate-300 text-[11px] font-bold text-slate-700 inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <Users className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                  <span>Ventana ampliada</span>
                </button>
              </div>

              <RosterInlineFields
                product={currentProduct}
                genderModule={genderModule}
                roster={roster}
                onUpdateRoster={onUpdateRoster}
                activeRosterIndex={activeRosterIndex}
                onSelectRosterIndex={onSelectRosterIndex}
                onSwitchKitRole={onSwitchKitRole}
                includeGloves={includeGloves}
                glovesUnitPrice={glovesDesign?.unitPrice || GLOVE_PAIR_UNIT_PRICE}
                onToggleIncludeGloves={onToggleIncludeGloves}
                showStagePreviewBtn={false}
                maxListHeightClass={isFullStageStep1 ? 'max-h-[42dvh]' : 'max-h-[34dvh]'}
                onToast={onToast}
              />
            </div>

            {/* 1B (Columna derecha): Concepto → Corte → Modelo de Prenda */}
            <div className="lg:col-span-5 space-y-3">
              {/* Concepto (Fútbol Protagonista vs Baloncesto + Otras Líneas) */}
              <div className="p-3 rounded-2xl arza-glass-card space-y-2">
                <div className="flex items-center justify-between px-0.5">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
                    2. Concepto y Corte
                  </span>
                  <span className="text-[10px] font-bold text-[#C24100] bg-orange-50 px-2 py-0.5 rounded-full border border-orange-200">
                    Fútbol Más Popular
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="Concepto deportivo">
                  <button
                    type="button"
                    aria-pressed={activeConcept === 'Fútbol'}
                    onClick={() => handleSelectConcept('Fútbol')}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-2 ${
                      activeConcept === 'Fútbol'
                        ? 'border-2 border-emerald-600 bg-emerald-50/75 shadow-xs'
                        : 'bg-white/90 text-slate-800 border-slate-200 hover:border-emerald-400'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-black text-slate-900">⚽ Fútbol Pro</div>
                      <div className="text-[10px] font-semibold text-emerald-800 truncate">
                        Campo, Dama y Portero
                      </div>
                    </div>
                    {activeConcept === 'Fútbol' && (
                      <Check className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                    )}
                  </button>

                  <button
                    type="button"
                    aria-pressed={activeConcept === 'Baloncesto'}
                    onClick={() => handleSelectConcept('Baloncesto')}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-2 ${
                      activeConcept === 'Baloncesto'
                        ? 'border-2 border-emerald-600 bg-emerald-50/75 shadow-xs'
                        : 'bg-white/90 text-slate-800 border-slate-200 hover:border-emerald-400'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-black text-slate-900">🏀 Baloncesto</div>
                      <div className="text-[10px] font-semibold text-slate-600 truncate">
                        Caballero y Dama
                      </div>
                    </div>
                    {activeConcept === 'Baloncesto' && (
                      <Check className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                    )}
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="Corte anatómico">
                  <button
                    type="button"
                    aria-pressed={!showAllGenders && genderModule === 'men'}
                    onClick={() => handleToggleGender('men')}
                    className={`min-h-9 px-3 rounded-xl text-xs font-black border transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                      !showAllGenders && genderModule === 'men'
                        ? 'arza-btn-glass-green'
                        : 'bg-white/90 text-slate-700 border-slate-200 hover:border-emerald-400'
                    }`}
                  >
                    <span>♂ Caballero</span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={!showAllGenders && genderModule === 'women'}
                    onClick={() => handleToggleGender('women')}
                    className={`min-h-9 px-3 rounded-xl text-xs font-black border transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                      !showAllGenders && genderModule === 'women'
                        ? 'arza-btn-glass-green'
                        : 'bg-white/90 text-slate-700 border-slate-200 hover:border-emerald-400'
                    }`}
                  >
                    <span>♀ Dama</span>
                  </button>
                </div>

                <div className="flex items-center justify-between gap-1 pt-1 border-t border-slate-200/70">
                  <button
                    type="button"
                    onClick={() => setShowAllGenders((v) => !v)}
                    className="min-h-8 px-2 text-[11px] font-bold text-slate-600 hover:text-slate-950 underline inline-flex items-center cursor-pointer"
                  >
                    {showAllGenders ? 'Solo corte activo' : 'Ver ambos cortes'}
                  </button>
                  <div className="flex flex-wrap items-center gap-1">
                    {EXTRA_CONCEPT_PILLS.map((sp) => {
                      const active = activeConcept === sp.id;
                      const count = sportCounts[sp.id] || 0;
                      return (
                        <button
                          key={sp.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() =>
                            sp.id === 'all' ? setConceptOverride('all') : handleSelectConcept(sp.id)
                          }
                          className={`px-2 min-h-6 rounded-full text-[10px] font-bold transition-all cursor-pointer border inline-flex items-center gap-1 ${
                            active
                              ? 'bg-[#111111] text-white border-[#111111]'
                              : 'bg-white/80 text-slate-700 border-slate-200 hover:border-slate-400'
                          }`}
                        >
                          <span>{sp.label}</span>
                          {sp.id === 'all' && <span className="font-mono text-[9px]">({count})</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Modelo de Prenda */}
              <div className="p-3 rounded-2xl arza-glass-card space-y-2">
                <div className="flex items-center justify-between px-0.5">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
                    3. Modelo de Prenda ({step1Products.length})
                  </span>
                  <span className="text-[10px] font-mono text-emerald-700 font-bold truncate max-w-[190px]">
                    {currentProduct?.shortName} · ${activeClubMinPrice.toFixed(2)}+
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-1.5 max-h-[260px] overflow-y-auto pr-0.5">
                  {step1Products.map((prod) => {
                    const isSel = prod.id === design.productModelId;
                    const media = getProductMedia(prod.id);
                    return (
                      <div
                        key={prod.id}
                        className={`rounded-2xl transition-all border ${
                          isSel
                            ? 'border-2 border-emerald-600 bg-emerald-50/60 shadow-xs'
                            : 'bg-white/90 border-slate-200 hover:border-emerald-400'
                        }`}
                      >
                        <button
                          type="button"
                          aria-pressed={isSel}
                          onClick={() => {
                            onSwitchProduct(prod.id);
                            onToast?.(`${prod.shortName || prod.name} seleccionado`);
                          }}
                          className="w-full p-2.5 text-left cursor-pointer flex items-center gap-2.5"
                        >
                          <ProductThumb product={prod} className="w-11 h-11 rounded-xl shrink-0" />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-[10px] font-semibold text-slate-500">
                                {prod.sport} · {media.fitLabel}
                              </span>
                              {isSel && (
                                <span className="inline-flex items-center gap-0.5 text-[9px] font-black text-emerald-800 bg-emerald-100 px-1.5 py-0.5 rounded-full">
                                  <Check className="w-2.5 h-2.5" aria-hidden="true" />
                                  <span>Activo</span>
                                </span>
                              )}
                            </div>
                            <div className="text-xs font-black text-slate-900 leading-snug truncate">
                              {prod.name}
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="text-xs font-black text-slate-900 tabular-nums-pro">
                              ${prod.basePrice.toFixed(2)}
                            </div>
                            <div className="text-[9px] font-semibold text-emerald-700">
                              Precio base
                            </div>
                          </div>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== PASO 2: ELEGIR DISEÑO ==================== */}
        {wizardStep === 2 && (
          <div className="space-y-3">
            {renderKitRoleBanner()}

            {isEditingKeeper && (
              <div className="px-3 py-2 rounded-xl bg-amber-50/90 border border-amber-300 flex items-center justify-between gap-2">
                <span className="text-[11px] font-black text-amber-950">
                  Portero · Manga Larga Fija
                </span>
                <span className="px-2 py-0.5 rounded-full bg-amber-200/80 text-[9px] font-mono font-bold text-amber-950">
                  MANGA LARGA
                </span>
              </div>
            )}

            {isEditingGloves && glovesDesign ? (
              <div className="space-y-2.5">
                <div className="p-3 rounded-2xl arza-glass-card space-y-2">
                  <span className="text-xs font-black text-slate-900 block">
                    1. Corte de Palma (Látex Contact 4mm)
                  </span>
                  <div className="space-y-1.5">
                    {GLOVE_CUT_STYLES.map((cutObj) => {
                      const isSel = (glovesDesign.gloveCut || 'hybrid') === cutObj.id;
                      return (
                        <button
                          key={cutObj.id}
                          type="button"
                          aria-pressed={isSel}
                          onClick={() => {
                            onCommitGlovesDesign?.({ ...glovesDesign, gloveCut: cutObj.id }, true);
                            onToast?.(`Corte ${cutObj.label} seleccionado en Guantes 3D`);
                          }}
                          className={`w-full p-2 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-2 ${
                            isSel
                              ? 'arza-btn-glass-green'
                              : 'bg-white/90 hover:bg-white text-slate-900 border-slate-200'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-black">{cutObj.label}</div>
                            <div
                              className={`text-[10px] mt-0.5 ${
                                isSel ? 'text-emerald-100' : 'text-slate-600'
                              }`}
                            >
                              {cutObj.desc}
                            </div>
                          </div>
                          {isSel && <Check className="w-4 h-4 shrink-0" aria-hidden="true" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="p-3 rounded-2xl arza-glass-card space-y-2">
                  <span className="text-xs font-black text-slate-900 block">
                    2. Detalles del Dorso y Muñequera
                  </span>
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor={gloveCrestToggleId}
                      className="text-xs font-bold text-slate-800 cursor-pointer flex-1"
                    >
                      Aplicar escudo del equipo en el dorso
                    </label>
                    <input
                      id={gloveCrestToggleId}
                      type="checkbox"
                      checked={glovesDesign.includeCrest !== false}
                      onChange={(e) =>
                        onCommitGlovesDesign?.(
                          { ...glovesDesign, includeCrest: e.target.checked },
                          true
                        )
                      }
                      className="w-4 h-4 accent-[#fa5400] cursor-pointer"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-200/70">
                    <label
                      htmlFor={gloveStrapNameToggleId}
                      className="text-xs font-bold text-slate-800 cursor-pointer flex-1"
                    >
                      Grabar nombre y # del portero en cinta velcro
                    </label>
                    <input
                      id={gloveStrapNameToggleId}
                      type="checkbox"
                      checked={glovesDesign.strapNameEnabled !== false}
                      onChange={(e) =>
                        onCommitGlovesDesign?.(
                          { ...glovesDesign, strapNameEnabled: e.target.checked },
                          true
                        )
                      }
                      className="w-4 h-4 accent-[#fa5400] cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <>
                {/* 2A: Diseño gráfico principal + categorías */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
                      1. Estilo del uniforme ({availableFishDesigns.length})
                    </span>
                    {activeFishMeta && (
                      <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 truncate max-w-[180px]">
                        {activeFishMeta.name} ({activeFishMeta.baseColors?.length || 3} tonos)
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {step2Categories.map((cat) => {
                      const active = activePatternCategory === cat.id;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => onChangePatternCategoryFilter(cat.id)}
                          className={`px-2.5 min-h-7 rounded-full text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer border inline-flex items-center gap-1 shrink-0 ${
                            active
                              ? 'bg-[#111111] text-white border-[#111111]'
                              : 'bg-white/85 text-slate-700 border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <span>{cat.label}</span>
                          <span
                            className={`text-[10px] font-mono ${
                              active ? 'text-neutral-300' : 'text-slate-400'
                            }`}
                          >
                            ({cat.count})
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-2 gap-2 max-h-[268px] overflow-y-auto pr-0.5">
                    {filteredStep2Designs.map((dMeta) => {
                      const isSel = design.patternId === dMeta.id;
                      const zones = dMeta.baseColors?.length ? dMeta.baseColors : ['A', 'B', 'C'];
                      return (
                        <button
                          key={dMeta.id}
                          type="button"
                          aria-pressed={isSel}
                          onClick={() => {
                            onSelectDesignCut(dMeta.id);
                            onToast?.(`Diseño ${dMeta.name} aplicado`);
                          }}
                          className={`p-2 rounded-2xl border text-left transition-all flex items-center gap-2 cursor-pointer ${
                            isSel
                              ? 'border-2 border-emerald-600 bg-emerald-50/55 shadow-xs'
                              : 'border-slate-200 bg-white/90 hover:border-emerald-400'
                          }`}
                        >
                          <FishPatternThumb
                            fileUrl={dMeta.fileUrl}
                            colorZones={design.colorZones}
                            className="w-10 h-12 rounded-lg"
                          />
                          <div className="min-w-0 flex-1 flex flex-col justify-between gap-1">
                            <div className="flex items-center justify-between gap-1 w-full">
                              <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500 truncate">
                                {dMeta.category || 'Clásico'}
                              </span>
                              {isSel && (
                                <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
                              )}
                            </div>
                            <div className="text-xs font-black text-slate-900 truncate w-full">
                              {dMeta.name}
                            </div>
                            <div className="flex items-center justify-between gap-1">
                              <div className="flex items-center gap-1" aria-hidden="true">
                                {zones.map((letter) => (
                                  <span
                                    key={letter}
                                    className="w-2.5 h-2.5 rounded-full border border-black/15"
                                    style={{ backgroundColor: zoneLetterToHex(letter) }}
                                  />
                                ))}
                              </div>
                              <span className="text-[10px] text-slate-400">
                                {zones.length} tonos
                              </span>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 2B: Tipo de cuello */}
                {hasCollar && (
                  <div className="p-2.5 rounded-2xl arza-glass-card space-y-1.5">
                    <span className="text-xs font-black text-slate-900 block">
                      2. Tipo de cuello
                    </span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {[
                        { id: 'v_neck', label: 'Cuello V', desc: 'Deportivo' },
                        { id: 'round', label: 'Redondo', desc: 'Clásico' },
                        { id: 'polo', label: 'Cuello Polo', desc: 'Formal' },
                      ].map((col) => {
                        const isSel = (design.proCollar || 'v_neck') === col.id;
                        return (
                          <button
                            key={col.id}
                            type="button"
                            aria-pressed={isSel}
                            onClick={() => {
                              onCommitDesign({ ...design, proCollar: col.id }, true);
                              onToast?.(`${col.label} guardado en ficha`);
                            }}
                            className={`p-1.5 rounded-xl border text-center transition-all cursor-pointer ${
                              isSel
                                ? 'arza-btn-glass-green'
                                : 'bg-white/85 hover:bg-white text-slate-800 border-slate-200'
                            }`}
                          >
                            <div className="text-xs font-black truncate">{col.label}</div>
                            <div
                              className={`text-[10px] ${
                                isSel ? 'text-emerald-100' : 'text-slate-500'
                              }`}
                            >
                              {col.desc}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 2C: Selección directa de Tela Deportiva (4 opciones visibles dentro del personalizador) */}
                <div className="p-2.5 rounded-2xl arza-glass-card space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-black text-slate-900">
                      <Layers className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                      <span>3. Tipo de Tela ({visibleFabricWeaves.length})</span>
                    </span>
                    <span className="text-[10px] font-mono font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                      {visibleFabricWeaves.find(
                        (w) =>
                          w.id ===
                          (design.fabricWeaveId ||
                            currentProduct?.defaultFabricId ||
                            'ts_tex_football')
                      )?.shortName || 'ProMesh'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {visibleFabricWeaves.map((w, idx) => {
                        const isWeaveSel =
                          (design.fabricWeaveId ||
                            currentProduct?.defaultFabricId ||
                            'ts_tex_football') === w.id;
                        const swatchBg = design.colorZones?.primary?.hex || '#1e293b';
                        const spanFullOnLastOdd =
                          idx === visibleFabricWeaves.length - 1 &&
                          visibleFabricWeaves.length % 2 === 1;
                        return (
                          <button
                            key={w.id}
                            type="button"
                            aria-pressed={isWeaveSel}
                            onClick={() => {
                              onCommitDesign({ ...design, fabricWeaveId: w.id }, true);
                              onToast?.(`Tela ${w.shortName || w.name} aplicada`);
                            }}
                            className={`p-2 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                              spanFullOnLastOdd ? 'sm:col-span-2' : ''
                            } ${
                              isWeaveSel
                                ? 'border-2 border-emerald-600 bg-emerald-50/70 shadow-xs'
                                : 'bg-white/90 border-slate-200 hover:border-emerald-300'
                            }`}
                          >
                            <FabricSwatchThumb
                              bumpUrl={w.bumpUrl}
                              tintHex={swatchBg}
                              tileSize={36}
                              className="w-11 h-11 rounded-lg"
                            />

                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-1">
                                <span className="text-[11px] font-black text-slate-900 truncate">
                                  {w.shortName || w.name}
                                </span>
                                {isWeaveSel && (
                                  <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
                                )}
                              </div>
                              <div className="text-[10px] text-slate-600 truncate mt-0.5">
                                {w.subtitle || w.desc}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    <details className="pt-2 border-t border-slate-200/70 group">
                      <summary className="cursor-pointer list-none flex items-center justify-between text-[11px] font-bold text-slate-700">
                        <span>Trama geométrica y malla lateral (opcional)</span>
                        <ChevronRight
                          className="w-3.5 h-3.5 text-slate-500 transition-transform group-open:rotate-90"
                          aria-hidden="true"
                        />
                      </summary>
                      <div className="mt-2 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold text-slate-800">
                            Trama geométrica sublimada
                          </span>
                          {design.surfacePatternId && design.surfacePatternId !== 'none' && (
                            <span className="text-[10px] font-mono font-bold text-emerald-700">
                              {Math.round((design.surfacePatternOpacity ?? 0.16) * 100)}%
                            </span>
                          )}
                        </div>

                        <div className="grid grid-cols-3 gap-1.5">
                          {ZONE_SURFACE_PATTERNS.map((pat) => (
                            <button
                              key={pat.id}
                              type="button"
                              aria-pressed={(design.surfacePatternId || 'none') === pat.id}
                              onClick={() => {
                                onCommitDesign({ ...design, surfacePatternId: pat.id }, true);
                                onToast?.(`Trama ${pat.name} aplicada`);
                              }}
                              className={`px-2 py-1.5 rounded-xl text-[11px] font-bold border truncate cursor-pointer transition-colors ${
                                (design.surfacePatternId || 'none') === pat.id
                                  ? 'arza-btn-glass-green'
                                  : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-300'
                              }`}
                            >
                              {pat.name}
                            </button>
                          ))}
                        </div>

                        {design.surfacePatternId && design.surfacePatternId !== 'none' && (
                          <input
                            type="range"
                            min="5"
                            max="55"
                            aria-label="Intensidad de trama sublimada"
                            value={Math.round((design.surfacePatternOpacity ?? 0.16) * 100)}
                            style={wizardRangeVars(
                              Math.round((design.surfacePatternOpacity ?? 0.16) * 100),
                              5,
                              55
                            )}
                            onChange={(e) =>
                              onCommitDesign(
                                { ...design, surfacePatternOpacity: Number(e.target.value) / 100 },
                                false
                              )
                            }
                            className="studio-range w-full"
                          />
                        )}

                        {!isShorts && !isJacket && (
                          <label className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/70 text-xs font-bold text-slate-800 cursor-pointer">
                            <span>Inserciones de Malla Mesh Lateral</span>
                            <input
                              type="checkbox"
                              {...{ switch: '' }}
                              checked={Boolean(design.hasMeshPanels)}
                              onChange={(e) => {
                                onCommitDesign({ ...design, hasMeshPanels: e.target.checked }, true);
                              }}
                            />
                          </label>
                        )}
                      </div>
                    </details>
                  </div>
              </>
            )}
          </div>
        )}

        {/* ==================== PASO 3: ELEGIR COLORES ==================== */}
        {wizardStep === 3 && (
          <div className="space-y-2.5">
            {renderKitRoleBanner()}

            {!isEditingGloves && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
                  Combinaciones recomendadas ({COLOR_HARMONY_SUGGESTIONS.length})
                </span>
                <span className="text-[10px] text-emerald-700 font-bold">
                  1 toque
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 max-h-[104px] overflow-y-auto pr-0.5">
                {COLOR_HARMONY_SUGGESTIONS.map((h) => {
                  const pHex = h.zones?.primary?.hex || '#111111';
                  const sHex = h.zones?.secondary?.hex || '#fa5400';
                  const aHex = h.zones?.accents?.hex || '#ffffff';
                  const isMatch =
                    design.colorZones.primary?.hex?.toLowerCase() === pHex.toLowerCase() &&
                    design.colorZones.secondary?.hex?.toLowerCase() === sHex.toLowerCase();
                  return (
                    <button
                      key={h.name}
                      type="button"
                      aria-pressed={isMatch}
                      onClick={() => {
                        onApplyColorHarmony(h);
                        onToast?.(`Paleta ${h.name} aplicada`);
                      }}
                      className={`p-1.5 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2 ${
                        isMatch
                          ? 'border-2 border-emerald-600 bg-emerald-50/60 shadow-xs'
                          : 'bg-white/85 border-slate-200 hover:border-emerald-400'
                      }`}
                    >
                      <div className="flex -space-x-1.5 shrink-0" aria-hidden="true">
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-white shadow-2xs"
                          style={{ backgroundColor: pHex }}
                        />
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-white shadow-2xs"
                          style={{ backgroundColor: sHex }}
                        />
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-slate-300 shadow-2xs"
                          style={{ backgroundColor: aHex }}
                        />
                      </div>
                      <span className="text-[11px] font-bold text-slate-900 leading-tight line-clamp-2">
                        {h.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
            )}

            <div className="p-3 rounded-2xl arza-glass-card space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-black text-slate-900">
                  {isEditingGloves ? 'Colores de Guantes 3D' : 'Personalizar tonos'}
                </span>
                {!isEditingGloves && (
                <button
                  type="button"
                  onClick={() => {
                    onCommitDesign(
                      {
                        ...design,
                        colorZones: {
                          ...design.colorZones,
                          primary: design.colorZones.secondary,
                          secondary: design.colorZones.primary,
                        },
                      },
                      true
                    );
                    onToast?.('Colores Principal y Segundo invertidos');
                  }}
                  className="px-2.5 py-1 rounded-lg bg-white hover:bg-slate-50 border border-slate-300 text-[11px] font-bold text-slate-800 inline-flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" aria-hidden="true" />
                  <span>Invertir tonos</span>
                </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                {visibleZoneButtons.map((z) => {
                  const isActive = safeActiveColorZone === z.id;
                  return (
                    <button
                      key={z.id}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => onChangeActiveColorZone(z.id)}
                      className={`px-2 py-1.5 rounded-xl border text-left flex items-center gap-2 transition-all cursor-pointer ${
                        isActive
                          ? 'border-2 border-emerald-600 bg-white shadow-xs'
                          : 'bg-white/75 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-md border border-black/15 shrink-0"
                        style={{ backgroundColor: z.hex }}
                        aria-hidden="true"
                      />
                      <span className="text-[11px] font-bold text-slate-900 truncate">
                        {z.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="pt-2 border-t border-slate-200/70 space-y-2">
                <div className="grid grid-cols-8 gap-1">
                  {essentialColors.map((c) => {
                    const isCur =
                      activeZoneColorObj?.hex?.toUpperCase() === c.hex.toUpperCase();
                    const checkDark = computeOwayoAutoContrastHex(c.hex) === '#101820';
                    return (
                      <button
                        key={c.hex}
                        type="button"
                        aria-label={`${c.name} (${c.hex})`}
                        aria-pressed={isCur}
                        onClick={() =>
                          updateActiveColorZoneUnified(
                            safeActiveColorZone,
                            {
                              hex: c.hex,
                              name: c.name,
                              code: c.name,
                            },
                            true
                          )
                        }
                        className={`w-full aspect-square rounded-lg transition-all cursor-pointer flex items-center justify-center ${
                          isCur
                            ? 'ring-2 ring-emerald-700 scale-105 shadow-md z-10'
                            : 'hover:scale-105 border border-slate-300/80 shadow-2xs'
                        }`}
                        style={{ backgroundColor: c.hex }}
                      >
                        {isCur && (
                          <Check
                            className={`w-3.5 h-3.5 ${checkDark ? 'text-slate-900' : 'text-white'}`}
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                <StepColorHslPicker
                  inputId={customColorId}
                  valueHex={activeZoneColorObj?.hex || '#fa5400'}
                  colorName={activeZoneColorObj?.name || activeZoneColorObj?.code || 'Color personalizado'}
                  onChangeHex={(hex, hslLabel) =>
                    updateActiveColorZoneUnified(
                      safeActiveColorZone,
                      {
                        hex,
                        name: hslLabel || 'Personalizado',
                        code: hex,
                      },
                      false
                    )
                  }
                />

                {isEditingGloves && goalkeeperDesign && (
                  <button
                    type="button"
                    onClick={() => {
                      onCommitGlovesDesign?.(
                        {
                          ...glovesDesign,
                          colorZones: {
                            ...glovesDesign.colorZones,
                            strap: goalkeeperDesign.colorZones?.primary || glovesDesign.colorZones.strap,
                            accents: goalkeeperDesign.colorZones?.accents || glovesDesign.colorZones.accents,
                          },
                        },
                        true
                      );
                      onToast?.('Colores de cintas y acentos sincronizados con Portero');
                    }}
                    className="w-full py-1.5 px-3 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-950 border border-amber-300 text-[11px] font-bold transition-colors cursor-pointer"
                  >
                    Sincronizar colores con Uniforme de Portero →
                  </button>
                )}

                {pairedProduct && !isEditingGloves && !['accessory', 'jacket'].includes(pairedProduct.garmentCategory) && (
                  <button
                    type="button"
                    onClick={() => {
                      onSyncPairedColors?.();
                      onToast?.(`Paleta sincronizada con ${pairedProduct.shortName}`);
                    }}
                    className="w-full py-1 px-2.5 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200 text-[10px] font-semibold transition-colors cursor-pointer text-center"
                  >
                    Replicar colores si agregas {pairedProduct.shortName} →
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ==================== PASO 4: LOGOS, DORSALES Y PEDIDO ==================== */}
        {wizardStep === 4 && (
          <div className="space-y-3">
            {renderKitRoleBanner()}
            {/* 4A: Subida de Escudos / Sponsors */}
            <div className="p-3 rounded-2xl arza-glass-card space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                  <Shield className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                  <span>Escudo del Club y Logos ({logoDecals.length})</span>
                </span>
              </div>

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragOverUpload(true);
                }}
                onDragLeave={() => setIsDragOverUpload(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragOverUpload(false);
                  onFilesSelected(e.dataTransfer.files);
                }}
                className={`p-3 rounded-xl border-2 border-dashed text-center transition-colors ${
                  isDragOverUpload
                    ? 'border-emerald-600 bg-emerald-50/70'
                    : 'border-slate-300 bg-white/75 hover:border-emerald-500'
                }`}
              >
                <input
                  ref={localFileInputRef}
                  id={logoInputId}
                  type="file"
                  multiple
                  accept=".png,.svg,.webp,.jpg,.jpeg,image/*"
                  onChange={(e) => {
                    onFilesSelected(e.target.files);
                    e.target.value = '';
                  }}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => localFileInputRef.current?.click()}
                  className="px-4 min-h-9 rounded-xl arza-btn-glass-green text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Subir tu Escudo o Sponsor</span>
                </button>
                <p className="text-[10px] text-slate-500 mt-1">
                  O arrastra tus PNG/SVG/JPG — activa el quita-fondo blanco editorial en 1 clic al subirlo
                </p>
              </div>

              {logoDecals.length > 0 && (
                <div className="space-y-1.5 max-h-56 overflow-y-auto pr-0.5">
                  {logoDecals.map((ld) => {
                    const art = ld.artworkId ? artworkRegistry?.[ld.artworkId] : null;
                    const isRasterUpload = ld.type === 'UPLOADED_RASTER' || (!ld.isVector && Boolean(ld.artworkId));
                    return (
                      <div
                        key={ld.id}
                        className="p-2 rounded-xl bg-white/95 border border-slate-200 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            {art?.previewUrl && (
                              <img
                                src={art.previewUrl}
                                alt={ld.label || 'Logo'}
                                className="w-7 h-7 rounded-md object-contain bg-slate-100 border border-slate-200 shrink-0"
                              />
                            )}
                            <span className="text-xs font-bold text-slate-900 truncate">
                              {ld.label || 'Escudo en prenda'}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              aria-label={`Reducir tamaño de ${ld.label}`}
                              onClick={() =>
                                onUpdateDecal(
                                  ld.id,
                                  { scale: Math.max(0.4, +((ld.scale ?? 1) - 0.15).toFixed(2)) },
                                  true
                                )
                              }
                              className="px-2 py-0.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold cursor-pointer"
                            >
                              −
                            </button>
                            <button
                              type="button"
                              aria-label={`Aumentar tamaño de ${ld.label}`}
                              onClick={() =>
                                onUpdateDecal(
                                  ld.id,
                                  { scale: Math.min(2.4, +((ld.scale ?? 1) + 0.15).toFixed(2)) },
                                  true
                                )
                              }
                              className="px-2 py-0.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold cursor-pointer"
                            >
                              +
                            </button>
                            <button
                              type="button"
                              aria-label={`Eliminar ${ld.label}`}
                              onClick={() => onDeleteDecal(ld.id)}
                              className="min-w-8 min-h-8 p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 inline-flex items-center justify-center cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>

                        {isRasterUpload && (
                          <div className="p-2 rounded-lg bg-slate-50 border border-slate-200/80 space-y-1.5">
                            <label className="flex items-center justify-between gap-2 text-[11px] font-bold text-slate-800 cursor-pointer">
                              <span className="inline-flex items-center gap-1.5">
                                <Wand2 className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                                <span>Quitar fondo blanco editorial (JPG/PNG)</span>
                              </span>
                              <input
                                type="checkbox"
                                checked={Boolean(ld.removeWhiteBg)}
                                onChange={(e) =>
                                  onUpdateDecal(ld.id, { removeWhiteBg: e.target.checked }, true)
                                }
                                className="w-4 h-4 accent-emerald-700 cursor-pointer shrink-0"
                              />
                            </label>
                            {ld.removeWhiteBg && (
                              <label className="flex items-center gap-2 text-[10px] font-semibold text-slate-600">
                                <span className="shrink-0">Tolerancia borde</span>
                                <input
                                  type="range"
                                  min="190"
                                  max="252"
                                  value={ld.whiteThreshold ?? 234}
                                  onChange={(e) =>
                                    onUpdateDecal(
                                      ld.id,
                                      { whiteThreshold: Number(e.target.value) },
                                      false
                                    )
                                  }
                                  className="flex-1 accent-emerald-700 cursor-pointer"
                                />
                                <span className="font-mono w-7 text-right">{ld.whiteThreshold ?? 234}</span>
                              </label>
                            )}
                          </div>
                        )}

                        {!isAccessory && (
                          <div className="flex flex-wrap gap-1">
                            {spotOptions.map((spot) => {
                              const activeSpot = isSpotActiveForDecal(ld, spot.id);
                              return (
                                <button
                                  key={spot.id}
                                  type="button"
                                  aria-pressed={activeSpot}
                                  onClick={() => placeDecalPresetSpot(ld, spot.id)}
                                  className={`px-2 py-0.5 rounded-lg text-[10px] font-bold cursor-pointer transition-colors ${
                                    activeSpot
                                      ? 'bg-emerald-700 text-white'
                                      : 'bg-slate-100 hover:bg-emerald-100 text-slate-700 hover:text-emerald-900'
                                  }`}
                                >
                                  {spot.label}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              <CrestStudioGeneratorCard
                primaryHex={design.colorZones?.primary?.hex || '#111111'}
                secondaryHex={design.colorZones?.secondary?.hex || '#fa5400'}
                accentHex={design.colorZones?.accents?.hex || '#ffffff'}
                onApplyGeneratedCrestFile={(svgFile, label) => {
                  onFilesSelected([svgFile]);
                  onToast?.(`${label} generado sin fondo y aplicado al diseño`);
                }}
              />

              <details className="rounded-xl bg-white/70 border border-slate-200 p-2 group">
                <summary className="cursor-pointer list-none flex items-center justify-between text-[11px] font-bold text-slate-700">
                  <span>¿No tienes archivo? Usa un emblema ARZA ({VECTOR_CREST_PRESETS.length})</span>
                  <ChevronRight
                    className="w-3.5 h-3.5 text-slate-500 transition-transform group-open:rotate-90"
                    aria-hidden="true"
                  />
                </summary>
                <div className="grid grid-cols-2 gap-1.5 mt-2 max-h-40 overflow-y-auto pr-0.5">
                  {VECTOR_CREST_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onAddPresetCrest(preset)}
                      className="p-2 rounded-xl bg-white hover:bg-emerald-50 border border-slate-200 hover:border-emerald-500 text-left flex items-center gap-2 cursor-pointer"
                    >
                      {preset.id === 'arza_official' ? (
                        <ArzaLogo theme="light" decorative className="w-6 h-4 shrink-0" />
                      ) : (
                        <Shield className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                      )}
                      <span className="text-[11px] font-bold text-slate-800 truncate">
                        {preset.name}
                      </span>
                    </button>
                  ))}
                </div>
              </details>
            </div>

            {/* 4B: Nombre, Número y Sponsor en Texto */}
            <div className="p-3 rounded-2xl arza-glass-card space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                  <Type className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                  <span>{isShorts ? 'Número en Short y Texto' : 'Nombre, Número y Texto'}</span>
                </span>
                {!isAccessory && (
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      aria-pressed={activeCameraPreset === 'front'}
                      onClick={() => onCameraFocus?.('front')}
                      className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border cursor-pointer transition-colors ${
                        activeCameraPreset === 'front'
                          ? 'bg-emerald-700 text-white border-emerald-700'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-400'
                      }`}
                    >
                      Ver Frente
                    </button>
                    {!isShorts && (
                      <button
                        type="button"
                        aria-pressed={activeCameraPreset === 'back'}
                        onClick={() => onCameraFocus?.('back')}
                        className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border cursor-pointer transition-colors ${
                          activeCameraPreset === 'back'
                            ? 'bg-emerald-700 text-white border-emerald-700'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-400'
                        }`}
                      >
                        Ver Espalda
                      </button>
                    )}
                  </div>
                )}
              </div>

              {isShorts ? (
                <div className="space-y-2">
                  <div className="grid grid-cols-3 gap-2 items-end">
                    <div>
                      <label htmlFor={sampleNumberId} className="text-[11px] font-bold text-slate-700 block mb-1">
                        Número
                      </label>
                      <input
                        id={sampleNumberId}
                        type="text"
                        inputMode="numeric"
                        maxLength={3}
                        value={activePlayer.number || ''}
                        onFocus={() => onCameraFocus?.('front')}
                        onChange={(e) =>
                          updateRosterPlayerField('number', e.target.value, 'playerNumberShorts')
                        }
                        placeholder="10"
                        className="w-full px-2 min-h-9 rounded-xl bg-white border border-slate-300 text-sm font-black text-center text-slate-900"
                      />
                    </div>
                    <div className="col-span-2 flex items-center gap-1.5">
                      {[
                        { panelId: 'right_leg', label: 'Pierna Der.' },
                        { panelId: 'left_leg', label: 'Pierna Izq.' },
                      ].map((leg) => {
                        const isActiveLeg =
                          Boolean(design.variableSlots?.playerNumberShorts?.enabled) &&
                          (design.variableSlots?.playerNumberShorts?.panel || 'right_leg') === leg.panelId;
                        return (
                          <button
                            key={leg.panelId}
                            type="button"
                            aria-pressed={isActiveLeg}
                            onClick={() => {
                              const sp = getPartSpec(design.productModelId, leg.panelId);
                              const u = sp?.defaultPlaceU ?? sp?.snapCenterU ?? 0.5;
                              const v = sp?.defaultPlaceV ?? 0.67;
                              onUpdateVariableSlot(
                                'playerNumberShorts',
                                {
                                  ...design.variableSlots?.playerNumberShorts,
                                  enabled: true,
                                  panel: leg.panelId,
                                  centerMm: {
                                    x: +((sp?.widthMm || 780) * u).toFixed(1),
                                    y: +((sp?.heightMm || 630) * v).toFixed(1),
                                  },
                                },
                                true
                              );
                              onCameraFocus?.('front');
                            }}
                            className={`flex-1 min-h-9 px-2 rounded-xl text-[11px] font-bold border cursor-pointer transition-colors ${
                              isActiveLeg
                                ? 'arza-btn-glass-green'
                                : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-300'
                            }`}
                          >
                            {leg.label}
                          </button>
                        );
                      })}
                      <button
                        type="button"
                        aria-pressed={!design.variableSlots?.playerNumberShorts?.enabled}
                        onClick={() =>
                          onUpdateVariableSlot(
                            'playerNumberShorts',
                            {
                              ...design.variableSlots?.playerNumberShorts,
                              enabled: !design.variableSlots?.playerNumberShorts?.enabled,
                            },
                            true
                          )
                        }
                        className={`min-h-9 px-2.5 rounded-xl text-[11px] font-bold border cursor-pointer ${
                          !design.variableSlots?.playerNumberShorts?.enabled
                            ? 'bg-slate-800 text-white border-slate-800'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        Ocultar
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {orderedRoster.length > 0 && (
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                        Lista en visor 3D ({orderedRoster.length}):
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {orderedRoster.slice(0, 8).map((item) => {
                          const isCur = item.origIdx === activeRosterIndex;
                          return (
                            <button
                              key={item.row.id || item.origIdx}
                              type="button"
                              aria-pressed={isCur}
                              onClick={() => {
                                onSelectRosterIndex?.(item.origIdx);
                                if (isSoccerProduct) {
                                  onSwitchKitRole?.(
                                    item.isKeeper ? 'goalkeeper' : 'field',
                                    item.origIdx
                                  );
                                }
                              }}
                              className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border cursor-pointer transition-colors ${
                                isCur
                                  ? 'bg-[#111111] text-white border-[#111111]'
                                  : item.isKeeper
                                  ? 'bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100'
                                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                              }`}
                            >
                              {item.row.number ? `#${item.row.number} · ` : ''}
                              {item.displayLabel}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-3 gap-2">
                    <div className="col-span-2">
                      <label htmlFor={sampleNameId} className="text-[11px] font-bold text-slate-700 block mb-1">
                        Nombre en espalda
                      </label>
                      <input
                        id={sampleNameId}
                        type="text"
                        value={activePlayer.name || ''}
                        onFocus={() => !isAccessory && onCameraFocus?.('back')}
                        onChange={(e) =>
                          updateRosterPlayerField('name', e.target.value.toUpperCase(), 'playerNameBack')
                        }
                        placeholder="Escribe nombre (opcional)"
                        className="w-full px-3 min-h-9 rounded-xl bg-white border border-slate-300 text-xs font-extrabold uppercase text-slate-900"
                      />
                    </div>

                    <div>
                      <label htmlFor={sampleNumberId} className="text-[11px] font-bold text-slate-700 block mb-1">
                        Número
                      </label>
                      <input
                        id={sampleNumberId}
                        type="text"
                        inputMode="numeric"
                        maxLength={3}
                        value={activePlayer.number || ''}
                        onFocus={() => !isAccessory && onCameraFocus?.('back')}
                        onChange={(e) =>
                          updateRosterPlayerField('number', e.target.value, 'playerNumberBack')
                        }
                        placeholder="10"
                        className="w-full px-2 min-h-9 rounded-xl bg-white border border-slate-300 text-sm font-black text-center text-slate-900"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between gap-2 pt-0.5">
                <label htmlFor={dorsalColorId} className="text-[11px] font-bold text-slate-700">
                  Color de nombre y número
                </label>
                <div className="flex items-center gap-1.5">
                  {DORSAL_QUICK_COLORS.map((dc) => {
                    const active = activeDorsalFillHex === dc.hex.toUpperCase();
                    const darkCheck = computeOwayoAutoContrastHex(dc.hex) === '#101820';
                    return (
                      <button
                        key={dc.hex}
                        type="button"
                        aria-label={`Color dorsal ${dc.label}`}
                        aria-pressed={active}
                        onClick={() => applyDorsalColor(dc.hex, true)}
                        className={`w-6 h-6 rounded-lg border-2 cursor-pointer transition-transform flex items-center justify-center ${
                          active ? 'border-emerald-700 scale-110 shadow-xs' : 'border-slate-300'
                        }`}
                        style={{ backgroundColor: dc.hex }}
                      >
                        {active && (
                          <Check
                            className={`w-3 h-3 ${darkCheck ? 'text-slate-900' : 'text-white'}`}
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    );
                  })}
                  <input
                    id={dorsalColorId}
                    type="color"
                    aria-label="Color principal de dorsal"
                    value={activeDorsalSlot?.fillHex || '#ffffff'}
                    onChange={(e) => applyDorsalColor(e.target.value, false)}
                    className="w-7 h-6 rounded-md border border-slate-300 cursor-pointer bg-white shrink-0"
                  />
                </div>
              </div>

              {/* Efectos de Doble Color y Degradado + Lista Completa de 24 Tipografías */}
              <div className="p-2.5 rounded-xl bg-white/85 border border-slate-200 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-black text-slate-900 inline-flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-[#fa5400]" aria-hidden="true" />
                    <span>Efecto Doble Color y Degradado</span>
                  </span>
                </div>

                <div className="flex flex-wrap gap-1">
                  {TEXT_EFFECT_PRESETS.map((ef) => {
                    const isActive = activeDorsalEffect === ef.id;
                    const c1 = activeDorsalFillHex || '#ffffff';
                    const c2 = activeDorsalFillHex2 || '#fa5400';
                    const swatchStyle =
                      ef.id === 'bicolor_outline'
                        ? { backgroundColor: c1, boxShadow: `0 0 0 2px ${c2}` }
                        : ef.id === 'bicolor_split'
                        ? { background: `linear-gradient(180deg, ${c1} 50%, ${c2} 50%)` }
                        : ef.id === 'gradient_vertical' || ef.id === 'gradient_neon'
                        ? {
                            background: `linear-gradient(180deg, ${c1} 10%, ${c2} 100%)`,
                            boxShadow: ef.id === 'gradient_neon' ? '1px 1px 0 rgba(0,0,0,0.45)' : undefined,
                          }
                        : { backgroundColor: c1 };
                    return (
                      <button
                        key={ef.id}
                        type="button"
                        title={ef.desc}
                        aria-pressed={isActive}
                        onClick={() => {
                          applyDorsalTextEffect(ef.id);
                          onToast?.(`Efecto ${ef.label} aplicado a nombre y número`);
                        }}
                        className={`px-2 py-1 rounded-lg text-[10px] font-bold border inline-flex items-center gap-1.5 cursor-pointer transition-all ${
                          isActive
                            ? 'bg-[#111111] text-white border-[#111111]'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-400'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className="w-2.5 h-2.5 rounded-full border border-slate-400/70 shrink-0"
                          style={swatchStyle}
                        />
                        <span>{ef.label}</span>
                      </button>
                    );
                  })}
                </div>

                {activeDorsalEffect !== 'solid' && (
                  <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-200/70">
                    <label htmlFor={dorsalColor2Id} className="text-[11px] font-bold text-slate-700">
                      Color 2 (Bicolor / Degradado)
                    </label>
                    <div className="flex items-center gap-1.5">
                      {['#fa5400', '#facc15', '#111111', '#059669', '#0033a0', '#ffffff'].map((c2) => {
                        const active2 = activeDorsalFillHex2 === c2.toUpperCase();
                        const darkCheck = computeOwayoAutoContrastHex(c2) === '#101820';
                        return (
                          <button
                            key={c2}
                            type="button"
                            aria-label={`Segundo color dorsal ${c2}`}
                            aria-pressed={active2}
                            onClick={() => applyDorsalColor2(c2, true)}
                            className={`w-5 h-5 rounded-md border-2 cursor-pointer flex items-center justify-center ${
                              active2 ? 'border-emerald-700 scale-110' : 'border-slate-300'
                            }`}
                            style={{ backgroundColor: c2 }}
                          >
                            {active2 && (
                              <Check
                                className={`w-2.5 h-2.5 ${darkCheck ? 'text-slate-900' : 'text-white'}`}
                                aria-hidden="true"
                              />
                            )}
                          </button>
                        );
                      })}
                      <input
                        id={dorsalColor2Id}
                        type="color"
                        aria-label="Segundo color exacto de dorsal o degradado"
                        value={activeDorsalFillHex2 || '#fa5400'}
                        onChange={(e) => applyDorsalColor2(e.target.value, false)}
                        className="w-7 h-6 rounded-md border border-slate-300 cursor-pointer bg-white shrink-0"
                      />
                    </div>
                  </div>
                )}

                {!isShorts && (
                  <div className="flex flex-wrap items-center gap-1 pt-1.5 border-t border-slate-200/70">
                    {[
                      { key: 'playerNameBack', label: 'Nombre espalda', cam: 'back' },
                      { key: 'playerNumberBack', label: 'Nº espalda', cam: 'back' },
                      { key: 'playerNumberFront', label: 'Nº pecho', cam: 'front' },
                      ...(hasSleeves
                        ? [{ key: 'playerNumberSleeve', label: 'Nº manga', cam: 'right_sleeve' }]
                        : []),
                    ]
                      .filter((item) => Boolean(design.variableSlots?.[item.key]))
                      .map((item) => {
                        const enabled = Boolean(design.variableSlots?.[item.key]?.enabled);
                        return (
                          <button
                            key={item.key}
                            type="button"
                            aria-pressed={enabled}
                            onClick={() => {
                              onUpdateVariableSlot(
                                item.key,
                                { ...design.variableSlots[item.key], enabled: !enabled },
                                true
                              );
                              if (!enabled && !isAccessory) {
                                onCameraFocus?.(item.cam);
                              }
                            }}
                            className={`px-2 py-1 rounded-lg text-[10px] font-bold border inline-flex items-center gap-1 cursor-pointer transition-colors ${
                              enabled
                                ? 'bg-emerald-50 text-emerald-900 border-emerald-400'
                                : 'bg-white text-slate-500 border-slate-200 hover:text-slate-800'
                            }`}
                          >
                            {enabled && <Check className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />}
                            <span>{item.label}</span>
                          </button>
                        );
                      })}
                  </div>
                )}

                <div className="pt-1.5 border-t border-slate-200/70 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-slate-700">
                      Tipografías ({filteredSportsFonts.length} / {SPORT_FONTS.length})
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1">
                    {FONT_CATEGORY_PILLS.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        aria-pressed={fontCatFilter === cat}
                        onClick={() => setFontCatFilter(cat)}
                        className={`px-2 py-0.5 rounded-full text-[9px] font-bold border cursor-pointer ${
                          fontCatFilter === cat
                            ? 'bg-emerald-700 text-white border-emerald-700'
                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-400'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-[150px] overflow-y-auto pr-0.5">
                    {filteredSportsFonts.map((f) => {
                      const isFontSel = activeDorsalFont === f.family;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          aria-pressed={isFontSel}
                          onClick={() => {
                            applyDorsalFont(f.family);
                            onToast?.(`Tipografía ${f.name} aplicada`);
                          }}
                          className={`p-1.5 rounded-xl text-left border cursor-pointer transition-all ${
                            isFontSel
                              ? 'arza-btn-glass-green'
                              : 'bg-white text-slate-900 border-slate-200 hover:border-emerald-400'
                          }`}
                        >
                          <div
                            className="text-sm tracking-wide leading-none truncate"
                            style={{ fontFamily: f.family, fontWeight: f.weight }}
                          >
                            10 ARZA
                          </div>
                          <div
                            className={`text-[9px] truncate mt-1 ${
                              isFontSel ? 'text-emerald-100' : 'text-slate-500'
                            }`}
                          >
                            {f.name}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <form onSubmit={handleSubmitQuickText} className="pt-2 border-t border-slate-200/70 space-y-1.5">
                  <label htmlFor={customTextInputId} className="text-[11px] font-bold text-slate-700 block">
                    {isShorts ? 'Añadir texto libre o sponsor al short' : 'Añadir texto libre, lema o sponsor'}
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      id={customTextInputId}
                      type="text"
                      value={customTextDraft}
                      onChange={(e) => setCustomTextDraft(e.target.value)}
                      placeholder="Ej: CLUB TIGRES o TU SPONSOR"
                      className="flex-1 px-3 min-h-9 rounded-xl bg-white border border-slate-300 text-xs font-bold text-slate-900"
                    />
                    <button
                      type="submit"
                      className="px-3 min-h-9 rounded-xl arza-pill-glass-green text-xs font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Añadir</span>
                    </button>
                  </div>
                </form>
              </div>

              {textDecals.length > 0 && (
                <div className="space-y-1.5">
                  {textDecals.map((td) => (
                    <div
                      key={td.id}
                      className="p-2 rounded-xl bg-white/90 border border-slate-200 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900 truncate">{td.text}</span>
                        <div className="flex items-center gap-1 shrink-0">
                          {['#ffffff', '#111111', '#fa5400', '#facc15'].map((txHex) => {
                            const activeTxColor = (td.fillHex || '#ffffff').toUpperCase() === txHex.toUpperCase();
                            return (
                              <button
                                key={txHex}
                                type="button"
                                aria-label={`Color texto ${txHex}`}
                                aria-pressed={activeTxColor}
                                onClick={() =>
                                  onUpdateDecal(
                                    td.id,
                                    {
                                      fillHex: txHex,
                                      outlineHex: computeOwayoAutoContrastHex(txHex),
                                    },
                                    true
                                  )
                                }
                                className={`w-4 h-4 rounded-full border cursor-pointer ${
                                  activeTxColor ? 'ring-2 ring-emerald-700 border-emerald-800' : 'border-slate-300'
                                }`}
                                style={{ backgroundColor: txHex }}
                              />
                            );
                          })}
                          <button
                            type="button"
                            aria-label={`Reducir tamaño de texto ${td.text}`}
                            onClick={() =>
                              onUpdateDecal(
                                td.id,
                                { scale: Math.max(0.45, +((td.scale ?? 1) - 0.15).toFixed(2)) },
                                true
                              )
                            }
                            className="px-1.5 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 text-[11px] font-bold cursor-pointer"
                          >
                            −
                          </button>
                          <button
                            type="button"
                            aria-label={`Aumentar tamaño de texto ${td.text}`}
                            onClick={() =>
                              onUpdateDecal(
                                td.id,
                                { scale: Math.min(2.0, +((td.scale ?? 1) + 0.15).toFixed(2)) },
                                true
                              )
                            }
                            className="px-1.5 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 text-[11px] font-bold cursor-pointer"
                          >
                            +
                          </button>
                          <button
                            type="button"
                            aria-label={`Eliminar texto ${td.text}`}
                            onClick={() => onDeleteDecal(td.id)}
                            className="p-1 rounded-lg text-slate-500 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <select
                          aria-label={`Tipografía de texto ${td.text}`}
                          value={td.fontFamily || "'Bebas Neue', sans-serif"}
                          onChange={(e) =>
                            onUpdateDecal(td.id, { fontFamily: e.target.value }, true)
                          }
                          className="flex-1 min-w-[115px] h-7 px-2 rounded-lg bg-slate-50 border border-slate-200 text-[10px] font-bold text-slate-800 cursor-pointer"
                        >
                          {SPORT_FONTS.map((f) => (
                            <option key={f.id} value={f.family}>
                              {f.name}
                            </option>
                          ))}
                        </select>
                        <select
                          aria-label={`Efecto de texto ${td.text}`}
                          value={td.textEffect || 'solid'}
                          onChange={(e) =>
                            onUpdateDecal(
                              td.id,
                              {
                                textEffect: e.target.value,
                                fillHex2: td.fillHex2 || activeDorsalFillHex2 || '#fa5400',
                              },
                              true
                            )
                          }
                          className="h-7 px-1.5 rounded-lg bg-slate-50 border border-slate-200 text-[10px] font-bold text-slate-800 cursor-pointer"
                        >
                          {TEXT_EFFECT_PRESETS.map((ef) => (
                            <option key={ef.id} value={ef.id}>
                              {ef.label}
                            </option>
                          ))}
                        </select>
                        {(td.textEffect || 'solid') !== 'solid' && (
                          <input
                            type="color"
                            aria-label={`Color secundario texto ${td.text}`}
                            value={td.fillHex2 || '#fa5400'}
                            onChange={(e) =>
                              onUpdateDecal(td.id, { fillHex2: e.target.value }, false)
                            }
                            className="w-7 h-7 rounded-lg border border-slate-300 cursor-pointer bg-white shrink-0"
                          />
                        )}
                      </div>
                      {!isAccessory && (
                        <div className="flex flex-wrap gap-1">
                          {spotOptions.slice(0, 3).map((spot) => {
                            const activeSpot = isSpotActiveForDecal(td, spot.id);
                            return (
                              <button
                                key={spot.id}
                                type="button"
                                aria-pressed={activeSpot}
                                onClick={() => placeDecalPresetSpot(td, spot.id)}
                                className={`px-2 py-0.5 rounded-lg text-[10px] font-bold cursor-pointer transition-colors ${
                                  activeSpot
                                    ? 'bg-emerald-700 text-white'
                                    : 'bg-slate-100 hover:bg-emerald-100 text-slate-700 hover:text-emerald-900'
                                }`}
                              >
                                {spot.label}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 4C: Resumen Completo Equipación + Portero Manga Larga + Guantes 3D */}
            <div className="p-2.5 rounded-2xl arza-pill-glass-green flex flex-col gap-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 w-full">
                  <div className="text-xs font-black text-emerald-950 flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                    <span>
                      Equipación Total: {totalUnits} uniformes
                      {rosterComposition.glovePairs > 0
                        ? ` + ${rosterComposition.glovePairs} par guantes 3D`
                        : ''}
                    </span>
                  </div>
                  <div className="mt-1 space-y-0.5 text-[11px] text-emerald-900">
                    <div>
                      • <strong>{rosterComposition.playerUnits}</strong> Uniforme Campo ({currentProduct.shortName}) · ${(unitPrice * rosterComposition.playerUnits).toFixed(2)} USD
                    </div>
                    {rosterComposition.keeperUnits > 0 && (
                      <div>
                        • <strong>{rosterComposition.keeperUnits}</strong> Portero Manga Larga Fija · ${(unitPrice * rosterComposition.keeperUnits).toFixed(2)} USD
                      </div>
                    )}
                    {rosterComposition.glovePairs > 0 && (
                      <div>
                        • <strong>{rosterComposition.glovePairs}</strong> Guantes Pro 3D ({rosterComposition.byGloveSizeLabel || 'T9'}) · ${glovesTotal.toFixed(2)} USD
                      </div>
                    )}
                  </div>
                  {rosterSizeSummary && (
                    <p className="text-[10px] font-mono text-emerald-900/80 truncate mt-1">
                      Tallas: {rosterSizeSummary}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() => requestStepTransition(1)}
                  className="px-3 min-h-9 rounded-xl bg-white/90 hover:bg-white text-slate-900 border border-emerald-300 text-xs font-bold cursor-pointer"
                >
                  ← Editar en Paso 1
                </button>
                <button
                  type="button"
                  onClick={onOpenRosterModal}
                  className="px-3 min-h-9 rounded-xl bg-white/90 hover:bg-white text-emerald-900 border border-emerald-300 text-xs font-bold cursor-pointer"
                >
                  Editar Jugadores y Tallas →
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Barra Inferior Limpia de Navegación Paso a Paso */}
      <div className="shrink-0 p-3 sm:p-3.5 border-t border-slate-200/80 bg-white/75 backdrop-blur-md space-y-2">
        <div className="flex items-center justify-between text-xs px-0.5">
          <span className="text-slate-600 font-medium">
            {totalUnits} uds{rosterComposition.glovePairs > 0 ? ` + ${rosterComposition.glovePairs} par guantes` : ''} •{' '}
            <strong className="text-slate-900">{currentProduct.shortName}</strong>
          </span>
          <span className="font-black text-slate-900 tabular-nums-pro">
            ${displayGrandTotal.toFixed(2)} USD
          </span>
        </div>

        <div className="flex items-center gap-2">
          {wizardStep > 1 && (
            <button
              type="button"
              id="btn-wizard-prev-step"
              onClick={() => requestStepTransition(wizardStep - 1)}
              className="px-3.5 min-h-11 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 text-xs font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              <span>Anterior</span>
            </button>
          )}

          {wizardStep < 4 ? (
            <button
              type="button"
              id={`btn-wizard-next-step-${wizardStep}`}
              onClick={() => requestStepTransition(wizardStep + 1)}
              className="flex-1 min-h-11 px-4 rounded-xl arza-btn-glass-green text-xs font-black uppercase tracking-wider inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <span>
                {wizardStep === 1
                  ? 'Siguiente: Abrir Modelador 3D'
                  : wizardStep === 2
                  ? 'Siguiente: Elegir Colores'
                  : 'Siguiente: Logos y Pedido'}
              </span>
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={onSaveDraft}
                title="Guardar este diseño en tu galería"
                aria-label="Guardar diseño"
                className="px-3 min-h-11 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 text-xs font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <FolderHeart className="w-4 h-4 text-rose-500" aria-hidden="true" />
                <span>Guardar</span>
              </button>
              <button
                type="button"
                id="btn-wizard-finish-order"
                onClick={onFinishOrder}
                className="flex-1 min-h-11 px-4 rounded-xl arza-btn-glass-green text-xs font-black uppercase tracking-wider inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Finalizar Pedido</span>
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </>
          )}
        </div>
        {onSwitchToProMode && wizardStep >= 2 && (
          <button
            type="button"
            id="btn-switch-to-pro-mode"
            onClick={onSwitchToProMode}
            className="w-full text-center text-[10px] font-medium text-slate-400 hover:text-slate-600 underline underline-offset-2 pt-0.5 cursor-pointer"
          >
            ¿Eres diseñador? Abrir editor técnico avanzado
          </button>
        )}
      </div>

      {/* Modal Obligatorio de Confirmación Bidireccional al Avanzar o Regresar */}
      <dialog
        ref={confirmDialogRef}
        id="wizard-step-confirm-dialog"
        aria-labelledby={confirmTitleId}
        closedby="any"
        onCancel={(e) => {
          e.preventDefault();
          setPendingStepConfirm(null);
        }}
        className="m-auto w-[min(92vw,420px)] rounded-3xl border border-slate-200 bg-white/95 backdrop:bg-slate-950/45 backdrop:backdrop-blur-xs p-5 shadow-2xl text-slate-900"
      >
        {pendingStepConfirm && (() => {
          const isBack = pendingStepConfirm.direction === 'back';
          const targetMeta =
            WIZARD_STEPS.find((s) => s.step === pendingStepConfirm.targetStep) || WIZARD_STEPS[0];
          const collarLabel =
            (design.proCollar || 'v_neck') === 'round'
              ? 'Cuello Redondo'
              : (design.proCollar || 'v_neck') === 'polo'
              ? 'Cuello Polo'
              : 'Cuello V';
          return (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-900 text-[11px] font-black">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                  <span>
                    {isBack
                      ? `Regresar al Paso ${pendingStepConfirm.targetStep}`
                      : `Paso ${wizardStep} → Paso ${pendingStepConfirm.targetStep}`}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setPendingStepConfirm(null)}
                  aria-label="Cerrar ventana de confirmación"
                  className="p-1.5 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <div className="space-y-1.5">
                <h3
                  id={confirmTitleId}
                  className="text-base font-black text-slate-950 leading-snug"
                >
                  {isBack
                    ? `¿Seguro que quieres volver al Paso ${pendingStepConfirm.targetStep}?`
                    : wizardStep === 1
                    ? '¿Estás seguro de continuar con este modelo?'
                    : wizardStep === 2
                    ? '¿Estás seguro de avanzar con este diseño?'
                    : '¿Confirmas los colores de tu uniforme?'}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {isBack
                    ? `Tus cambios actuales se mantendrán guardados. Puedes regresar a «${targetMeta.shortLabel}» para modificarlos o quedarte aquí.`
                    : wizardStep === 1
                    ? `Confirma tu lista de ${totalUnits} prenda(s) y si ya te quedas definitivamente con «${currentProduct?.name || currentProduct?.shortName}» (${activeProductMedia.fitLabel}) para abrir el modelador 3D, o si prefieres cambiarlo.`
                    : `Revisa cómo luce tu diseño en el visor 3D. Si todo se ve correcto, autoriza el cambio a «${targetMeta.shortLabel}».`}
                </p>
              </div>

              {!isBack && (
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
                  {wizardStep === 1 && (
                    <div className="space-y-1.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-black text-slate-900 truncate">
                            {currentProduct?.shortName}
                          </div>
                          <div className="text-[11px] text-slate-600">
                            {isSoccerProduct
                              ? `${rosterComposition.playerUnits} ${rosterComposition.playerUnits === 1 ? 'Jugador' : 'Jugadores'} · ${rosterComposition.keeperUnits} Portero M.L.${rosterComposition.glovePairs > 0 ? ` · +${rosterComposition.glovePairs} Guantes` : ''}`
                              : `${totalUnits} prendas (${rosterSizeSummary || 'L'})`}
                          </div>
                        </div>
                        <strong className="text-emerald-800 font-black shrink-0 tabular-nums-pro">
                          ${displayGrandTotal.toFixed(2)} USD
                        </strong>
                      </div>
                      {roster.some((r) => !(r?.name || '').trim()) && (
                        <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-2.5 py-1.5 font-medium">
                          Nota: {roster.filter((r) => !(r?.name || '').trim()).length}{' '}
                          {roster.filter((r) => !(r?.name || '').trim()).length === 1
                            ? 'prenda va'
                            : 'prendas van'}{' '}
                          sin nombre en espalda (puedes capturarlo ahora o continuar así).
                        </p>
                      )}
                    </div>
                  )}

                  {wizardStep === 2 && (
                    <div className="flex items-center gap-2.5">
                      {activeFishMeta && (
                        <FishPatternThumb
                          fileUrl={activeFishMeta.fileUrl}
                          colorZones={design.colorZones}
                          className="w-10 h-11 rounded-lg shrink-0"
                        />
                      )}
                      <div className="min-w-0">
                        <div className="text-xs font-black text-slate-900 truncate">
                          Diseño: {activeFishMeta?.name || design.patternId}
                        </div>
                        <div className="text-[11px] text-slate-600">
                          {hasCollar ? `${collarLabel} · ` : ''}
                          {activeProductMedia.fitLabel}
                        </div>
                      </div>
                    </div>
                  )}

                  {wizardStep === 3 && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-slate-700">
                        Colores confirmados ({visibleZoneButtons.length}):
                      </span>
                      <div className="flex items-center gap-1.5">
                        {visibleZoneButtons.map((z) => (
                          <span
                            key={z.id}
                            title={`${z.label}: ${z.hex}`}
                            className="w-5 h-5 rounded-full border border-slate-300 shadow-2xs"
                            style={{ backgroundColor: z.hex }}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  id="btn-cancel-step-transition"
                  onClick={() => setPendingStepConfirm(null)}
                  className="flex-1 min-h-11 px-3 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 text-xs font-bold cursor-pointer"
                >
                  {isBack ? 'Quedarme aquí' : wizardStep === 1 ? 'Cambiar modelo' : 'Volver a elegir'}
                </button>
                <button
                  type="button"
                  id="btn-confirm-step-transition"
                  onClick={executeConfirmedStepTransition}
                  className="flex-1 min-h-11 px-3 rounded-xl arza-btn-glass-green text-xs font-black cursor-pointer"
                >
                  {isBack
                    ? `Sí, regresar al Paso ${pendingStepConfirm.targetStep}`
                    : wizardStep === 1
                    ? 'Sí, abrir Modelador 3D'
                    : 'Sí, siguiente paso'}
                </button>
              </div>
            </div>
          );
        })()}
      </dialog>
    </div>
  );
}
