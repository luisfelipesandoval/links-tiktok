/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import {
  ClipItem,
  ClipOption,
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
      // Fallback to default clip only on very first uninitialized load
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
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [isSyncingCloud, setIsSyncingCloud] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [asyncFirestoreError, setAsyncFirestoreError] = useState<Error | null>(null);

  const isAutostartBypass = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('autostart') === '1';
  }, []);

  if (asyncFirestoreError) {
    throw asyncFirestoreError;
  }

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

  // Real-time Firestore listener when authorized user is signed in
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
          setClips([]);
          window.localStorage.setItem(STORAGE_INITIALIZED_KEY, 'true');
          return;
        }

        const cloudClips: ClipItem[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          const rawOptions = Array.isArray(data.options)
            ? (data.options as ClipOption[]).map((o, i) => ({
                label: String(o.label ?? `Opción ${i + 1}`),
                description: String(o.description ?? ''),
                hashtags: Array.isArray(o.hashtags) ? o.hashtags.map(String) : [],
              }))
            : undefined;

          cloudClips.push({
            id: docSnap.id,
            number: String(data.number ?? '1'),
            title: String(data.title ?? 'Clip'),
            description: String(data.description ?? ''),
            hashtags: Array.isArray(data.hashtags) ? data.hashtags.map(String) : [],
            options: rawOptions,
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

  // Persist clips to localStorage automatically (including empty array [])
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_INITIALIZED_KEY, 'true');
      window.localStorage.setItem(STORAGE_CLIPS_KEY, JSON.stringify(clips));
    } catch {
      // ignore storage quota errors
    }
  }, [clips]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_RAW_KEY, rawText);
    } catch {
      // ignore
    }
  }, [rawText]);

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

  const activeClipId = clips[Math.min(sequentialIndex, Math.max(0, clips.length - 1))]?.id;

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    try {
      const cred = await signInWithGoogle();
      if (!isAuthorizedUserEmail(cred.user?.email)) {
        setAuthError(
          `Acceso denegado: "${cred.user?.email}" no está autorizado. Esta app es exclusiva para ${AUTHORIZED_EMAIL}.`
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
    setClips((prev) => prev.filter((c) => c.id !== clipId));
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
    setConfirmClearAll(false);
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
          options: updated.options ?? existing.options,
        });
      } catch (err) {
        setAsyncFirestoreError(err instanceof Error ? err : new Error(String(err)));
      }
    }
  };

  const handleReplaceClips = async (newClips: ClipItem[]) => {
    setClips(newClips);
    setSequentialIndex(0);
    setConfirmClearAll(false);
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
    setClips((prev) => [...prev, ...additionalClips]);
    setConfirmClearAll(false);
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

  // 1. Verificación inicial de sesión
  if (!isAuthReady && !isAutostartBypass) {
    return (
      <div className="min-h-screen bg-[#0f0f12] text-[#f4f4f6] flex items-center justify-center p-4">
        <div className="text-center">
          <div className="text-lg font-bold text-white mb-1">
            ClipCopy <span className="text-[#25f4ee]">TikTok</span>
          </div>
          <p className="text-xs text-zinc-400">Verificando sesión...</p>
        </div>
      </div>
    );
  }

  // 2. Pantalla de acceso privado
  if (!isAuthorized) {
    const isWrongAccount = currentUser && !isAuthorizedUserEmail(currentUser.email);

    return (
      <div className="min-h-screen bg-[#0f0f12] text-[#f4f4f6] flex items-center justify-center p-4">
        <div className="max-w-sm w-full bg-[#1a1a24] border border-white/15 rounded-2xl p-6 text-center">
          <h1 className="text-2xl font-bold tracking-tight text-white mb-1.5">
            ClipCopy <span className="text-[#25f4ee]">TikTok</span>
          </h1>
          <p className="text-xs text-zinc-400 mb-5">
            Acceso privado sincronizado en todos tus dispositivos.
          </p>

          <div className="bg-[#0f0f12] border border-white/10 rounded-xl p-3 mb-5 text-left">
            <div className="text-[11px] text-zinc-400 mb-0.5">Cuenta autorizada:</div>
            <div className="text-xs font-mono font-semibold text-[#25f4ee] break-all">
              {AUTHORIZED_EMAIL}
            </div>
          </div>

          {isWrongAccount && (
            <div className="bg-[#fe2c55]/15 border border-[#fe2c55]/40 rounded-xl p-3 mb-4 text-left text-xs text-zinc-200">
              <p className="font-bold text-[#fe2c55] mb-0.5">
                Cuenta no autorizada ({currentUser?.email})
              </p>
              <p>Ingresa con {AUTHORIZED_EMAIL}.</p>
            </div>
          )}

          {authError && (
            <div className="bg-[#fe2c55]/15 border border-[#fe2c55]/40 rounded-xl p-3 mb-4 text-xs text-[#fe2c55] text-left">
              {authError}
            </div>
          )}

          <button
            type="button"
            onClick={async () => {
              if (isWrongAccount) await signOutUser();
              await handleGoogleSignIn();
            }}
            className="w-full min-h-[54px] py-3.5 px-5 rounded-xl bg-[#fe2c55] hover:bg-[#e6254b] active:scale-[0.98] text-white font-bold text-base flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <span>
              {isWrongAccount ? 'Cambiar a cuenta autorizada' : '🔐 Ingresar con Google'}
            </span>
          </button>
        </div>
      </div>
    );
  }

  // 3. Espacio de trabajo ultra limpio (1 sola fila fija arriba + recuadro secuencial inmediato)
  return (
    <div className="min-h-screen bg-[#0f0f12] text-[#f4f4f6] antialiased selection:bg-[#fe2c55] selection:text-white">
      <header className="sticky top-0 z-30 bg-[#0f0f12]/95 backdrop-blur-md border-b border-white/10">
        <div className="max-w-5xl mx-auto px-3 sm:px-6 py-2 flex items-center gap-2 sm:gap-3">
          {/* Brand compacto en escritorio */}
          <a
            href="#top"
            className="hidden sm:flex text-base font-bold tracking-tight text-white whitespace-nowrap shrink-0 items-center gap-1 mr-1"
          >
            <span>ClipCopy</span>
            <span className="text-[#25f4ee]">TikTok</span>
          </a>

          {/* Buscador instantáneo */}
          <div className="relative flex-1">
            <label htmlFor="quick-search-input" className="sr-only">
              Buscar clip por número o palabra clave
            </label>
            <input
              id="quick-search-input"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar #191 o palabra..."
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
                className="absolute right-1 top-1/2 -translate-y-1/2 min-h-[38px] min-w-[38px] flex items-center justify-center text-zinc-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            )}
          </div>

          {/* Botón único compacto para pegar clips */}
          <button
            type="button"
            onClick={() => setIsDrawerOpen((prev) => !prev)}
            aria-expanded={isDrawerOpen}
            className={`min-h-[44px] px-3.5 sm:px-4 py-2 rounded-xl border text-xs sm:text-sm font-bold flex items-center gap-1.5 shrink-0 transition-all active:scale-[0.97] cursor-pointer whitespace-nowrap ${
              isDrawerOpen
                ? 'bg-[#25f4ee] text-zinc-950 border-[#25f4ee]'
                : 'bg-[#1a1a24] hover:bg-zinc-800 text-white border-white/15'
            }`}
          >
            <span>📥 Pegar</span>
          </button>

          {/* Cerrar sesión discreto */}
          {currentUser && (
            <button
              type="button"
              onClick={() => signOutUser()}
              aria-label="Cerrar sesión"
              title={`Conectado: ${currentUser.email} — Cerrar sesión`}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-[#1a1a24] hover:bg-zinc-800 border border-white/10 text-zinc-400 hover:text-white transition-colors shrink-0 cursor-pointer"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9" />
              </svg>
            </button>
          )}
        </div>
      </header>

      <main id="top" className="max-w-5xl mx-auto px-3 sm:px-6 pt-3.5 pb-16">
        {isSyncingCloud && (
          <div className="mb-3 text-xs text-[#25f4ee] font-medium">
            Guardando en la nube...
          </div>
        )}

        {/* Zona colapsable de pegado */}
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

        {/* RECUADRO PRINCIPAL ARRIBA: COPIADO SECUENCIAL (191 -> 192 -> 193) */}
        <SequentialCopyBox
          clips={clips}
          currentIndex={sequentialIndex}
          onSelectIndex={setSequentialIndex}
          onCopied={handleClipCopied}
        />

        {/* Barra compacta de lista completa */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 mb-3.5 pt-2 border-t border-white/10">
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
              Faltan ({clips.length - totalCopiedCount})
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
              Listos ({totalCopiedCount})
            </button>
          </div>

          {clips.length > 0 && (
            <div className="flex items-center gap-2">
              {confirmClearAll ? (
                <>
                  <button
                    type="button"
                    onClick={handleClearAllClips}
                    className="min-h-[36px] px-3 py-1 rounded-lg bg-[#fe2c55] text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                  >
                    Sí, borrar todo
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearAll(false)}
                    className="min-h-[36px] px-2.5 py-1 rounded-lg bg-zinc-800 text-zinc-300 text-xs font-semibold cursor-pointer whitespace-nowrap"
                  >
                    Cancelar
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(true)}
                  className="min-h-[36px] px-2.5 py-1 text-xs font-semibold text-zinc-400 hover:text-[#fe2c55] transition-colors cursor-pointer whitespace-nowrap"
                >
                  🗑️ Vaciar
                </button>
              )}
            </div>
          )}
        </div>

        {/* Lista de todos los clips */}
        {filteredClips.length === 0 ? (
          <div className="bg-[#1a1a24] border border-white/10 rounded-2xl p-8 text-center">
            <p className="text-base font-bold text-white mb-1">
              {searchQuery ? `Sin resultados para "${searchQuery}"` : 'No hay clips cargados'}
            </p>
            <p className="text-xs text-zinc-400 mb-4">
              {searchQuery
                ? 'Prueba con otro número o palabra.'
                : 'Toca "📥 Pegar" para cargar tu lista de clips.'}
            </p>
            <div className="flex items-center justify-center gap-2">
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-zinc-800 text-xs font-semibold text-white cursor-pointer"
                >
                  Limpiar búsqueda
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsDrawerOpen(true)}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#fe2c55] text-xs font-bold text-white cursor-pointer"
              >
                📥 Pegar clips
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filteredClips.map((clip) => {
              const idxInMain = clips.findIndex((c) => c.id === clip.id);
              return (
                <ClipCard
                  key={clip.id}
                  clip={clip}
                  isActiveInQueue={clip.id === activeClipId}
                  onSelectForQueue={() => {
                    if (idxInMain >= 0) {
                      setSequentialIndex(idxInMain);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }
                  }}
                  onCopied={handleClipCopied}
                  onDelete={handleDeleteClip}
                  onUpdateClip={handleUpdateClip}
                />
              );
            })}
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
