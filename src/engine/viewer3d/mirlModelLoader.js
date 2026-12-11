/**
 * ATLETIQ Engine v5.0 — Decodificador Binario Nativo `.mirl` v1.1 + Extractor 2D de Patronaje Sastre Real
 *
 * Carga y descomprime en GPU los 4 escaneos textiles reales de alta densidad:
 *  - `football_f3_ka.mirl`: 38,319 vértices / 74,898 triángulos (Camiseta Fútbol F3 Basic)
 *  - `football_shorts_fp3.mirl`: 9,045 vértices / 17,476 triángulos (Short Fútbol FP3 Basic)
 *  - `basketball_b6_hero.mirl`: 31,204 vértices / 60,593 triángulos (Camiseta Baloncesto B6 Hero)
 *  - `basketball_shorts_bp6.mirl`: 55,791 vértices / 110,341 triángulos (Short Baloncesto BP6 Hero)
 *
 * Además extrae directamente desde la topología UV de cada pieza la silueta exacta de sastrería 2D
 * (`silhouetteCanvas`) y las aristas reales de costura/corte (`boundaryPath`) para el Laboratorio de Moldes 2D.
 */

import * as THREE from 'three';
import { mapMeshPartNameToPanel } from '../core/boundingBoxMath';
import { resolveAssetUrl } from '../../utils/assetUrl';

const parsedMirlCache = new Map();
const patternMask2DCache = new Map();

async function gunzipIfNeeded(arrayBuffer) {
  const head = new Uint8Array(arrayBuffer, 0, Math.min(2, arrayBuffer.byteLength));
  if (head.length >= 2 && head[0] === 0x1f && head[1] === 0x8b) {
    if (typeof DecompressionStream !== 'undefined') {
      const ds = new DecompressionStream('gzip');
      const stream = new Blob([arrayBuffer]).stream().pipeThrough(ds);
      const outBuf = await new Response(stream).arrayBuffer();
      return new Uint8Array(outBuf);
    }
  }
  return new Uint8Array(arrayBuffer);
}

function parseMirlBytes(bytes, mirlUrl = '') {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let idx = 0;

  const readByte = () => bytes[idx++];
  const readWord = () => {
    const v = view.getUint16(idx, true);
    idx += 2;
    return v;
  };
  const readInt = () => {
    const v = view.getUint32(idx, true);
    idx += 4;
    return v;
  };
  const readFloat = () => {
    const f = view.getFloat32(idx, true);
    idx += 4;
    return parseFloat(f.toFixed(3));
  };
  const readString = () => {
    const len = readInt();
    let s = '';
    for (let i = 0; i < len; i++) {
      s += String.fromCharCode(bytes[idx + i]);
    }
    idx += len;
    return s;
  };

  const version = readString();
  if (!version.startsWith('v1.1')) {
    throw new Error(`Formato .mirl no soportado: ${version}`);
  }
  const uvAsFloat = version.endsWith('_UVsAsFloat');

  const rawParts = [];
  let minX = Infinity, maxX = -Infinity;
  let minY = Infinity, maxY = -Infinity;
  let minZ = Infinity, maxZ = -Infinity;
  let totalVertices = 0;
  let totalFaces = 0;

  while (idx < bytes.byteLength) {
    const name = readString();
    const anzVertices = readInt();
    const anzFaces = readInt();
    const fx = readFloat();
    const fy = readFloat();
    const fz = readFloat();

    totalVertices += anzVertices;
    totalFaces += anzFaces;

    const positions = new Float32Array(anzVertices * 3);
    for (let i = 0; i < anzVertices; i++) {
      const x = readWord() / fx;
      const z = -readWord() / fy;
      const y = readWord() / fz;
      const p = i * 3;
      positions[p] = x;
      positions[p + 1] = y;
      positions[p + 2] = z;

      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      if (z < minZ) minZ = z;
      if (z > maxZ) maxZ = z;
    }

    const IndexArrayType = anzVertices < 65536 ? Uint16Array : Uint32Array;
    const indices = new IndexArrayType(anzFaces * 3);
    for (let f = 0; f < anzFaces; f++) {
      let a, b, c;
      if (anzVertices < 256) {
        a = readByte();
        b = readByte();
        c = readByte();
      } else if (anzVertices < 65536) {
        a = readWord();
        b = readWord();
        c = readWord();
      } else {
        a = readInt();
        b = readInt();
        c = readInt();
      }
      const base = f * 3;
      indices[base] = a;
      indices[base + 1] = b;
      indices[base + 2] = c;
    }

    const uvs = new Float32Array(anzVertices * 2);
    for (let f = 0; f < anzFaces; f++) {
      const base = f * 3;
      for (let k = 0; k < 3; k++) {
        const vi = indices[base + k] * 2;
        uvs[vi] = uvAsFloat ? readFloat() : readWord() / 65535;
        uvs[vi + 1] = uvAsFloat ? readFloat() : readWord() / 65535;
      }
    }

    rawParts.push({ name, anzVertices, anzFaces, positions, indices, uvs });
  }

  // Escala armónica de estudio: mantiene camisetas (~7.5 dm) y shorts (~5.0 dm) encuadrados con presencia heroica
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const cz = (minZ + maxZ) / 2;
  const spanMax = Math.max(maxX - minX, maxY - minY, 5.4);
  const worldScale = 2.62 / spanMax;

  const geometries = rawParts.map((part) => {
    const pos = part.positions;
    for (let i = 0; i < part.anzVertices; i++) {
      const p = i * 3;
      pos[p] = (pos[p] - cx) * worldScale;
      pos[p + 1] = (pos[p + 1] - cy) * worldScale;
      pos[p + 2] = (pos[p + 2] - cz) * worldScale;
    }

    const geo = new THREE.BufferGeometry();
    geo.setIndex(new THREE.BufferAttribute(part.indices, 1));
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(part.uvs, 2));
    geo.computeVertexNormals();
    geo.computeBoundingBox();
    geo.computeBoundingSphere();

    return {
      name: part.name,
      anzVertices: part.anzVertices,
      anzFaces: part.anzFaces,
      uvs: part.uvs,
      indices: part.indices,
      geometry: geo,
    };
  });

  return {
    mirlUrl,
    version,
    totalVertices,
    totalFaces,
    dimensions: {
      x: (maxX - minX) * worldScale,
      y: (maxY - minY) * worldScale,
      z: (maxZ - minZ) * worldScale,
    },
    parts: geometries,
  };
}

