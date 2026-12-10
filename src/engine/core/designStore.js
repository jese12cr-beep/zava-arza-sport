/**
 * ATLETIQ Engine v5.0 — Catálogo 3D Exacto de 4 Moldes `.mirl` + 52 Plantillas `.fish` (Fútbol & Baloncesto: Camisetas + Shorts),
 * Sistema Cromático de 167 Colores Pantone® / CM5, Fuentes Atléticas y Estado Multi-Prenda (Kit Sincronizable)
 */

import {
  PANTONE_CM5_PALETTE,
  FOOTBALL_FISH_DESIGNS,
  FOOTBALL_SHORTS_FISH_DESIGNS,
  BASKETBALL_FISH_DESIGNS,
  BASKETBALL_SHORTS_FISH_DESIGNS,
  BASKETBALL_WOMEN_FISH_DESIGNS,
  BASKETBALL_SHORTS_WOMEN_FISH_DESIGNS,
  JACKET_MEN_FISH_DESIGNS,
  JACKET_WOMEN_FISH_DESIGNS,
} from './palette152.js';
import { getPartSpec } from './boundingBoxMath.js';

export {
  PANTONE_CM5_PALETTE,
  FOOTBALL_FISH_DESIGNS,
  FOOTBALL_SHORTS_FISH_DESIGNS,
  BASKETBALL_FISH_DESIGNS,
  BASKETBALL_SHORTS_FISH_DESIGNS,
  BASKETBALL_WOMEN_FISH_DESIGNS,
  BASKETBALL_SHORTS_WOMEN_FISH_DESIGNS,
  JACKET_MEN_FISH_DESIGNS,
  JACKET_WOMEN_FISH_DESIGNS,
};

export const ENGINE_PRODUCTS = [
  {
    id: 'futbol_jersey_pro_vneck',
    name: 'Jersey Fútbol ZAVA Apex V1',
    shortName: 'Jersey Fútbol',
    sport: 'Fútbol',
    gender: 'men',
    garmentCategory: 'jersey',
    pairedProductId: 'football_shorts_fp3',
    renderMode: 'WEBGL_3D_PBR',
    garmentShape: 'jersey_short',
    mirlUrl: '/models/football_f3_ka.mirl',
    mirlKey: 'football_f3_ka',
    owayoCutCode: 'ARZA-Z01M',
    defaultFabricId: 'ts_tex_football',
    defaultDesignId: 'tackle',
    basePrice: 34.0,
    shopifyVariantBase: 44901234567001,
    badge: 'Molde Maestro Zava • 44 Cortes Exclusivos',
  },
  {
    id: 'futbol_jersey_f3w_women',
    name: 'Jersey Fútbol ZAVA Femme V1',
    shortName: 'Jersey Dama Z01W',
    sport: 'Fútbol',
    gender: 'women',
    garmentCategory: 'jersey',
    pairedProductId: 'football_shorts_fp3',
    renderMode: 'WEBGL_3D_PBR',
    garmentShape: 'jersey_short',
    mirlUrl: '/models/football_f3w_women.mirl',
    mirlKey: 'football_f3w_women',
    owayoCutCode: 'ARZA-Z01W',
    defaultFabricId: 'ts_tex_football',
    defaultDesignId: 'tackle',
    basePrice: 34.0,
    shopifyVariantBase: 44901234567002,
    badge: 'Corte Dama Anatómico • 44 Cortes Exclusivos',
  },
  {
    id: 'football_shorts_fp3',
    name: 'Short Fútbol ZAVA Match S1',
    shortName: 'Short Fútbol',
    sport: 'Fútbol',
    gender: 'men',
    garmentCategory: 'shorts',
    pairedProductId: 'futbol_jersey_pro_vneck',
    renderMode: 'WEBGL_3D_PBR',
    garmentShape: 'football_shorts',
    mirlUrl: '/models/football_shorts_fp3.mirl',
    mirlKey: 'football_shorts_fp3',
    owayoCutCode: 'ARZA-S01M',
    defaultFabricId: 'sr_tex_shorts',
    defaultDesignId: 'city',
    basePrice: 22.0,
    shopifyVariantBase: 44901234567101,
    badge: 'Molde Matchday • 9 Cortes Deportivos',
  },
  {
    id: 'basketball_b6_hero',
    name: 'Tank Basket ZAVA Court B1',
    shortName: 'Tank Basket',
    sport: 'Baloncesto',
    gender: 'men',
    garmentCategory: 'jersey',
    pairedProductId: 'basketball_shorts_bp6',
    renderMode: 'WEBGL_3D_PBR',
    garmentShape: 'basketball_tank',
    mirlUrl: '/models/basketball_b6_hero.mirl',
    mirlKey: 'basketball_b6_hero',
    owayoCutCode: 'ARZA-B01M',
    defaultFabricId: 'cooldry_hex',
    defaultDesignId: 'legend',
    basePrice: 32.5,
    shopifyVariantBase: 44901234567007,
    badge: 'Patronaje Arena Pro • 19 Cortes Exclusivos',
  },
  {
    id: 'basketball_shorts_bp6',
    name: 'Short Basket ZAVA Court SB1',
    shortName: 'Short Basket',
    sport: 'Baloncesto',
    gender: 'men',
    garmentCategory: 'shorts',
    pairedProductId: 'basketball_b6_hero',
    renderMode: 'WEBGL_3D_PBR',
    garmentShape: 'basketball_shorts',
    mirlUrl: '/models/basketball_shorts_bp6.mirl',
    mirlKey: 'basketball_shorts_bp6',
    owayoCutCode: 'ARZA-SB01M',
    defaultFabricId: 'cooldry_hex',
    defaultDesignId: 'legend',
    basePrice: 26.5,
    shopifyVariantBase: 44901234567201,
    badge: 'Silueta Larga FIBA • 6 Cortes Exclusivos',
  },
  {
    id: 'basketball_b7w_epic_women',
    name: 'Tank Basket ZAVA Femme BW1',
    shortName: 'Tank Dama BW1',
    sport: 'Baloncesto',
    gender: 'women',
    garmentCategory: 'jersey',
    pairedProductId: 'basketball_shorts_bp7w_women',
    renderMode: 'WEBGL_3D_PBR',
    garmentShape: 'basketball_tank',
    mirlUrl: '/models/basketball_b7w_epic_women.mirl',
    mirlKey: 'basketball_b7w_epic_women',
    owayoCutCode: 'ARZA-B01W',
    defaultFabricId: 'cooldry_hex',
    defaultDesignId: 'legend',
    basePrice: 33.5,
    shopifyVariantBase: 44901234567301,
    badge: '7 Paneles Anatómicos Dama • 9 Cortes',
  },
  {
    id: 'basketball_shorts_bp7w_women',
    name: 'Short Basket ZAVA Femme SBW1',
    shortName: 'Short Dama SBW1',
    sport: 'Baloncesto',
    gender: 'women',
    garmentCategory: 'shorts',
    pairedProductId: 'basketball_b7w_epic_women',
    renderMode: 'WEBGL_3D_PBR',
    garmentShape: 'basketball_shorts',
    mirlUrl: '/models/basketball_shorts_bp7w_women.mirl',
    mirlKey: 'basketball_shorts_bp7w_women',
    owayoCutCode: 'ARZA-SB01W',
    defaultFabricId: 'cooldry_hex',
    defaultDesignId: 'pure',
    basePrice: 27.5,
    shopifyVariantBase: 44901234567401,
    badge: '7 Piezas Corte Dama • 9 Cortes Exclusivos',
  },
  {
    id: 'jacket_softshell_601m_men',
    name: 'Chamarra Softshell ZAVA Shield J1',
    shortName: 'Chamarra J1',
    sport: 'Chaquetas',
    gender: 'men',
    garmentCategory: 'jacket',
    pairedProductId: 'jacket_softshell_601w_women',
    renderMode: 'WEBGL_3D_PBR',
    garmentShape: 'jacket_zipper',
    mirlUrl: '/models/jacket_softshell_601m_men.mirl',
    mirlKey: 'jacket_softshell_601m_men',
    owayoCutCode: 'ARZA-J01M',
    defaultFabricId: 'k_tex_wind',
    defaultDesignId: 'velo',
    basePrice: 68.0,
    shopifyVariantBase: 44901234567501,
    badge: '11 Piezas Cortavientos • Cierre Frontal',
  },
  {
    id: 'jacket_softshell_601w_women',
    name: 'Chamarra Softshell ZAVA Femme JW1',
    shortName: 'Chamarra Dama JW1',
    sport: 'Chaquetas',
    gender: 'women',
    garmentCategory: 'jacket',
    pairedProductId: 'jacket_softshell_601m_men',
    renderMode: 'WEBGL_3D_PBR',
    garmentShape: 'jacket_zipper',
    mirlUrl: '/models/jacket_softshell_601w_women.mirl',
    mirlKey: 'jacket_softshell_601w_women',
    owayoCutCode: 'ARZA-J01W',
    defaultFabricId: 'k_tex_wind',
    defaultDesignId: 'peloton',
    basePrice: 68.0,
    shopifyVariantBase: 44901234567601,
    badge: '11 Piezas Entallado Mujer • 9 Cortes',
  },
  {
    id: 'esports_pro_jersey',
    name: 'Jersey Arena E-Sports ZAVA E1',
    shortName: 'Jersey E-Sports',
    sport: 'E-Sports',
    gender: 'men',
    garmentCategory: 'jersey',
    pairedProductId: 'football_shorts_fp3',
    renderMode: 'WEBGL_3D_PBR',
    garmentShape: 'jersey_crew',
    mirlUrl: '/models/football_f3_ka.mirl',
    mirlKey: 'football_f3_ka',
    owayoCutCode: 'ARZA-E01M',
    defaultFabricId: 'ts_tex_football',
    defaultDesignId: 'gladiator',
    basePrice: 36.0,
    shopifyVariantBase: 44901234567003,
    badge: 'Molde Zava Gaming • Sublimación Full',
  },
  {
    id: 'cap_snapback_6panel',
    name: 'Gorra Snapback ZAVA G1',
    shortName: 'Gorra ARZA',
    sport: 'Accesorios',
    garmentCategory: 'accessory',
    renderMode: 'FAUX_3D_LAYERED_WEBP',
    accessoryType: 'cap',
    owayoCutCode: 'ARZA-G01',
    basePrice: 21.0,
    shopifyVariantBase: 44901234567004,
    badge: 'Personalización 6-Panel ARZA',
  },
  {
    id: 'bottle_inox_laser_750',
    name: 'Termo Inox ZAVA 750ml',
    shortName: 'Termo 750ml',
    sport: 'Accesorios',
    garmentCategory: 'accessory',
    renderMode: 'FAUX_3D_LAYERED_WEBP',
    accessoryType: 'bottle',
    owayoCutCode: 'ARZA-T750',
    basePrice: 18.5,
    shopifyVariantBase: 44901234567005,
    badge: 'Grabado Láser Personalizado',
  },
  {
    id: 'shinguards_carbon_pro',
    name: 'Espinilleras Carbon ZAVA P1',
    shortName: 'Espinilleras',
    sport: 'Accesorios',
    garmentCategory: 'accessory',
    renderMode: 'FAUX_3D_LAYERED_WEBP',
    accessoryType: 'shinguards',
    owayoCutCode: 'ARZA-P01',
    basePrice: 25.0,
    shopifyVariantBase: 44901234567006,
    badge: 'Protección Sublimada Zava',
  },
];

