import React, { useState, useRef, useEffect } from 'react';
import {
  ClipItem,
  formatFullClipboardText,
  getClipOptions,
} from '../utils/clipParser';
import { copyTextToClipboard } from '../utils/clipboard';

interface ClipCardProps {
  clip: ClipItem;
  isActiveInQueue?: boolean;
  onSelectForQueue?: () => void;
  onCopied: (clipId: string) => void;
  onDelete: (clipId: string) => void;
  onUpdateClip: (clipId: string, updated: Partial<ClipItem>) => void;
}

export const ClipCard: React.FC<ClipCardProps> = ({
  clip,
  isActiveInQueue = false,
  onSelectForQueue,
  onCopied,
  onDelete,
  onUpdateClip,
}) => {
  const options = getClipOptions(clip);
  const [selectedOptIdx, setSelectedOptIdx] = useState(0);
  const [isCopied, setIsCopied] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  const safeOptIdx = Math.min(selectedOptIdx, options.length - 1);
  const activeOption = options[safeOptIdx];

  const [editTitle, setEditTitle] = useState(clip.title);
  const [editDesc, setEditDesc] = useState(activeOption.description);
  const [editTags, setEditTags] = useState(activeOption.hashtags.join(' '));
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCopyClick = async () => {
    const fullTextToCopy = formatFullClipboardText(activeOption);
    await copyTextToClipboard(fullTextToCopy);
    setIsCopied(true);
    onCopied(clip.id);

    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setIsCopied(false);
    }, 2000);
  };

  const handleOpenEdit = () => {
    setEditTitle(clip.title);
    setEditDesc(activeOption.description);
    setEditTags(activeOption.hashtags.join(' '));
    setIsEditing(!isEditing);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTags = editTags
      .split(/[\s,]+/)
      .map((t) => t.trim())
      .filter(Boolean)
      .map((t) => (t.startsWith('#') ? t : `#${t}`));

    const updatedDesc = editDesc.trim() || activeOption.description;
    const updatedOptions = options.map((opt, idx) =>
      idx === safeOptIdx
        ? { ...opt, description: updatedDesc, hashtags: cleanTags }
        : opt
    );

    onUpdateClip(clip.id, {
      title: editTitle.trim() || clip.title,
      description: updatedOptions[0].description,
      hashtags: updatedOptions[0].hashtags,
      options: updatedOptions,
    });
    setIsEditing(false);
  };

  return (
    <article
      data-testid={`clip-card-${clip.number}`}
      className={`bg-[#1a1a24] rounded-2xl p-4 flex flex-col justify-between gap-3 transition-colors border ${
        isActiveInQueue
          ? 'border-[#25f4ee]/60'
          : 'border-white/10 hover:border-white/20'
      }`}
    >
      <div>
        {/* Cabecera ultra limpia: Número grande visible a primera vista + título + editar/borrar */}
        <div className="flex items-start justify-between gap-2 mb-2.5">
          <button
            type="button"
            onClick={onSelectForQueue}
            className="flex items-baseline gap-2.5 text-left min-w-0 group cursor-pointer"
            title="Poner este clip arriba en el copiado secuencial"
          >
            <span className="text-xl font-mono font-bold text-[#25f4ee] tabular-nums shrink-0 group-hover:underline">
              {clip.number}
            </span>
            <h2 className="text-sm font-bold text-white leading-snug line-clamp-2 break-words">
              {clip.title}
            </h2>
          </button>

          <div className="flex items-center shrink-0 -mr-1.5 -mt-1.5">
            {typeof clip.copiedCount === 'number' && clip.copiedCount > 0 && (
              <span
                className="text-xs font-mono font-semibold text-emerald-400 mr-1 tabular-nums"
                title={`Copiado ${clip.copiedCount} veces`}
              >
                ✓{clip.copiedCount > 1 ? clip.copiedCount : ''}
              </span>
            )}
            <button
              type="button"
              onClick={handleOpenEdit}
              aria-label={`Editar clip ${clip.number}`}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-zinc-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931z" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => onDelete(clip.id)}
              aria-label={`Eliminar clip ${clip.number}`}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-zinc-400 hover:text-[#fe2c55] hover:bg-[#fe2c55]/10 transition-colors cursor-pointer"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          </div>
        </div>

        {/* Selector Opción 1 / Opción 2 compacto si hay múltiples opciones */}
        {!isEditing && options.length > 1 && (
          <div className="inline-flex items-center gap-1 p-0.5 mb-2.5 bg-[#0f0f12] border border-white/10 rounded-lg">
            {options.map((opt, idx) => (
              <button
                key={`${clip.id}-opt-${idx}`}
                type="button"
                onClick={() => setSelectedOptIdx(idx)}
                className={`min-h-[32px] px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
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

        {/* Edición o Contenido limpio */}
        {isEditing ? (
          <form onSubmit={handleSaveEdit} className="space-y-2.5 pt-2 border-t border-white/10">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Título</label>
              <input
                type="text"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                aria-label="Editar título del clip"
                className="w-full min-h-[40px] px-3 py-1.5 rounded-lg bg-[#0f0f12] border border-white/15 text-sm text-white focus:outline-none focus:border-[#25f4ee]"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">
                Descripción ({activeOption.label})
              </label>
              <textarea
                rows={3}
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                aria-label="Editar descripción del clip"
                className="w-full p-2.5 rounded-lg bg-[#0f0f12] border border-white/15 text-sm text-white focus:outline-none focus:border-[#25f4ee]"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Hashtags</label>
              <input
                type="text"
                value={editTags}
                onChange={(e) => setEditTags(e.target.value)}
                aria-label="Editar hashtags del clip"
                className="w-full min-h-[40px] px-3 py-1.5 rounded-lg bg-[#0f0f12] border border-white/15 text-xs font-mono text-[#25f4ee] focus:outline-none focus:border-[#25f4ee]"
              />
            </div>
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold text-zinc-300 hover:bg-white/5 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="min-h-[40px] px-4 py-1.5 rounded-lg bg-[#25f4ee] text-zinc-950 text-xs font-bold cursor-pointer"
              >
                Guardar
              </button>
            </div>
          </form>
        ) : (
          <div className="pt-2.5 border-t border-white/10">
            <p className="text-sm text-zinc-100 whitespace-pre-line leading-relaxed select-all">
              {activeOption.description}
            </p>
            {activeOption.hashtags.length > 0 && (
              <p className="mt-2 text-xs font-mono text-[#25f4ee] leading-relaxed select-all break-words">
                {activeOption.hashtags.join(' ')}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Botón grande de copiado rápido */}
      <button
        type="button"
        onClick={handleCopyClick}
        aria-label={isCopied ? `Copiado clip ${clip.number}` : `Copiar descripción de clip ${clip.number}`}
        className={`w-full min-h-[50px] py-3 px-4 rounded-xl font-bold text-sm sm:text-base flex items-center justify-center gap-2 transition-all duration-150 select-none cursor-pointer ${
          isCopied
            ? 'bg-emerald-500 text-zinc-950 scale-[0.98]'
            : 'bg-[#fe2c55] hover:bg-[#e6254b] active:scale-[0.97] text-white'
        }`}
      >
        <span className="whitespace-nowrap">
          {isCopied ? '✅ ¡Copiado!' : `📋 Copiar ${clip.number}`}
        </span>
      </button>
    </article>
  );
};
