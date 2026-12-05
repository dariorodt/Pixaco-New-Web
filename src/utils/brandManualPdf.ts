import { jsPDF } from 'jspdf';
import { generateLogoPngBlob } from './logoGenerator';

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('No se pudo convertir la imagen del logotipo.'));
      }
    };
    reader.onerror = () => reject(new Error('Error leyendo imagen generada.'));
    reader.readAsDataURL(blob);
  });
}

const COLORS = [
  {
    name: 'Obsidiana Base (Fondo)',
    hex: '#0B0F19',
    rgb: [11, 15, 25] as const,
    role: '60% Lienzo principal en entornos oscuros y tarjetas corporativas.',
  },
  {
    name: 'Pizarra Profunda (Superficie)',
    hex: '#141C2F',
    rgb: [20, 28, 47] as const,
    role: '30% Superficies estructurales, paneles de contenido y contenedores.',
  },
  {
    name: 'Acero Estructural (Borde)',
    hex: '#243254',
    rgb: [36, 50, 84] as const,
    role: 'Líneas divisorias de 1px y contornos sutiles de interfaz.',
  },
  {
    name: 'Esmeralda Ingeniería (Primario)',
    hex: '#10B981',
    rgb: [16, 185, 129] as const,
    role: '10% Acento principal, subtítulo de marca, CTAs y estados positivos.',
  },
  {
    name: 'Cielo Técnico (Secundario)',
    hex: '#0EA5E9',
    rgb: [14, 165, 233] as const,
    role: 'Degradado de isotipo (135 grados), enlaces y énfasis secundario.',
  },
  {
    name: 'Esmeralda Impresión (Papel)',
    hex: '#059669',
    rgb: [5, 150, 105] as const,
    role: 'Variante oscurecida para contraste AA/AAA sobre fondos blancos.',
  },
];

function drawPageFooter(doc: jsPDF, pageNum: number, totalPages: number) {
  doc.setDrawColor(226, 232, 240);
  doc.line(18, 280, 192, 280);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text('Pixaco Software Studio · pixaco.dev · ingenieria@pixaco.dev', 18, 286);
  doc.text(`Página ${pageNum} de ${totalPages}`, 192, 286, { align: 'right' });
}