export function getDesignsForProduct(productModelId = 'futbol_jersey_pro_vneck') {
  switch (productModelId) {
    case 'basketball_b6_hero':
      return BASKETBALL_FISH_DESIGNS;
    case 'basketball_shorts_bp6':
      return BASKETBALL_SHORTS_FISH_DESIGNS;
    case 'basketball_b7w_epic_women':
      return BASKETBALL_WOMEN_FISH_DESIGNS;
    case 'basketball_shorts_bp7w_women':
      return BASKETBALL_SHORTS_WOMEN_FISH_DESIGNS;
    case 'jacket_softshell_601m_men':
      return JACKET_MEN_FISH_DESIGNS;
    case 'jacket_softshell_601w_women':
      return JACKET_WOMEN_FISH_DESIGNS;
    case 'football_shorts_fp3':
      return FOOTBALL_SHORTS_FISH_DESIGNS;
    case 'futbol_jersey_f3w_women':
    case 'futbol_jersey_pro_vneck':
    default:
      return FOOTBALL_FISH_DESIGNS;
  }
}

export const TEXTILE_COLORS = PANTONE_CM5_PALETTE;

export const VECTOR_PATTERNS = FOOTBALL_FISH_DESIGNS.map((d) => ({
  id: d.id,
  name: d.name,
  subtitle: `Zonas ${d.baseColors.join('+')} • HD`,
}));

export const ZONE_SURFACE_PATTERNS = [
  { id: 'none', name: 'Liso Limpio', desc: 'Color Pantone sólido puro' },
  { id: 'hex_carbon', name: 'Panal Hexagonal', desc: 'Micro-malla geométrica e-sports/fútbol' },
  { id: 'speed_lines', name: 'Líneas Velocidad', desc: 'Trama diagonal aerodinámica' },
  { id: 'halftone_dots', name: 'Degradado Halftone', desc: 'Puntos progresivos de competición' },
  { id: 'micro_chevrons', name: 'Espiga Jacquard', desc: 'Textura tejida en V tipo estadio' },
  { id: 'diag_pinstripes', name: 'Filetes Finos', desc: 'Rayado sutil a 45° tono sobre tono' },
];

export const VECTOR_CREST_PRESETS = [
  { id: 'arza_official', name: 'ARZA SPORT Oficial', category: 'Oficial' },
  { id: 'royal_shield', name: 'Escudo Club Pro', category: 'Escudos' },
  { id: 'eagle_hex', name: 'Emblema Hexagonal', category: 'Escudos' },
  { id: 'circle_badge', name: 'Sello Redondo FC', category: 'Escudos' },
  { id: 'league_patch', name: 'Parche Oficial Liga', category: 'Parches' },
  { id: 'three_stars', name: '3 Estrellas Campeón', category: 'Insignias' },
  { id: 'esports_bolt', name: 'Rayo Pro Arena', category: 'E-Sports' },
  { id: 'crown_crest', name: 'Corona Real Oro', category: 'Insignias' },
  { id: 'wing_emblem', name: 'Alas Velocidad', category: 'Sponsor' },
];

