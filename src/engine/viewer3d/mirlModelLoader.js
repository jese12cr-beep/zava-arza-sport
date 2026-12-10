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
    const x = Math.round(posAttr.getX(i) * 500);
    const y = Math.round(posAttr.getY(i) * 500);
    const z = Math.round(posAttr.getZ(i) * 500);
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

  // Primary arm direction from armhole center through short cuff center (natural sleeve tangent)
  const rawArmVec = new THREE.Vector3().subVectors(distalLoop.centroid, armholeLoop.centroid);
  const shortLen = Math.max(0.25, rawArmVec.length());
  const armDir = rawArmVec.clone().normalize();

  // Filter out any stray underarm-seam boundary edges so only the true distal cuff rim extrudes
  const projAlongArm = (vIdx) =>
    (posAttr.getX(vIdx) - armholeLoop.centroid.x) * armDir.x +
    (posAttr.getY(vIdx) - armholeLoop.centroid.y) * armDir.y +
    (posAttr.getZ(vIdx) - armholeLoop.centroid.z) * armDir.z;

  let maxDistalProj = -Infinity;
  for (const edge of distalLoop.edges) {
    maxDistalProj = Math.max(maxDistalProj, projAlongArm(edge.a), projAlongArm(edge.b));
  }
  const rimCutoff = maxDistalProj - Math.max(0.08, shortLen * 0.28);
  const cleanRimEdges = distalLoop.edges.filter(
    (edge) => projAlongArm(edge.a) >= rimCutoff && projAlongArm(edge.b) >= rimCutoff
  );
  const extrudeEdges = cleanRimEdges.length >= 6 ? cleanRimEdges : distalLoop.edges;

  // Recompute clean distal centroid strictly from filtered cuff rim vertices
  const rimCentroid = new THREE.Vector3();
  const seenRimKeys = new Set();
  let rimVertCount = 0;
  let vDistalSum = 0;
  for (const edge of extrudeEdges) {
    for (const [vIdx, vKey] of [
      [edge.a, edge.ka],
      [edge.b, edge.kb],
    ]) {
      if (!seenRimKeys.has(vKey)) {
        seenRimKeys.add(vKey);
        rimCentroid.x += posAttr.getX(vIdx);
        rimCentroid.y += posAttr.getY(vIdx);
        rimCentroid.z += posAttr.getZ(vIdx);
        if (uvAttr) vDistalSum += uvAttr.getY(vIdx);
        rimVertCount++;
      }
    }
  }
  if (rimVertCount > 0) rimCentroid.divideScalar(rimVertCount);
  const vDistalAvg = rimVertCount > 0 ? vDistalSum / rimVertCount : 0.15;

  // Build initial orthonormal cross-section frame (u0, v0) strictly perpendicular to armDir
  const sideSign = rimCentroid.x >= 0 ? 1 : -1;
  const refUp0 = Math.abs(armDir.y) < 0.92 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
  const uAxis0 = new THREE.Vector3().crossVectors(refUp0, armDir).normalize();
  const vAxis0 = new THREE.Vector3().crossVectors(armDir, uAxis0).normalize();

  // Compute median clean cross-section radius (eliminates uneven underarm drop & inner-hem lips)
  let rSum = 0;
  let rCount = 0;
  for (const edge of extrudeEdges) {
    const dx = posAttr.getX(edge.a) - rimCentroid.x;
    const dy = posAttr.getY(edge.a) - rimCentroid.y;
    const dz = posAttr.getZ(edge.a) - rimCentroid.z;
    const pu = dx * uAxis0.x + dy * uAxis0.y + dz * uAxis0.z;
    const pv = dx * vAxis0.x + dy * vAxis0.y + dz * vAxis0.z;
    rSum += Math.hypot(pu, pv);
    rCount++;
  }
  const avgRimRadius = rCount > 0 ? Math.max(0.06, rSum / rCount) : 0.14;

  // Inspect sleeve UV V-range so forearm continues clean fabric stripes instead of smearing the border
  let uvMinV = 1;
  let uvMaxV = 0;
  if (uvAttr) {
    for (let i = 0; i < uvAttr.count; i++) {
      const vv = uvAttr.getY(i);
      if (vv < uvMinV) uvMinV = vv;
      if (vv > uvMaxV) uvMaxV = vv;
    }
  }
  const uvMidV = (uvMinV + uvMaxV) * 0.5;
  const uvSpanV = Math.max(0.12, uvMaxV - uvMinV);
  const uvDirSign = vDistalAvg <= uvMidV ? 1 : -1;

  // Anatomical vertical goalkeeper sleeve centerline (cubic Bezier: starts along short-sleeve tangent,
  // curves smoothly downward close to torso sides & finishes level with jersey bottom hem)
  const normScale = extensionFactor / 1.18;
  const extDist = Math.max(0.76, Math.min(1.02, shortLen * 1.56)) * normScale;
  const vertDrapeDir = new THREE.Vector3(sideSign * 0.105, -0.993, 0.032).normalize();

  const p0 = rimCentroid.clone();
  const p1 = p0.clone().addScaledVector(armDir, extDist * 0.24);
  const p3 = p0
    .clone()
    .add(new THREE.Vector3(sideSign * extDist * 0.15, -extDist * 0.96, extDist * 0.045));
  const p2 = p3.clone().addScaledVector(vertDrapeDir, -extDist * 0.34);
  const spineCurve = new THREE.CubicBezierCurve3(p0, p1, p2, p3);

  // Precompute smooth parallel-transport frames along the sleeve spine (zero twist/pinching)
  const frameSamples = 40;
  const spineFrames = [];
  let prevT = armDir.clone();
  let prevU = uAxis0.clone();
  let prevV = vAxis0.clone();
  for (let i = 0; i <= frameSamples; i++) {
    const st = i / frameSamples;
    const pos = spineCurve.getPoint(st);
    const tang = spineCurve.getTangent(st).normalize();
    if (i > 0) {
      const rotAxis = new THREE.Vector3().crossVectors(prevT, tang);
      const sinA = rotAxis.length();
      if (sinA > 1e-5) {
        rotAxis.divideScalar(sinA);
        const cosA = Math.max(-1, Math.min(1, prevT.dot(tang)));
        const angle = Math.atan2(sinA, cosA);
        const q = new THREE.Quaternion().setFromAxisAngle(rotAxis, angle);
        prevU = prevU.clone().applyQuaternion(q).normalize();
        prevV = new THREE.Vector3().crossVectors(tang, prevU).normalize();
      }
      prevT = tang.clone();
    }
    spineFrames.push({ t: st, pos, tang, u: prevU.clone(), v: prevV.clone() });
  }

  const sampleSpineFrame = (t) => {
    const clamped = Math.max(0, Math.min(1, t));
    const exact = clamped * frameSamples;
    const i0 = Math.min(frameSamples - 1, Math.floor(exact));
    const i1 = Math.min(frameSamples, i0 + 1);
    const f = exact - i0;
    const a = spineFrames[i0];
    const b = spineFrames[i1];
    const pos = new THREE.Vector3().lerpVectors(a.pos, b.pos, f);
    const u = new THREE.Vector3().lerpVectors(a.u, b.u, f).normalize();
    const v = new THREE.Vector3().lerpVectors(a.v, b.v, f).normalize();
    const tang = new THREE.Vector3().lerpVectors(a.tang, b.tang, f).normalize();
    return { pos, u, v, tang };
  };

  const getSleeveRadiusScale = (t, cuffStep = 0) => {
    const smoothT = t * t * (3 - 2 * t);
    // Subtle bicep-hem blend fullness at top + natural cloth gathering right above ribbed wrist cuff
    const hemBlendBoost = Math.sin(Math.min(1, t / 0.28) * Math.PI) * 0.03;
    const wristGather =
      t > 0.72 && t < 0.885
        ? Math.sin(((t - 0.72) / 0.165) * Math.PI) * 0.028
        : 0;
    const baseTaper = 1 + hemBlendBoost + wristGather - 0.36 * smoothT;
    const cuffMultiplier = cuffStep === 1 ? 0.93 : cuffStep === 2 ? 0.91 : cuffStep >= 3 ? 0.88 : 1.0;
    return baseTaper * cuffMultiplier;
  };

  const sleeveRings = 14;
  const cuffRings = 3;
  const cuffStartT = 0.885;

  const posArr = Array.from(posAttr.array);
  const uvArr = uvAttr ? Array.from(uvAttr.array) : [];
  const idxArr = Array.from(idxAttr.array);
  const cuffPositions = [];
  const cuffUvs = [];
  const cuffIndices = [];

  const getRingTransform = (origIdx, t, cuffStep = 0) => {
    const ox = posAttr.getX(origIdx) - rimCentroid.x;
    const oy = posAttr.getY(origIdx) - rimCentroid.y;
    const oz = posAttr.getZ(origIdx) - rimCentroid.z;

    const pu0 = ox * uAxis0.x + oy * uAxis0.y + oz * uAxis0.z;
    const pv0 = ox * vAxis0.x + oy * vAxis0.y + oz * vAxis0.z;
    const pa0 = ox * armDir.x + oy * armDir.y + oz * armDir.z;
    const curR = Math.max(0.0001, Math.hypot(pu0, pv0));
    const unitU = pu0 / curR;
    const unitV = pv0 / curR;

    // Smoothly blend rim cross-section from exact mesh rim (t=0) into tailored circular forearm (t>=0.32)
    const flattenBlend = Math.min(1, t / 0.34);
    const smoothFlatten = flattenBlend * flattenBlend * (3 - 2 * flattenBlend);
    const blendedR = curR * (1 - smoothFlatten) + avgRimRadius * smoothFlatten;
    const axialResidual = pa0 * (1 - smoothFlatten);

    const frame = sampleSpineFrame(t);
    const taper = getSleeveRadiusScale(t, cuffStep);
    const rad = blendedR * taper;

    const nx = frame.pos.x + frame.u.x * (unitU * rad) + frame.v.x * (unitV * rad) + frame.tang.x * axialResidual;
    const ny = frame.pos.y + frame.u.y * (unitU * rad) + frame.v.y * (unitV * rad) + frame.tang.y * axialResidual;
    const nz = frame.pos.z + frame.u.z * (unitU * rad) + frame.v.z * (unitV * rad) + frame.tang.z * axialResidual;

    const ou = uvAttr ? uvAttr.getX(origIdx) : 0.5;
    const ov = uvAttr ? uvAttr.getY(origIdx) : 0.5;
    const wave = Math.sin(t * Math.PI * 0.92) * Math.min(0.46, uvSpanV * 0.52);
    const nv = Math.max(uvMinV + 0.025, Math.min(uvMaxV - 0.025, ov + uvDirSign * wave));
    return { x: nx, y: ny, z: nz, u: ou, v: nv };
  };

  // Clone base vertices per ring cleanly so seam UVs stay intact
  const addVertex = (x, y, z, u, v, targetPos, targetUv) => {
    const idx = targetPos.length / 3;
    targetPos.push(x, y, z);
    if (targetUv) targetUv.push(u, v);
    return idx;
  };

  // Extrude sleeve body rings (0 .. sleeveRings -> t in [0 .. cuffStartT])
  const sleeveRingCache = new Map();
  const getOrCreateSleeveVert = (origIdx, ringStep) => {
    const key = `${origIdx}_${ringStep}`;
    if (sleeveRingCache.has(key)) return sleeveRingCache.get(key);
    if (ringStep === 0) {
      sleeveRingCache.set(key, origIdx);
      return origIdx;
    }
    const t = (ringStep / sleeveRings) * cuffStartT;
    const pt = getRingTransform(origIdx, t, 0);
    const nIdx = addVertex(pt.x, pt.y, pt.z, pt.u, pt.v, posArr, uvArr.length ? uvArr : null);
    sleeveRingCache.set(key, nIdx);
    return nIdx;
  };

  for (let r = 0; r < sleeveRings; r++) {
    for (const edge of extrudeEdges) {
      const a0 = getOrCreateSleeveVert(edge.a, r);
      const b0 = getOrCreateSleeveVert(edge.b, r);
      const a1 = getOrCreateSleeveVert(edge.a, r + 1);
      const b1 = getOrCreateSleeveVert(edge.b, r + 1);
      idxArr.push(b0, a0, a1);
      idxArr.push(b0, a1, b1);
    }
  }

  // Extrude tailored ribbed wrist cuff seamlessly from cuffStartT -> 1.00
  const cuffRingCache = new Map();
  const getOrCreateCuffVert = (origIdx, step) => {
    const key = `${origIdx}_${step}`;
    if (cuffRingCache.has(key)) return cuffRingCache.get(key);
    const t = cuffStartT + (step / cuffRings) * (1 - cuffStartT);
    const pt = getRingTransform(origIdx, t, step);
    const idx = addVertex(pt.x, pt.y, pt.z, pt.u, step / cuffRings, cuffPositions, cuffUvs);
    cuffRingCache.set(key, idx);
    return idx;
  };

  for (let r = 0; r < cuffRings; r++) {
    for (const edge of extrudeEdges) {
      const a0 = getOrCreateCuffVert(edge.a, r);
      const b0 = getOrCreateCuffVert(edge.b, r);
      const a1 = getOrCreateCuffVert(edge.a, r + 1);
      const b1 = getOrCreateCuffVert(edge.b, r + 1);
      cuffIndices.push(b0, a0, a1);
      cuffIndices.push(b0, a1, b1);
    }
  }

  // Helper: build raised athletic accent piping ring tracing the EXACT sleeve perimeter at ringT (100% flush 360°)
  const buildFlushPipingRingGeometry = (ringT, tubeRadius, outwardOffset = 0.0045) => {
    const frame = sampleSpineFrame(ringT);
    const ringPts = [];
    const seenKeys = new Set();
    for (const edge of extrudeEdges) {
      if (seenKeys.has(edge.ka)) continue;
      seenKeys.add(edge.ka);
      const pt = getRingTransform(edge.a, ringT, 0);
      const dx = pt.x - frame.pos.x;
      const dy = pt.y - frame.pos.y;
      const dz = pt.z - frame.pos.z;
      const pu = dx * frame.u.x + dy * frame.u.y + dz * frame.u.z;
      const pv = dx * frame.v.x + dy * frame.v.y + dz * frame.v.z;
      const ang = Math.atan2(pv, pu);
      const rad = Math.max(0.001, Math.hypot(pu, pv));
      const nx = (frame.u.x * pu + frame.v.x * pv) / rad;
      const ny = (frame.u.y * pu + frame.v.y * pv) / rad;
      const nz = (frame.u.z * pu + frame.v.z * pv) / rad;
      ringPts.push({
        ang,
        pos: new THREE.Vector3(
          pt.x + nx * outwardOffset,
          pt.y + ny * outwardOffset,
          pt.z + nz * outwardOffset
        ),
      });
    }
    ringPts.sort((a, b) => a.ang - b.ang);
    // Subsample evenly to ~32 smooth anchor points around the loop to avoid micro-jitter
    const anchors = [];
    const targetCount = Math.min(32, ringPts.length);
    for (let i = 0; i < targetCount; i++) {
      const idx = Math.floor((i / targetCount) * ringPts.length);
      anchors.push(ringPts[idx].pos);
    }
    const loop = new THREE.CatmullRomCurve3(anchors, true);
    return new THREE.TubeGeometry(loop, 48, tubeRadius, 8, true);
  };

  const elbowPipingGeometry = buildFlushPipingRingGeometry(0.096, 0.0064, 0.0065);
  const cuffPipingGeometry = buildFlushPipingRingGeometry(cuffStartT, 0.0058, 0.0052);

  // Build 3D sculpted diamond-quilted goalkeeper elbow protection pad (outer-posterior elbow zone)
  const buildElbowPadGeometry = () => {
    const tStart = 0.125;
    const tEnd = 0.615;
    const uSegs = 28;
    const vSegs = 32;
    const arcHalfAngle = 1.08; // ~124° wrap around outer-back of elbow

    // Align angular center directly toward outer-posterior elbow vector (sideSign * 0.84, 0, -0.54)
    const targetOutWorld = new THREE.Vector3(sideSign * 0.84, 0, -0.54).normalize();
    const midFrame = sampleSpineFrame((tStart + tEnd) * 0.5);
    const centerAng = Math.atan2(targetOutWorld.dot(midFrame.v), targetOutWorld.dot(midFrame.u));

    const smoothstep = (e0, e1, x) => {
      const k = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
      return k * k * (3 - 2 * k);
    };

    const padPos = [];
    const padUv = [];
    const padIdx = [];

    for (let iv = 0; iv <= vSegs; iv++) {
      const vFrac = iv / vSegs; // 0 (top/elbow) -> 1 (mid forearm)
      const sv = vFrac * 2 - 1; // -1..+1
      const t = tStart + vFrac * (tEnd - tStart);
      const frame = sampleSpineFrame(t);
      const baseSleeveR = avgRimRadius * getSleeveRadiusScale(t, 0);

      for (let iu = 0; iu <= uSegs; iu++) {
        const uFrac = iu / uSegs;
        const su = uFrac * 2 - 1; // -1..+1
        const ang = centerAng + su * arcHalfAngle;
        const cosA = Math.cos(ang);
        const sinA = Math.sin(ang);

        // Rounded stadium silhouette (wider at elbow cap, tapering gracefully toward forearm)
        const halfW = 0.94 - Math.max(0, sv) * 0.14;
        const qx = Math.max(0, Math.abs(su) / halfW - 0.55);
        const qy = Math.max(0, Math.abs(sv) - 0.52);
        const distFromBorder = 0.45 - Math.hypot(qx, qy);
        const padMask = smoothstep(0.0, 0.14, distFromBorder);

        // Sculpted Meshy goalkeeper diamond-quilted articulated flex channels
        const borderStitchGroove = Math.exp(-Math.pow((distFromBorder - 0.085) / 0.032, 2));
        const diamondMetric = Math.abs(su) / 0.38 + Math.abs(sv) / 0.34;
        const diamondGroove = Math.exp(-Math.pow((diamondMetric - 1.0) / 0.095, 2));
        const outerDiamondGroove = Math.exp(-Math.pow((diamondMetric - 1.85) / 0.11, 2));
        const diag1Groove = Math.exp(-Math.pow((su * 0.82 - sv * 0.72) / 0.068, 2));
        const diag2Groove = Math.exp(-Math.pow((su * 0.82 + sv * 0.72) / 0.068, 2));
        const midFlexGroove = Math.exp(-Math.pow(sv / 0.062, 2)) * smoothstep(0.28, 0.55, Math.abs(su));
        const grooveDepth = Math.min(
          1,
          borderStitchGroove * 0.72 +
            diamondGroove * 0.95 +
            outerDiamondGroove * 0.65 +
            (diag1Groove + diag2Groove) * 0.68 * smoothstep(0.24, 0.45, diamondMetric) +
            midFlexGroove * 0.55
        );

        // Soft domed neoprene thickness + quilted pillows - articulated flex grooves
        const radialLift =
          padMask > 0.001
            ? 0.003 + padMask * (0.0175 - grooveDepth * 0.0092)
            : -0.0015;
        const finalR = baseSleeveR + radialLift;

        const px = frame.pos.x + (frame.u.x * cosA + frame.v.x * sinA) * finalR;
        const py = frame.pos.y + (frame.u.y * cosA + frame.v.y * sinA) * finalR;
        const pz = frame.pos.z + (frame.u.z * cosA + frame.v.z * sinA) * finalR;
        padPos.push(px, py, pz);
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
        padIdx.push(a, c, b, b, c, d);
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
    let elbowPadGeo = null;
    let elbowPipingGeo = null;
    let cuffPipingGeo = null;
    if (useLongSleeves && (part.name === 'LeftArm' || part.name === 'RightArm')) {
      const res = extendShortSleeveGeometryToLong(part.geometry, 1.0);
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