export async function downloadBrandManualPdf(): Promise<void> {
  const [darkBlob, lightBlob, isoBlob] = await Promise.all([
    generateLogoPngBlob({ variant: 'dark-transparent', includeStatusDot: false }, 4),
    generateLogoPngBlob({ variant: 'light-transparent', includeStatusDot: false }, 4),
    generateLogoPngBlob({ variant: 'isotipo', includeStatusDot: false }, 4),
  ]);

  const [darkLogoUrl, lightLogoUrl, isotipoUrl] = await Promise.all([
    blobToDataUrl(darkBlob),
    blobToDataUrl(lightBlob),
    blobToDataUrl(isoBlob),
  ]);

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const totalPages = 4;

  // ---------------- PAGE 1: COVER ----------------
  doc.setFillColor(11, 15, 25); // #0B0F19
  doc.rect(0, 0, 210, 297, 'F');

  // Top accent bar
  doc.setFillColor(16, 185, 129);
  doc.rect(0, 0, 105, 3, 'F');
  doc.setFillColor(14, 165, 233);
  doc.rect(105, 0, 105, 3, 'F');

  // Cover Logo
  doc.addImage(darkLogoUrl, 'PNG', 20, 32, 82, 22);

  doc.setFont('courier', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(16, 185, 129);
  doc.text('DOCUMENTO OFICIAL DE MARCA · VERSIÓN 1.0', 20, 88);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(30);
  doc.setTextColor(255, 255, 255);
  doc.text('Manual de Identidad', 20, 104);
  doc.text('Visual Corporativa', 20, 117);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);
  doc.setTextColor(203, 213, 225);
  const coverIntro = doc.splitTextToSize(
    'Lineamientos oficiales de construcción del logotipo, área de respeto, paleta cromática, tipografía y reglas de uso de Pixaco Software Studio para medios digitales e impresos.',
    165
  );
  doc.text(coverIntro, 20, 134);

  // Bottom Cover Metadata Card
  doc.setFillColor(20, 28, 47);
  doc.setDrawColor(36, 50, 84);
  doc.roundedRect(20, 230, 170, 40, 4, 4, 'FD');

  doc.setFont('courier', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(14, 165, 233);
  doc.text('ENTIDAD Y COBERTURA', 28, 241);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(255, 255, 255);
  doc.text('Pixaco Software Studio', 28, 249);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(148, 163, 184);
  doc.text('Dominio oficial: https://pixaco.dev  |  Contacto: ingenieria@pixaco.dev', 28, 257);
  doc.text('Sede en Venezuela · Operación remota para Latinoamérica y España', 28, 263);

  // ---------------- PAGE 2: LOGO VERSIONS & ANATOMY ----------------
  doc.addPage();
  doc.setFillColor(255, 255, 255);
  doc.rect(0, 0, 210, 297, 'F');

  doc.setFont('courier', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(5, 150, 105);
  doc.text('01. IDENTIFICADOR VISUAL Y VARIANTES', 18, 22);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(11, 15, 25);
  doc.text('Versiones Oficiales del Logotipo', 18, 31);

  // Variant 1: Dark
  doc.setFillColor(11, 15, 25);
  doc.roundedRect(18, 40, 82, 42, 3, 3, 'F');
  doc.addImage(darkLogoUrl, 'PNG', 26, 49, 66, 17.7);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(11, 15, 25);
  doc.text('Versión Principal (Fondo Oscuro)', 18, 89);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text('Uso prioritario sobre #0B0F19, #141C2F o medios oscuros.', 18, 94);

  // Variant 2: Light
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(110, 40, 82, 42, 3, 3, 'FD');
  doc.addImage(lightLogoUrl, 'PNG', 118, 49, 66, 17.7);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(11, 15, 25);
  doc.text('Versión Impresión / Fondo Claro', 110, 89);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text('Papelería corporativa, propuestas PDF, facturas y fondo blanco.', 110, 94);

  // Variant 3: Isotipo
  doc.setFillColor(20, 28, 47);
  doc.roundedRect(18, 104, 174, 38, 3, 3, 'F');
  doc.addImage(isotipoUrl, 'PNG', 26, 109, 28, 28);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(255, 255, 255);
  doc.text('Isotipo Independiente (Emblema)', 62, 119);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(203, 213, 225);
  const isoDesc = doc.splitTextToSize(
    'Indicado para favicons (32x32 px+), avatares de redes sociales, íconos de aplicación, sellos y espacios menores a 130 px de ancho.',
    120
  );
  doc.text(isoDesc, 62, 126);

  // Section 02: Construction & Minimum sizes
  doc.setFont('courier', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(14, 165, 233);
  doc.text('02. CONSTRUCCIÓN, ÁREA DE RESPETO Y ESCALAS', 18, 160);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(11, 15, 25);
  doc.text('Proporciones y Legibilidad Mínima', 18, 169);

  const specs = [
    {
      title: 'Anatomía del Isotipo',
      body: 'Contenedor cuadrado con esquinas redondeadas al 30% del lado (rx = 0.30 × lado), degradado lineal a 135° (#10B981 → #0EA5E9) y símbolo de terminal centrado al 50% en trazo blanco redondeado.',
    },
    {
      title: 'Área de Respeto (Margen Libre)',
      body: 'Conservar un espacio libre perimetral equivalente al 50% de la altura del isotipo (0.5×) alrededor de todo el logotipo, libre de textos, botones o bordes.',
    },
    {
      title: 'Tamaños Mínimos Recomendados',
      body: 'Logotipo completo: mínimo 130 px de ancho en digital o 35 mm en impresión. Por debajo de ese umbral, usar únicamente el Isotipo (mínimo 24×24 px u 8×8 mm).',
    },
  ];

  let yPos = 180;
  for (const spec of specs) {
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(18, yPos, 174, 26, 2.5, 2.5, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(11, 15, 25);
    doc.text(spec.title, 24, yPos + 8);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    const wrapped = doc.splitTextToSize(spec.body, 162);
    doc.text(wrapped, 24, yPos + 15);

    yPos += 31;
  }

  drawPageFooter(doc, 2, totalPages);

  // ---------------- PAGE 3: COLORS & TYPOGRAPHY ----------------
  doc.addPage();
  doc.setFillColor(255, 255, 255);
  doc.rect(0, 0, 210, 297, 'F');

  doc.setFont('courier', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(5, 150, 105);
  doc.text('03. SISTEMA CROMÁTICO (REGLA 60 · 30 · 10)', 18, 22);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(11, 15, 25);
  doc.text('Paleta Oficial de Color', 18, 31);

  let colIdx = 0;
  for (const color of COLORS) {
    const col = colIdx % 2;
    const row = Math.floor(colIdx / 2);
    const x = 18 + col * 90;
    const y = 40 + row * 40;

    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(x, y, 84, 34, 2.5, 2.5, 'FD');

    doc.setFillColor(color.rgb[0], color.rgb[1], color.rgb[2]);
    doc.roundedRect(x + 4, y + 4, 18, 26, 2, 2, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(11, 15, 25);
    doc.text(color.name, x + 26, y + 9);

    doc.setFont('courier', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(5, 150, 105);
    doc.text(`${color.hex} · RGB(${color.rgb.join(', ')})`, x + 26, y + 15);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(71, 85, 105);
    const desc = doc.splitTextToSize(color.role, 54);
    doc.text(desc, x + 26, y + 21);

    colIdx++;
  }

  // Section 04: Typography
  doc.setFont('courier', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(14, 165, 233);
  doc.text('04. SISTEMA TIPOGRÁFICO CORPORATIVO', 18, 174);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(11, 15, 25);
  doc.text('Familias Tipográficas y Jerarquía', 18, 183);

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(18, 191, 174, 36, 2.5, 2.5, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(11, 15, 25);
  doc.text('Plus Jakarta Sans — Display & Cuerpo', 24, 200);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  const jakartaDesc = doc.splitTextToSize(
    'Tipografía principal para el wordmark PIXACO (peso 800 ExtraBold, tracking -0.025em), titulares editoriales (pesos 600–800) y párrafos de lectura (pesos 400–500, tamaño base 15–16 px, interlineado 1.6).',
    162
  );
  doc.text(jakartaDesc, 24, 208);

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(18, 233, 174, 36, 2.5, 2.5, 'FD');
  doc.setFont('courier', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(11, 15, 25);
  doc.text('JetBrains Mono — Técnica & Métricas', 24, 242);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  const jetDesc = doc.splitTextToSize(
    'Reservada para el descriptor SOFTWARE STUDIO (peso 600, mayúsculas con tracking +0.16em), numeración editorial, etiquetas de categoría, referencias y cifras tabulares (tabular-nums).',
    162
  );
  doc.text(jetDesc, 24, 250);

  drawPageFooter(doc, 3, totalPages);

  // ---------------- PAGE 4: GOVERNANCE ----------------
  doc.addPage();
  doc.setFillColor(255, 255, 255);
  doc.rect(0, 0, 210, 297, 'F');

  doc.setFont('courier', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(5, 150, 105);
  doc.text('05. GOBERNANZA VISUAL', 18, 22);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(11, 15, 25);
  doc.text('Normas de Uso Correcto y Prohibiciones', 18, 31);

  // Correct uses box
  doc.setFillColor(236, 253, 245);
  doc.setDrawColor(167, 243, 208);
  doc.roundedRect(18, 42, 174, 72, 3, 3, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(5, 150, 105);
  doc.text('Usos Correctos Recomendados', 25, 53);

  const dos = [
    '• Emplear siempre los archivos SVG vectoriales o PNG de alta resolución (3x–6x).',
    '• Usar texto blanco sobre fondos oscuros (#0B0F19 / #141C2F) y texto #0B0F19 sobre fondos claros.',
    '• Mantener la alineación horizontal original entre isotipo y tipografía.',
    '• Respetar el área de seguridad de 0.5× alrededor del logotipo completo.',
    '• Utilizar el isotipo independiente en espacios inferiores a 130 px de ancho.',
  ];
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(30, 41, 59);
  dos.forEach((line, idx) => {
    doc.text(line, 25, 64 + idx * 9);
  });

  // Prohibited uses box
  doc.setFillColor(254, 242, 242);
  doc.setDrawColor(254, 202, 202);
  doc.roundedRect(18, 124, 174, 72, 3, 3, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(185, 28, 28);
  doc.text('Usos Prohibidos', 25, 135);

  const donts = [
    '• No deformar, estirar, comprimir ni rotar las proporciones del isotipo o wordmark.',
    '• No sustituir Plus Jakarta Sans o JetBrains Mono por fuentes del sistema como Arial.',
    '• No alterar el degradado oficial (#10B981 a #0EA5E9) ni añadir contornos externos.',
    '• No colocar la versión de texto blanco sobre fondo claro o la versión oscura sobre negro.',
    '• No añadir sombras pesadas, brillos neón ni elementos decorativos pegados al logotipo.',
  ];
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(30, 41, 59);
  donts.forEach((line, idx) => {
    doc.text(line, 25, 146 + idx * 9);
  });

  // Contact / Asset Box
  doc.setFillColor(11, 15, 25);
  doc.roundedRect(18, 210, 174, 48, 3, 3, 'F');
  doc.setFont('courier', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(16, 185, 129);
  doc.text('RECURSOS DIGITALES Y CONTACTO DE MARCA', 25, 222);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(226, 232, 240);
  doc.text('Archivos vectoriales oficiales disponibles en: https://pixaco.dev/identidad', 25, 232);
  doc.text('Consultas de prensa, socios o validación de aplicaciones: ingenieria@pixaco.dev', 25, 240);
  doc.text('Pixaco Software Studio · Sede en Venezuela · Operación Remota Latinoamérica y España', 25, 248);

  drawPageFooter(doc, 4, totalPages);

  doc.save('Pixaco-Manual-Identidad-Visual.pdf');
}
