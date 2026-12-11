import { resolveAssetUrl } from '../utils/assetUrl';

export const PRODUCT_MEDIA_REGISTRY = {
  futbol_jersey_pro_vneck: {
    image: resolveAssetUrl('assets/showcase/futbol_f3_jersey.webp'),
    tag: 'Más Popular',
    kind: 'jersey',
    fitLabel: 'Corte Caballero',
    fabricSummary: 'Tela Ligera Dry',
    desc: 'Jersey ZAVA Apex V1 ligero, fresco y personalizable para tu equipo.',
  },
  futbol_jersey_f3w_women: {
    image: resolveAssetUrl('assets/showcase/futbol_f3w_women.webp'),
    tag: 'Especial Dama',
    kind: 'jersey',
    fitLabel: 'Corte Dama',
    fabricSummary: 'Tela Ligera Dry',
    desc: 'Jersey ZAVA Femme V1 con silueta cómoda y ajuste femenino.',
  },
  football_shorts_fp3: {
    image: resolveAssetUrl('assets/showcase/shorts_fp3_matchday.webp'),
    tag: 'Matchday',
    kind: 'shorts',
    fitLabel: 'Unisex',
    fabricSummary: 'Tela Ligera',
    desc: 'Short ZAVA Match S1 cómodo y resistente con cintura elástica.',
  },
  basketball_b6_hero: {
    image: resolveAssetUrl('assets/showcase/basket_b6_men.webp'),
    tag: 'Baloncesto Pro',
    kind: 'tank',
    fitLabel: 'Corte Caballero',
    fabricSummary: 'Malla Transpirable',
    desc: 'Tank ZAVA Court B1 fresco y ligero para torneos y duela.',
  },
  basketball_shorts_bp6: {
    image: resolveAssetUrl('assets/showcase/basket_shorts_bp6_men.webp'),
    tag: 'Cancha',
    kind: 'shorts',
    fitLabel: 'Corte Caballero',
    fabricSummary: 'Malla Transpirable',
    desc: 'Short largo ZAVA Court SB1 con abertura lateral y ajuste cómodo.',
  },
  basketball_b7w_epic_women: {
    image: resolveAssetUrl('assets/showcase/basket_b7w_women.webp'),
    tag: 'Especial Dama',
    kind: 'tank',
    fitLabel: 'Corte Dama',
    fabricSummary: 'Malla Transpirable',
    desc: 'Tank femenino ZAVA Femme BW1 diseñado para moverse con libertad.',
  },
  basketball_shorts_bp7w_women: {
    image: resolveAssetUrl('assets/showcase/basket_shorts_bp7w_women.webp'),
    tag: 'Especial Dama',
    kind: 'shorts',
    fitLabel: 'Corte Dama',
    fabricSummary: 'Malla Transpirable',
    desc: 'Short femenino ZAVA Femme SBW1 con bandas laterales a tu color.',
  },
  jacket_softshell_601m_men: {
    image: resolveAssetUrl('assets/showcase/jacket_601m_softshell.webp'),
    tag: 'Entrenamiento',
    kind: 'jacket',
    fitLabel: 'Corte Caballero',
    fabricSummary: 'Rompevientos',
    desc: 'Chamarra ZAVA Shield J1 ligera para concentración y viaje.',
  },
  jacket_softshell_601w_women: {
    image: resolveAssetUrl('assets/showcase/jacket_601w_women.webp'),
    tag: 'Especial Dama',
    kind: 'jacket',
    fitLabel: 'Corte Dama',
    fabricSummary: 'Rompevientos',
    desc: 'Chamarra ZAVA Femme JW1 abrigadora, cómoda y con tu escudo.',
  },
  esports_pro_jersey: {
    image: resolveAssetUrl('assets/showcase/esports_e1_jersey.webp'),
    tag: 'Torneos Gaming',
    kind: 'jersey',
    fitLabel: 'Unisex / Arena',
    fabricSummary: 'TS-Tex Ultra 140g',
    desc: 'Jersey ZAVA Arena E1 ultraligero con gamertag individual y sponsors sin límite.',
  },
  portero_gk_set: {
    image: resolveAssetUrl('assets/showcase/portero_gk_set.webp'),
    tag: 'Portero Manga Larga + Guantes',
    kind: 'jersey',
    fitLabel: 'Portero Profesional',
    fabricSummary: 'TS-Tex™ + Látex 4mm',
    desc: 'Jersey de portero manga larga obligatoria con puños elásticos y par de guantes profesionales personalizables.',
  },
  cap_snapback_6panel: {
    image: resolveAssetUrl('assets/showcase/sample_fabric_box.webp'),
    tag: 'Complemento',
    kind: 'cap',
    fitLabel: 'Talla Única',
    fabricSummary: 'Twill Estructurado',
    desc: 'Gorra estructurada ZAVA G1 de 6 paneles personalizada con el emblema de tu equipo.',
  },
  bottle_inox_laser_750: {
    image: resolveAssetUrl('assets/showcase/sample_fabric_box.webp'),
    tag: 'Hidratación',
    kind: 'bottle',
    fitLabel: '750 ml Inox',
    fabricSummary: 'Acero 18/8',
    desc: 'Termo deportivo acero inox ZAVA 750ml grabado con escudo y número de jugador.',
  },
  shinguards_carbon_pro: {
    image: resolveAssetUrl('assets/showcase/sample_fabric_box.webp'),
    tag: 'Protección',
    kind: 'shinguards',
    fitLabel: 'Unisex Pro',
    fabricSummary: 'Carcasa Sublimada',
    desc: 'Espinilleras ligeras ZAVA P1 sublimadas a todo color con dorsal y escudo personal.',
  },
};

export function getProductMedia(productId) {
  return (
    PRODUCT_MEDIA_REGISTRY[productId] || {
      image: resolveAssetUrl('assets/showcase/futbol_f3_jersey.webp'),
      tag: 'ARZA Pro',
      kind: 'jersey',
      fitLabel: 'Unisex',
      fabricSummary: 'TS-Tex™ 145g',
      desc: 'Prenda deportiva técnica ARZA SPORT personalizable en vivo.',
    }
  );
}
