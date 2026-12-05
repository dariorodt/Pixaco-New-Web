import { useState } from 'react';
import {
  ArrowLeft,
  Download,
  Check,
  Copy,
  ShieldAlert,
  CheckCircle2,
  FileText,
  FileCode2,
} from 'lucide-react';
import { useNavigation } from '../context/NavigationContext';
import { generateLogoSvg } from '../utils/logoGenerator';
import { downloadBrandManualPdf } from '../utils/brandManualPdf';

const COLOR_TOKENS = [
  {
    name: 'Obsidiana Base (Fondo)',
    token: 'brand-dark',
    hex: '#0B0F19',
    rgb: 'rgb(11, 15, 25)',
    role: '60% Lienzo principal en interfaces oscuras y tarjetas corporativas',
  },
  {
    name: 'Pizarra Profunda (Superficie)',
    token: 'brand-card',
    hex: '#141C2F',
    rgb: 'rgb(20, 28, 47)',
    role: '30% Superficies estructurales, paneles de contenido y contenedores',
  },
  {
    name: 'Acero Estructural (Borde)',
    token: 'brand-border',
    hex: '#243254',
    rgb: 'rgb(36, 50, 84)',
    role: 'Líneas divisorias de 1px y contornos sutiles',
  },
  {
    name: 'Esmeralda Ingeniería (Primario)',
    token: 'brand-primary',
    hex: '#10B981',
    rgb: 'rgb(16, 185, 129)',
    role: '10% Acento principal, subtítulo de marca, CTAs y estados positivos',
  },
  {
    name: 'Cielo Técnico (Secundario)',
    token: 'brand-secondary',
    hex: '#0EA5E9',
    rgb: 'rgb(14, 165, 233)',
    role: 'Degradado de isotipo (135°), enlaces técnicos y énfasis secundario',
  },
  {
    name: 'Blanco Puro / Tinta Clara',
    token: 'text-light',
    hex: '#FFFFFF',
    rgb: 'rgb(255, 255, 255)',
    role: 'Titulares principales, palabra PIXACO sobre oscuro y glifo Terminal',
  },
];