export async function loadMirlModelTemplate(mirlUrl = '/models/football_f3_ka.mirl') {
  const resolvedUrl = resolveAssetUrl(mirlUrl);
  if (parsedMirlCache.has(resolvedUrl)) {
    return parsedMirlCache.get(resolvedUrl);
  }

  const pending = (async () => {
    const resp = await fetch(resolvedUrl);
    if (!resp.ok) {
      throw new Error(`No se pudo cargar ${resolvedUrl} (${resp.status})`);
    }
    const rawBuf = await resp.arrayBuffer();
    const gunzipped = await gunzipIfNeeded(rawBuf);
    return parseMirlBytes(gunzipped, resolvedUrl);
  })();

  parsedMirlCache.set(resolvedUrl, pending);
  return pending;
}

/**
 * Extrae y almacena en caché la silueta 2D exacta de patronaje (`silhouetteCanvas`) y las aristas reales
 * de borde de costura (`boundaryPath`) a partir de los triángulos UV del archivo `.mirl`.
 */
export function getMirlPartPatternMask2D(template, partName, width = 768, height = 768) {
  if (!template) return null;
  const cacheKey = `${template.mirlUrl}|${partName}|${width}x${height}`;
  if (patternMask2DCache.has(cacheKey)) {
    return patternMask2DCache.get(cacheKey);
  }

  const part = template.parts.find((p) => p.name === partName);
  if (!part) return null;

  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = width;
  maskCanvas.height = height;
  const mCtx = maskCanvas.getContext('2d');
  mCtx.fillStyle = '#ffffff';

  const { uvs, indices, anzFaces } = part;

  // 1. Rasterizar por lotes todos los triángulos UV para obtener la máscara exacta sin huecos
  const BATCH = 1500;
  let minU = 1, maxU = 0, minV = 1, maxV = 0;

  for (let start = 0; start < anzFaces; start += BATCH) {
    const end = Math.min(anzFaces, start + BATCH);
    mCtx.beginPath();
    for (let f = start; f < end; f++) {
      const i0 = indices[f * 3] * 2;
      const i1 = indices[f * 3 + 1] * 2;
      const i2 = indices[f * 3 + 2] * 2;

      const u0 = uvs[i0], v0 = 1 - uvs[i0 + 1];
      const u1 = uvs[i1], v1 = 1 - uvs[i1 + 1];
      const u2 = uvs[i2], v2 = 1 - uvs[i2 + 1];

      if (u0 < minU) minU = u0; if (u0 > maxU) maxU = u0;
      if (v0 < minV) minV = v0; if (v0 > maxV) maxV = v0;

      mCtx.moveTo(u0 * width, v0 * height);
      mCtx.lineTo(u1 * width, v1 * height);
      mCtx.lineTo(u2 * width, v2 * height);
      mCtx.closePath();
    }
    mCtx.fill();
    // Sellado sub-píxel de costuras internas entre triángulos UV
    mCtx.lineWidth = 1.25;
    mCtx.strokeStyle = '#ffffff';
    mCtx.stroke();
  }

  // 2. Detectar las aristas exteriores reales de corte (aristas pertenecientes a 1 solo triángulo UV)
  const edgeCounts = new Map();
  const edgeCoords = new Map();
  const q = (val) => Math.round(val * 8192);

  const registerEdge = (uA, vA, uB, vB) => {
    const xA = q(uA), yA = q(vA);
    const xB = q(uB), yB = q(vB);
    if (xA === xB && yA === yB) return;
    const forward = xA < xB || (xA === xB && yA < yB);
    const key = forward ? `${xA},${yA}:${xB},${yB}` : `${xB},${yB}:${xA},${yA}`;
    const c = edgeCounts.get(key) || 0;
    edgeCounts.set(key, c + 1);
    if (c === 0) {
      edgeCoords.set(key, [uA * width, vA * height, uB * width, vB * height]);
    }
  };

  for (let f = 0; f < anzFaces; f++) {
    const i0 = indices[f * 3] * 2;
    const i1 = indices[f * 3 + 1] * 2;
    const i2 = indices[f * 3 + 2] * 2;
    const u0 = uvs[i0], v0 = 1 - uvs[i0 + 1];
    const u1 = uvs[i1], v1 = 1 - uvs[i1 + 1];
    const u2 = uvs[i2], v2 = 1 - uvs[i2 + 1];
    registerEdge(u0, v0, u1, v1);
    registerEdge(u1, v1, u2, v2);
    registerEdge(u2, v2, u0, v0);
  }

  const boundaryPath = new Path2D();
  for (const [key, count] of edgeCounts) {
    if (count === 1) {
      const seg = edgeCoords.get(key);
      boundaryPath.moveTo(seg[0], seg[1]);
      boundaryPath.lineTo(seg[2], seg[3]);
    }
  }

  const result = {
    maskCanvas,
    boundaryPath,
    uvBounds: { minU, maxU, minV, maxV },
    width,
    height,
  };
  patternMask2DCache.set(cacheKey, result);
  return result;
}

/**
 * Construye una textura tejida personalizada ATLETIQ PRO™ para la etiqueta interior de cuello/cintura (`Etikett`).
 */