export const FABRIC_WEAVES = [
  {
    id: 'ts_tex_football',
    name: 'TS-Tex™ Fútbol Ultra-Dry 145g',
    shortName: 'TS-Tex™',
    subtitle: 'Microperforado Fútbol',
    gsm: 145,
    bumpUrl: '/fabrics/ts-tex.png',
    uvRepeat: 48,
    normalScale: 0.34,
    bumpScale: -0.004,
    roughness: 0.52,
    desc: 'Tejido técnico transpirable ZAVA Apex V1 de secado rápido y microventilación ergonómica',
  },
  {
    id: 'cooldry_hex',
    name: 'K-Tex 2™ Basket Micromesh 155g',
    shortName: 'K-Tex 2™',
    subtitle: 'Malla Hexagonal Pro',
    gsm: 155,
    bumpUrl: '/fabrics/k-tex2.png',
    uvRepeat: 44,
    normalScale: 0.42,
    bumpScale: -0.0075,
    roughness: 0.56,
    desc: 'Malla abierta de alto flujo de aire para tanques ZAVA Court B1 y shorts SB1',
  },
  {
    id: 'sr_tex_shorts',
    name: 'SR-Tex™ Anti-Fricción Shorts 160g',
    shortName: 'SR-Tex™',
    subtitle: 'Anti-Fricción Match',
    gsm: 160,
    bumpUrl: '/fabrics/sr-tex.png',
    uvRepeat: 38,
    normalScale: 0.38,
    bumpScale: -0.004,
    roughness: 0.50,
    desc: 'Poliéster elástico resistente al deslizamiento para shorts ZAVA Match S1',
  },
  {
    id: 'pique_heavy',
    name: 'R-Tex 3™ Ribete & Piqué 210g',
    shortName: 'R-Tex 3™',
    subtitle: 'Piqué Estructural',
    gsm: 210,
    bumpUrl: '/fabrics/bandstoff-rtex3.png',
    uvRepeat: 34,
    normalScale: 0.52,
    bumpScale: -0.009,
    roughness: 0.65,
    desc: 'Trama acanalada elástica para cuellos, sisas de 48mm y refuerzos',
  },
  {
    id: 'k_tex_wind',
    name: 'K-Tex Windblock™ Softshell 280g',
    shortName: 'K-Tex Wind™',
    subtitle: 'Cortavientos 3 Capas',
    gsm: 280,
    bumpUrl: '/fabrics/sr-tex.png',
    uvRepeat: 40,
    normalScale: 0.44,
    bumpScale: -0.0045,
    roughness: 0.58,
    desc: 'Tejido tricapa cortavientos e impermeable para chamarras Softshell ZAVA Shield J1',
  },
];

export const SPORT_FONTS = [
  { id: 'F-101', name: 'Varsity Premier', category: 'Fútbol Pro', label: 'Varsity Premier (Bebas)', family: "'Bebas Neue', sans-serif", weight: 400 },
  { id: 'F-102', name: 'Athletic Tall', category: 'Fútbol Pro', label: 'Athletic Tall (Teko)', family: "'Teko', sans-serif", weight: 700 },
  { id: 'F-103', name: 'Bundesliga Cond', category: 'Fútbol Pro', label: 'Bundesliga Cond (Oswald)', family: "'Oswald', sans-serif", weight: 700 },
  { id: 'F-104', name: 'Liga Shoulders', category: 'Fútbol Pro', label: 'Liga Shoulders (Big Shoulders)', family: "'Big Shoulders Display', sans-serif", weight: 800 },
  { id: 'F-105', name: 'Coppa Slim', category: 'Fútbol Pro', label: 'Coppa Slim (Khand)', family: "'Khand', sans-serif", weight: 700 },
  { id: 'F-106', name: 'Selección Bold', category: 'Fútbol Pro', label: 'Selección Bold (Kanit)', family: "'Kanit', sans-serif", weight: 800 },
  { id: 'F-107', name: 'Stadium Block', category: 'Basket & Colegial', label: 'Stadium Block (Anton)', family: "'Anton', sans-serif", weight: 400 },
  { id: 'F-108', name: 'Heavy Impact', category: 'Basket & Colegial', label: 'Heavy Impact (Archivo)', family: "'Archivo Black', sans-serif", weight: 400 },
  { id: 'F-109', name: 'Duela College', category: 'Basket & Colegial', label: 'Duela College (Graduate)', family: "'Graduate', serif", weight: 400 },
  { id: 'F-110', name: 'Draft Court', category: 'Basket & Colegial', label: 'Draft Court (Squada One)', family: "'Squada One', sans-serif", weight: 400 },
  { id: 'F-111', name: 'Street Dunk', category: 'Basket & Colegial', label: 'Street Dunk (Bungee)', family: "'Bungee', sans-serif", weight: 400 },
  { id: 'F-112', name: 'Barlow Pro', category: 'Basket & Colegial', label: 'Barlow Pro (Barlow Condensed)', family: "'Barlow Condensed', sans-serif", weight: 800 },
  { id: 'F-113', name: 'Tactical Stencil', category: 'Stencil & Urbano', label: 'Tactical Stencil (Black Ops)', family: "'Black Ops One', sans-serif", weight: 400 },
  { id: 'F-114', name: 'Army Match', category: 'Stencil & Urbano', label: 'Army Match (Saira Stencil)', family: "'Saira Stencil One', sans-serif", weight: 400 },
  { id: 'F-115', name: 'Capitán Stencil', category: 'Stencil & Urbano', label: 'Capitán Stencil (Stardos)', family: "'Stardos Stencil', serif", weight: 700 },
  { id: 'F-116', name: 'Torneo Outline', category: 'Stencil & Urbano', label: 'Torneo Outline (Tourney)', family: "'Tourney', sans-serif", weight: 800 },
  { id: 'F-117', name: 'Racing Italic', category: 'Velocidad & Moderno', label: 'Racing Italic (Fugaz One)', family: "'Fugaz One', sans-serif", weight: 400 },
  { id: 'F-118', name: 'Turbo Sprint', category: 'Velocidad & Moderno', label: 'Turbo Sprint (Racing Sans)', family: "'Racing Sans One', sans-serif", weight: 400 },
  { id: 'F-119', name: 'Motorsports Pro', category: 'Velocidad & Moderno', label: 'Motorsports Pro (Russo)', family: "'Russo One', sans-serif", weight: 400 },
  { id: 'F-120', name: 'Pro Sans Clean', category: 'Velocidad & Moderno', label: 'Pro Sans Clean (Outfit)', family: "'Outfit', sans-serif", weight: 800 },
  { id: 'F-121', name: 'Cyber Strike', category: 'Futurista & E-Sports', label: 'Cyber Strike (Chakra)', family: "'Chakra Petch', sans-serif", weight: 700 },
  { id: 'F-122', name: 'Orbit Apex', category: 'Futurista & E-Sports', label: 'Orbit Apex (Orbitron)', family: "'Orbitron', sans-serif", weight: 900 },
  { id: 'F-123', name: 'Neon Synth', category: 'Futurista & E-Sports', label: 'Neon Synth (Audiowide)', family: "'Audiowide', sans-serif", weight: 400 },
  { id: 'F-124', name: 'Arena Tech', category: 'Futurista & E-Sports', label: 'Arena Tech (Righteous)', family: "'Righteous', sans-serif", weight: 400 },
];

