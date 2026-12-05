import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Download, Copy, Check, Image as ImageIcon, FileCode2, Sparkles } from 'lucide-react';
import {
  generateLogoSvg,
  generateLogoPngBlob,
  getLogoFilename,
  type LogoVariant,
} from '../utils/logoGenerator';

interface LogoKitModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const VARIANTS: { id: LogoVariant; label: string; description: string }[] = [
  {
    id: 'dark-transparent',
    label: 'Completo (Fondo Oscuro)',
    description: 'Texto blanco con fondo transparente. Ideal para presentaciones oscuras, video y web.',
  },
  {
    id: 'light-transparent',
    label: 'Completo (Fondo Claro)',
    description: 'Texto oscuro con fondo transparente. Ideal para documentos, facturas e impresión.',
  },
  {
    id: 'card',
    label: 'Tarjeta Corporativa',
    description: 'Logotipo enmarcado sobre fondo #0b0f19 listo para firmas, banners y redes.',
  },
  {
    id: 'isotipo',
    label: 'Solo Isotipo',
    description: 'Emblema cuadrado en degradado esmeralda-cielo. Ideal para avatares, íconos y favicon.',
  },
];

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default function LogoKitModal({ isOpen, onClose }: LogoKitModalProps) {
  const [variant, setVariant] = useState<LogoVariant>('dark-transparent');
  const [includeStatusDot, setIncludeStatusDot] = useState(false);
  const [copiedSvg, setCopiedSvg] = useState(false);
  const [exportingPng, setExportingPng] = useState<string | null>(null);

  const svgMarkup = useMemo(
    () => generateLogoSvg({ variant, includeStatusDot }),
    [variant, includeStatusDot]
  );

  const handleDownloadSvg = () => {
    const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    triggerDownload(blob, getLogoFilename(variant, 'svg'));
  };

  const handleDownloadPng = async (scale: number, label: string) => {
    try {
      setExportingPng(label);
      const blob = await generateLogoPngBlob({ variant, includeStatusDot }, scale);
      triggerDownload(blob, getLogoFilename(variant, 'png', label));
    } finally {
      setExportingPng(null);
    }
  };

  const handleCopySvg = async () => {
    await navigator.clipboard.writeText(svgMarkup);
    setCopiedSvg(true);
    setTimeout(() => setCopiedSvg(false), 2000);
  };

  const activeVariantInfo = VARIANTS.find((v) => v.id === variant);

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="logo-kit-title"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-2xl bg-brand-card border border-brand-border shadow-2xl overflow-hidden"
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-brand-border/80 bg-brand-dark/60">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-primary to-brand-secondary flex items-center justify-center text-white">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h2 id="logo-kit-title" className="font-display font-bold text-base text-white">
                    Kit de Marca — Logotipo Pixaco
                  </h2>
                  <p className="font-mono text-[11px] text-gray-400">
                    Exportación vectorial (SVG) y mapa de bits de alta resolución (PNG)
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-brand-border/40 transition-colors cursor-pointer"
                aria-label="Cerrar kit de marca"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6 max-h-[82vh] overflow-y-auto">
              {/* Variant selector */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {VARIANTS.map((item) => {
                  const active = variant === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => setVariant(item.id)}
                      className={`px-3 py-2.5 rounded-xl text-left border transition-all cursor-pointer ${
                        active
                          ? 'bg-brand-primary/15 border-brand-primary text-white shadow-sm'
                          : 'bg-brand-dark/50 border-brand-border text-gray-400 hover:text-gray-200 hover:border-brand-border/90'
                      }`}
                    >
                      <span className="font-display font-semibold text-xs block leading-snug">
                        {item.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Live Preview Canvas */}
              <div
                className={`relative rounded-xl border border-brand-border p-8 flex items-center justify-center min-h-[160px] transition-colors ${
                  variant === 'light-transparent'
                    ? 'bg-gray-100'
                    : 'bg-[#0b0f19]'
                }`}
                style={{
                  backgroundImage:
                    variant === 'light-transparent'
                      ? 'radial-gradient(#cbd5e1 1px, transparent 1px)'
                      : 'radial-gradient(#1e293b 1px, transparent 1px)',
                  backgroundSize: '16px 16px',
                }}
              >
                <div
                  className="max-w-full flex items-center justify-center"
                  dangerouslySetInnerHTML={{ __html: svgMarkup }}
                />
                <span
                  className={`absolute bottom-2.5 right-3 font-mono text-[10px] px-2 py-0.5 rounded ${
                    variant === 'light-transparent'
                      ? 'bg-gray-200/90 text-gray-600'
                      : 'bg-brand-card/90 text-gray-400 border border-brand-border/60'
                  }`}
                >
                  {variant === 'isotipo' ? '128×128 px base' : variant === 'card' ? '360×112 px base' : '328×88 px base'}
                </span>
              </div>

              {/* Description + Status dot toggle */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 rounded-xl bg-brand-dark/60 border border-brand-border/70">
                <p className="text-xs text-gray-300">{activeVariantInfo?.description}</p>
                <label className="inline-flex items-center gap-2 text-xs font-mono text-gray-300 whitespace-nowrap cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={includeStatusDot}
                    onChange={(e) => setIncludeStatusDot(e.target.checked)}
                    className="accent-emerald-500 w-4 h-4 rounded cursor-pointer"
                  />
                  Punto esmeralda
                </label>
              </div>

              {/* Download Actions */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  onClick={handleDownloadSvg}
                  className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-display text-sm font-semibold text-white bg-gradient-to-r from-brand-primary to-brand-secondary hover:brightness-110 transition-all shadow-lg shadow-brand-primary/20 cursor-pointer"
                >
                  <FileCode2 className="w-4 h-4" />
                  Descargar SVG (Vectorial)
                </button>

                <button
                  onClick={() => handleDownloadPng(6, 'hd')}
                  disabled={exportingPng !== null}
                  className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-display text-sm font-semibold text-white bg-brand-dark border border-brand-border hover:border-brand-primary/60 transition-all cursor-pointer disabled:opacity-60"
                >
                  <ImageIcon className="w-4 h-4 text-brand-primary" />
                  {exportingPng === 'hd' ? 'Generando PNG...' : 'Descargar PNG Alta Res (6x)'}
                </button>

                <button
                  onClick={() => handleDownloadPng(3, 'web')}
                  disabled={exportingPng !== null}
                  className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-sans text-xs font-medium text-gray-200 bg-brand-dark/60 border border-brand-border/80 hover:border-brand-secondary/60 transition-all cursor-pointer disabled:opacity-60"
                >
                  <Download className="w-3.5 h-3.5 text-brand-secondary" />
                  {exportingPng === 'web' ? 'Generando PNG...' : 'Descargar PNG Estándar (3x)'}
                </button>

                <button
                  onClick={handleCopySvg}
                  className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-sans text-xs font-medium text-gray-200 bg-brand-dark/60 border border-brand-border/80 hover:border-brand-primary/60 transition-all cursor-pointer"
                >
                  {copiedSvg ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-brand-primary" />
                      <span className="text-brand-primary">Código SVG copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-gray-400" />
                      <span>Copiar código SVG</span>
                    </>
                  )}
                </button>
              </div>

              {/* Brand Specs Summary */}
              <div className="pt-3 border-t border-brand-border/60 grid grid-cols-2 sm:grid-cols-4 gap-3 text-[11px] font-mono">
                <div>
                  <span className="text-gray-500 block">PRIMARIO</span>
                  <span className="text-brand-primary font-semibold">#10B981</span>
                </div>
                <div>
                  <span className="text-gray-500 block">SECUNDARIO</span>
                  <span className="text-brand-secondary font-semibold">#0EA5E9</span>
                </div>
                <div>
                  <span className="text-gray-500 block">FONDO</span>
                  <span className="text-gray-200 font-semibold">#0B0F19</span>
                </div>
                <div>
                  <span className="text-gray-500 block">TIPOGRAFÍA</span>
                  <span className="text-gray-200 font-semibold">Plus Jakarta + JetBrains</span>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
