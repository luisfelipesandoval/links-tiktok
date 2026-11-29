import React, { useState, useRef, useEffect } from 'react';
import { ClipItem, formatFullClipboardText } from '../utils/clipParser';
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
  const [justCopiedTitle, setJustCopiedTitle] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  if (clips.length === 0) return null;

  const safeIndex = Math.min(Math.max(0, currentIndex), clips.length - 1);
  const currentClip = clips[safeIndex];
  const nextIndex = getNextSequentialIndex(safeIndex, clips.length);
  const prevIndex = getPrevSequentialIndex(safeIndex, clips.length);
  const nextClip = clips[nextIndex];

  const handleCopyAndAdvance = async () => {
    const fullText = formatFullClipboardText(currentClip);
    await copyTextToClipboard(fullText);

    setJustCopiedTitle(`Clip #${currentClip.number}`);
    onCopied(currentClip.id);

    // Advance immediately to the next clip (e.g. 71 -> 72 -> 73)
    onSelectIndex(nextIndex);

    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setJustCopiedTitle(null);
    }, 1800);
  };

  return (
    <section
      aria-label="Modo Ráfaga: Copiado Secuencial"
      data-testid="sequential-copy-box"
      className="mb-6 bg-[#1a1a24] border-2 border-[#25f4ee]/60 rounded-2xl p-4 sm:p-5 shadow-2xl"
    >
      {/* Cabecera del Recuadro Secuencial */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 text-xs sm:text-sm">
          <span className="font-bold text-[#25f4ee] uppercase tracking-wider">
            ⚡ Copiado Secuencial
          </span>
          <span aria-hidden="true" className="text-zinc-500">·</span>
          <span className="font-mono text-zinc-300 tabular-nums">
            {safeIndex + 1} de {clips.length}
          </span>
          {clips.length > 1 && (
            <>
              <span aria-hidden="true" className="text-zinc-500">·</span>
              <span className="text-xs text-zinc-400">
                Sigue: <strong className="text-white">Clip #{nextClip.number}</strong>
              </span>
            </>
          )}
        </div>

        {/* Controles rápidos para retroceder o saltar de clip */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onSelectIndex(prevIndex)}
            aria-label="Clip anterior en la cola"
            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#0f0f12] hover:bg-zinc-800 border border-white/10 text-xs font-semibold text-zinc-300 hover:text-white transition-colors cursor-pointer"
          >
            ◀ Anterior
          </button>
          <button
            type="button"
            onClick={() => onSelectIndex(nextIndex)}
            aria-label="Saltar al siguiente clip en la cola"
            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#0f0f12] hover:bg-zinc-800 border border-white/10 text-xs font-semibold text-zinc-300 hover:text-white transition-colors cursor-pointer"
          >
            Siguiente ▶
          </button>
        </div>
      </div>

      {/* Título grande del clip activo */}
      <div className="mb-3">
        <div className="flex items-center gap-2 text-xs text-zinc-400 mb-0.5 tabular-nums">
          <span className="font-mono font-bold text-[#25f4ee]">
            TURNO ACTUAL: CLIP #{currentClip.number}
          </span>
          {justCopiedTitle && (
            <span className="text-emerald-400 font-semibold">
              · ✅ ¡{justCopiedTitle} copiado! Pasaste al #{currentClip.number}
            </span>
          )}
        </div>
        <h2
          data-testid="sequential-active-title"
          className="text-lg sm:text-xl font-bold text-white leading-snug"
        >
          {currentClip.title}
        </h2>
      </div>

      {/* Caja con la descripción y sus 5 hashtags */}
      <div className="bg-[#0f0f12] border border-white/15 rounded-xl p-4 mb-4">
        <p className="text-sm sm:text-base text-zinc-100 whitespace-pre-line leading-relaxed select-all">
          {currentClip.description}
        </p>
        <p className="mt-3 pt-2.5 border-t border-white/10 text-xs sm:text-sm font-mono text-[#25f4ee] leading-relaxed select-all break-words">
          {currentClip.hashtags.join(' ')}
        </p>
      </div>

      {/* BOTÓN GIGANTE DE COPIAR Y AVANZAR AL SIGUIENTE */}
      <button
        type="button"
        onClick={handleCopyAndAdvance}
        data-testid="sequential-copy-btn"
        aria-label={`Copiar ${currentClip.title} y pasar al siguiente`}
        className={`w-full min-h-[58px] py-4 px-5 rounded-xl font-bold text-base sm:text-lg flex items-center justify-center gap-2 transition-all duration-150 select-none cursor-pointer ${
          justCopiedTitle
            ? 'bg-emerald-500 text-zinc-950 scale-[0.99] shadow-lg shadow-emerald-500/25'
            : 'bg-[#fe2c55] hover:bg-[#e6254b] active:scale-[0.97] text-white shadow-lg shadow-[#fe2c55]/25'
        }`}
      >
        <span>
          {justCopiedTitle
            ? `✅ ¡${justCopiedTitle} Copiado! → Copiar Clip #${currentClip.number}`
            : `📋 Copiar Clip #${currentClip.number} y Pasar al #${nextClip.number}`}
        </span>
      </button>
    </section>
  );
};
