/**
 * ARZA SPORT — Motor Generador Inteligente de Escudos Vectoriales (SVG 100% Transparente)
 * Analiza la descripción del cliente (nombre del club, mascota, colores y concepto)
 * y sintetiza propuestas de emblemas vectoriales listos para sublimación HD.
 */

const MOTIF_RULES = [
  {
    id: 'crown',
    label: 'Corona Real',
    keywords: ['corona', 'real', 'rey', 'campeon', 'imperio', 'royal', 'king', 'monarca'],
  },
  {
    id: 'bolt',
    label: 'Rayo Atlético',
    keywords: ['rayo', 'relampago', 'fuerza', 'energia', 'volt', 'thunder', 'flash', 'veloz'],
  },
  {
    id: 'star',
    label: 'Estrella Triunfo',
    keywords: ['estrella', 'astro', 'norte', 'campeones', 'star', 'club', 'atletico', 'sport'],
  },
  {
    id: 'ball',
    label: 'Emblema Balón',
    keywords: ['futbol', 'soccer', 'balon', 'gol', 'cancha', 'fc', 'liga', 'basket', 'duela'],
  },
  {
    id: 'wings',
    label: 'Alas / Águila',
    keywords: ['aguila', 'fenix', 'halcon', 'ala', 'alas', 'vuelo', 'eagle', 'phoenix', 'fuego'],
  },
  {
    id: 'fangs',
    label: 'Garra / Felino',
    keywords: ['tigre', 'leon', 'pantera', 'puma', 'lobo', 'jaguar', 'garra', 'fiera'],
  },
];

const SHAPE_OPTIONS = [
  { id: 'shield', label: 'Escudo Clásico' },
  { id: 'hex', label: 'Hexágono Pro' },
  { id: 'circle', label: 'Sello Circular' },
  { id: 'diamond', label: 'Diamante' },
];

const IGNORED_INITIAL_WORDS = new Set(['de', 'del', 'la', 'las', 'el', 'los', 'con', 'para', 'en', 'y']);

