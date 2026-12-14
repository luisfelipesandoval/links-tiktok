import React, { useState, useRef, useEffect } from 'react';
import {
  ClipItem,
  formatFullClipboardText,
  getClipOptions,
} from '../utils/clipParser';
import { copyTextToClipboard } from '../utils/clipboard';
import {
  getNextSequentialIndex,
  getPrevSequentialIndex,
} from '../utils/sequentialQueue';

interface SequentialCopyBoxProps {
  clips: ClipItem[];
  currentIndex: number;
  onSelectIndex: (nextIndex: number) => void;
  onCopied: (clipId: string) => void;
}

export const SequentialCopyBox: React.FC<SequentialCopyBoxProps> = ({
  clips,
  currentIndex,
  onSelectIndex,
  onCopied,
}) => {
  const [selectedOptionIdx, setSelectedOptionIdx] = useState(0);
  const [justCopiedNum, setJustCopiedNum] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  const safeIndex = clips.length > 0 ? Math.min(Math.max(0, currentIndex), clips.length - 1) : 0;
  const currentClip = clips[safeIndex];

  // Reset option tab to Opción 1 whenever the active clip changes
  useEffect(() => {
    setSelectedOptionIdx(0);
  }, [currentClip?.id]);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  if (!currentClip) return null;

  const options = getClipOptions(currentClip);
  const safeOptIdx = Math.min(selectedOptionIdx, options.length - 1);
  const activeOption = options[safeOptIdx];

  const nextIndex = getNextSequentialIndex(safeIndex, clips.length);
  const prevIndex = getPrevSequentialIndex(safeIndex, clips.length);
  const nextClip = clips[nextIndex];

  const handleCopyAndAdvance = async () => {
    const fullText = formatFullClipboardText(activeOption);
    await copyTextToClipboard(fullText);

    setJustCopiedNum(currentClip.number);
    onCopied(currentClip.id);

    if (clips.length > 1) {
      onSelectIndex(nextIndex);
    }

    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setJustCopiedNum(null);
    }, 1800);
  };

  return (
    <section
      aria-label="Copiado rápido secuencial"
      data-testid="sequential-copy-box"
      className="mb-5 bg-[#1a1a24] border border-[#25f4ee]/40 rounded-2xl p-4 sm:p-5"
    >
      {/* Fila superior: Número gigante del clip + Título limpio + Navegación compacta */}
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-baseline gap-3 min-w-0">
          <span
            data-testid="sequential-active-number"
            className="text-3xl sm:text-4xl font-mono font-bold text-[#25f4ee] leading-none tabular-nums shrink-0"
          >
            {currentClip.number}
          </span>
          <div className="min-w-0">
            <h1
              data-testid="sequential-active-title"
              className="text-sm sm:text-base font-bold text-white leading-snug line-clamp-2 break-words"
            >
              {currentClip.title}
            </h1>
            <div className="flex items-center gap-2 text-xs text-zinc-400 mt-0.5 tabular-nums">
              <span>
                {safeIndex + 1} / {clips.length}
              </span>
              {justCopiedNum && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-emerald-400 font-semibold">
                    ✓ {justCopiedNum} copiado
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Botones compactos Anterior / Siguiente */}
        {clips.length > 1 && (
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => onSelectIndex(prevIndex)}
              aria-label="Clip anterior"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-[#0f0f12] hover:bg-zinc-800 border border-white/10 text-zinc-300 hover:text-white transition-colors cursor-pointer"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => onSelectIndex(nextIndex)}
              aria-label="Clip siguiente"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-[#0f0f12] hover:bg-zinc-800 border border-white/10 text-zinc-300 hover:text-white transition-colors cursor-pointer"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        )}
      </div>

      {/* Selector de Opción 1 / Opción 2 cuando el clip trae varias opciones */}
      {options.length > 1 && (
        <div
          role="tablist"
          aria-label={`Opciones del clip ${currentClip.number}`}
          className="inline-flex items-center gap-1 p-1 mb-3 bg-[#0f0f12] border border-white/10 rounded-xl"
        >
          {options.map((opt, idx) => (
            <button
              key={`${currentClip.id}-seq-opt-${idx}`}
              type="button"
              role="tab"
              aria-selected={safeOptIdx === idx}
              onClick={() => setSelectedOptionIdx(idx)}
              className={`min-h-[36px] px-3.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                safeOptIdx === idx
                  ? 'bg-[#25f4ee] text-zinc-950 font-bold'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}

      {/* Descripción y hashtags limpios sin cajas anidadas innecesarias */}
      <div className="py-3 border-t border-white/10 mb-3.5">
        <p
          data-testid="sequential-active-desc"
          className="text-[15px] sm:text-base text-zinc-100 whitespace-pre-line leading-relaxed select-all"
        >
          {activeOption.description}
        </p>
        {activeOption.hashtags.length > 0 && (
          <p
            data-testid="sequential-active-tags"
            className="mt-2.5 text-xs sm:text-sm font-mono text-[#25f4ee] leading-relaxed select-all break-words"
          >
            {activeOption.hashtags.join(' ')}
          </p>
        )}
      </div>

      {/* Botón táctil gigante: Copia y pasa al siguiente al toque */}
      <button
        type="button"
        onClick={handleCopyAndAdvance}
        data-testid="sequential-copy-btn"
        aria-label={`Copiar clip ${currentClip.number}`}
        className={`w-full min-h-[56px] py-3.5 px-5 rounded-xl font-bold text-base flex items-center justify-center gap-2 transition-all duration-150 select-none cursor-pointer ${
          justCopiedNum
            ? 'bg-emerald-500 text-zinc-950 scale-[0.99]'
            : 'bg-[#fe2c55] hover:bg-[#e6254b] active:scale-[0.97] text-white'
        }`}
      >
        <span className="whitespace-nowrap">
          {justCopiedNum
            ? clips.length > 1
              ? `✅ ¡${justCopiedNum} Copiado! → Copiar ${currentClip.number}`
              : `✅ ¡${justCopiedNum} Copiado!`
            : clips.length > 1
              ? `📋 Copiar ${currentClip.number} → sigue ${nextClip.number}`
              : `📋 Copiar ${currentClip.number}`}
        </span>
      </button>
    </section>
  );
};