export function resolveSportFontWeight(fontFamily = '') {
  const norm = String(fontFamily || '').toLowerCase();
  const match = SPORT_FONTS.find((f) => {
    const primary = f.family.split(',')[0].replace(/['"]/g, '').trim().toLowerCase();
    return norm.includes(primary);
  });
  return match ? match.weight : 700;
}

export const TEXT_EFFECT_PRESETS = [
  { id: 'solid', label: 'Sólido', desc: 'Color único limpio con contorno sutil' },
  { id: 'bicolor_outline', label: 'Doble Color', desc: 'Relleno vivo + doble borde bicolor' },
  { id: 'bicolor_split', label: 'Mitad Bicolor', desc: 'Corte superior Color 1 / inferior Color 2' },
  { id: 'gradient_vertical', label: 'Degradado', desc: 'Degradado suave entre dos tonos' },
  { id: 'gradient_neon', label: 'Degradado 3D', desc: 'Degradado intenso con sombra de relieve' },
];

export const COLOR_HARMONY_SUGGESTIONS = [
  {
    name: 'ARZA Flagship (Carbón & Naranja)',
    zones: {
      primary: { hex: '#111111', pantone: 'PMS Black 6 C', code: 'Carbón ARZA', owayoCode: 'A' },
      secondary: { hex: '#fa5400', pantone: 'PMS 1655 C', code: 'Naranja ARZA', owayoCode: 'B' },
      accents: { hex: '#ffffff', pantone: 'PMS Bright White', code: 'White 1', owayoCode: 'C' },
      quaternary: { hex: '#757575', pantone: 'PMS Cool Gray 9 C', code: 'Gris Técnico', owayoCode: 'D' },
      collar: { hex: '#fa5400', pantone: 'PMS 1655 C', code: 'Naranja ARZA', owayoCode: 'K' },
      sleeves: { hex: '#111111', pantone: 'PMS Black 6 C', code: 'Carbón ARZA', owayoCode: 'SLL/SLR' },
    },
  },
  {
    name: 'ARZA Blanco & Naranja Pro',
    zones: {
      primary: { hex: '#ffffff', pantone: 'PMS Bright White', code: 'White 1', owayoCode: 'A' },
      secondary: { hex: '#111111', pantone: 'PMS Black 6 C', code: 'Carbón ARZA', owayoCode: 'B' },
      accents: { hex: '#fa5400', pantone: 'PMS 1655 C', code: 'Naranja ARZA', owayoCode: 'C' },
      quaternary: { hex: '#757575', pantone: 'PMS Cool Gray 9 C', code: 'Gris Técnico', owayoCode: 'D' },
      collar: { hex: '#111111', pantone: 'PMS Black 6 C', code: 'Carbón ARZA', owayoCode: 'K' },
      sleeves: { hex: '#ffffff', pantone: 'PMS Bright White', code: 'White 1', owayoCode: 'SLL/SLR' },
    },
  },
  {
    name: 'ARZA Esmeralda & Carbón Glass',
    zones: {
      primary: { hex: '#111111', pantone: 'PMS Black 6 C', code: 'Carbón ARZA', owayoCode: 'A' },
      secondary: { hex: '#059669', pantone: 'PMS 3395 C', code: 'Esmeralda', owayoCode: 'B' },
      accents: { hex: '#fa5400', pantone: 'PMS 1655 C', code: 'Naranja ARZA', owayoCode: 'C' },
      quaternary: { hex: '#ffffff', pantone: 'PMS Bright White', code: 'White 1', owayoCode: 'D' },
      collar: { hex: '#059669', pantone: 'PMS 3395 C', code: 'Esmeralda', owayoCode: 'K' },
      sleeves: { hex: '#111111', pantone: 'PMS Black 6 C', code: 'Carbón ARZA', owayoCode: 'SLL/SLR' },
    },
  },
  {
    name: 'Azul Real & Oro',
    zones: {
      primary: { hex: '#0033a0', pantone: 'PMS 286 C', code: 'Royal 4', owayoCode: 'A' },
      secondary: { hex: '#0c2340', pantone: 'PMS 289 C', code: 'Navy 5', owayoCode: 'B' },
      accents: { hex: '#ffcd00', pantone: 'PMS 116 C', code: 'Yellow 4', owayoCode: 'C' },
      quaternary: { hex: '#ffffff', pantone: 'PMS Bright White', code: 'White 1', owayoCode: 'D' },
      collar: { hex: '#ffcd00', pantone: 'PMS 116 C', code: 'Yellow 4', owayoCode: 'K' },
      sleeves: { hex: '#0c2340', pantone: 'PMS 289 C', code: 'Navy 5', owayoCode: 'SLL/SLR' },
    },
  },
  {
    name: 'Carmesí & Ónix',
    zones: {
      primary: { hex: '#c8102e', pantone: 'PMS 186 C', code: 'Red 4', owayoCode: 'A' },
      secondary: { hex: '#101820', pantone: 'PMS Black 6 C', code: 'Black 5', owayoCode: 'B' },
      accents: { hex: '#ffffff', pantone: 'PMS Bright White', code: 'White 1', owayoCode: 'C' },
      quaternary: { hex: '#ffc72c', pantone: 'PMS 135 C', code: 'Gold 3', owayoCode: 'D' },
      collar: { hex: '#101820', pantone: 'PMS Black 6 C', code: 'Black 5', owayoCode: 'K' },
      sleeves: { hex: '#101820', pantone: 'PMS Black 6 C', code: 'Black 5', owayoCode: 'SLL/SLR' },
    },
  },
  {
    name: 'Menta Pro & Carbón',
    zones: {
      primary: { hex: '#00bfb3', pantone: 'PMS 3262 C', code: 'Mint 3', owayoCode: 'A' },
      secondary: { hex: '#101820', pantone: 'PMS Black 6 C', code: 'Black 5', owayoCode: 'B' },
      accents: { hex: '#ffffff', pantone: 'PMS Bright White', code: 'White 1', owayoCode: 'C' },
      quaternary: { hex: '#5bd1c5', pantone: 'PMS 3252 C', code: 'Mint 2', owayoCode: 'D' },
      collar: { hex: '#101820', pantone: 'PMS Black 6 C', code: 'Black 5', owayoCode: 'K' },
      sleeves: { hex: '#101820', pantone: 'PMS Black 6 C', code: 'Black 5', owayoCode: 'SLL/SLR' },
    },
  },
  {
    name: 'Lakers Púrpura & Oro',
    zones: {
      primary: { hex: '#330072', pantone: 'PMS 2685 C', code: 'Purple 5', owayoCode: 'A' },
      secondary: { hex: '#ffcd00', pantone: 'PMS 116 C', code: 'Yellow 4', owayoCode: 'B' },
      accents: { hex: '#ffffff', pantone: 'PMS Bright White', code: 'White 1', owayoCode: 'C' },
      quaternary: { hex: '#753bbd', pantone: 'PMS 266 C', code: 'Violet 4', owayoCode: 'D' },
      collar: { hex: '#ffcd00', pantone: 'PMS 116 C', code: 'Yellow 4', owayoCode: 'K' },
      sleeves: { hex: '#ffcd00', pantone: 'PMS 116 C', code: 'Yellow 4', owayoCode: 'SLL/SLR' },
    },
  },
  {
    name: 'Blanco Real & Marino',
    zones: {
      primary: { hex: '#ffffff', pantone: 'PMS Bright White', code: 'White 1', owayoCode: 'A' },
      secondary: { hex: '#0c2340', pantone: 'PMS 289 C', code: 'Navy 5', owayoCode: 'B' },
      accents: { hex: '#00a3e0', pantone: 'PMS 299 C', code: 'Cyan 3', owayoCode: 'C' },
      quaternary: { hex: '#b9975b', pantone: 'PMS 465 C', code: 'Gold 4', owayoCode: 'D' },
      collar: { hex: '#0c2340', pantone: 'PMS 289 C', code: 'Navy 5', owayoCode: 'K' },
      sleeves: { hex: '#ffffff', pantone: 'PMS Bright White', code: 'White 1', owayoCode: 'SLL/SLR' },
    },
  },
  {
    name: 'Verde Neón & Antracita',
    zones: {
      primary: { hex: '#101820', pantone: 'PMS Black 6 C', code: 'Black 5', owayoCode: 'A' },
      secondary: { hex: '#44d62c', pantone: 'PMS 802 C (Flúor)', code: 'Neon Green', owayoCode: 'B' },
      accents: { hex: '#ffffff', pantone: 'PMS Bright White', code: 'White 1', owayoCode: 'C' },
      quaternary: { hex: '#53565a', pantone: 'PMS Cool Gray 11 C', code: 'Grey 4', owayoCode: 'D' },
      collar: { hex: '#44d62c', pantone: 'PMS 802 C (Flúor)', code: 'Neon Green', owayoCode: 'K' },
      sleeves: { hex: '#101820', pantone: 'PMS Black 6 C', code: 'Black 5', owayoCode: 'SLL/SLR' },
    },
  },
];

export const VOLUME_TIERS = [
  { min: 1, max: 5, discountPct: 0, code: 'INDIVIDUAL', label: '1–5 uds (Precio Base)' },
  { min: 6, max: 11, discountPct: 15, code: 'TEAM_S', label: '6–11 uds (-15% Equipo)' },
  { min: 12, max: 24, discountPct: 25, code: 'TEAM_FULL', label: '12–24 uds (-25% Plantilla)' },
  { min: 25, max: 9999, discountPct: 35, code: 'CLUB_PRO', label: '25+ uds (-35% Club Oficial)' },
];

export function computeOwayoAutoContrastHex(masterHex = '#1d4ed8') {
  const clean = String(masterHex).replace('#', '');
  if (clean.length !== 6) return '#ffffff';
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const toLinear = (c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  const luminance = 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
  return luminance > 0.36 ? '#101820' : '#ffffff';
}

export function generateDesignId() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let token = '';
  for (let i = 0; i < 8; i++) {
    token += chars[Math.floor(Math.random() * chars.length)];
  }
  return `des_${token}`;
}

export function createDefaultDesignForProduct(productModelId = 'futbol_jersey_pro_vneck', inheritedColorZones = null) {
  const prod = ENGINE_PRODUCTS.find((p) => p.id === productModelId) || ENGINE_PRODUCTS[0];
  const isWomenCut = prod.gender === 'women';
  const isBasketJersey = prod.id === 'basketball_b6_hero' || prod.id === 'basketball_b7w_epic_women';
  const isBasketShorts = prod.id === 'basketball_shorts_bp6' || prod.id === 'basketball_shorts_bp7w_women';
  const isFootballShorts = prod.id === 'football_shorts_fp3';
  const isJacket = prod.id === 'jacket_softshell_601m_men' || prod.id === 'jacket_softshell_601w_women';
  const isShorts = isBasketShorts || isFootballShorts;

  const frontSpec = getPartSpec(prod.id, 'front');
  const backSpec = getPartSpec(prod.id, 'back');
  const leftLegSpec = getPartSpec(prod.id, 'left_leg');
  const rightLegSpec = getPartSpec(prod.id, 'right_leg');
  const frontLeftSpec = getPartSpec(prod.id, 'front_left');
  const frontRightSpec = getPartSpec(prod.id, 'front_right');
  const rightArmSpec = getPartSpec(prod.id, 'right_arm');

  const round1 = (val) => Math.round(val * 10) / 10;

  const baseColors = inheritedColorZones
    ? structuredClone(inheritedColorZones)
    : isBasketJersey || isBasketShorts
    ? {
        primary: { hex: '#111111', pantone: 'PMS Black 6 C', code: 'Carbón ARZA', owayoCode: 'A' },
        secondary: { hex: '#fa5400', pantone: 'PMS 1655 C', code: 'Naranja ARZA', owayoCode: 'B' },
        accents: { hex: '#ffffff', pantone: 'PMS Bright White', code: 'White 1', owayoCode: 'C' },
        quaternary: { hex: '#757575', pantone: 'PMS Cool Gray 9 C', code: 'Gris Técnico', owayoCode: 'D' },
        collar: { hex: '#fa5400', pantone: 'PMS 1655 C', code: 'Naranja ARZA', owayoCode: 'K' },
        sleeves: { hex: '#111111', pantone: 'PMS Black 6 C', code: 'Carbón ARZA', owayoCode: 'SLL/SLR' },
      }
    : {
        primary: { hex: '#111111', pantone: 'PMS Black 6 C', code: 'Carbón ARZA', owayoCode: 'A' },
        secondary: { hex: '#fa5400', pantone: 'PMS 1655 C', code: 'Naranja ARZA', owayoCode: 'B' },
        accents: { hex: '#ffffff', pantone: 'PMS Bright White', code: 'White 1', owayoCode: 'C' },
        quaternary: { hex: '#757575', pantone: 'PMS Cool Gray 9 C', code: 'Gris Técnico', owayoCode: 'D' },
        collar: { hex: '#fa5400', pantone: 'PMS 1655 C', code: 'Naranja ARZA', owayoCode: 'K' },
        sleeves: { hex: '#111111', pantone: 'PMS Black 6 C', code: 'Carbón ARZA', owayoCode: 'SLL/SLR' },
      };

  const isAccessory = prod.garmentCategory === 'accessory';
  let decals = [];
  if (isFootballShorts) {
    decals = [
      {
        id: 'decal_short_brand',
        type: 'PRESET_CREST',
        presetId: 'arza_official',
        isFixed: true,
        label: 'Logo Oficial ARZA SPORT (Muslo)',
        panel: 'left_leg',
        centerMm: {
          x: round1(leftLegSpec.widthMm * (leftLegSpec.snapCenterU ?? 0.251)),
          y: round1(leftLegSpec.heightMm * (leftLegSpec.defaultPlaceV ?? 0.67)),
        },
        sizeMm: { width: 76, height: 65 },
        scale: 1,
        rotationDeg: 0,
        opacity: 1,
        blendMode: 'source-over',
        clampToZone: 'ALL',
        pinned: false,
        zIndex: 10,
        isVector: true,
        widthPx: 3200,
      },
    ];
  } else if (isBasketShorts) {
    const useSeparateLeg = prod.id === 'basketball_shorts_bp7w_women';
    const crestCenterX = round1(leftLegSpec.widthMm * (leftLegSpec.snapCenterU ?? 0.425));
    const crestCenterY = round1(leftLegSpec.heightMm * (useSeparateLeg ? 0.64 : 0.74));
    decals = [
      {
        id: 'decal_bshort_brand',
        type: 'PRESET_CREST',
        presetId: 'arza_official',
        isFixed: true,
        label: 'Logo Oficial ARZA SPORT (Muslo)',
        panel: 'left_leg',
        centerMm: { x: crestCenterX, y: crestCenterY },
        sizeMm: useSeparateLeg ? { width: 72, height: 62 } : { width: 82, height: 70 },
        scale: 1,
        rotationDeg: 0,
        opacity: 1,
        blendMode: 'source-over',
        clampToZone: 'ALL',
        pinned: false,
        zIndex: 10,
        isVector: true,
        widthPx: 3200,
      },
    ];
  } else if (isBasketJersey) {
    const teamY = isWomenCut ? round1(frontSpec.heightMm * 0.39) : 296;
    decals = [
      {
        id: 'decal_bball_team',
        type: 'PRESET_CREST',
        presetId: 'arza_official',
        isFixed: true,
        label: 'Logo Oficial ARZA SPORT (Pecho)',
        panel: 'front',
        centerMm: { x: round1(frontSpec.widthMm * 0.5), y: teamY },
        sizeMm: isWomenCut ? { width: 120, height: 103 } : { width: 140, height: 120 },
        scale: 1,
        rotationDeg: 0,
        opacity: 1,
        blendMode: 'source-over',
        clampToZone: 'ALL',
        pinned: false,
        zIndex: 20,
        isVector: true,
        widthPx: 3200,
      },
    ];
  } else if (isJacket) {
    const frCenterX = round1(frontRightSpec.widthMm * 0.64);
    const chestY = round1(frontLeftSpec.heightMm * 0.31);
    decals = [
      {
        id: 'decal_main_sponsor',
        type: 'PRESET_CREST',
        presetId: 'arza_official',
        isFixed: true,
        label: 'Logo Oficial ARZA SPORT (Pecho)',
        panel: 'front_right',
        centerMm: { x: frCenterX, y: chestY },
        sizeMm: { width: 72, height: 62 },
        scale: 1,
        rotationDeg: 0,
        opacity: 1,
        blendMode: 'source-over',
        clampToZone: 'ALL',
        pinned: false,
        zIndex: 20,
        isVector: true,
        widthPx: 3200,
      },
    ];
  } else if (isAccessory) {
    decals = [
      {
        id: 'decal_accessory_brand',
        type: 'PRESET_CREST',
        presetId: 'arza_official',
        isFixed: true,
        label: 'Logo Oficial ARZA SPORT',
        panel: 'front',
        centerMm: {
          x: round1((frontSpec?.widthMm ?? 220) * 0.5),
          y: round1((frontSpec?.heightMm ?? 220) * 0.45),
        },
        sizeMm: { width: 76, height: 65 },
        scale: 1,
        rotationDeg: 0,
        opacity: 1,
        blendMode: 'source-over',
        clampToZone: 'ALL',
        pinned: false,
        zIndex: 20,
        isVector: true,
        widthPx: 3200,
      },
    ];
  } else {
    const fCenterX = round1(frontSpec.widthMm * 0.5);
    const sponsorY = round1(frontSpec.heightMm * (isWomenCut ? 0.386 : 0.385));
    decals = [
      {
        id: 'decal_main_sponsor',
        type: 'PRESET_CREST',
        presetId: 'arza_official',
        isFixed: true,
        label: 'Logo Oficial ARZA SPORT',
        panel: 'front',
        centerMm: { x: fCenterX, y: sponsorY },
        sizeMm: isWomenCut ? { width: 148, height: 127 } : { width: 168, height: 144 },
        scale: 1,
        rotationDeg: 0,
        opacity: 1,
        blendMode: 'source-over',
        clampToZone: 'ALL',
        pinned: false,
        zIndex: 20,
        isVector: true,
        widthPx: 3200,
      },
    ];
  }

  const backCenterX = round1((backSpec?.widthMm ?? 520) * 0.5);
  const backNameY = isBasketJersey
    ? round1((backSpec?.heightMm ?? 750) * (isWomenCut ? 0.285 : 0.232))
    : isJacket
    ? round1((backSpec?.heightMm ?? 700) * 0.235)
    : round1((backSpec?.heightMm ?? 780) * 0.2);
  const backNumY = isBasketJersey
    ? round1((backSpec?.heightMm ?? 750) * (isWomenCut ? 0.51 : 0.45))
    : isJacket
    ? round1((backSpec?.heightMm ?? 700) * 0.48)
    : round1((backSpec?.heightMm ?? 780) * 0.42);
  const frontCenterX = round1((frontSpec?.widthMm ?? 519.25) * 0.5);
  const frontNumX = isBasketJersey
    ? frontCenterX
    : round1((frontSpec?.widthMm ?? 519.25) * 0.356);
  const frontNumY = isBasketJersey
    ? round1((frontSpec?.heightMm ?? 850) * (isWomenCut ? 0.57 : 0.54))
    : round1((frontSpec?.heightMm ?? 774.8) * 0.243);
  const shortsCenterX = round1((rightLegSpec?.widthMm ?? 778) * (rightLegSpec?.snapCenterU ?? 0.575));
  const shortsCenterY = round1((rightLegSpec?.heightMm ?? 624) * (prod.id === 'basketball_shorts_bp7w_women' ? 0.64 : isBasketShorts ? 0.74 : 0.67));

  return {
    designId: generateDesignId(),
    engineVersion: '5.0.0',
    productModelId: prod.id,
    collarStyle: 'v-neck',
    sleeveLength: 'short',
    patternId: prod.defaultDesignId || 'pure',
    surfacePatternId: 'none',
    surfacePatternOpacity: 0.16,
    fabricWeaveId: prod.defaultFabricId || 'ts_tex_football',
    bleedEnforcement: 'SOFT_WARN',
    autoContrastHF: true,
    colorZones: baseColors,
    decals,
    variableSlots: {
      playerNameBack: {
        textObjectUUID: 'uuid-slot-name-back',
        masterID: null,
        enabled: !isShorts,
        panel: 'back',
        centerMm: { x: backCenterX, y: backNameY },
        maxWidthMm: isBasketJersey ? (isWomenCut ? 188 : 240) : isJacket ? round1((backSpec?.widthMm ?? 500) * 0.54) : isWomenCut ? 260 : 295,
        capHeightMm: isBasketJersey ? (isWomenCut ? 42 : 48) : isJacket ? 44 : isWomenCut ? 46 : 52,
        archDeg: isBasketJersey ? (isWomenCut ? 14 : 18) : 0,
        autoCondense: true,
        fontFamily: "'Bebas Neue', sans-serif",
        fillHex: '#ffffff',
        outlineHex: '#111111',
        outlineWidthMm: 3.0,
      },
      playerNumberBack: {
        textObjectUUID: 'uuid-slot-num-back',
        masterID: null,
        enabled: !isShorts,
        panel: 'back',
        centerMm: { x: backCenterX, y: backNumY },
        heightMm: isBasketJersey ? (isWomenCut ? 178 : 210) : isJacket ? 175 : isWomenCut ? 202 : 225,
        fontFamily: "'Bebas Neue', sans-serif",
        fillHex: '#ffffff',
        outlineHex: '#111111',
        inlineHex: '#fa5400',
        outlineWidthMm: 4.8,
      },
      playerNumberFront: {
        textObjectUUID: 'uuid-slot-num-front',
        masterID: 'uuid-slot-num-back',
        enabled: !isShorts && !isJacket,
        panel: 'front',
        centerMm: { x: frontNumX, y: frontNumY },
        heightMm: isBasketJersey ? (isWomenCut ? 114 : 132) : isWomenCut ? 44 : 48,
        fontFamily: "'Bebas Neue', sans-serif",
        fillHex: isBasketJersey ? '#ffffff' : '#fa5400',
        outlineHex: '#111111',
        outlineWidthMm: isBasketJersey ? 3.8 : 2.2,
      },
      playerNumberSleeve: {
        textObjectUUID: 'uuid-slot-num-sleeve',
        masterID: 'uuid-slot-num-back',
        enabled: false,
        panel: 'right_arm',
        centerMm: {
          x: round1((rightArmSpec?.widthMm ?? 505.69) * (rightArmSpec?.snapCenterU ?? 0.555)),
          y: round1((rightArmSpec?.heightMm ?? 283.5) * 0.56),
        },
        heightMm: 44,
        fontFamily: "'Bebas Neue', sans-serif",
        fillHex: '#ffffff',
        outlineHex: '#111111',
      },
      playerNumberShorts: {
        textObjectUUID: 'uuid-slot-num-shorts',
        masterID: 'uuid-slot-num-back',
        enabled: isShorts,
        panel: 'right_leg',
        centerMm: { x: shortsCenterX, y: shortsCenterY },
        heightMm: prod.id === 'basketball_shorts_bp7w_women' ? 58 : 66,
        fontFamily: "'Bebas Neue', sans-serif",
        fillHex: '#ffffff',
        outlineHex: '#111111',
        outlineWidthMm: 2.8,
      },
    },
  };
}

export const GLOVE_SIZE_OPTIONS = ['7', '8', '9', '10', '11'];

export const GLOVE_CUT_STYLES = [
  { id: 'negative', label: 'Corte Negativo', desc: 'Costuras internas · ajuste ceñido de máximo tacto' },
  { id: 'roll_finger', label: 'Roll Finger', desc: 'Látex envolvente 360° en dedos · mayor agarre' },
  { id: 'hybrid', label: 'Híbrido Pro', desc: 'Ergonomía mixta profesional · palma Contact 4mm' },
];

export const GLOVE_PAIR_UNIT_PRICE = 28.0;

/**
 * Generates the mandatory Long-Sleeve Goalkeeper uniform design with contrasting
 * high-visibility team colors and cloned club decals/typography from the field kit.
 */
export function createDefaultGoalkeeperDesign(productId = 'futbol_jersey_pro_vneck', fieldDesign = null) {
  const keeperProductId =
    productId === 'futbol_jersey_f3w_women' ? 'futbol_jersey_f3w_women' : 'futbol_jersey_pro_vneck';
  const fieldPrimary = (fieldDesign?.colorZones?.primary?.hex || '').toLowerCase();
  const isFieldEmerald = /^#(059669|0f622f|10b981|16a34a)$/i.test(fieldPrimary);

  const keeperColors = isFieldEmerald
    ? {
        primary: { hex: '#0284c7', pantone: 'PMS 2995 C', code: 'Cian Eléctrico GK', owayoCode: 'A' },
        secondary: { hex: '#0f172a', pantone: 'PMS 289 C', code: 'Marino Profundo', owayoCode: 'B' },
        accents: { hex: '#facc15', pantone: 'PMS 107 C', code: 'Volt Limón', owayoCode: 'C' },
        quaternary: { hex: '#ffffff', pantone: 'PMS Bright White', code: 'White 1', owayoCode: 'D' },
        collar: { hex: '#facc15', pantone: 'PMS 107 C', code: 'Volt Limón', owayoCode: 'K' },
        sleeves: { hex: '#0284c7', pantone: 'PMS 2995 C', code: 'Cian Eléctrico GK', owayoCode: 'SLL/SLR' },
      }
    : {
        primary: { hex: '#059669', pantone: 'PMS 3395 C', code: 'Esmeralda Portero', owayoCode: 'A' },
        secondary: { hex: '#111111', pantone: 'PMS Black 6 C', code: 'Carbón ARZA', owayoCode: 'B' },
        accents: { hex: '#facc15', pantone: 'PMS 107 C', code: 'Volt Limón', owayoCode: 'C' },
        quaternary: { hex: '#ffffff', pantone: 'PMS Bright White', code: 'White 1', owayoCode: 'D' },
        collar: { hex: '#111111', pantone: 'PMS Black 6 C', code: 'Carbón ARZA', owayoCode: 'K' },
        sleeves: { hex: '#059669', pantone: 'PMS 3395 C', code: 'Esmeralda Portero', owayoCode: 'SLL/SLR' },
      };

  const base = createDefaultDesignForProduct(keeperProductId, keeperColors);
  return {
    ...base,
    isGoalkeeper: true,
    sleeveLength: 'long',
    patternId: fieldDesign?.patternId && fieldDesign.patternId !== 'pure' ? fieldDesign.patternId : base.patternId,
    fabricWeaveId: fieldDesign?.fabricWeaveId || base.fabricWeaveId,
    collarStyle: fieldDesign?.collarStyle || base.collarStyle,
    decals: fieldDesign?.decals ? structuredClone(fieldDesign.decals) : base.decals,
    variableSlots: fieldDesign?.variableSlots
      ? {
          ...structuredClone(fieldDesign.variableSlots),
          playerNumberFront: {
            ...(fieldDesign.variableSlots.playerNumberFront || base.variableSlots.playerNumberFront),
            enabled: true,
          },
          playerNumberBack: {
            ...(fieldDesign.variableSlots.playerNumberBack || base.variableSlots.playerNumberBack),
            enabled: true,
          },
          playerNameBack: {
            ...(fieldDesign.variableSlots.playerNameBack || base.variableSlots.playerNameBack),
            enabled: true,
          },
        }
      : base.variableSlots,
  };
}

/**
 * Generates default 3D Goalkeeper Gloves configuration paired cleanly with the kit.
 */
export function createDefaultGlovesDesign(fieldDesign = null) {
  const accentHex = fieldDesign?.colorZones?.secondary?.hex || '#fa5400';
  return {
    designId: generateDesignId(),
    modelUrl: 'models/goalkeeper_gloves_gk1.glb',
    gloveCut: 'hybrid',
    unitPrice: GLOVE_PAIR_UNIT_PRICE,
    includeCrest: true,
    strapNameEnabled: true,
    strapNumberEnabled: true,
    patternId: fieldDesign?.patternId || 'pure',
    decals: fieldDesign?.decals ? structuredClone(fieldDesign.decals) : [],
    colorZones: {
      palm: { hex: '#ffffff', pantone: 'PMS Bright White', code: 'Látex Contact Blanco', owayoCode: 'PALM' },
      primary: { hex: '#111111', pantone: 'PMS Black 6 C', code: 'Dorso Carbón', owayoCode: 'BACK' },
      accents: { hex: accentHex, pantone: 'PMS 1655 C', code: 'Acentos Dedos', owayoCode: 'GUSSET' },
      strap: { hex: '#059669', pantone: 'PMS 3395 C', code: 'Cinta Muñequera', owayoCode: 'STRAP' },
      strapText: { hex: '#ffffff', pantone: 'PMS Bright White', code: 'Texto Muñequera', owayoCode: 'TXT' },
    },
  };
}

export function createInitialMasterDesign() {
  return createDefaultDesignForProduct('futbol_jersey_pro_vneck');
}

export const ROSTER_CUT_OPTIONS = [
  { value: 'MEN_PRO_SLIM', label: 'Caballero Slim' },
  { value: 'MEN_CLASSIC', label: 'Caballero Clásico' },
  { value: 'WOMEN_FIT', label: 'Dama Entallado' },
  { value: 'YOUTH_KIDS', label: 'Infantil / Juvenil' },
];

export const ROSTER_SIZE_OPTIONS = ['128', '140', '152', 'XS', 'S', 'M', 'L', 'XL', '2XL', '3XL'];

export function isGoalkeeperRole(role = '') {
  return /portero|arquero|keeper|\bgk\b/i.test(String(role || ''));
}

/**
 * Ordena la lista para visualización: siempre Jugadores primero (`Jugador 1, 2...` o nombre ingresado)
 * y Portero(s) al final (`Portero` o `Portero · NOMBRE`).
 */
export function sortRosterForDisplay(roster = [], isSoccer = true) {
  const fields = [];
  const keepers = [];

  (roster || []).forEach((row, origIdx) => {
    const isKeeper = Boolean(isSoccer && isGoalkeeperRole(row?.role));
    if (isKeeper) {
      keepers.push({ row, origIdx, isKeeper: true });
    } else {
      fields.push({ row, origIdx, isKeeper: false });
    }
  });

  const fieldEntries = fields.map((item, idx) => {
    const customName = String(item.row?.name || '').trim();
    const prefix = isSoccer ? 'Jugador' : 'Prenda';
    return {
      ...item,
      displayLabel: customName ? `${idx + 1}. ${customName}` : `${prefix} ${idx + 1}`,
    };
  });

  const keeperEntries = keepers.map((item, idx) => {
    const customName = String(item.row?.name || '').trim();
    const base = keepers.length > 1 ? `Portero ${idx + 1}` : 'Portero';
    return {
      ...item,
      displayLabel: customName ? `${base} · ${customName}` : base,
    };
  });

  return [...fieldEntries, ...keeperEntries];
}

export function summarizeRosterComposition(roster = [], includeGloves = true) {
  let totalUnits = 0;
  let keeperUnits = 0;
  let playerUnits = 0;
  const sizeCounts = new Map();
  const gloveSizeCounts = new Map();

  for (const row of roster || []) {
    const qty = Math.max(1, Number(row?.qty) || 1);
    totalUnits += qty;
    if (isGoalkeeperRole(row?.role)) {
      keeperUnits += qty;
      if (includeGloves) {
        const gSz = String(row?.gloveSize || '9');
        gloveSizeCounts.set(gSz, (gloveSizeCounts.get(gSz) || 0) + qty);
      }
    } else {
      playerUnits += qty;
    }
    const sz = row?.size || 'L';
    sizeCounts.set(sz, (sizeCounts.get(sz) || 0) + qty);
  }

  const bySizeLabel = Array.from(sizeCounts.entries())
    .map(([sz, q]) => `${sz} ×${q}`)
    .join(' · ');

  const byGloveSizeLabel = Array.from(gloveSizeCounts.entries())
    .map(([sz, q]) => `T${sz} ×${q}`)
    .join(' · ');

  return {
    totalUnits,
    keeperUnits,
    playerUnits,
    glovePairs: includeGloves ? keeperUnits : 0,
    bySizeLabel,
    byGloveSizeLabel,
  };
}

/**
 * Unified order subtotal calculator ensuring goalkeeper long-sleeve & 3D gloves
 * only apply on Football apparel and never diverge between Paso 4 and Editor Pro.
 */
export function calculateStudioGrandTotal({
  roster = [],
  product = null,
  unitPrice = 34,
  includeGloves = true,
  glovesUnitPrice = GLOVE_PAIR_UNIT_PRICE,
} = {}) {
  const isSoccer = !product || product.sport === 'Fútbol';
  const effectiveGloves = isSoccer && includeGloves;
  const rawComp = summarizeRosterComposition(roster, effectiveGloves);
  const comp = isSoccer
    ? rawComp
    : {
        ...rawComp,
        keeperUnits: 0,
        playerUnits: rawComp.totalUnits,
        glovePairs: 0,
        byGloveSizeLabel: '',
      };
  const garmentsTotal = +(comp.totalUnits * (Number(unitPrice) || 0)).toFixed(2);
  const glovesTotal = +(comp.glovePairs * (Number(glovesUnitPrice) || 0)).toFixed(2);
  return {
    isSoccer,
    ...comp,
    garmentsTotal,
    glovesTotal,
    grandTotal: +(garmentsTotal + glovesTotal).toFixed(2),
  };
}

export function parseRosterQuickLines(rawText = '', defaultCut = 'MEN_PRO_SLIM') {
  const lines = String(rawText || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  return lines.map((line, i) => {
    const parts = line
      .split(/[,;\t|]/)
      .map((s) => s.trim())
      .filter(Boolean);
    const name = (parts[0] || `JUGADOR ${i + 1}`).toUpperCase();
    const number = parts[1] && /^#?\d{1,3}$/.test(parts[1]) ? parts[1].replace('#', '') : String(i + 1);

    let size = 'L';
    let role = 'Jugador';
    let cut = defaultCut;
    let qty = 1;
    let gloveSize = '9';

    for (const token of parts.slice(2)) {
      const upper = token.toUpperCase();
      if (ROSTER_SIZE_OPTIONS.includes(upper)) {
        size = upper;
        if (/^(128|140|152)$/.test(upper)) cut = 'YOUTH_KIDS';
      } else if (isGoalkeeperRole(token)) {
        role = 'Portero';
      } else if (/^jugad/i.test(token)) {
        role = 'Jugador';
      } else if (/dama|mujer|women/i.test(token)) {
        cut = 'WOMEN_FIT';
      } else if (/niño|nino|infantil|juvenil|kids/i.test(token)) {
        cut = 'YOUTH_KIDS';
      } else if (/clasic|classic/i.test(token)) {
        cut = 'MEN_CLASSIC';
      } else if (/^(?:g|guante|t)?\s*(7|8|9|10|11)$/i.test(token)) {
        gloveSize = token.match(/(7|8|9|10|11)/)[1];
      } else if (/^\d{1,3}$/.test(token)) {
        qty = Math.max(1, parseInt(token, 10) || 1);
      }
    }

    return {
      id: `p_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 5)}`,
      name,
      number,
      size,
      cut,
      qty,
      role,
      gloveSize: role === 'Portero' ? gloveSize : undefined,
    };
  });
}

export function formatPatternDisplayName(patternId = 'tackle') {
  const key = String(patternId || 'tackle').trim();
  const pools = [
    FOOTBALL_FISH_DESIGNS,
    FOOTBALL_SHORTS_FISH_DESIGNS,
    BASKETBALL_FISH_DESIGNS,
    BASKETBALL_SHORTS_FISH_DESIGNS,
    BASKETBALL_WOMEN_FISH_DESIGNS,
    BASKETBALL_SHORTS_WOMEN_FISH_DESIGNS,
    JACKET_MEN_FISH_DESIGNS,
    JACKET_WOMEN_FISH_DESIGNS,
  ];
  for (const list of pools) {
    const found = list.find((d) => d.id === key);
    if (found?.name) return found.name;
  }
  return key
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export const INITIAL_TEAM_ROSTER = [
  { id: 'r1', cut: 'MEN_PRO_SLIM', size: 'L', qty: 1, name: '', number: '', role: 'Jugador' },
];
