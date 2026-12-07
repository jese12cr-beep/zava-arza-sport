/**
 * ARZA SPORT — Renderizador compartido de efectos tipográficos sobre Canvas 2D
 * Soporta relleno sólido, doble color por contorno/borde, corte bicolor vertical,
 * degradado vertical deportivo y degradado con sombra 3D de relieve.
 */

export function paintStyledTextGlyph(
  ctx,
  text,
  x,
  y,
  {
    fontPx = 60,
    fillHex = '#ffffff',
    fillHex2 = '#fa5400',
    outlineHex = '#111111',
    outlineWidth = 3,
    outline2Hex = '',
    textEffect = 'solid',
  } = {}
) {
  if (!text) return;

  const effect = textEffect || 'solid';
  const primaryFill = fillHex || '#ffffff';
  const secondaryFill = fillHex2 || outlineHex || '#fa5400';
  const strokeMain = outlineHex || '#111111';
  const halfSpan = Math.max(8, fontPx * 0.44);

  if (effect === 'gradient_neon') {
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.fillText(text, x + Math.max(2, fontPx * 0.045), y + Math.max(2.5, fontPx * 0.055));
    ctx.restore();
  }

  if (effect === 'bicolor_outline') {
    const outerStrokeW = Math.max(outlineWidth * 2.15, fontPx * 0.17);
    ctx.lineWidth = outerStrokeW;
    ctx.strokeStyle = secondaryFill;
    ctx.strokeText(text, x, y);

    ctx.lineWidth = Math.max(outlineWidth * 0.95, fontPx * 0.065);
    ctx.strokeStyle = strokeMain;
    ctx.strokeText(text, x, y);
  } else {
    if (outline2Hex) {
      ctx.lineWidth = Math.max(1.5, outlineWidth * 2.1);
      ctx.strokeStyle = outline2Hex;
      ctx.strokeText(text, x, y);
    }
    if (strokeMain && outlineWidth > 0) {
      ctx.lineWidth = outlineWidth;
      ctx.strokeStyle = strokeMain;
      ctx.strokeText(text, x, y);
    }
  }

  if (effect === 'bicolor_split') {
    const grad = ctx.createLinearGradient(0, y - halfSpan, 0, y + halfSpan);
    grad.addColorStop(0, primaryFill);
    grad.addColorStop(0.495, primaryFill);
    grad.addColorStop(0.505, secondaryFill);
    grad.addColorStop(1, secondaryFill);
    ctx.fillStyle = grad;
  } else if (effect === 'gradient_vertical' || effect === 'gradient_neon') {
    const grad = ctx.createLinearGradient(0, y - halfSpan, 0, y + halfSpan);
    grad.addColorStop(0, primaryFill);
    grad.addColorStop(0.52, primaryFill);
    grad.addColorStop(1, secondaryFill);
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = primaryFill;
  }

  ctx.fillText(text, x, y);
}
