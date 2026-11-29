import React, { useState, useRef, useEffect } from 'react';
import { ClipItem, formatFullClipboardText } from '../utils/clipParser';
import { copyTextToClipboard } from '../utils/clipboard';

interface ClipCardProps {
  clip: ClipItem;
  onCopied: (clipId: string) => void;
  onDelete: (clipId: string) => void;
  onUpdateClip: (clipId: string, updated: Partial<ClipItem>) => void;
}

export const ClipCard: React.FC<ClipCardProps> = ({
  clip,
  onCopied,
  onDelete,
  onUpdateClip,
}) => {
  const [isCopied, setIsCopied] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(clip.title);
  const [editDesc, setEditDesc] = useState(clip.description);
  const [editTags, setEditTags] = useState(clip.hashtags.join(' '));
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const fullTextToCopy = formatFullClipboardText(clip);

  const handleCopyClick = async () => {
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

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTags = editTags
      .split(/[\s,]+/)
      .map((t) => t.trim())
      .filter(Boolean)
      .map((t) => (t.startsWith('#') ? t : `#${t}`));

    onUpdateClip(clip.id, {
      title: editTitle.trim() || clip.title,
      description: editDesc.trim() || clip.description,
      hashtags: cleanTags.length > 0 ? cleanTags : clip.hashtags,
    });
    setIsEditing(false);
  };

  return (
    <article
      data-testid={`clip-card-${clip.number}`}
      className="bg-[#1a1a24] border border-white/10 hover:border-white/20 rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4 transition-colors"
    >
      <div>
        {/* Cabecera de la tarjeta: Título/Número del clip + acciones discretas */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-zinc-400 mb-1 tabular-nums">
              <span className="font-mono font-semibold text-[#25f4ee] whitespace-nowrap">
                Clip #{clip.number}
              </span>
              <span aria-hidden="true">·</span>
              <span className="whitespace-nowrap">{clip.hashtags.length} hashtags</span>
              {typeof clip.copiedCount === 'number' && clip.copiedCount > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-emerald-400 whitespace-nowrap">
                    Copiado {clip.copiedCount} {clip.copiedCount === 1 ? 'vez' : 'veces'}
                  </span>
                </>
              )}
            </div>
            <h2 className="text-base sm:text-lg font-bold text-white leading-snug break-words">
              {clip.title}
            </h2>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => {
                setEditTitle(clip.title);
                setEditDesc(clip.description);
                setEditTags(clip.hashtags.join(' '));
                setIsEditing(!isEditing);
              }}
              aria-label={`Editar ${clip.title}`}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-zinc-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931z" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => onDelete(clip.id)}
              aria-label={`Eliminar ${clip.title}`}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-zinc-400 hover:text-[#fe2c55] hover:bg-[#fe2c55]/10 transition-colors cursor-pointer"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          </div>
        </div>

        {/* Modo edición rápida o Caja de texto con descripción completa y sus 5 hashtags */}
        {isEditing ? (
          <form onSubmit={handleSaveEdit} className="space-y-2.5 bg-[#0f0f12] border border-white/15 rounded-xl p-3">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Título del clip</label>
              <input
                type="text"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                aria-label="Editar título del clip"
                className="w-full min-h-[40px] px-3 py-1.5 rounded-lg bg-[#1a1a24] border border-white/10 text-sm text-white focus:outline-none focus:border-[#25f4ee]"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Descripción</label>
              <textarea
                rows={3}
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                aria-label="Editar descripción del clip"
                className="w-full p-2.5 rounded-lg bg-[#1a1a24] border border-white/10 text-sm text-white focus:outline-none focus:border-[#25f4ee]"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">5 Hashtags</label>
              <input
                type="text"
                value={editTags}
                onChange={(e) => setEditTags(e.target.value)}
                aria-label="Editar hashtags del clip"
                className="w-full min-h-[40px] px-3 py-1.5 rounded-lg bg-[#1a1a24] border border-white/10 text-xs font-mono text-[#25f4ee] focus:outline-none focus:border-[#25f4ee]"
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
          <div className="bg-[#0f0f12] border border-white/10 rounded-xl p-3.5">
            <p className="text-sm sm:text-[15px] text-zinc-100 whitespace-pre-line leading-relaxed select-all">
              {clip.description}
            </p>
            <p className="mt-3 pt-2.5 border-t border-white/5 text-xs sm:text-[13px] font-mono text-[#25f4ee] leading-relaxed select-all break-words">
              {clip.hashtags.join(' ')}
            </p>
          </div>
        )}
      </div>

      {/* BOTÓN GIGANTE DE COPIADO RÁPIDO apto para pulgar móvil */}
      <button
        type="button"
        onClick={handleCopyClick}
        aria-label={isCopied ? `Copiado ${clip.title}` : `Copiar descripción de ${clip.title}`}
        className={`w-full min-h-[54px] py-3.5 px-5 rounded-xl font-bold text-base flex items-center justify-center gap-2 transition-all duration-150 select-none cursor-pointer ${
          isCopied
            ? 'bg-emerald-500 text-zinc-950 scale-[0.98] shadow-lg shadow-emerald-500/25'
            : 'bg-[#fe2c55] hover:bg-[#e6254b] active:scale-[0.97] text-white shadow-lg shadow-[#fe2c55]/20'
        }`}
      >
        <span className="whitespace-nowrap">
          {isCopied ? '✅ ¡Copiado!' : '📋 Copiar Descripción'}
        </span>
      </button>
    </article>
  );
};
