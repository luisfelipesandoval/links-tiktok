/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  ClipItem,
  DEFAULT_CLIPS,
  filterClips,
} from './utils/clipParser';
import { ClipCard } from './components/ClipCard';
import { PasteDrawer } from './components/PasteDrawer';

const STORAGE_CLIPS_KEY = 'tiktok_cliperos_clips_v1';
const STORAGE_RAW_KEY = 'tiktok_cliperos_raw_v1';

export default function App() {
  const [clips, setClips] = useState<ClipItem[]>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_CLIPS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      // Fallback to default clips
    }
    return DEFAULT_CLIPS;
  });

  const [rawText, setRawText] = useState<string>(() => {
    try {
      const savedRaw = window.localStorage.getItem(STORAGE_RAW_KEY);
      if (savedRaw) return savedRaw;
    } catch {
      // ignore
    }
    return JSON.stringify(DEFAULT_CLIPS, null, 2);
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [filterMode, setFilterMode] = useState<'all' | 'pending' | 'copied'>('all');

  // Persist clips to localStorage automatically whenever updated
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_CLIPS_KEY, JSON.stringify(clips));
    } catch {
      // ignore storage quota errors
    }
  }, [clips]);

  // Persist raw paste area automatically to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_RAW_KEY, rawText);
    } catch {
      // ignore
    }
  }, [rawText]);

  const filteredClips = useMemo(() => {
    const byQuery = filterClips(clips, searchQuery);
    if (filterMode === 'pending') {
      return byQuery.filter((c) => !c.copiedCount || c.copiedCount === 0);
    }
    if (filterMode === 'copied') {
      return byQuery.filter((c) => (c.copiedCount ?? 0) > 0);
    }
    return byQuery;
  }, [clips, searchQuery, filterMode]);

  const totalCopiedCount = useMemo(
    () => clips.filter((c) => (c.copiedCount ?? 0) > 0).length,
    [clips]
  );

  const handleClipCopied = (clipId: string) => {
    setClips((prev) =>
      prev.map((c) =>
        c.id === clipId
          ? {
              ...c,
              copiedCount: (c.copiedCount ?? 0) + 1,
              lastCopiedAt: Date.now(),
            }
          : c
      )
    );
  };

  const handleDeleteClip = (clipId: string) => {
    setClips((prev) => prev.filter((c) => c.id !== clipId));
  };

  const handleUpdateClip = (clipId: string, updated: Partial<ClipItem>) => {
    setClips((prev) =>
      prev.map((c) => (c.id === clipId ? { ...c, ...updated } : c))
    );
  };

  const handleReplaceClips = (newClips: ClipItem[]) => {
    setClips(newClips);
  };

  const handleAppendClips = (additionalClips: ClipItem[]) => {
    setClips((prev) => [...additionalClips, ...prev]);
  };

  return (
    <div className="min-h-screen bg-[#0f0f12] text-[#f4f4f6] antialiased selection:bg-[#fe2c55] selection:text-white">
      {/* BARRA SUPERIOR FIJA (<= 15% mobile viewport height) con buscador instantáneo */}
      <header className="sticky top-0 z-30 bg-[#0f0f12]/90 backdrop-blur-md border-b border-white/10">
        <div className="max-w-6xl mx-auto px-3.5 sm:px-6 py-2.5 flex items-center justify-between gap-2.5 sm:gap-4">
          {/* Brand title */}
          <a
            href="#top"
            className="text-base sm:text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 flex items-center gap-1"
          >
            <span>ClipCopy</span>
            <span className="text-[#25f4ee]">TikTok</span>
          </a>

          {/* Buscador / Filtro Rápido fijo en barra superior */}
          <div className="relative flex-1 max-w-md">
            <label htmlFor="quick-search-input" className="sr-only">
              Buscar clips por número o palabra clave
            </label>
            <input
              id="quick-search-input"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar clip #71 o palabra..."
              className="w-full min-h-[44px] pl-9 pr-8 py-2 bg-[#1a1a24] border border-white/15 rounded-xl text-sm text-white placeholder-zinc-400 focus:outline-none focus:border-[#25f4ee] transition-colors"
            />
            <svg
              className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              viewBox="0 0 24 24"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Limpiar búsqueda"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center text-zinc-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            )}
          </div>

          {/* Botón superior en escritorio */}
          <button
            type="button"
            onClick={() => setIsDrawerOpen((prev) => !prev)}
            aria-expanded={isDrawerOpen}
            className={`hidden sm:flex min-h-[44px] px-4 py-2 rounded-xl border text-sm font-semibold items-center gap-1.5 shrink-0 transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap ${
              isDrawerOpen
                ? 'bg-[#25f4ee] text-zinc-950 border-[#25f4ee] font-bold'
                : 'bg-[#1a1a24] hover:bg-zinc-800 text-white border-white/15'
            }`}
          >
            <span>📥 Cargar / Pegar Descripciones</span>
          </button>
        </div>
      </header>

      {/* CONTENIDO PRINCIPAL */}
      <main id="top" className="max-w-6xl mx-auto px-3.5 sm:px-6 pt-3.5 pb-16">
        {/* Botón superior táctil en móvil (ancho completo para pulgar sin truncar texto) */}
        <div className="sm:hidden mb-3.5">
          <button
            type="button"
            onClick={() => setIsDrawerOpen((prev) => !prev)}
            aria-expanded={isDrawerOpen}
            className={`w-full min-h-[48px] px-4 py-2.5 rounded-xl border text-sm font-bold flex items-center justify-center gap-2 transition-all active:scale-[0.98] cursor-pointer ${
              isDrawerOpen
                ? 'bg-[#25f4ee] text-zinc-950 border-[#25f4ee]'
                : 'bg-[#1a1a24] text-white border-white/15'
            }`}
          >
            <span>📥 Cargar / Pegar Descripciones</span>
          </button>
        </div>

        {/* ZONA DE PEGADO COLAPSABLE */}
        <PasteDrawer
          isOpen={isDrawerOpen}
          onClose={() => setIsDrawerOpen(false)}
          rawText={rawText}
          onRawTextChange={setRawText}
          onReplaceClips={handleReplaceClips}
          onAppendClips={handleAppendClips}
          currentClips={clips}
        />

        {/* BARRA DE CONTROL Y FILTROS DE ESTADO */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2 text-xs text-zinc-400 tabular-nums">
            <span className="font-semibold text-zinc-100">
              {filteredClips.length}{' '}
              {filteredClips.length === 1 ? 'clip visible' : 'clips visibles'}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {totalCopiedCount} de {clips.length} copiados
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-[#25f4ee]">Auto-guardado local</span>
          </div>

          {/* Controles segmentados interactivos */}
          <div className="flex items-center gap-1 p-1 bg-[#1a1a24] border border-white/10 rounded-xl">
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className={`min-h-[36px] px-3 py-1 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                filterMode === 'all'
                  ? 'bg-[#fe2c55] text-white'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Todos ({clips.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('pending')}
              className={`min-h-[36px] px-3 py-1 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                filterMode === 'pending'
                  ? 'bg-[#fe2c55] text-white'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Pendientes ({clips.length - totalCopiedCount})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('copied')}
              className={`min-h-[36px] px-3 py-1 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                filterMode === 'copied'
                  ? 'bg-[#fe2c55] text-white'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Copiados ({totalCopiedCount})
            </button>
          </div>
        </div>

        {/* GRID DE TARJETAS DE CLIPS */}
        {filteredClips.length === 0 ? (
          <div className="bg-[#1a1a24] border border-white/10 rounded-2xl p-8 text-center my-4">
            <p className="text-base font-bold text-white mb-1">
              No se encontraron clips para &ldquo;{searchQuery || filterMode}&rdquo;
            </p>
            <p className="text-xs text-zinc-400 mb-4">
              Prueba buscando otro número de clip, palabra clave o abre la zona de pegado para cargar nuevas descripciones.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-white cursor-pointer"
                >
                  Limpiar búsqueda
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsDrawerOpen(true)}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#fe2c55] hover:bg-[#e6254b] text-xs font-bold text-white cursor-pointer"
              >
                📥 Cargar / Pegar Descripciones
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredClips.map((clip) => (
              <ClipCard
                key={clip.id}
                clip={clip}
                onCopied={handleClipCopied}
                onDelete={handleDeleteClip}
                onUpdateClip={handleUpdateClip}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