export function buildNeckLabelCanvasTexture(sizeText = 'L') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 512, 256);

  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 4;
  ctx.strokeRect(14, 14, 484, 228);

  ctx.fillStyle = '#fbbf24';
  ctx.font = "900 42px 'Chakra Petch', sans-serif";
  ctx.textAlign = 'center';
  ctx.fillText('ARZA SPORT™', 256, 86);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = "700 22px 'Outfit', sans-serif";
  ctx.fillText('SUBLIMATION ENGINEERED', 256, 128);

  ctx.fillStyle = '#ffffff';
  ctx.font = "900 54px 'Bebas Neue', sans-serif";
  ctx.fillText(`SIZE ${sizeText || 'L'}`, 256, 204);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const ZIPPER_HARDWARE_PARTS = new Set(['RV', 'RVS-B', 'RVPL', 'RVPR', 'Toothmesh', 'Toothmesh_BG', 'GU']);

const sharedZipperHardwareMaterial = new THREE.MeshStandardMaterial({
  color: 0x1e2530,
  metalness: 0.72,
  roughness: 0.34,
  side: THREE.DoubleSide,
});

/**
 * Instancia un `THREE.Group` con todas las piezas del modelo `.mirl` conectadas a sus materiales individuales por pieza.
 */
/**
 * Rebuilds a short-sleeve MIRL arm BufferGeometry (`LeftArm` / `RightArm`) from its exact
 * watertight armhole seam (`armholeLoop`) into a single continuous, full-length anatomical
 * Goalkeeper Long Sleeve reaching torso-hem level — eliminating any short-sleeve hem flare,
 * adding clean cylindrical UVs, flush 360° elbow & cuff piping rings, tailored ribbed cuffs,
 * and sleek diamond-quilted 3D elbow protection pads.
 */
