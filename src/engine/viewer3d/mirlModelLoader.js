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
 * Extends a short-sleeve MIRL arm BufferGeometry (LeftArm / RightArm) cleanly down to
 * wrist length (mandatory Goalkeeper Long Sleeve) while keeping outward normals, UVs,
 * and a snug ribbed wrist cuff collar geometry.
 */
function extendShortSleeveGeometryToLong(srcGeo, extensionFactor = 1.18) {
  const posAttr = srcGeo.attributes?.position;
  const uvAttr = srcGeo.attributes?.uv;
  const idxAttr = srcGeo.index;
  if (!posAttr || !idxAttr) {
    return { armGeometry: srcGeo, cuffGeometry: null };
  }

  const quantKey = (i) => {
    const x = Math.round(posAttr.getX(i) * 2000);
    const y = Math.round(posAttr.getY(i) * 2000);
    const z = Math.round(posAttr.getZ(i) * 2000);
    return `${x}_${y}_${z}`;
  };

  // Count undirected position-keyed edges & retain directed triangle half-edges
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
  if (boundaryEdges.length < 6) {
    return { armGeometry: srcGeo, cuffGeometry: null };
  }

  // Group boundary edges into connected closed/open loops via posKey adjacency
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
    if (comp.length >= 6) {
      const c = new THREE.Vector3();
      const seenKeys = new Set();
      let uniqCount = 0;
      for (const edge of comp) {
        if (!seenKeys.has(edge.ka)) {
          seenKeys.add(edge.ka);
          c.x += posAttr.getX(edge.a);
          c.y += posAttr.getY(edge.a);
          c.z += posAttr.getZ(edge.a);
          uniqCount++;
        }
      }
      if (uniqCount > 0) c.divideScalar(uniqCount);
      loops.push({ edges: comp, centroid: c });
    }
  }

  if (loops.length < 2) {
    return { armGeometry: srcGeo, cuffGeometry: null };
  }

  // Pick distal cuff loop (largest |x| from torso midline and lowest y) vs proximal armhole
  loops.sort((la, lb) => {
    const scoreA = Math.abs(la.centroid.x) * 1.4 - la.centroid.y;
    const scoreB = Math.abs(lb.centroid.x) * 1.4 - lb.centroid.y;
    return scoreB - scoreA;
  });

  const distalLoop = loops[0];
  const armholeLoop = loops[loops.length - 1];

  // Primary arm direction from armhole center through short cuff center (pointing down/out along A-pose arm)
  const armDir = new THREE.Vector3().subVectors(distalLoop.centroid, armholeLoop.centroid);
  const shortLen = Math.max(0.25, armDir.length());
  armDir.normalize();
  // Ensure gentle anatomical forearm drop (-Y) + slight natural forward flex (+Z)
  armDir.y = Math.min(armDir.y, -0.45);
  armDir.z += 0.08;
  armDir.normalize();

  const extDist = Math.max(0.95, Math.min(1.42, shortLen * 2.15)) * extensionFactor;
  const sleeveRings = 9;
  const cuffRings = 2;

  // Compute radial vectors around distal cuff centroid
  const posArr = Array.from(posAttr.array);
  const uvArr = uvAttr ? Array.from(uvAttr.array) : [];
  const idxArr = Array.from(idxAttr.array);
  const cuffPositions = [];
  const cuffUvs = [];
  const cuffIndices = [];

  const getRingTransform = (origIdx, t, isCuff = false) => {
    const ox = posAttr.getX(origIdx) - distalLoop.centroid.x;
    const oy = posAttr.getY(origIdx) - distalLoop.centroid.y;
    const oz = posAttr.getZ(origIdx) - distalLoop.centroid.z;

    // Gentle elbow bend & anatomical forearm taper to snug wrist cuff
    const bendDown = Math.pow(t, 1.5) * 0.14;
    const elbowFwd = Math.sin(t * Math.PI * 0.75) * 0.065;
    const taper = isCuff ? 0.61 : 1 - 0.37 * Math.pow(t, 1.08);
    const advance = t * extDist;

    const nx = distalLoop.centroid.x + armDir.x * advance + ox * taper;
    const ny = distalLoop.centroid.y + armDir.y * advance - bendDown + oy * taper;
    const nz = distalLoop.centroid.z + armDir.z * advance + elbowFwd + oz * taper;

    const ou = uvAttr ? uvAttr.getX(origIdx) : 0.5;
    const ov = uvAttr ? uvAttr.getY(origIdx) : 0.5;
    const nv = Math.max(0.02, Math.min(0.98, ov * (1 - t * 0.45) + 0.04 * t));
    return { x: nx, y: ny, z: nz, u: ou, v: nv };
  };

  // Clone base vertices per ring cleanly so seam UVs stay intact
  const addVertex = (x, y, z, u, v, targetPos, targetUv) => {
    const idx = targetPos.length / 3;
    targetPos.push(x, y, z);
    if (targetUv) targetUv.push(u, v);
    return idx;
  };

  // Extrude sleeve body rings (0 .. sleeveRings)
  const sleeveRingCache = new Map();
  const getOrCreateSleeveVert = (origIdx, ringStep) => {
    const key = `${origIdx}_${ringStep}`;
    if (sleeveRingCache.has(key)) return sleeveRingCache.get(key);
    if (ringStep === 0) {
      sleeveRingCache.set(key, origIdx);
      return origIdx;
    }
    const t = ringStep / sleeveRings;
    const pt = getRingTransform(origIdx, t * 0.91, false);
    const nIdx = addVertex(pt.x, pt.y, pt.z, pt.u, pt.v, posArr, uvArr.length ? uvArr : null);
    sleeveRingCache.set(key, nIdx);
    return nIdx;
  };

  for (let r = 0; r < sleeveRings; r++) {
    for (const edge of distalLoop.edges) {
      const a0 = getOrCreateSleeveVert(edge.a, r);
      const b0 = getOrCreateSleeveVert(edge.b, r);
      const a1 = getOrCreateSleeveVert(edge.a, r + 1);
      const b1 = getOrCreateSleeveVert(edge.b, r + 1);
      idxArr.push(b0, a0, a1);
      idxArr.push(b0, a1, b1);
    }
  }

  // Extrude ribbed wrist cuff collar (final 9% -> 100%)
  const cuffRingCache = new Map();
  const getOrCreateCuffVert = (origIdx, step) => {
    const key = `${origIdx}_${step}`;
    if (cuffRingCache.has(key)) return cuffRingCache.get(key);
    const t = 0.91 + (step / cuffRings) * 0.09;
    const pt = getRingTransform(origIdx, t, step > 0);
    // Subtle raised cuff thickness at step 0..1
    const idx = addVertex(pt.x, pt.y, pt.z, pt.u, step / cuffRings, cuffPositions, cuffUvs);
    cuffRingCache.set(key, idx);
    return idx;
  };

  for (let r = 0; r < cuffRings; r++) {
    for (const edge of distalLoop.edges) {
      const a0 = getOrCreateCuffVert(edge.a, r);
      const b0 = getOrCreateCuffVert(edge.b, r);
      const a1 = getOrCreateCuffVert(edge.a, r + 1);
      const b1 = getOrCreateCuffVert(edge.b, r + 1);
      cuffIndices.push(b0, a0, a1);
      cuffIndices.push(b0, a1, b1);
    }
  }

  const extendedArmGeo = new THREE.BufferGeometry();
  extendedArmGeo.setAttribute('position', new THREE.Float32BufferAttribute(posArr, 3));
  if (uvArr.length) {
    extendedArmGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvArr, 2));
  }
  extendedArmGeo.setIndex(idxArr);
  extendedArmGeo.computeVertexNormals();

  const cuffGeometry = new THREE.BufferGeometry();
  cuffGeometry.setAttribute('position', new THREE.Float32BufferAttribute(cuffPositions, 3));
  cuffGeometry.setAttribute('uv', new THREE.Float32BufferAttribute(cuffUvs, 2));
  cuffGeometry.setIndex(cuffIndices);
  cuffGeometry.computeVertexNormals();

  return { armGeometry: extendedArmGeo, cuffGeometry };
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
    const crewCurvePoints = [];
    const segs = 36;
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const x = center.x + Math.cos(a) * neckRadiusX;
      const z = center.z + Math.sin(a) * neckRadiusZ;
      const frontFactor = Math.max(0, Math.sin(a));
      const y = topY - frontFactor * size.y * 0.44 + (frontFactor === 0 ? 0.008 : 0);
      crewCurvePoints.push(new THREE.Vector3(x, y, z));
    }
    const crewCurve = new THREE.CatmullRomCurve3(crewCurvePoints, true);
    const crewGeo = new THREE.TubeGeometry(crewCurve, 48, 0.015, 10, true);
    const crewMesh = new THREE.Mesh(crewGeo, collarMat);
    crewMesh.name = 'CollarCrewBand';
    crewMesh.castShadow = true;
    crewMesh.receiveShadow = true;
    crewMesh.userData = { partName: 'Collar', panel: 'collar', isDroppable: false };
    group.add(crewMesh);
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
    if (useLongSleeves && (part.name === 'LeftArm' || part.name === 'RightArm')) {
      const res = extendShortSleeveGeometryToLong(part.geometry, 1.0);
      finalGeometry = res.armGeometry;
      cuffGeo = res.cuffGeometry;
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
  }

  const collarMat = partMaterialsMap.Collar || partMaterialsMap.CollarOutside || fallbackMat;
  attachProceduralCollarGeometry(group, collarMat, partMaterialsMap.Front || fallbackMat, collarStyle);

  return group;
}