export default function BrandManualPage() {
  const { navigate, openLogoKit } = useNavigation();
  const [copiedHex, setCopiedHex] = useState<string | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [pdfError, setPdfError] = useState('');

  const handleCopyColor = async (hex: string) => {
    await navigator.clipboard.writeText(hex);
    setCopiedHex(hex);
    setTimeout(() => setCopiedHex(null), 1800);
  };

  const handleDownloadPdf = async () => {
    try {
      setPdfError('');
      setDownloadingPdf(true);
      await downloadBrandManualPdf();
    } catch {
      setPdfError('No se pudo generar el PDF en este navegador. Puede descargar la versión Markdown (.md).');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const darkLogoSvg = generateLogoSvg({ variant: 'dark-transparent', includeStatusDot: false });
  const lightLogoSvg = generateLogoSvg({ variant: 'light-transparent', includeStatusDot: false });
  const isotipoSvg = generateLogoSvg({ variant: 'isotipo', includeStatusDot: false });

  return (
    <div className="pt-28 pb-24 bg-brand-dark print:bg-white print:text-black print:pt-6">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
        {/* Header */}
        <div className="space-y-6">
          <button
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-2 text-xs font-mono text-gray-400 hover:text-brand-primary transition-colors cursor-pointer print:hidden"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Inicio / Manual de Identidad Visual Corporativa</span>
          </button>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-brand-border">
            <div className="space-y-3 max-w-3xl">
              <span className="font-mono text-xs text-brand-primary font-semibold tracking-wider block">
                DOCUMENTO DE MARCA · VERSIÓN 1.0
              </span>
              <h1 className="font-display font-extrabold text-3xl sm:text-5xl text-white tracking-tight text-balance print:text-black">
                Manual de Identidad Visual Corporativa
              </h1>
              <p className="font-sans text-sm sm:text-base text-gray-300 leading-relaxed print:text-gray-700">
                Lineamientos oficiales de construcción, paleta cromática, tipografía y aplicaciones del sistema visual de <strong className="text-white print:text-black">Pixaco Software Studio</strong> para medios digitales e impresos.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 print:hidden">
              <button
                onClick={handleDownloadPdf}
                disabled={downloadingPdf}
                className="px-5 py-3 rounded-xl font-display text-sm font-semibold text-white bg-gradient-to-r from-brand-primary to-brand-secondary hover:brightness-110 inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <FileText className="w-4 h-4" />
                <span>{downloadingPdf ? 'Generando PDF...' : 'Descargar Manual (PDF)'}</span>
              </button>

              <button
                onClick={openLogoKit}
                className="px-4 py-3 rounded-xl font-display text-sm font-semibold text-gray-200 bg-brand-card border border-brand-border hover:border-brand-primary inline-flex items-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4 text-brand-primary" />
                <span>Logos (SVG/PNG)</span>
              </button>

              <a
                href="/brand/manual-identidad-corporativa.md"
                download="Pixaco-Manual-Identidad-Visual.md"
                className="px-4 py-3 rounded-xl font-display text-sm font-semibold text-gray-300 bg-brand-dark border border-brand-border hover:border-brand-secondary inline-flex items-center gap-2"
              >
                <FileCode2 className="w-4 h-4 text-brand-secondary" />
                <span>Markdown (.md)</span>
              </a>
            </div>
            {pdfError && (
              <p className="text-xs text-red-400 font-sans mt-2">{pdfError}</p>
            )}
          </div>
        </div>

        {/* 1. Arquitectura de Marca y Versiones Oficiales */}
        <section className="space-y-6">
          <div className="space-y-1">
            <span className="font-mono text-xs text-brand-primary font-semibold block">
              01. IDENTIFICADOR VISUAL Y VARIANTES
            </span>
            <h2 className="font-display font-bold text-2xl text-white print:text-black">
              Versiones Oficiales del Logotipo
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="rounded-2xl border border-brand-border bg-[#0b0f19] p-6 space-y-4 flex flex-col justify-between">
              <div
                className="min-h-[120px] flex items-center justify-center"
                dangerouslySetInnerHTML={{ __html: darkLogoSvg }}
              />
              <div className="pt-4 border-t border-brand-border/60">
                <span className="font-display font-bold text-sm text-white block">
                  Versión Principal (Fondo Oscuro)
                </span>
                <span className="font-sans text-xs text-gray-400">
                  Uso prioritario sobre #0B0F19, #141C2F o fotografía oscurecida.
                </span>
              </div>
            </div>

            <div className="rounded-2xl border border-gray-300 bg-white p-6 space-y-4 flex flex-col justify-between">
              <div
                className="min-h-[120px] flex items-center justify-center"
                dangerouslySetInnerHTML={{ __html: lightLogoSvg }}
              />
              <div className="pt-4 border-t border-gray-200">
                <span className="font-display font-bold text-sm text-gray-900 block">
                  Versión Impresión / Fondo Claro
                </span>
                <span className="font-sans text-xs text-gray-600">
                  Documentos, contratos, papelería corporativa, facturas y fondos claros.
                </span>
              </div>
            </div>

            <div className="rounded-2xl border border-brand-border bg-brand-card p-6 space-y-4 flex flex-col justify-between">
              <div
                className="min-h-[120px] flex items-center justify-center"
                dangerouslySetInnerHTML={{ __html: isotipoSvg }}
              />
              <div className="pt-4 border-t border-brand-border/60">
                <span className="font-display font-bold text-sm text-white block">
                  Isotipo Independiente
                </span>
                <span className="font-sans text-xs text-gray-400">
                  Avatares de redes sociales, favicon (32×32 px+), íconos de app y sellos.
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Retícula, Área de Respeto y Tamaños Mínimos */}
        <section className="space-y-6">
          <div className="space-y-1">
            <span className="font-mono text-xs text-brand-secondary font-semibold block">
              02. CONSTRUCCIÓN, ÁREA DE RESPETO Y ESCALAS
            </span>
            <h2 className="font-display font-bold text-2xl text-white print:text-black">
              Proporciones y Legibilidad Mínima
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 rounded-2xl bg-brand-card border border-brand-border space-y-2">
              <span className="font-mono text-xs text-brand-primary block">Anatomía</span>
              <h3 className="font-display font-bold text-base text-white">
                Isotipo + Imagotipo Dual
              </h3>
              <p className="font-sans text-xs sm:text-sm text-gray-300 leading-relaxed">
                Contenedor cuadrado con radio de esquina al 30% (`rx = 0.30 × lado`), degradado lineal a 135° (`#10B981 → #0EA5E9`) y símbolo de terminal técnico centrado al 50% del ancho.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-brand-card border border-brand-border space-y-2">
              <span className="font-mono text-xs text-brand-primary block">Área de Respeto</span>
              <h3 className="font-display font-bold text-base text-white">
                Margen Libre Equivalente a 0.5× Isotipo
              </h3>
              <p className="font-sans text-xs sm:text-sm text-gray-300 leading-relaxed">
                Ningún texto, botón o borde debe invadir una distancia equivalente a la mitad de la altura del isotipo alrededor de todo el perímetro del logotipo.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-brand-card border border-brand-border space-y-2">
              <span className="font-mono text-xs text-brand-primary block">Tamaños Mínimos</span>
              <h3 className="font-display font-bold text-base text-white">
                130 px Digital · 35 mm Impreso
              </h3>
              <p className="font-sans text-xs sm:text-sm text-gray-300 leading-relaxed">
                Por debajo de 130 px de ancho (o 35 mm en impresión), utilice exclusivamente el Isotipo independiente (mínimo 24×24 px o 8×8 mm).
              </p>
            </div>
          </div>
        </section>

        {/* 3. Paleta Cromática Oficial */}
        <section className="space-y-6">
          <div className="space-y-1">
            <span className="font-mono text-xs text-brand-primary font-semibold block">
              03. SISTEMA CROMÁTICO (REGLA 60 · 30 · 10)
            </span>
            <h2 className="font-display font-bold text-2xl text-white print:text-black">
              Paleta Oficial de Color
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {COLOR_TOKENS.map((color) => (
              <div
                key={color.hex}
                className="rounded-2xl bg-brand-card border border-brand-border overflow-hidden flex flex-col justify-between"
              >
                <div
                  className="h-24 w-full border-b border-brand-border/60"
                  style={{ backgroundColor: color.hex }}
                />
                <div className="p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display font-bold text-sm text-white">
                        {color.name}
                      </h3>
                      <span className="font-mono text-xs text-gray-400 block">
                        {color.rgb}
                      </span>
                    </div>
                    <button
                      onClick={() => handleCopyColor(color.hex)}
                      className="px-2.5 py-1 rounded-lg bg-brand-dark border border-brand-border hover:border-brand-primary font-mono text-xs text-brand-primary inline-flex items-center gap-1.5 cursor-pointer print:hidden"
                    >
                      {copiedHex === color.hex ? (
                        <>
                          <Check className="w-3 h-3" />
                          <span>Copiado</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>{color.hex}</span>
                        </>
                      )}
                    </button>
                  </div>
                  <p className="font-sans text-xs text-gray-300 leading-relaxed">
                    {color.role}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 4. Sistema Tipográfico */}
        <section className="space-y-6">
          <div className="space-y-1">
            <span className="font-mono text-xs text-brand-secondary font-semibold block">
              04. TIPOGRAFÍA CORPORATIVA
            </span>
            <h2 className="font-display font-bold text-2xl text-white print:text-black">
              Familias y Jerarquía Tipográfica
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-6 rounded-2xl bg-brand-card border border-brand-border space-y-4">
              <div className="flex items-center justify-between border-b border-brand-border/60 pb-3">
                <span className="font-display font-extrabold text-xl text-white">
                  Plus Jakarta Sans
                </span>
                <span className="font-mono text-xs text-brand-primary">Display & Cuerpo</span>
              </div>
              <p className="font-sans text-sm text-gray-300 leading-relaxed">
                Tipografía principal para la palabra <strong className="text-white">PIXACO</strong> (peso 800 ExtraBold, tracking -0.025em), titulares editoriales (600–800) y lectura corporativa (400–500).
              </p>
              <div className="p-4 rounded-xl bg-brand-dark border border-brand-border space-y-1">
                <span className="font-display font-extrabold text-2xl text-white tracking-tight block">
                  Ingeniería de Software Confiable
                </span>
                <span className="font-sans text-xs text-gray-400">
                  Aa Bb Cc Dd Ee Ff Gg · 0123456789
                </span>
              </div>
            </div>

            <div className="p-6 rounded-2xl bg-brand-card border border-brand-border space-y-4">
              <div className="flex items-center justify-between border-b border-brand-border/60 pb-3">
                <span className="font-mono font-semibold text-xl text-white">
                  JetBrains Mono
                </span>
                <span className="font-mono text-xs text-brand-secondary">Técnica & Métricas</span>
              </div>
              <p className="font-sans text-sm text-gray-300 leading-relaxed">
                Reservada para el descriptor <strong className="text-brand-primary">SOFTWARE STUDIO</strong> (peso 600, mayúsculas con tracking amplio +0.16em), numeración editorial, especificaciones y cifras tabulares.
              </p>
              <div className="p-4 rounded-xl bg-brand-dark border border-brand-border space-y-1 font-mono">
                <span className="text-sm font-semibold text-brand-primary tracking-widest block">
                  SOFTWARE STUDIO · PX-2026
                </span>
                <span className="text-xs text-gray-400 tabular-nums">
                  01 · 02 · 03 · 99.8% · TLS 1.3
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* 5. Usos Correctos e Incorrectos */}
        <section className="space-y-6">
          <div className="space-y-1">
            <span className="font-mono text-xs text-brand-primary font-semibold block">
              05. GOBERNANZA VISUAL
            </span>
            <h2 className="font-display font-bold text-2xl text-white print:text-black">
              Normas de Aplicación y Usos Prohibidos
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-6 rounded-2xl bg-brand-card border border-brand-border space-y-3">
              <div className="flex items-center gap-2 text-brand-primary font-display font-bold text-base">
                <CheckCircle2 className="w-5 h-5" />
                <span>Usos Correctos</span>
              </div>
              <ul className="space-y-2 text-xs sm:text-sm text-gray-300">
                <li>• Usar la versión SVG vectorial para web, impresión y gran formato.</li>
                <li>• Elegir texto blanco sobre fondos oscuros y texto #0B0F19 sobre fondos claros.</li>
                <li>• Mantener la alineación horizontal entre isotipo y tipografía.</li>
                <li>• Emplear el isotipo sin texto en espacios reducidos (&lt; 130 px).</li>
              </ul>
            </div>

            <div className="p-6 rounded-2xl bg-brand-card border border-brand-border space-y-3">
              <div className="flex items-center gap-2 text-red-400 font-display font-bold text-base">
                <ShieldAlert className="w-5 h-5" />
                <span>Usos Incorrectos</span>
              </div>
              <ul className="space-y-2 text-xs sm:text-sm text-gray-300">
                <li>• No deformar, estirar ni rotar las proporciones del isotipo o wordmark.</li>
                <li>• No sustituir las tipografías por Arial, Times o fuentes genéricas.</li>
                <li>• No aplicar sombras pesadas, contornos externos ni colores fuera de paleta.</li>
                <li>• No colocar la versión de texto blanco sobre fondos claros o viceversa.</li>
              </ul>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