function sanitizeXmlText(str) {
  return String(str || '')
    .replace(/[<>&"']/g, '')
    .trim();
}

export function extractMonogramFromPrompt(prompt = '') {
  const words = sanitizeXmlText(prompt)
    .split(/\s+/)
    .filter((w) => w.length > 0 && !IGNORED_INITIAL_WORDS.has(w.toLowerCase()));

  if (words.length === 0) return 'ARZ';
  if (words.length === 1) {
    return words[0].slice(0, 3).toUpperCase();
  }
  return words
    .slice(0, 3)
    .map((w) => w[0].toUpperCase())
    .join('');
}

export function detectMotifFromPrompt(prompt = '') {
  const norm = String(prompt || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  for (const rule of MOTIF_RULES) {
    if (rule.keywords.some((kw) => norm.includes(kw))) {
      return rule.id;
    }
  }
  return 'crown';
}

function buildShapePaths(shape, gradId, accentHex, darkTrim) {
  if (shape === 'hex') {
    return `
      <polygon points="128,16 226,72 226,184 128,240 30,184 30,72" fill="url(#${gradId})" stroke="${accentHex}" stroke-width="10" stroke-linejoin="round"/>
      <polygon points="128,32 212,80 212,176 128,224 44,176 44,80" fill="none" stroke="${darkTrim}" stroke-width="4" opacity="0.72"/>
    `;
  }
  if (shape === 'circle') {
    return `
      <circle cx="128" cy="128" r="106" fill="url(#${gradId})" stroke="${accentHex}" stroke-width="10"/>
      <circle cx="128" cy="128" r="88" fill="none" stroke="${darkTrim}" stroke-width="4" stroke-dasharray="10 6" opacity="0.8"/>
    `;
  }
  if (shape === 'diamond') {
    return `
      <polygon points="128,14 236,128 128,242 20,128" fill="url(#${gradId})" stroke="${accentHex}" stroke-width="10" stroke-linejoin="round"/>
      <polygon points="128,34 216,128 128,222 40,128" fill="none" stroke="${darkTrim}" stroke-width="4" opacity="0.75"/>
    `;
  }
  // Classic football crest
  return `
    <path d="M128 16 L220 44 L212 138 C206 188 172 222 128 242 C84 222 50 188 44 138 L36 44 Z" fill="url(#${gradId})" stroke="${accentHex}" stroke-width="10" stroke-linejoin="round"/>
    <path d="M128 32 L204 54 L198 134 C192 178 164 206 128 224 C92 206 64 178 58 134 L52 54 Z" fill="none" stroke="${darkTrim}" stroke-width="3.5" opacity="0.8"/>
  `;
}

function buildMotifSvg(motif, fillHex, accentHex) {
  if (motif === 'bolt') {
    return `<polygon points="140,48 92,126 126,126 112,188 166,106 132,106" fill="${fillHex}" stroke="${accentHex}" stroke-width="4" stroke-linejoin="round"/>`;
  }
  if (motif === 'star') {
    return `<polygon points="128,50 146,96 196,98 156,128 170,176 128,148 86,176 100,128 60,98 110,96" fill="${fillHex}" stroke="${accentHex}" stroke-width="4" stroke-linejoin="round"/>`;
  }
  if (motif === 'wings') {
    return `
      <path d="M128 148 L54 74 L68 126 L128 166 L188 126 L202 74 Z" fill="${fillHex}" stroke="${accentHex}" stroke-width="4" stroke-linejoin="round"/>
      <polygon points="128,56 144,96 128,126 112,96" fill="${accentHex}"/>
    `;
  }
  if (motif === 'fangs') {
    return `
      <path d="M72 78 L98 170 L114 96 L128 176 L142 96 L158 170 L184 78 L156 114 L128 66 L100 114 Z" fill="${fillHex}" stroke="${accentHex}" stroke-width="3.5" stroke-linejoin="round"/>
    `;
  }
  if (motif === 'ball') {
    return `
      <circle cx="128" cy="108" r="36" fill="${fillHex}" stroke="${accentHex}" stroke-width="5"/>
      <polygon points="128,84 146,97 139,118 117,118 110,97" fill="${accentHex}"/>
      <line x1="128" y1="72" x2="128" y2="84" stroke="${accentHex}" stroke-width="4"/>
      <line x1="94" y1="100" x2="110" y2="97" stroke="${accentHex}" stroke-width="4"/>
      <line x1="162" y1="100" x2="146" y2="97" stroke="${accentHex}" stroke-width="4"/>
    `;
  }
  // Crown default
  return `
    <path d="M72 132 L64 76 L102 102 L128 60 L154 102 L192 76 L184 132 Z" fill="${fillHex}" stroke="${accentHex}" stroke-width="4" stroke-linejoin="round"/>
    <rect x="74" y="138" width="108" height="14" rx="5" fill="${accentHex}"/>
  `;
}

export function buildGeneratedCrestSvg({
  prompt = 'ARZA FC',
  shape = 'shield',
  motif = 'auto',
  primaryHex = '#111111',
  secondaryHex = '#fa5400',
  accentHex = '#ffffff',
  bannerTitle = '',
  seed = 1,
} = {}) {
  const resolvedMotif = motif === 'auto' ? detectMotifFromPrompt(prompt) : motif;
  const monogram = sanitizeXmlText(bannerTitle) || extractMonogramFromPrompt(prompt);
  const gradId = `crestGrad_${seed}_${Math.random().toString(36).slice(2, 6)}`;
  const starsY = shape === 'diamond' ? 204 : 200;

  return `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="512" height="512">
  <defs>
    <linearGradient id="${gradId}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${primaryHex}" />
      <stop offset="100%" stop-color="${secondaryHex}" />
    </linearGradient>
  </defs>
  ${buildShapePaths(shape, gradId, accentHex, secondaryHex)}
  ${buildMotifSvg(resolvedMotif, accentHex, primaryHex)}
  <rect x="52" y="148" width="152" height="38" rx="8" fill="${primaryHex}" stroke="${accentHex}" stroke-width="3.5" />
  <text x="128" y="175" text-anchor="middle" font-family="'Bebas Neue', Impact, Arial Black, sans-serif" font-size="28" font-weight="900" letter-spacing="3" fill="${accentHex}">${monogram}</text>
  <circle cx="104" cy="${starsY}" r="5" fill="${accentHex}" />
  <circle cx="128" cy="${starsY + 4}" r="6.5" fill="${secondaryHex}" stroke="${accentHex}" stroke-width="2" />
  <circle cx="152" cy="${starsY}" r="5" fill="${accentHex}" />
</svg>`.trim();
}

export function generateCrestVariations({
  prompt = 'Club Atlético',
  primaryHex = '#111111',
  secondaryHex = '#fa5400',
  accentHex = '#ffffff',
  preferredShape = 'shield',
  preferredMotif = 'auto',
} = {}) {
  const autoMotif = preferredMotif === 'auto' ? detectMotifFromPrompt(prompt) : preferredMotif;
  const monogram = extractMonogramFromPrompt(prompt);

  const variants = [
    {
      id: `var_${Date.now()}_1`,
      title: `Escudo ${monogram} Clásico`,
      shape: preferredShape,
      motif: autoMotif,
      pHex: primaryHex,
      sHex: secondaryHex,
      aHex: accentHex,
    },
    {
      id: `var_${Date.now()}_2`,
      title: `Edición Hexágono ${monogram}`,
      shape: preferredShape === 'hex' ? 'circle' : 'hex',
      motif: autoMotif === 'crown' ? 'star' : autoMotif,
      pHex: secondaryHex,
      sHex: primaryHex,
      aHex: '#ffffff',
    },
    {
      id: `var_${Date.now()}_3`,
      title: `Sello Pro ${monogram}`,
      shape: preferredShape === 'circle' ? 'diamond' : 'circle',
      motif: autoMotif === 'bolt' ? 'wings' : 'bolt',
      pHex: '#111111',
      sHex: secondaryHex,
      aHex: accentHex,
    },
  ];

  return variants.map((v, idx) => {
    const svg = buildGeneratedCrestSvg({
      prompt,
      shape: v.shape,
      motif: v.motif,
      primaryHex: v.pHex,
      secondaryHex: v.sHex,
      accentHex: v.aHex,
      bannerTitle: monogram,
      seed: idx + 1,
    });
    return {
      ...v,
      svg,
      dataUrl: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`,
    };
  });
}

export const CREST_SHAPE_OPTIONS = SHAPE_OPTIONS;
export const CREST_MOTIF_OPTIONS = [{ id: 'auto', label: 'Automático IA' }, ...MOTIF_RULES];
