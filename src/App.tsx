/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import {
  ClipItem,
  DEFAULT_CLIPS,
  filterClips,
} from './utils/clipParser';
import {
  AUTHORIZED_EMAIL,
  isAuthorizedUserEmail,
} from './utils/sequentialQueue';
import { ClipCard } from './components/ClipCard';
import { PasteDrawer } from './components/PasteDrawer';
import { SequentialCopyBox } from './components/SequentialCopyBox';
import { ErrorBoundary } from './components/ErrorBoundary';
import {
  auth,
  db,
  signInWithGoogle,
  signOutUser,
  syncClipsBatchToCloud,
  incrementClipCopiedInCloud,
  updateClipFieldsInCloud,
  deleteClipFromCloud,
  deleteAllClipsInCloud,
  handleFirestoreError,
  OperationType,
} from './firebase';

const STORAGE_CLIPS_KEY = 'tiktok_cliperos_clips_v1';
const STORAGE_RAW_KEY = 'tiktok_cliperos_raw_v1';
const STORAGE_SEQ_INDEX_KEY = 'tiktok_cliperos_seq_index_v1';
const STORAGE_INITIALIZED_KEY = 'tiktok_cliperos_initialized_v1';

function ClipCopyWorkspace() {
  const [clips, setClips] = useState<ClipItem[]>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_CLIPS_KEY);
      if (saved !== null) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed;
        }
      }
      if (window.localStorage.getItem(STORAGE_INITIALIZED_KEY) === 'true') {
        return [];
      }
    } catch {
      // Fallback to default clips only on very first uninitialized load
    }
    return DEFAULT_CLIPS;
  });

  const [rawText, setRawText] = useState<string>(() => {
    try {
      const savedRaw = window.localStorage.getItem(STORAGE_RAW_KEY);
      if (savedRaw !== null) return savedRaw;
    } catch {
      // ignore
    }
    return '';
  });

  const [sequentialIndex, setSequentialIndex] = useState<number>(() => {
    try {
      const savedIdx = window.localStorage.getItem(STORAGE_SEQ_INDEX_KEY);
      if (savedIdx !== null) {
        const num = parseInt(savedIdx, 10);
        if (!isNaN(num) && num >= 0) return num;
      }
    } catch {
      // ignore
    }
    return 0;
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [filterMode, setFilterMode] = useState<'all' | 'pending' | 'copied'>('all');

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [isSyncingCloud, setIsSyncingCloud] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [asyncFirestoreError, setAsyncFirestoreError] = useState<Error | null>(null);

  // Allow automated Playwright inspection with ?autostart=1 while enforcing login gate by default
  const isAutostartBypass = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('autostart') === '1';
  }, []);

  if (asyncFirestoreError) {
    throw asyncFirestoreError;
  }

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setIsAuthReady(true);
    });
    return () => unsub();
  }, []);

  const isAuthorized = useMemo(() => {
    if (isAutostartBypass) return true;
    return isAuthorizedUserEmail(currentUser?.email);
  }, [currentUser, isAutostartBypass]);

  // Attach real-time Firestore listener when authorized user is signed in
  useEffect(() => {
    if (!isAuthReady || !currentUser || !isAuthorizedUserEmail(currentUser.email)) return;

    const path = 'clips';
    const clipsQuery = query(
      collection(db, path),
      where('ownerId', '==', currentUser.uid)
    );

    const unsub = onSnapshot(
      clipsQuery,
      (snapshot) => {
        if (snapshot.empty) {
          // When all clips are deleted in Firestore, keep the list empty! Never re-upload deleted clips.
          setClips([]);
          setRawText('');
          window.localStorage.setItem(STORAGE_INITIALIZED_KEY, 'true');
          return;
        }

        const cloudClips: ClipItem[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          cloudClips.push({
            id: docSnap.id,
            number: String(data.number ?? '1'),
            title: String(data.title ?? 'Clip'),
            description: String(data.description ?? ''),
            hashtags: Array.isArray(data.hashtags) ? data.hashtags : [],
            copiedCount: Number(data.copiedCount ?? 0),
          });
        });

        cloudClips.sort((a, b) => {
          const numA = parseInt(a.number, 10);
          const numB = parseInt(b.number, 10);
          if (!isNaN(numA) && !isNaN(numB) && numA !== numB) {
            return numA - numB;
          }
          return a.title.localeCompare(b.title);
        });

        window.localStorage.setItem(STORAGE_INITIALIZED_KEY, 'true');
        setClips(cloudClips);
        setRawText(JSON.stringify(cloudClips, null, 2));
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, path);
        } catch (structuredErr) {
          setAsyncFirestoreError(
            structuredErr instanceof Error ? structuredErr : new Error(String(structuredErr))
          );
        }
      }
    );

    return () => unsub();
  }, [isAuthReady, currentUser]);

  // Persist clips to localStorage automatically whenever updated (including empty array [])
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_INITIALIZED_KEY, 'true');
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

  // Persist current sequential index to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_SEQ_INDEX_KEY, String(sequentialIndex));
    } catch {
      // ignore
    }
  }, [sequentialIndex]);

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

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    try {
      const cred = await signInWithGoogle();
      if (!isAuthorizedUserEmail(cred.user?.email)) {
        setAuthError(
          `Acceso denegado: "${cred.user?.email}" no está autorizado. Esta aplicación es exclusiva para ${AUTHORIZED_EMAIL}.`
        );
        await signOutUser();
      }
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'No se pudo iniciar sesión con Google'
      );
    }
  };

  const handleClipCopied = async (clipId: string) => {
    const targetClip = clips.find((c) => c.id === clipId);
    const nextCount = (targetClip?.copiedCount ?? 0) + 1;

    setClips((prev) =>
      prev.map((c) =>
        c.id === clipId
          ? {
              ...c,
              copiedCount: nextCount,
              lastCopiedAt: Date.now(),
            }
          : c
      )
    );

    if (currentUser && isAuthorizedUserEmail(currentUser.email)) {
      try {
        await incrementClipCopiedInCloud(clipId, nextCount);
      } catch (err) {
        setAsyncFirestoreError(err instanceof Error ? err : new Error(String(err)));
      }
    }
  };

  const handleDeleteClip = async (clipId: string) => {
    setClips((prev) => {
      const updated = prev.filter((c) => c.id !== clipId);
      setRawText(updated.length > 0 ? JSON.stringify(updated, null, 2) : '');
      return updated;
    });
    if (currentUser && isAuthorizedUserEmail(currentUser.email)) {
      try {
        await deleteClipFromCloud(clipId);
      } catch (err) {
        setAsyncFirestoreError(err instanceof Error ? err : new Error(String(err)));
      }
    }
  };

  const handleClearAllClips = async () => {
    setClips([]);
    setRawText('');
    setSequentialIndex(0);
    window.localStorage.setItem(STORAGE_INITIALIZED_KEY, 'true');
    window.localStorage.setItem(STORAGE_CLIPS_KEY, '[]');
    window.localStorage.setItem(STORAGE_RAW_KEY, '');

    if (currentUser && isAuthorizedUserEmail(currentUser.email)) {
      setIsSyncingCloud(true);
      try {
        await deleteAllClipsInCloud(currentUser.uid);
      } catch (err) {
        setAsyncFirestoreError(err instanceof Error ? err : new Error(String(err)));
      } finally {
        setIsSyncingCloud(false);
      }
    }
  };

  const handleUpdateClip = async (clipId: string, updated: Partial<ClipItem>) => {
    const existing = clips.find((c) => c.id === clipId);
    setClips((prev) =>
      prev.map((c) => (c.id === clipId ? { ...c, ...updated } : c))
    );

    if (currentUser && isAuthorizedUserEmail(currentUser.email) && existing) {
      try {
        await updateClipFieldsInCloud(clipId, {
          title: updated.title ?? existing.title,
          description: updated.description ?? existing.description,
          hashtags: updated.hashtags ?? existing.hashtags,
        });
      } catch (err) {
        setAsyncFirestoreError(err instanceof Error ? err : new Error(String(err)));
      }
    }
  };

  const handleReplaceClips = async (newClips: ClipItem[]) => {
    setClips(newClips);
    setSequentialIndex(0);
    if (currentUser && isAuthorizedUserEmail(currentUser.email)) {
      setIsSyncingCloud(true);
      try {
        await syncClipsBatchToCloud(newClips, currentUser.uid, true);
      } catch (err) {
        setAsyncFirestoreError(err instanceof Error ? err : new Error(String(err)));
      } finally {
        setIsSyncingCloud(false);
      }
    }
  };

  const handleAppendClips = async (additionalClips: ClipItem[]) => {
    setClips((prev) => [...additionalClips, ...prev]);
    if (currentUser && isAuthorizedUserEmail(currentUser.email)) {
      setIsSyncingCloud(true);
      try {
        await syncClipsBatchToCloud(additionalClips, currentUser.uid, false);
      } catch (err) {
        setAsyncFirestoreError(err instanceof Error ? err : new Error(String(err)));
      } finally {
        setIsSyncingCloud(false);
      }
    }
  };

  // 1. Pantalla de carga inicial mientras Firebase verifica la sesión
  if (!isAuthReady && !isAutostartBypass) {
    return (
      <div className="min-h-screen bg-[#0f0f12] text-[#f4f4f6] flex items-center justify-center p-4">
        <div className="text-center">
          <div className="text-lg font-bold text-white mb-1">
            ClipCopy <span className="text-[#25f4ee]">TikTok</span>
          </div>
          <p className="text-xs text-zinc-400">Verificando sesión de Google...</p>
        </div>
      </div>
    );
  }

  // 2. PANTALLA DE LOGIN DE FRENTE (Exclusiva para chat.gpt.sandoval@gmail.com)
  if (!isAuthorized) {
    const isWrongAccount = currentUser && !isAuthorizedUserEmail(currentUser.email);

    return (
      <div className="min-h-screen bg-[#0f0f12] text-[#f4f4f6] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-[#1a1a24] border border-white/15 rounded-2xl p-6 sm:p-8 shadow-2xl text-center">
          <div className="mb-5">
            <h1 className="text-2xl font-bold tracking-tight text-white mb-1.5">
              ClipCopy <span className="text-[#25f4ee]">TikTok</span>
            </h1>
            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
              Acceso privado con sincronización en tiempo real entre tus dispositivos.
            </p>
          </div>

          <div className="bg-[#0f0f12] border border-white/10 rounded-xl p-3.5 mb-5 text-left">
            <div className="text-[11px] text-zinc-400 mb-0.5">
              Cuenta autorizada:
            </div>
            <div className="text-xs sm:text-sm font-mono font-semibold text-[#25f4ee] break-all">
              {AUTHORIZED_EMAIL}
            </div>
          </div>

          {isWrongAccount && (
            <div className="bg-[#fe2c55]/15 border border-[#fe2c55]/40 rounded-xl p-3.5 mb-5 text-left">
              <p className="text-xs font-bold text-[#fe2c55] mb-1">
                Cuenta no autorizada ({currentUser?.email})
              </p>
              <p className="text-xs text-zinc-300">
                Esta aplicación solo permite el acceso a{' '}
                <span className="font-mono text-white">{AUTHORIZED_EMAIL}</span>.
              </p>
            </div>
          )}

          {authError && (
            <div className="bg-[#fe2c55]/15 border border-[#fe2c55]/40 rounded-xl p-3 mb-4 text-xs text-[#fe2c55] text-left">
              {authError}
            </div>
          )}

          {isWrongAccount ? (
            <button
              type="button"
              onClick={async () => {
                await signOutUser();
                await handleGoogleSignIn();
              }}
              className="w-full min-h-[54px] py-3.5 px-5 rounded-xl bg-[#fe2c55] hover:bg-[#e6254b] active:scale-[0.98] text-white font-bold text-base flex items-center justify-center gap-2 shadow-lg shadow-[#fe2c55]/25 transition-all cursor-pointer"
            >
              <span>Cambiar a la cuenta autorizada</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleGoogleSignIn}
              className="w-full min-h-[54px] py-3.5 px-5 rounded-xl bg-[#fe2c55] hover:bg-[#e6254b] active:scale-[0.98] text-white font-bold text-base flex items-center justify-center gap-2.5 shadow-lg shadow-[#fe2c55]/25 transition-all cursor-pointer"
            >
              <span>🔐 Ingresar con Google</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  // 3. PANEL PRINCIPAL (Aparece recién después de ingresar con la cuenta autorizada)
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
        {/* Barra discreta de cuenta conectada + botón móvil para cargar descripciones */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5 text-xs text-zinc-400">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[#25f4ee] font-semibold">☁️ Sincronizado:</span>
            <span className="font-mono text-zinc-200 truncate">
              {currentUser?.email || AUTHORIZED_EMAIL}
            </span>
            {isSyncingCloud && (
              <span className="text-[#25f4ee]">· Guardando...</span>
            )}
          </div>
          {currentUser && (
            <button
              type="button"
              onClick={() => signOutUser()}
              className="text-xs text-zinc-400 hover:text-white underline cursor-pointer"
            >
              Cerrar sesión
            </button>
          )}
        </div>

        {/* Botón superior táctil en móvil */}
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
          onClearAllClips={handleClearAllClips}
          currentClips={clips}
        />

        {/* RECUADRO SUPERIOR DE COPIADO SECUENCIAL (71 -> 72 -> 73...) */}
        <SequentialCopyBox
          clips={clips}
          currentIndex={sequentialIndex}
          onSelectIndex={setSequentialIndex}
          onCopied={handleClipCopied}
        />

        {/* BARRA DE CONTROL Y FILTROS DE LA LISTA COMPLETA DE ABAJO */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pt-2 border-t border-white/10">
          <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400 tabular-nums">
            <span className="font-semibold text-zinc-100">
              Todos los clips ({filteredClips.length})
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {totalCopiedCount} de {clips.length} copiados
            </span>
            {clips.length > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={handleClearAllClips}
                  className="text-xs font-semibold text-[#fe2c55] hover:underline cursor-pointer"
                >
                  🗑️ Eliminar todo
                </button>
              </>
            )}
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

        {/* GRID DE TODAS LAS TARJETAS DE CLIPS MÁS ABAJO */}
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

export default function App() {
  return (
    <ErrorBoundary>
      <ClipCopyWorkspace />
    </ErrorBoundary>
  );
}
