export type LogoVariant = 'dark-transparent' | 'light-transparent' | 'card' | 'isotipo';

export interface LogoExportOptions {
  variant: LogoVariant;
  includeStatusDot: boolean;
}

const FONT_IMPORT_STYLE = `@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@800&family=JetBrains+Mono:wght@600&display=swap');`;

export function generateLogoSvg({ variant, includeStatusDot }: LogoExportOptions): string {
  const isIsotipo = variant === 'isotipo';
  const hasCard = variant === 'card';
  const isLight = variant === 'light-transparent';

  const titleColor = isLight ? '#0b0f19' : '#ffffff';
  const subtitleColor = isLight ? '#059669' : '#10b981';

  if (isIsotipo) {
    const size = 128;
    const pad = 16;
    const boxSize = 96;
    const dotMarkup = includeStatusDot
      ? `<circle cx="${pad + boxSize - 4}" cy="${pad + 4}" r="11" fill="#10b981" stroke="${hasCard ? '#0b0f19' : '#ffffff'}" stroke-opacity="0.2" stroke-width="2" />`
      : '';

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" fill="none">
  <defs>
    <linearGradient id="pixaco-grad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#10b981" />
      <stop offset="100%" stop-color="#0ea5e9" />
    </linearGradient>
    <filter id="pixaco-shadow" x="-15%" y="-15%" width="130%" height="130%">
      <feDropShadow dx="0" dy="6" stdDeviation="6" flood-color="#10b981" flood-opacity="0.22" />
    </filter>
  </defs>
  <rect x="${pad}" y="${pad}" width="${boxSize}" height="${boxSize}" rx="28" fill="url(#pixaco-grad)" filter="url(#pixaco-shadow)" />
  <g transform="translate(${pad + 24}, ${pad + 24}) scale(2)" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none">
    <polyline points="4 17 10 11 4 5" />
    <line x1="12" y1="19" x2="20" y2="19" />
  </g>
  ${dotMarkup}
</svg>`;
  }

  const width = hasCard ? 360 : 328;
  const height = hasCard ? 112 : 88;
  const iconX = hasCard ? 28 : 16;
  const iconY = hasCard ? 28 : 16;
  const iconSize = 56;
  const textX = iconX + iconSize + 18;

  const cardBackground = hasCard
    ? `<rect x="0" y="0" width="${width}" height="${height}" rx="24" fill="#0b0f19" />
  <rect x="0.75" y="0.75" width="${width - 1.5}" height="${height - 1.5}" rx="23.25" stroke="#243254" stroke-width="1.5" fill="none" />`
    : '';

  const dotMarkup = includeStatusDot
    ? `<circle cx="${iconX + iconSize - 2}" cy="${iconY + 2}" r="7.5" fill="#10b981" />`
    : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" fill="none">
  <defs>
    <style>
      ${FONT_IMPORT_STYLE}
      .pixaco-title {
        font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
        font-weight: 800;
        font-size: 30px;
        letter-spacing: -0.75px;
      }
      .pixaco-subtitle {
        font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
        font-weight: 600;
        font-size: 13px;
        letter-spacing: 2.2px;
      }
    </style>
    <linearGradient id="pixaco-grad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#10b981" />
      <stop offset="100%" stop-color="#0ea5e9" />
    </linearGradient>
    <filter id="pixaco-shadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="4" stdDeviation="4" flood-color="#10b981" flood-opacity="0.2" />
    </filter>
  </defs>
  ${cardBackground}
  <rect x="${iconX}" y="${iconY}" width="${iconSize}" height="${iconSize}" rx="16.8" fill="url(#pixaco-grad)" filter="url(#pixaco-shadow)" />
  <g transform="translate(${iconX + 14}, ${iconY + 14}) scale(1.1667)" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none">
    <polyline points="4 17 10 11 4 5" />
    <line x1="12" y1="19" x2="20" y2="19" />
  </g>
  ${dotMarkup}
  <text x="${textX}" y="${iconY + 30}" fill="${titleColor}" class="pixaco-title">PIXACO</text>
  <text x="${textX + 1}" y="${iconY + 49}" fill="${subtitleColor}" class="pixaco-subtitle">SOFTWARE STUDIO</text>
</svg>`;
}

export async function generateLogoPngBlob(
  options: LogoExportOptions,
  scale: number = 4
): Promise<Blob> {
  // Ensure Google Fonts are fully loaded before drawing to Canvas
  await document.fonts.ready;
  await Promise.allSettled([
    document.fonts.load('800 60px "Plus Jakarta Sans"'),
    document.fonts.load('600 26px "JetBrains Mono"'),
  ]);

  const { variant, includeStatusDot } = options;
  const isIsotipo = variant === 'isotipo';
  const hasCard = variant === 'card';
  const isLight = variant === 'light-transparent';

  const baseWidth = isIsotipo ? 128 : hasCard ? 360 : 328;
  const baseHeight = isIsotipo ? 128 : hasCard ? 112 : 88;

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(baseWidth * scale);
  canvas.height = Math.round(baseHeight * scale);

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('No se pudo inicializar el contexto gráfico 2D.');
  }

  ctx.scale(scale, scale);

  if (hasCard) {
    ctx.beginPath();
    ctx.roundRect(0, 0, baseWidth, baseHeight, 24);
    ctx.fillStyle = '#0b0f19';
    ctx.fill();

    ctx.beginPath();
    ctx.roundRect(0.75, 0.75, baseWidth - 1.5, baseHeight - 1.5, 23.25);
    ctx.strokeStyle = '#243254';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  if (isIsotipo) {
    const pad = 16;
    const boxSize = 96;
    const grad = ctx.createLinearGradient(pad, pad, pad + boxSize, pad + boxSize);
    grad.addColorStop(0, '#10b981');
    grad.addColorStop(1, '#0ea5e9');

    ctx.save();
    ctx.shadowColor = 'rgba(16, 185, 129, 0.22)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 6;
    ctx.beginPath();
    ctx.roundRect(pad, pad, boxSize, boxSize, 28);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.restore();

    // Terminal glyph (scaled 2x from 24x24 viewBox)
    ctx.save();
    ctx.translate(pad + 24, pad + 24);
    ctx.scale(2, 2);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(4, 17);
    ctx.lineTo(10, 11);
    ctx.lineTo(4, 5);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(12, 19);
    ctx.lineTo(20, 19);
    ctx.stroke();
    ctx.restore();

    if (includeStatusDot) {
      ctx.beginPath();
      ctx.arc(pad + boxSize - 4, pad + 4, 11, 0, Math.PI * 2);
      ctx.fillStyle = '#10b981';
      ctx.fill();
    }
  } else {
    const iconX = hasCard ? 28 : 16;
    const iconY = hasCard ? 28 : 16;
    const iconSize = 56;
    const textX = iconX + iconSize + 18;

    const grad = ctx.createLinearGradient(iconX, iconY, iconX + iconSize, iconY + iconSize);
    grad.addColorStop(0, '#10b981');
    grad.addColorStop(1, '#0ea5e9');

    ctx.save();
    ctx.shadowColor = 'rgba(16, 185, 129, 0.2)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 4;
    ctx.beginPath();
    ctx.roundRect(iconX, iconY, iconSize, iconSize, 16.8);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.restore();

    // Terminal glyph (scaled 1.1667x from 24x24 viewBox)
    ctx.save();
    ctx.translate(iconX + 14, iconY + 14);
    ctx.scale(1.1667, 1.1667);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(4, 17);
    ctx.lineTo(10, 11);
    ctx.lineTo(4, 5);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(12, 19);
    ctx.lineTo(20, 19);
    ctx.stroke();
    ctx.restore();

    if (includeStatusDot) {
      ctx.beginPath();
      ctx.arc(iconX + iconSize - 2, iconY + 2, 7.5, 0, Math.PI * 2);
      ctx.fillStyle = '#10b981';
      ctx.fill();
    }

    // Wordmark: PIXACO
    ctx.fillStyle = isLight ? '#0b0f19' : '#ffffff';
    ctx.font = '800 30px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textBaseline = 'alphabetic';
    if ('letterSpacing' in ctx) {
      (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '-0.75px';
    }
    ctx.fillText('PIXACO', textX, iconY + 30);

    // Subtitle: SOFTWARE STUDIO
    ctx.fillStyle = isLight ? '#059669' : '#10b981';
    ctx.font = '600 13px "JetBrains Mono", monospace';
    if ('letterSpacing' in ctx) {
      (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '2.2px';
    }
    ctx.fillText('SOFTWARE STUDIO', textX + 1, iconY + 49);
  }

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('No se pudo generar el archivo PNG.'));
    }, 'image/png');
  });
}

export function getLogoFilename(variant: LogoVariant, ext: 'svg' | 'png', suffix?: string): string {
  const baseMap: Record<LogoVariant, string> = {
    'dark-transparent': 'pixaco-logo-oscuro',
    'light-transparent': 'pixaco-logo-claro',
    card: 'pixaco-logo-tarjeta',
    isotipo: 'pixaco-isotipo',
  };
  return `${baseMap[variant]}${suffix ? `-${suffix}` : ''}.${ext}`;
}