function extendShortSleeveGeometryToLong(srcGeo, extensionFactor = 1.0, torsoHemY = -1.21) {
  const posAttr = srcGeo.attributes?.position;
  const idxAttr = srcGeo.index;
  if (!posAttr || !idxAttr) {
    return { armGeometry: srcGeo, cuffGeometry: null };
  }

  const quantKey = (i) => {
    const x = Math.round(posAttr.getX(i) * 500);
    const y = Math.round(posAttr.getY(i) * 500);
    const z = Math.round(posAttr.getZ(i) * 500);
    return `${x}_${y}_${z}`;
  };

  // Detect boundary edges (`count === 1`) to isolate the exact armhole seam stitching onto Front & Back
  const edgeMap = new Map();
  const triCount = idxAttr.count / 3;
  for (let t = 0; t < triCount; t++) {
    const tri = [idxAttr.getX(t * 3), idxAttr.getX(t * 3 + 1), idxAttr.getX(t * 3 + 2)];
    for (let e = 0; e < 3; e++) {
      const a = tri[e];
      const b = tri[(e + 1) % 3];
      const ka = quantKey(a);
      const kb = quantKey(b);
      if (ka === kb) continue;
      const undir = ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`;
      const prev = edgeMap.get(undir);
      if (!prev) {
        edgeMap.set(undir, { count: 1, a, b, ka, kb });
      } else {
        prev.count += 1;
      }
    }
  }

  const boundaryEdges = [];
  for (const info of edgeMap.values()) {
    if (info.count === 1) boundaryEdges.push(info);
  }
  if (boundaryEdges.length < 12) {
    return { armGeometry: srcGeo, cuffGeometry: null };
  }

  const adj = new Map();
  boundaryEdges.forEach((edge, idx) => {
    if (!adj.has(edge.ka)) adj.set(edge.ka, []);
    if (!adj.has(edge.kb)) adj.set(edge.kb, []);
    adj.get(edge.ka).push(idx);
    adj.get(edge.kb).push(idx);
  });

  const visited = new Uint8Array(boundaryEdges.length);
  const loops = [];
  for (let start = 0; start < boundaryEdges.length; start++) {
    if (visited[start]) continue;
    const queue = [start];
    visited[start] = 1;
    const comp = [];
    while (queue.length) {
      const cur = queue.shift();
      const edge = boundaryEdges[cur];
      comp.push(edge);
      for (const nextKey of [edge.ka, edge.kb]) {
        for (const nbIdx of adj.get(nextKey) || []) {
          if (!visited[nbIdx]) {
            visited[nbIdx] = 1;
            queue.push(nbIdx);
          }
        }
      }
    }
    if (comp.length >= 24) {
      const verts = [];
      const seenKeys = new Set();
      const c = new THREE.Vector3();
      for (const edge of comp) {
        if (!seenKeys.has(edge.ka)) {
          seenKeys.add(edge.ka);
          const v = new THREE.Vector3(
            posAttr.getX(edge.a),
            posAttr.getY(edge.a),
            posAttr.getZ(edge.a)
          );
          verts.push(v);
          c.add(v);
        }
      }
      if (verts.length > 0) {
        c.divideScalar(verts.length);
        loops.push({ verts, centroid: c });
      }
    }
  }

  if (loops.length < 2) {
    return { armGeometry: srcGeo, cuffGeometry: null };
  }

  // Pick the proximal armhole loop (highest Y centroid & closest |X| to torso midline)
  loops.sort((la, lb) => (lb.centroid.y - Math.abs(lb.centroid.x) * 0.5) - (la.centroid.y - Math.abs(la.centroid.x) * 0.5));
  const armhole = loops[0];
  const ax = armhole.centroid.x;
  const ay = armhole.centroid.y;
  const az = armhole.centroid.z;
  const sideSign = ax >= 0 ? 1 : -1;

  // Sort armhole vertices cleanly by angle phi = atan2(z - az, y - ay) in [-PI, PI]
  // phi=0 (+Y shoulder top) -> outer sleeve; phi=+PI/2 (+Z) -> front; phi=±PI (-Y armpit) -> inner; phi=-PI/2 (-Z) -> back
  const sortedArmhole = armhole.verts
    .map((v) => ({
      phi: Math.atan2(v.z - az, v.y - ay),
      v,
    }))
    .sort((a, b) => a.phi - b.phi);

  const sampleArmholeAtAngle = (theta) => {
    let ang = theta;
    while (ang > Math.PI) ang -= Math.PI * 2;
    while (ang < -Math.PI) ang += Math.PI * 2;

    const n = sortedArmhole.length;
    if (ang <= sortedArmhole[0].phi || ang >= sortedArmhole[n - 1].phi) {
      const a = sortedArmhole[n - 1];
      const b = sortedArmhole[0];
      const span = b.phi + Math.PI * 2 - a.phi;
      const d = ang >= a.phi ? ang - a.phi : ang + Math.PI * 2 - a.phi;
      const t = span > 1e-5 ? d / span : 0;
      return new THREE.Vector3().lerpVectors(a.v, b.v, t);
    }
    let lo = 0;
    let hi = n - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (sortedArmhole[mid].phi <= ang) lo = mid;
      else hi = mid;
    }
    const a = sortedArmhole[lo];
    const b = sortedArmhole[hi];
    const span = b.phi - a.phi;
    const t = span > 1e-5 ? (ang - a.phi) / span : 0;
    return new THREE.Vector3().lerpVectors(a.v, b.v, t);
  };

  const smoothstep = (e0, e1, x) => {
    const k = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return k * k * (3 - 2 * k);
  };

  // Pre-sample N=64 smooth armhole ring anchors (lightly tucked 3mm into torso for a watertight seam)
  const radSegs = 64;
  const armholeRing = [];
  for (let i = 0; i <= radSegs; i++) {
    const theta = -Math.PI + (i / radSegs) * Math.PI * 2;
    const pt = sampleArmholeAtAngle(theta);
    pt.x -= sideSign * 0.004;
    armholeRing.push({ theta, pt });
  }

  // Exact anatomical goalkeeper sleeve surface evaluator: ONE continuous seamless mesh from armhole to wrist hem
  const startY = ay - 0.04;
  const targetWristY = Math.min(-1.08, (Number.isFinite(torsoHemY) ? torsoHemY : -1.21) + 0.015 * extensionFactor);
  const cuffStartS = 0.90;

  const evaluateSleevePoint = (s, ringIdx, cuffStep = 0) => {
    const { theta, pt: armPt } = armholeRing[ringIdx];
    const cosT = Math.cos(theta); // +1 outer arm, -1 inner arm
    const sinT = Math.sin(theta); // +1 front, -1 back

    // Natural relaxed goalkeeper arm centerline (clears torso cleanly even with full athletic sleeve volume)
    const cx =
      sideSign * (Math.abs(ax) + 0.222 + 0.088 * Math.pow(s, 0.78) + 0.014 * Math.sin(s * Math.PI));
    const cy = startY + (targetWristY - startY) * Math.pow(s, 0.94);
    const cz = az + 0.032 * Math.sin(s * Math.PI * 0.85) + 0.056 * Math.pow(s, 1.3);

    // Relaxed pro goalkeeper volume (matches Meshy reference — broad shoulder/bicep, full forearm,
    // soft fabric blousing above the wrist cuff, then crisp cinch into the ribbed cuff — zero "straw" look)
    const tTaper = smoothstep(0.14, 0.84, s);
    let rX = 0.218 - 0.044 * tTaper; // 0.218 upper arm -> 0.174 relaxed lower forearm
    let rZ = 0.238 - 0.054 * tTaper; // 0.238 upper arm -> 0.184 relaxed lower forearm

    // Soft organic cloth blousing above wrist cuff (s = 0.72..0.87) before cinching cleanly into cuff piping
    const wristBlouse =
      s > 0.70 && s < 0.885
        ? Math.sin(((s - 0.70) / 0.185) * Math.PI) * 0.017
        : 0;
    const cuffCinch = smoothstep(0.845, cuffStartS, s);
    const cinchFactor = 1 - 0.165 * cuffCinch; // gathers relaxed forearm smoothly into wrist piping

    // Realistic athletic fabric folds (inner bicep, elbow crease, and wrist gathering pleats)
    const innerCreaseMask =
      Math.max(0, -cosT * 0.7 + 0.3) *
      smoothstep(0.18, 0.36, s) *
      (1 - smoothstep(0.76, cuffStartS, s));
    const elbowFolds =
      innerCreaseMask *
      (Math.sin(s * 26 + theta * 2) * 0.0085 + Math.cos(s * 42 - theta * 3) * 0.0045);
    const wristPleats =
      s > 0.72 && s < cuffStartS
        ? Math.sin(((s - 0.72) / (cuffStartS - 0.72)) * Math.PI) *
          Math.sin(theta * 5 + s * 18) *
          0.0065
        : 0;

    const cuffScale =
      cuffStep === 1 ? 0.90 : cuffStep === 2 ? 0.875 : cuffStep >= 3 ? 0.855 : 1.0;

    rX = ((rX + wristBlouse + elbowFolds + wristPleats) * cinchFactor) * cuffScale;
    rZ = ((rZ + wristBlouse + elbowFolds * 0.75 + wristPleats) * cinchFactor) * cuffScale;

    const tx = cx + sideSign * cosT * rX;
    const ty = cy;
    const tz = cz + sinT * rZ;

    // C1-smooth transition from exact armhole loop (s=0) over full rounded deltoid shoulder cap into relaxed sleeve
    const capBlend = smoothstep(0.0, 0.26, s);
    const dome =
      Math.sin(Math.min(1, s / 0.26) * Math.PI) * Math.pow(Math.max(0, cosT), 1.25);

    const px = armPt.x * (1 - capBlend) + tx * capBlend + sideSign * dome * 0.088;
    const py = armPt.y * (1 - capBlend) + ty * capBlend + dome * 0.095;
    const pz = armPt.z * (1 - capBlend) + tz * capBlend;

    // Outward radial unit normal approximation for flush piping & elbow pad lift
    const nx = sideSign * cosT;
    const ny = dome * 0.25;
    const nz = sinT;
    const nLen = Math.hypot(nx, ny, nz) || 1;
    return { x: px, y: py, z: pz, nx: nx / nLen, ny: ny / nLen, nz: nz / nLen };
  };

  // Build main continuous sleeve body (42 smooth rings from s=0 -> cuffStartS for organic cloth folds & wrist blousing)
  const sleeveRingCount = 42;
  const posArr = [];
  const uvArr = [];
  const idxArr = [];
  const stride = radSegs + 1;

  for (let r = 0; r <= sleeveRingCount; r++) {
    const s = (r / sleeveRingCount) * cuffStartS;
    const vUv = 1 - s / cuffStartS; // 1 at shoulder -> 0 at cuff seam
    for (let i = 0; i <= radSegs; i++) {
      const pt = evaluateSleevePoint(s, i, 0);
      posArr.push(pt.x, pt.y, pt.z);
      uvArr.push(i / radSegs, vUv);
    }
  }

  for (let r = 0; r < sleeveRingCount; r++) {
    for (let i = 0; i < radSegs; i++) {
      const a = r * stride + i;
      const b = a + 1;
      const c = (r + 1) * stride + i;
      const d = c + 1;
      if (sideSign > 0) {
        idxArr.push(a, b, c, b, d, c);
      } else {
        idxArr.push(a, c, b, b, c, d);
      }
    }
  }

  // Build tailored ribbed wrist cuff (cuffStartS -> 1.00) with crisp step-in collar
  const cuffRingCount = 4;
  const cuffPositions = [];
  const cuffUvs = [];
  const cuffIndices = [];
  for (let r = 0; r <= cuffRingCount; r++) {
    const frac = r / cuffRingCount;
    const s = cuffStartS + frac * (1 - cuffStartS);
    const cuffStep = r === 0 ? 0 : r === 1 ? 1 : r === 2 ? 2 : 3;
    for (let i = 0; i <= radSegs; i++) {
      const pt = evaluateSleevePoint(s, i, cuffStep);
      cuffPositions.push(pt.x, pt.y, pt.z);
      cuffUvs.push(i / radSegs, frac);
    }
  }
  for (let r = 0; r < cuffRingCount; r++) {
    for (let i = 0; i < radSegs; i++) {
      const a = r * stride + i;
      const b = a + 1;
      const c = (r + 1) * stride + i;
      const d = c + 1;
      if (sideSign > 0) {
        cuffIndices.push(a, b, c, b, d, c);
      } else {
        cuffIndices.push(a, c, b, b, c, d);
      }
    }
  }

  // Build 100% flush 360° raised accent piping rings evaluated directly on the lofted sleeve surface
  const buildLoftedPipingRing = (ringS, tubeRadius, lift = 0.0036) => {
    const pts = [];
    const step = 2;
    for (let i = 0; i < radSegs; i += step) {
      const pt = evaluateSleevePoint(ringS, i, 0);
      pts.push(
        new THREE.Vector3(
          pt.x + pt.nx * lift,
          pt.y + pt.ny * lift,
          pt.z + pt.nz * lift
        )
      );
    }
    const curve = new THREE.CatmullRomCurve3(pts, true);
    return new THREE.TubeGeometry(curve, 56, tubeRadius, 8, true);
  };

  const elbowPipingGeometry = buildLoftedPipingRing(0.435, 0.0056, 0.0038);
  const cuffPipingGeometry = buildLoftedPipingRing(cuffStartS, 0.0052, 0.0034);

  // Build sleek high-res 3D diamond-quilted goalkeeper elbow protection pad (outer-posterior elbow)
  const buildElbowPadGeometry = () => {
    const sStart = 0.46;
    const sEnd = 0.725;
    const uSegs = 44;
    const vSegs = 52;
    // Centered on outer-posterior elbow (theta = -0.32 * PI: outer-back face, zero bulky lump on front silhouette)
    const centerTheta = -0.32 * Math.PI;
    const arcHalfAngle = 0.84;

    const sampleAtTheta = (s, thetaVal) => {
      let norm = (thetaVal + Math.PI) / (Math.PI * 2);
      norm = ((norm % 1) + 1) % 1;
      const exact = norm * radSegs;
      const i0 = Math.floor(exact) % radSegs;
      const i1 = (i0 + 1) % radSegs;
      const f = exact - Math.floor(exact);
      const p0 = evaluateSleevePoint(s, i0, 0);
      const p1 = evaluateSleevePoint(s, i1, 0);
      return {
        x: p0.x + (p1.x - p0.x) * f,
        y: p0.y + (p1.y - p0.y) * f,
        z: p0.z + (p1.z - p0.z) * f,
        nx: p0.nx + (p1.nx - p0.nx) * f,
        ny: p0.ny + (p1.ny - p0.ny) * f,
        nz: p0.nz + (p1.nz - p0.nz) * f,
      };
    };

    const padPos = [];
    const padUv = [];
    const padIdx = [];

    for (let iv = 0; iv <= vSegs; iv++) {
      const vFrac = iv / vSegs;
      const sv = vFrac * 2 - 1;
      const s = sStart + vFrac * (sEnd - sStart);

      for (let iu = 0; iu <= uSegs; iu++) {
        const uFrac = iu / uSegs;
        const su = uFrac * 2 - 1;
        const thetaVal = centerTheta + su * arcHalfAngle;
        const base = sampleAtTheta(s, thetaVal);

        // Rounded stadium silhouette matching the 512x512 procedural quilted PBR map 1:1
        const halfW = 0.92 - Math.max(0, sv) * 0.14;
        const qx = Math.max(0, Math.abs(su) / halfW - 0.52);
        const qy = Math.max(0, Math.abs(sv) - 0.50);
        const distBorder = 0.45 - Math.hypot(qx, qy);
        const padMask = smoothstep(0.0, 0.14, distBorder);

        const borderStitch = Math.exp(-Math.pow((distBorder - 0.075) / 0.028, 2));
        const dMetric = Math.abs(su) / 0.36 + Math.abs(sv) / 0.33;
        const innerDiamond = Math.exp(-Math.pow((dMetric - 1.0) / 0.085, 2));
        const outerDiamond = Math.exp(-Math.pow((dMetric - 1.78) / 0.095, 2));
        const diagA = Math.exp(-Math.pow((su * 0.84 - sv * 0.72) / 0.062, 2));
        const diagB = Math.exp(-Math.pow((su * 0.84 + sv * 0.72) / 0.062, 2));
        const horizSplit = Math.exp(-Math.pow(sv / 0.056, 2)) * smoothstep(0.26, 0.50, Math.abs(su));
        const groove = Math.min(
          1,
          borderStitch * 0.78 +
            innerDiamond * 0.95 +
            outerDiamond * 0.70 +
            (diagA + diagB) * 0.72 * smoothstep(0.25, 0.42, dMetric) +
            horizSplit * 0.60
        );

        // Sleek form-fitting neoprene relief (+0.0095 max cushion lift, crisp carved flex channels)
        const lift =
          padMask > 0.001
            ? 0.0015 + padMask * (0.0095 - groove * 0.0052)
            : -0.0022;
        const nLen = Math.hypot(base.nx, base.ny, base.nz) || 1;
        padPos.push(
          base.x + (base.nx / nLen) * lift,
          base.y + (base.ny / nLen) * lift,
          base.z + (base.nz / nLen) * lift
        );
        padUv.push(uFrac, vFrac);
      }
    }

    const rowStride = uSegs + 1;
    for (let iv = 0; iv < vSegs; iv++) {
      for (let iu = 0; iu < uSegs; iu++) {
        const a = iv * rowStride + iu;
        const b = a + 1;
        const c = a + rowStride;
        const d = c + 1;
        if (sideSign > 0) {
          padIdx.push(a, b, c, b, d, c);
        } else {
          padIdx.push(a, c, b, b, c, d);
        }
      }
    }

    const padGeo = new THREE.BufferGeometry();
    padGeo.setAttribute('position', new THREE.Float32BufferAttribute(padPos, 3));
    padGeo.setAttribute('uv', new THREE.Float32BufferAttribute(padUv, 2));
    padGeo.setIndex(padIdx);
    padGeo.computeVertexNormals();
    return padGeo;
  };

  const elbowPadGeometry = buildElbowPadGeometry();

  const extendedArmGeo = new THREE.BufferGeometry();
  extendedArmGeo.setAttribute('position', new THREE.Float32BufferAttribute(posArr, 3));
  extendedArmGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvArr, 2));
  extendedArmGeo.setIndex(idxArr);
  extendedArmGeo.computeVertexNormals();

  const cuffGeometry = new THREE.BufferGeometry();
  cuffGeometry.setAttribute('position', new THREE.Float32BufferAttribute(cuffPositions, 3));
  cuffGeometry.setAttribute('uv', new THREE.Float32BufferAttribute(cuffUvs, 2));
  cuffGeometry.setIndex(cuffIndices);
  cuffGeometry.computeVertexNormals();

  return {
    armGeometry: extendedArmGeo,
    cuffGeometry,
    elbowPadGeometry,
    elbowPipingGeometry,
    cuffPipingGeometry,
  };
}

/**
 * Adapta visualmente el cuello 3D sobre modelos `.mirl` cuando el cliente elige
 * `Cuello V`, `Redondo` o `Cuello Polo` (solapas dobladas y aletilla frontal).
 */
function attachProceduralCollarGeometry(group, collarMat, accentMat, collarStyle = 'v_neck') {
  if (!collarStyle || collarStyle === 'v_neck') return;

  const collarPart = group.getObjectByName('Collar') || group.getObjectByName('CollarOutside');
  if (!collarPart?.isMesh || !collarPart.geometry) return;

  const box = new THREE.Box3().setFromObject(collarPart);
  if (box.isEmpty()) return;

  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const neckRadiusX = Math.max(0.08, size.x * 0.45);
  const neckRadiusZ = Math.max(0.07, size.z * 0.44);
  const topY = box.max.y - size.y * 0.16;

  if (collarStyle === 'round') {
    // Mantener el cuello base visible para sellar 100% la unión con Front/Back sin rendijas,
    // y esculpir encima la banda atlética redonda continua + cierre limpio del vértice V frontal
    collarPart.visible = true;

    const segs = 48;
    const bandPos = [];
    const bandUv = [];
    const bandIdx = [];
    const bandHeight = 0.088;

    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const a = t * Math.PI * 2;
      const cosA = Math.cos(a);
      const sinA = Math.sin(a);
      const frontAmt = Math.max(0, sinA);
      const backAmt = Math.max(0, -sinA);

      // Banda redonda atlética continua pegada al cuello (sin huecos laterales ni doble borde)
      const rxTop = neckRadiusX * 0.97;
      const rzTop = neckRadiusZ * 0.96;
      const rxBot = neckRadiusX * 1.13;
      const rzBot = neckRadiusZ * (1.13 + frontAmt * 0.07);

      const yTop = topY + 0.022 + backAmt * 0.018 - frontAmt * (size.y * 0.36);
      const yBot = yTop - bandHeight - frontAmt * 0.028;

      const xTop = center.x + cosA * rxTop;
      const zTop = center.z + sinA * rzTop;
      const xBot = center.x + cosA * rxBot;
      const zBot = center.z + sinA * rzBot;

      bandPos.push(xTop, yTop, zTop, xBot, yBot, zBot);
      bandUv.push(t, 0.15, t, 0.88);
    }

    for (let i = 0; i < segs; i++) {
      const a = i * 2;
      const b = a + 2;
      bandIdx.push(a, b, a + 1, a + 1, b, b + 1);
    }

    const crewGeo = new THREE.BufferGeometry();
    crewGeo.setAttribute('position', new THREE.Float32BufferAttribute(bandPos, 3));
    crewGeo.setAttribute('uv', new THREE.Float32BufferAttribute(bandUv, 2));
    crewGeo.setIndex(bandIdx);
    crewGeo.computeVertexNormals();

    const crewMesh = new THREE.Mesh(crewGeo, collarMat);
    crewMesh.name = 'CollarCrewBand';
    crewMesh.castShadow = true;
    crewMesh.receiveShadow = true;
    crewMesh.userData = { partName: 'Collar', panel: 'collar', isDroppable: false };
    group.add(crewMesh);

    // Inserto acanalado frontal que cierra el escote V sin cortes ni superposiciones en contrastes altos
    const gCols = 12;
    const gRows = 8;
    const gPos = [];
    const gUv = [];
    const gIdx = [];
    const vBottomY = box.min.y - 0.01;
    for (let r = 0; r <= gRows; r++) {
      const rf = r / gRows;
      const halfSpan = (1 - rf * 0.85) * (neckRadiusX * 0.68);
      for (let c = 0; c <= gCols; c++) {
        const cf = c / gCols;
        const uNorm = cf * 2 - 1;
        const x = center.x + uNorm * halfSpan;
        const arcRatio = Math.sqrt(Math.max(0, 1 - uNorm * uNorm));
        const topEdgeY = topY - 0.068 - arcRatio * (size.y * 0.34);
        const y = topEdgeY * (1 - rf) + vBottomY * rf;
        const z = center.z + neckRadiusZ * (1.03 + arcRatio * 0.11) + rf * 0.025;
        gPos.push(x, y, z);
        gUv.push(0.5 + uNorm * 0.25, 0.25 + rf * 0.55);
      }
    }
    const gStride = gCols + 1;
    for (let r = 0; r < gRows; r++) {
      for (let c = 0; c < gCols; c++) {
        const a = r * gStride + c;
        const b = a + 1;
        const d = a + gStride;
        const e = d + 1;
        gIdx.push(a, d, b, b, d, e);
      }
    }
    const gussetGeo = new THREE.BufferGeometry();
    gussetGeo.setAttribute('position', new THREE.Float32BufferAttribute(gPos, 3));
    gussetGeo.setAttribute('uv', new THREE.Float32BufferAttribute(gUv, 2));
    gussetGeo.setIndex(gIdx);
    gussetGeo.computeVertexNormals();

    const gussetMesh = new THREE.Mesh(gussetGeo, collarMat);
    gussetMesh.name = 'CollarCrewGusset';
    gussetMesh.castShadow = false;
    gussetMesh.receiveShadow = true;
    gussetMesh.userData = { partName: 'Collar', panel: 'collar', isDroppable: false };
    group.add(gussetMesh);
    return;
  }

  if (collarStyle === 'polo') {
    const poloGroup = new THREE.Group();
    poloGroup.name = 'CollarPoloAssembly';

    // Solapa continua esculpida que abraza el cuello y cae hacia los hombros/pecho sin huecos
    const steps = 48;
    const startAng = Math.PI * 0.57; // extremo izquierdo de la abertura frontal
    const endAng = Math.PI * 2.43;   // extremo derecho de la abertura frontal
    const positions = [];
    const uvs = [];
    const indices = [];

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const a = startAng + t * (endAng - startAng);
      const cosA = Math.cos(a);
      const sinA = Math.sin(a);
      const frontAmt = Math.max(0, sinA); // 1 al frente, 0 atrás
      const backAmt = Math.max(0, -sinA);
      // Borde interior pegado exactamente al perímetro del cuello
      const inR_X = neckRadiusX * 0.99;
      const inR_Z = neckRadiusZ * 0.99;
      const inX = center.x + cosA * inR_X;
      const inZ = center.z + sinA * inR_Z;
      const inY = topY + 0.018 + backAmt * 0.022 - frontAmt * (size.y * 0.42);

      // Solapa plegada hacia afuera y abajo con puntas más pronunciadas al frente
      const lapelDrop = 0.078 + frontAmt * 0.042;
      const flareScale = 1.24 + frontAmt * 0.07;
      const outX = center.x + cosA * (neckRadiusX * flareScale);
      const outZ = center.z + sinA * (neckRadiusZ * (1.22 + frontAmt * 0.09));
      const outY = inY - lapelDrop;

      // Borde superior redondeado (cresta del doblez)
      const midX = center.x + cosA * (neckRadiusX * 1.11);
      const midZ = center.z + sinA * (neckRadiusZ * 1.11);
      const midY = inY + 0.016;

      positions.push(inX, inY, inZ, midX, midY, midZ, outX, outY, outZ);
      uvs.push(t, 0.0, t, 0.4, t, 1.0);
    }

    for (let i = 0; i < steps; i++) {
      const a0 = i * 3;
      const b0 = (i + 1) * 3;
      // Banda interna -> doblez superior
      indices.push(a0, b0, a0 + 1, a0 + 1, b0, b0 + 1);
      // Doblez superior -> caída externa de la solapa
      indices.push(a0 + 1, b0 + 1, a0 + 2, a0 + 2, b0 + 1, b0 + 2);
    }

    const flapGeo = new THREE.BufferGeometry();
    flapGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    flapGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    flapGeo.setIndex(indices);
    flapGeo.computeVertexNormals();

    const flapMesh = new THREE.Mesh(flapGeo, collarMat);
    flapMesh.name = 'CollarPoloFlap';
    flapMesh.castShadow = true;
    flapMesh.receiveShadow = true;
    flapMesh.userData = { partName: 'Collar', panel: 'collar', isDroppable: false };
    poloGroup.add(flapMesh);

    // Aletilla frontal adherida al pecho justo debajo de la abertura del cuello con 2 botones
    const placketH = Math.max(0.145, size.y * 0.82);
    const placketY = box.min.y - placketH * 0.28;
    const placketZ = box.max.z + 0.006;
    const placketGeo = new THREE.BoxGeometry(0.044, placketH, 0.008);
    const placketMesh = new THREE.Mesh(placketGeo, collarMat);
    placketMesh.name = 'CollarPoloPlacket';
    placketMesh.position.set(center.x, placketY, placketZ);
    placketMesh.rotation.x = -0.14;
    placketMesh.castShadow = true;
    placketMesh.receiveShadow = true;
    placketMesh.userData = { partName: 'Collar', panel: 'collar', isDroppable: false };
    poloGroup.add(placketMesh);

    const btnMat = accentMat || collarMat;
    [0.028, -0.026].forEach((offsetY, idx) => {
      const btnGeo = new THREE.CylinderGeometry(0.0075, 0.0075, 0.005, 16);
      btnGeo.rotateX(Math.PI / 2);
      const btn = new THREE.Mesh(btnGeo, btnMat);
      btn.name = `CollarPoloButton_${idx + 1}`;
      btn.position.set(center.x, placketY + offsetY, placketZ + 0.006);
      poloGroup.add(btn);
    });

    group.add(poloGroup);
  }
}

export function instantiateMirlGarmentGroup(
  template,
  partMaterialsMap,
  neckLabelMat,
  hemFlagMat,
  options = {},
) {
  const group = new THREE.Group();
  group.name = 'ArzaMirlGarmentGroup';
  const useLongSleeves = options?.sleeveLength === 'long';
  const collarStyle = options?.collarStyle || 'v_neck';

  const fallbackMat =
    partMaterialsMap.Front ||
    partMaterialsMap.FrontLeftPart ||
    partMaterialsMap.RightLeg ||
    partMaterialsMap.RechtesBeinvorne ||
    partMaterialsMap.LeftLeg ||
    partMaterialsMap.Collar ||
    partMaterialsMap.CollarOutside;

  // Medir la altura real del ruedo inferior (`Front` / `Back`) para nivelar exactamente los puños de manga larga
  let torsoHemY = -1.21;
  if (useLongSleeves) {
    const frontPart = template.parts.find((p) => p.name === 'Front');
    if (frontPart?.geometry) {
      frontPart.geometry.computeBoundingBox();
      if (frontPart.geometry.boundingBox) {
        torsoHemY = frontPart.geometry.boundingBox.min.y;
      }
    }
  }

  for (const part of template.parts) {
    let mat = partMaterialsMap[part.name];
    const panel = mapMeshPartNameToPanel(part.name);
    let isDroppable = Boolean(panel);

    if (part.name === 'Etikett') {
      mat = neckLabelMat;
      isDroppable = false;
    } else if (part.name === 'EtikettFahne') {
      mat = hemFlagMat;
      isDroppable = false;
    } else if (ZIPPER_HARDWARE_PARTS.has(part.name)) {
      mat = sharedZipperHardwareMaterial;
      isDroppable = false;
    } else if (!mat) {
      mat = fallbackMat;
    }

    let finalGeometry = part.geometry;
    let cuffGeo = null;
    let elbowPadGeo = null;
    let elbowPipingGeo = null;
    let cuffPipingGeo = null;
    if (useLongSleeves && (part.name === 'LeftArm' || part.name === 'RightArm')) {
      const res = extendShortSleeveGeometryToLong(part.geometry, 1.0, torsoHemY);
      finalGeometry = res.armGeometry;
      cuffGeo = res.cuffGeometry;
      elbowPadGeo = res.elbowPadGeometry || null;
      elbowPipingGeo = res.elbowPipingGeometry || null;
      cuffPipingGeo = res.cuffPipingGeometry || null;
    }

    const mesh = new THREE.Mesh(finalGeometry, mat);
    mesh.name = part.name;
    mesh.castShadow = part.name !== 'Etikett';
    mesh.receiveShadow = true;
    mesh.userData = {
      partName: part.name,
      panel,
      isDroppable,
      vertices: part.anzVertices,
      faces: part.anzFaces,
    };
    group.add(mesh);

    if (cuffGeo) {
      const cuffMat = partMaterialsMap.Collar || partMaterialsMap.CollarOutside || mat;
      const cuffMesh = new THREE.Mesh(cuffGeo, cuffMat);
      cuffMesh.name = `${part.name}Cuff`;
      cuffMesh.castShadow = true;
      cuffMesh.receiveShadow = true;
      cuffMesh.userData = {
        partName: `${part.name}Cuff`,
        panel: 'collar',
        isDroppable: false,
      };
      group.add(cuffMesh);
    }

    if (elbowPadGeo) {
      const padMat = partMaterialsMap.GoalkeeperElbowPad || partMaterialsMap.Collar || mat;
      const padMesh = new THREE.Mesh(elbowPadGeo, padMat);
      padMesh.name = `${part.name}ElbowPad`;
      padMesh.castShadow = true;
      padMesh.receiveShadow = true;
      padMesh.userData = {
        partName: `${part.name}ElbowPad`,
        panel: 'collar',
        isDroppable: false,
      };
      group.add(padMesh);
    }

    const pipingMat = partMaterialsMap.GoalkeeperPiping || partMaterialsMap.Collar || mat;
    if (elbowPipingGeo) {
      const epMesh = new THREE.Mesh(elbowPipingGeo, pipingMat);
      epMesh.name = `${part.name}ElbowPiping`;
      epMesh.castShadow = true;
      epMesh.receiveShadow = true;
      epMesh.userData = { partName: `${part.name}ElbowPiping`, panel: 'collar', isDroppable: false };
      group.add(epMesh);
    }
    if (cuffPipingGeo) {
      const cpMesh = new THREE.Mesh(cuffPipingGeo, pipingMat);
      cpMesh.name = `${part.name}CuffPiping`;
      cpMesh.castShadow = true;
      cpMesh.receiveShadow = true;
      cpMesh.userData = { partName: `${part.name}CuffPiping`, panel: 'collar', isDroppable: false };
      group.add(cpMesh);
    }
  }

  const collarMat = partMaterialsMap.Collar || partMaterialsMap.CollarOutside || fallbackMat;
  attachProceduralCollarGeometry(group, collarMat, partMaterialsMap.Front || fallbackMat, collarStyle);

  return group;
}
