import React, { useState } from 'react';
import {
  ClipItem,
  SAMPLE_PASTE_TEXT,
  parseClipsInput,
} from '../utils/clipParser';
import { generateStandaloneHtml } from '../utils/standaloneHtml';
import { copyTextToClipboard } from '../utils/clipboard';

interface PasteDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  rawText: string;
  onRawTextChange: (newText: string) => void;
  onReplaceClips: (clips: ClipItem[]) => void;
  onAppendClips: (clips: ClipItem[]) => void;
  onClearAllClips: () => void;
  currentClips: ClipItem[];
}

export const PasteDrawer: React.FC<PasteDrawerProps> = ({
  isOpen,
  onClose,
  rawText,
  onRawTextChange,
  onReplaceClips,
  onAppendClips,
  onClearAllClips,
  currentClips,
}) => {
  const [copiedHtmlCode, setCopiedHtmlCode] = useState(false);

  if (!isOpen) return null;

  const detectedClips = parseClipsInput(rawText);
  const detectedNumbersPreview = detectedClips
    .slice(0, 6)
    .map((c) => `#${c.number}`)
    .join(', ');

  const handleLoadSample = () => {
    onRawTextChange(SAMPLE_PASTE_TEXT);
  };

  const handleDownloadStandaloneHtml = () => {
    const htmlContent = generateStandaloneHtml(currentClips);
    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'index.html';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleCopyStandaloneHtml = async () => {
    const htmlContent = generateStandaloneHtml(currentClips);
    await copyTextToClipboard(htmlContent);
    setCopiedHtmlCode(true);
    window.setTimeout(() => setCopiedHtmlCode(false), 2000);
  };

  return (
    <section
      aria-label="Zona de pegado de clips"
      className="mb-5 bg-[#1a1a24] border border-white/15 rounded-2xl p-4 sm:p-5"
    >
      <div className="flex items-center justify-between gap-2 mb-3">
        <h2 className="text-base font-bold text-white">
          📥 Pegar clips
        </h2>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleLoadSample}
            className="min-h-[38px] px-3 py-1 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-[#25f4ee] transition-colors cursor-pointer whitespace-nowrap"
          >
            Ejemplo 191
          </button>
          <button
            type="button"
            onClick={() => onRawTextChange('')}
            className="min-h-[38px] px-3 py-1 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-zinc-300 transition-colors cursor-pointer whitespace-nowrap"
          >
            Limpiar
          </button>
        </div>
      </div>

      <label htmlFor="clips-raw-textarea" className="sr-only">
        Pega tu formato de clips aquí
      </label>
      <textarea
        id="clips-raw-textarea"
        rows={6}
        value={rawText}
        onChange={(e) => onRawTextChange(e.target.value)}
        placeholder={`Pega tu lista aquí (las líneas === y símbolos se limpian solos):\n\nCLIP 191 - TÍTULO DEL CLIP\nOpción 1:\nDescripción...\n#Hashtag1 #Hashtag2`}
        className="w-full p-3 rounded-xl bg-[#0f0f12] border border-white/15 text-sm text-zinc-100 placeholder-zinc-500 font-mono leading-relaxed focus:outline-none focus:border-[#25f4ee] mb-2.5"
      />

      {/* Vista previa instantánea de clips detectados */}
      <div className="text-xs text-zinc-400 mb-3 tabular-nums">
        {detectedClips.length > 0 ? (
          <span className="text-emerald-400 font-semibold">
            ✓ {detectedClips.length}{' '}
            {detectedClips.length === 1 ? 'clip detectado' : 'clips detectados'}:{' '}
            <span className="font-mono text-white">
              {detectedNumbersPreview}
              {detectedClips.length > 6 ? ` +${detectedClips.length - 6}` : ''}
            </span>
          </span>
        ) : (
          <span>Pega tus clips con formato CLIP 191 / Opción 1 / Opción 2 o JSON</span>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pb-3.5 border-b border-white/10">
        <button
          type="button"
          onClick={() => {
            onRawTextChange('');
            onClearAllClips();
            onClose();
          }}
          className="min-h-[44px] px-3.5 py-2 rounded-xl bg-red-950/60 hover:bg-[#fe2c55] border border-[#fe2c55]/30 text-xs font-semibold text-zinc-200 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
        >
          Borrar todos
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (detectedClips.length > 0) {
                onAppendClips(detectedClips);
                onRawTextChange('');
                onClose();
              }
            }}
            disabled={detectedClips.length === 0}
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 text-xs sm:text-sm font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            + Añadir ({detectedClips.length})
          </button>
          <button
            type="button"
            onClick={() => {
              if (detectedClips.length > 0) {
                onReplaceClips(detectedClips);
              } else {
                onClearAllClips();
              }
              onClose();
            }}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#fe2c55] hover:bg-[#e6254b] text-xs sm:text-sm font-bold text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            Guardar ({detectedClips.length})
          </button>
        </div>
      </div>

      {/* Exportación compacta a Vercel */}
      <div className="pt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400">
        <span>Archivo único para Vercel:</span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopyStandaloneHtml}
            className={`min-h-[38px] px-3 py-1 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              copiedHtmlCode
                ? 'bg-emerald-500 text-zinc-950 font-bold'
                : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-200'
            }`}
          >
            {copiedHtmlCode ? '✓ Copiado' : 'Copiar HTML'}
          </button>
          <button
            type="button"
            onClick={handleDownloadStandaloneHtml}
            className="min-h-[38px] px-3 py-1 rounded-xl bg-[#25f4ee]/15 hover:bg-[#25f4ee]/25 text-xs font-semibold text-[#25f4ee] transition-colors cursor-pointer whitespace-nowrap"
          >
            ⬇ index.html
          </button>
        </div>
      </div>
    </section>
  );
};
