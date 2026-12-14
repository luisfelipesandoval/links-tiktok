import firebaseConfig from '../../firebase-applet-config.json';
import { ClipItem } from './clipParser';
import { AUTHORIZED_EMAIL } from './sequentialQueue';

export function generateStandaloneHtml(clips: ClipItem[]): string {
  const serializedClips = JSON.stringify(clips, null, 2);
  const serializedFirebaseConfig = JSON.stringify(firebaseConfig, null, 2);

  return `<!doctype html>
<html lang="es" class="dark">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=5.0" />
  <title>ClipCopy TikTok — Gestor Rápido de Descripciones</title>
  <meta name="description" content="SPA Mobile-First optimizada para cliperos de TikTok: carga, filtra y sincroniza descripciones con hashtags entre todos tus dispositivos." />
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;600&family=Plus+Jakarta+Sans:wght@400;600;700&display=swap" rel="stylesheet">
  <script src="https://cdn.tailwindcss.com"></script>
  <script>
    tailwind.config = {
      darkMode: 'class',
      theme: {
        extend: {
          colors: {
            bgMain: '#0f0f12',
            bgCard: '#1a1a24',
            ttRed: '#fe2c55',
            ttCyan: '#25f4ee',
          },
          fontFamily: {
            sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
            mono: ['"JetBrains Mono"', 'monospace'],
          }
        }
      }
    }
  </script>
  <style>
    body {
      background-color: #0f0f12;
      color: #f4f4f6;
      font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
      -webkit-tap-highlight-color: transparent;
    }
    .tabular-nums { font-variant-numeric: tabular-nums; }
  </style>
</head>
<body class="min-h-screen bg-[#0f0f12] text-[#f4f4f6] antialiased selection:bg-[#fe2c55] selection:text-white">
  <!-- PANTALLA DE LOGIN DE FRENTE (Exclusiva para ${AUTHORIZED_EMAIL}) -->
  <div id="loginGateScreen" class="min-h-screen flex items-center justify-center p-4">
    <div class="max-w-md w-full bg-[#1a1a24] border border-white/15 rounded-2xl p-6 sm:p-8 shadow-2xl text-center">
      <h1 class="text-2xl font-bold tracking-tight text-white mb-1.5">
        ClipCopy <span class="text-[#25f4ee]">TikTok</span>
      </h1>
      <p class="text-xs sm:text-sm text-zinc-400 mb-5">
        Acceso privado con sincronización en tiempo real entre tus dispositivos.
      </p>
      <div class="bg-[#0f0f12] border border-white/10 rounded-xl p-3.5 mb-5 text-left">
        <div class="text-[11px] text-zinc-400 mb-0.5">Cuenta autorizada:</div>
        <div class="text-xs sm:text-sm font-mono font-semibold text-[#25f4ee] break-all">${AUTHORIZED_EMAIL}</div>
      </div>
      <div id="loginErrorBox" class="hidden bg-[#fe2c55]/15 border border-[#fe2c55]/40 rounded-xl p-3 mb-4 text-xs text-[#fe2c55] text-left"></div>
      <button
        id="googleLoginBtn"
        type="button"
        class="w-full min-h-[54px] py-3.5 px-5 rounded-xl bg-[#fe2c55] hover:bg-[#e6254b] active:scale-[0.98] text-white font-bold text-base flex items-center justify-center gap-2 shadow-lg shadow-[#fe2c55]/25 transition-all cursor-pointer"
      >
        <span>🔐 Ingresar con Google</span>
      </button>
    </div>
  </div>

  <!-- APLICACIÓN PRINCIPAL (Oculta hasta iniciar sesión con la cuenta autorizada) -->
  <div id="appWorkspace" class="hidden">
    <header class="sticky top-0 z-30 bg-[#0f0f12]/90 backdrop-blur-md border-b border-white/10">
      <div class="max-w-6xl mx-auto px-4 py-2.5 flex items-center justify-between gap-3">
        <div class="flex items-center gap-1.5 shrink-0">
          <span class="text-base font-bold tracking-tight text-white whitespace-nowrap">
            ClipCopy <span class="text-[#25f4ee]">TikTok</span>
          </span>
        </div>
        <div class="relative flex-1 max-w-md">
          <input
            id="searchInput"
            type="search"
            placeholder="Buscar clip #71 o palabra..."
            aria-label="Buscar clips por número o palabra clave"
            class="w-full min-h-[44px] pl-9 pr-9 py-2 bg-[#1a1a24] border border-white/15 rounded-xl text-sm text-white placeholder-zinc-400 focus:outline-none focus:border-[#25f4ee] transition-colors"
          />
          <svg class="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <circle cx="11" cy="11" r="8"></circle>
            <path d="m21 21-4.3-4.3"></path>
          </svg>
          <button
            id="clearSearchBtn"
            type="button"
            aria-label="Limpiar búsqueda"
            class="hidden absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 items-center justify-center text-zinc-400 hover:text-white"
          >
            ✕
          </button>
        </div>
        <button
          id="toggleDrawerBtnDesktop"
          type="button"
          class="hidden sm:flex min-h-[44px] px-3.5 py-2 rounded-xl bg-[#1a1a24] hover:bg-zinc-800 border border-white/15 text-sm font-semibold text-white items-center gap-1.5 shrink-0 active:scale-[0.98] transition-all cursor-pointer"
        >
          <span>📥 Cargar / Pegar Descripciones</span>
        </button>
      </div>
    </header>

    <main class="max-w-6xl mx-auto px-4 pt-3.5 pb-16">
      <div class="flex flex-wrap items-center justify-between gap-2 mb-3.5 text-xs text-zinc-400">
        <div class="flex items-center gap-2">
          <span class="text-[#25f4ee] font-semibold">☁️ Sincronizado:</span>
          <span id="activeEmailLabel" class="font-mono text-zinc-200">${AUTHORIZED_EMAIL}</span>
        </div>
        <button id="logoutBtn" type="button" class="text-xs text-zinc-400 hover:text-white underline cursor-pointer">
          Cerrar sesión
        </button>
      </div>

      <div class="sm:hidden mb-3.5">
        <button
          id="toggleDrawerBtnMobile"
          type="button"
          class="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-[#1a1a24] border border-white/15 text-sm font-bold text-white flex items-center justify-center gap-2 active:scale-[0.98] transition-all cursor-pointer"
        >
          <span>📥 Cargar / Pegar Descripciones</span>
        </button>
      </div>

      <!-- Panel colapsable de entrada de datos -->
      <section
        id="pastePanel"
        class="hidden mb-6 bg-[#1a1a24] border border-white/15 rounded-2xl p-4 sm:p-5 shadow-2xl"
      >
        <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h2 class="text-base font-bold text-white">📥 Zona de Pegado (JSON o Texto)</h2>
            <p class="text-xs text-zinc-400">Se sincroniza automáticamente en la nube con tu cuenta.</p>
          </div>
          <div class="flex items-center gap-2">
            <button
              id="loadDemoBtn"
              type="button"
              class="min-h-[40px] px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-[#25f4ee] transition-colors cursor-pointer"
            >
              Cargar Ejemplo
            </button>
            <button
              id="clearAllBtn"
              type="button"
              class="min-h-[40px] px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-red-950/60 text-xs font-semibold text-zinc-300 hover:text-[#fe2c55] transition-colors cursor-pointer"
            >
              Vaciar
            </button>
          </div>
        </div>

        <textarea
          id="rawTextarea"
          rows="6"
          placeholder='Pega aquí tu JSON o lista de clips. Ejemplo:\nClip 71 - Lávate tu calzón\nDescripción divertida del clip #clips #humor #streamer #fyp #viral'
          class="w-full p-3.5 rounded-xl bg-[#0f0f12] border border-white/10 text-sm text-zinc-100 placeholder-zinc-500 font-mono focus:outline-none focus:border-[#fe2c55] mb-3"
        ></textarea>

        <div class="flex flex-wrap items-center justify-between gap-3">
          <span id="saveStatus" class="text-xs text-zinc-400">Sincronización en vivo activa</span>
          <div class="flex items-center gap-2.5">
            <button
              id="appendClipsBtn"
              type="button"
              class="min-h-[44px] px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs sm:text-sm font-semibold text-white transition-all active:scale-[0.98] cursor-pointer"
            >
              + Añadir a la lista
            </button>
            <button
              id="replaceClipsBtn"
              type="button"
              class="min-h-[44px] px-5 py-2 rounded-xl bg-[#fe2c55] hover:bg-[#e0244a] text-xs sm:text-sm font-bold text-white transition-all active:scale-[0.98] cursor-pointer"
            >
              Guardar y Sincronizar Lista
            </button>
          </div>
        </div>
      </section>

      <!-- RECUADRO SUPERIOR DE COPIADO SECUENCIAL (71 -> 72 -> 73...) -->
      <section
        id="sequentialBox"
        class="mb-6 bg-[#1a1a24] border-2 border-[#25f4ee]/60 rounded-2xl p-4 sm:p-5 shadow-2xl"
      >
        <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div class="flex items-center gap-2 text-xs sm:text-sm">
            <span class="font-bold text-[#25f4ee] uppercase tracking-wider">⚡ Copiado Secuencial</span>
            <span class="text-zinc-500">·</span>
            <span id="seqProgressLabel" class="font-mono text-zinc-300 tabular-nums">1 de 1</span>
            <span class="text-zinc-500">·</span>
            <span id="seqNextLabel" class="text-xs text-zinc-400"></span>
          </div>
          <div class="flex items-center gap-1.5">
            <button
              id="seqPrevBtn"
              type="button"
              class="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#0f0f12] hover:bg-zinc-800 border border-white/10 text-xs font-semibold text-zinc-300 hover:text-white cursor-pointer"
            >
              ◀ Anterior
            </button>
            <button
              id="seqNextBtn"
              type="button"
              class="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#0f0f12] hover:bg-zinc-800 border border-white/10 text-xs font-semibold text-zinc-300 hover:text-white cursor-pointer"
            >
              Siguiente ▶
            </button>
          </div>
        </div>

        <div class="mb-3">
          <div class="flex items-center gap-2 text-xs text-zinc-400 mb-0.5 tabular-nums">
            <span id="seqCurrentBadge" class="font-mono font-bold text-[#25f4ee]">TURNO ACTUAL</span>
            <span id="seqFeedbackBadge" class="hidden text-emerald-400 font-semibold"></span>
          </div>
          <h2 id="seqTitle" class="text-lg sm:text-xl font-bold text-white leading-snug"></h2>
        </div>

        <div class="bg-[#0f0f12] border border-white/15 rounded-xl p-4 mb-4">
          <p id="seqDesc" class="text-sm sm:text-base text-zinc-100 whitespace-pre-line leading-relaxed select-all"></p>
          <p id="seqTags" class="mt-3 pt-2.5 border-t border-white/10 text-xs sm:text-sm font-mono text-[#25f4ee] leading-relaxed select-all break-words"></p>
        </div>

        <button
          id="seqCopyBtn"
          type="button"
          class="w-full min-h-[58px] py-4 px-5 rounded-xl bg-[#fe2c55] hover:bg-[#e6254b] active:scale-[0.97] text-white font-bold text-base sm:text-lg flex items-center justify-center gap-2 shadow-lg shadow-[#fe2c55]/25 transition-all cursor-pointer select-none"
        >
          <span id="seqCopyBtnLabel">📋 Copiar y Pasar al Siguiente</span>
        </button>
      </section>

      <!-- Barra de resumen de toda la lista de abajo -->
      <div class="flex flex-wrap items-center justify-between gap-2 mb-4 pt-2 border-t border-white/10 text-xs text-zinc-400">
        <div class="flex items-center gap-2 tabular-nums">
          <span id="clipsCounter" class="font-semibold text-zinc-200">Todos los clips</span>
          <span>·</span>
          <button id="deleteAllToolbarBtn" type="button" class="text-xs font-semibold text-[#fe2c55] hover:underline cursor-pointer">
            🗑️ Eliminar todo
          </button>
        </div>
        <span id="totalCopiedCounter" class="tabular-nums text-zinc-400">0 copiados hoy</span>
      </div>

      <!-- Grid de tarjetas de todos los clips más abajo -->
      <div id="clipsGrid" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"></div>
    </main>
  </div>

  <script type="module">
    import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.1.0/firebase-app.js';
    import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/11.1.0/firebase-auth.js';
    import { getFirestore, collection, doc, query, where, onSnapshot, writeBatch, getDocs, serverTimestamp, updateDoc, deleteDoc } from 'https://www.gstatic.com/firebasejs/11.1.0/firebase-firestore.js';

    const AUTHORIZED_EMAIL = '${AUTHORIZED_EMAIL}';
    const FIREBASE_CONFIG = ${serializedFirebaseConfig};
    const app = initializeApp(FIREBASE_CONFIG);
    const db = getFirestore(app, FIREBASE_CONFIG.firestoreDatabaseId);
    const auth = getAuth(app);
    const provider = new GoogleAuthProvider();

    const STORAGE_KEY = 'tiktok_cliperos_clips_v1';
    const STORAGE_RAW_KEY = 'tiktok_cliperos_raw_v1';
    const STORAGE_SEQ_KEY = 'tiktok_cliperos_seq_index_v1';
    const STORAGE_INIT_KEY = 'tiktok_cliperos_initialized_v1';
    const DEFAULT_CLIPS = ${serializedClips};
    const DEFAULT_HASHTAGS = ['#clips', '#tiktok', '#viral', '#fyp', '#parati'];

    let clips = [];
    let seqIndex = Number(localStorage.getItem(STORAGE_SEQ_KEY) || 0) || 0;
    let searchQuery = '';
    let totalCopiedSession = 0;
    let currentUser = null;
    let unsubscribeSnapshot = null;
    let seqTimer = null;

    function normalizeHashtags(tags, textToExtract) {
      let extracted = [];
      if (Array.isArray(tags)) {
        extracted = tags.map(t => String(t).trim()).filter(Boolean).map(t => t.startsWith('#') ? t : '#' + t);
      } else if (typeof tags === 'string' && tags.trim()) {
        extracted = tags.split(/[\\s,]+/).map(t => t.trim()).filter(Boolean).map(t => t.startsWith('#') ? t : '#' + t);
      }
      if (extracted.length === 0 && textToExtract) {
        const matches = textToExtract.match(/#[\\p{L}\\p{N}_]+/gu);
        if (matches) extracted = matches;
      }
      const unique = [];
      for (const tag of extracted) {
        if (!unique.includes(tag)) unique.push(tag);
      }
      for (const fb of DEFAULT_HASHTAGS) {
        if (unique.length >= 5) break;
        if (!unique.includes(fb)) unique.push(fb);
      }
      return unique;
    }

    function extractClipNumber(title, fallbackIdx) {
      const m = title.match(/(?:clip\\s*#?\\s*|#)(\\d+)/i) || title.match(/^(\\d+)\\b/);
      return m ? m[1] : String(fallbackIdx);
    }

    function parseClipsInput(rawInput) {
      const trimmed = (rawInput || '').trim();
      if (!trimmed) return [];
      if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
        try {
          const parsed = JSON.parse(trimmed);
          const list = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.clips) ? parsed.clips : [parsed]);
          const results = [];
          list.forEach((item, idx) => {
            if (!item || typeof item !== 'object') return;
            const rawTitle = String(item.title || item.titulo || item.name || ('Clip ' + (item.number || item.numero || (idx + 1)))).trim();
            let rawDesc = String(item.description || item.descripcion || item.text || item.caption || '').trim();
            const rawTags = item.hashtags || item.tags || item.etiquetas;
            const hashtags = normalizeHashtags(rawTags, rawDesc);
            if (!rawTags && rawDesc) {
              const stripped = rawDesc.replace(/(?:\\s*#[\\p{L}\\p{N}_]+)+\\s*$/u, '').trim();
              if (stripped) rawDesc = stripped;
            }
            const num = String(item.number || item.numero || extractClipNumber(rawTitle, idx + 1));
            const normalizedTitle = /clip\\s*\\d+/i.test(rawTitle) ? rawTitle : ('Clip ' + num + ' - ' + rawTitle);
            results.push({
              id: String(item.id || ('clip-' + num + '-' + idx)),
              number: num,
              title: normalizedTitle,
              description: rawDesc || normalizedTitle,
              hashtags: hashtags,
              copiedCount: Number(item.copiedCount || 0)
            });
          });
          if (results.length > 0) return results;
        } catch (e) {}
      }

      const lines = trimmed.split(/\\r?\\n/);
      const blocks = [];
      let current = [];
      for (const line of lines) {
        const cl = line.trim();
        if (/^---+$/.test(cl)) {
          if (current.length) { blocks.push(current); current = []; }
          continue;
        }
        const isHeader = /^(?:clip\\s*#?\\s*\\d+|#\\d+\\s*[-:.]|\\d+\\s*[-.)]\\s+)/i.test(cl);
        if (isHeader && current.length > 0) {
          blocks.push(current);
          current = [cl];
        } else if (cl === '') {
          if (current.length > 1) { blocks.push(current); current = []; }
        } else {
          current.push(cl);
        }
      }
      if (current.length > 0) blocks.push(current);

      return blocks.map((b, idx) => {
        const first = b[0] || ('Clip ' + (idx + 1));
        let title = first;
        let body = b.slice(1).join('\\n').trim();
        if (!body && first.includes(':')) {
          const parts = first.split(':');
          title = parts[0].trim();
          body = parts.slice(1).join(':').trim();
        } else if (!body) {
          body = first;
        }
        const num = extractClipNumber(title, idx + 1);
        if (!/clip\\s*\\d+/i.test(title)) {
          title = 'Clip ' + num + ' - ' + title.replace(/^\\d+\\s*[-.)]\\s*/, '');
        }
        const hashtags = normalizeHashtags(undefined, body);
        const cleanedDesc = body.replace(/(?:\\s*#[\\p{L}\\p{N}_]+)+\\s*$/u, '').trim() || body;
        return {
          id: 'clip-' + num + '-' + idx + '-' + Date.now().toString(36),
          number: num,
          title: title,
          description: cleanedDesc,
          hashtags: hashtags,
          copiedCount: 0
        };
      });
    }

    function formatClipboardText(clip) {
      const desc = (clip.description || '').trim();
      const tags = (clip.hashtags || []).join(' ').trim();
      if (!tags) return desc;
      if (desc.endsWith(tags)) return desc;
      return desc + '\\n\\n' + tags;
    }

    async function copyToClipboard(text) {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        try {
          await navigator.clipboard.writeText(text);
          return true;
        } catch (err) {}
      }
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.top = '0';
        ta.style.left = '0';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        const isIOS = /ipad|iphone|ipod/i.test(navigator.userAgent);
        if (isIOS) {
          const range = document.createRange();
          range.selectNodeContents(ta);
          const sel = window.getSelection();
          if (sel) { sel.removeAllRanges(); sel.addRange(range); }
          ta.setSelectionRange(0, 999999);
        } else {
          ta.focus();
          ta.select();
        }
        const ok = document.execCommand('copy');
        document.body.removeChild(ta);
        return ok;
      } catch (e) {
        return false;
      }
    }

    function saveClipsLocal() {
      try {
        localStorage.setItem(STORAGE_INIT_KEY, 'true');
        localStorage.setItem(STORAGE_KEY, JSON.stringify(clips));
      } catch (e) {}
    }

    function saveSeqIndex(idx) {
      seqIndex = idx;
      try {
        localStorage.setItem(STORAGE_SEQ_KEY, String(seqIndex));
      } catch (e) {}
    }

    async function deleteAllClipsInFirestore() {
      if (!currentUser) return;
      try {
        const q = query(collection(db, 'clips'), where('ownerId', '==', currentUser.uid));
        const snap = await getDocs(q);
        if (snap.empty) return;
        const batch = writeBatch(db);
        snap.forEach(d => batch.delete(d.ref));
        await batch.commit();
      } catch (err) {
        console.error('Error eliminando clips de Firebase:', err);
      }
    }

    async function syncClipsToFirestore(newClips, replaceExisting = true) {
      if (!currentUser) return;
      try {
        const batch = writeBatch(db);
        if (replaceExisting) {
          const q = query(collection(db, 'clips'), where('ownerId', '==', currentUser.uid));
          const snap = await getDocs(q);
          snap.forEach(d => batch.delete(d.ref));
        }
        newClips.forEach((c, idx) => {
          const cleanId = String(c.id || ('clip-' + c.number + '-' + idx)).replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 80);
          const docId = (currentUser.uid.slice(0, 20) + '_' + cleanId).slice(0, 120);
          batch.set(doc(db, 'clips', docId), {
            ownerId: currentUser.uid,
            number: String(c.number || '1').slice(0, 32),
            title: String(c.title || 'Clip').slice(0, 200),
            description: String(c.description || 'Clip').slice(0, 4000),
            hashtags: (Array.isArray(c.hashtags) && c.hashtags.length ? c.hashtags : DEFAULT_HASHTAGS).slice(0, 10),
            copiedCount: Math.max(0, Math.floor(Number(c.copiedCount || 0))),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        });
        await batch.commit();
      } catch (err) {
        console.error('Error sincronizando con Firebase:', err);
      }
    }

    function loadClipsLocal() {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved !== null) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) {
            clips = parsed;
            return;
          }
        }
        if (localStorage.getItem(STORAGE_INIT_KEY) === 'true') {
          clips = [];
          return;
        }
      } catch (e) {}
      clips = DEFAULT_CLIPS;
      saveClipsLocal();
    }

    function renderSequentialBox() {
      const box = document.getElementById('sequentialBox');
      if (!clips.length) {
        box.classList.add('hidden');
        return;
      }
      box.classList.remove('hidden');
      const safeIdx = Math.min(Math.max(0, seqIndex), clips.length - 1);
      const current = clips[safeIdx];
      const nextIdx = (safeIdx + 1) % clips.length;
      const nextClip = clips[nextIdx];

      document.getElementById('seqProgressLabel').textContent = (safeIdx + 1) + ' de ' + clips.length;
      document.getElementById('seqNextLabel').innerHTML = 'Sigue: <strong class="text-white">Clip #' + nextClip.number + '</strong>';
      document.getElementById('seqCurrentBadge').textContent = 'TURNO ACTUAL: CLIP #' + current.number;
      document.getElementById('seqTitle').textContent = current.title;
      document.getElementById('seqDesc').textContent = current.description;
      document.getElementById('seqTags').textContent = (current.hashtags || []).join(' ');
      document.getElementById('seqCopyBtnLabel').textContent = '📋 Copiar Clip #' + current.number + ' y Pasar al #' + nextClip.number;
    }

    function renderClips() {
      renderSequentialBox();
      const grid = document.getElementById('clipsGrid');
      const counter = document.getElementById('clipsCounter');
      const delAllBtn = document.getElementById('deleteAllToolbarBtn');
      if (delAllBtn) {
        delAllBtn.classList.toggle('hidden', clips.length === 0);
      }
      const q = searchQuery.trim().toLowerCase();
      const filtered = !q ? clips : clips.filter(c =>
        c.number.toLowerCase().includes(q) ||
        ('clip ' + c.number).toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        (c.hashtags || []).some(t => t.toLowerCase().includes(q))
      );

      counter.textContent = 'Todos los clips (' + filtered.length + ')';
      grid.innerHTML = '';

      if (filtered.length === 0) {
        grid.innerHTML = '<div class="col-span-full bg-[#1a1a24] border border-white/10 rounded-2xl p-8 text-center"><p class="text-base font-semibold text-white mb-1">No hay clips cargados</p><p class="text-xs text-zinc-400">Abre "📥 Cargar / Pegar Descripciones" para pegar tu nueva lista.</p></div>';
        return;
      }

      filtered.forEach(clip => {
        const fullText = formatClipboardText(clip);
        const card = document.createElement('article');
        card.className = 'bg-[#1a1a24] border border-white/10 hover:border-white/20 rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4 transition-colors';
        card.innerHTML = \`
          <div>
            <div class="flex items-start justify-between gap-2 mb-2.5">
              <div class="min-w-0">
                <span class="font-mono text-xs text-[#25f4ee] shrink-0 tabular-nums">Clip #\${clip.number}</span>
                <h2 class="text-base sm:text-lg font-bold text-white leading-snug mt-0.5"></h2>
              </div>
              <button type="button" class="del-clip-btn min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-zinc-400 hover:text-[#fe2c55] hover:bg-[#fe2c55]/10 transition-colors cursor-pointer" aria-label="Eliminar clip">
                🗑️
              </button>
            </div>
            <div class="bg-[#0f0f12] border border-white/10 rounded-xl p-3.5 mb-2">
              <p class="text-sm text-zinc-200 whitespace-pre-line leading-relaxed select-all desc-text"></p>
              <p class="text-xs font-mono text-[#25f4ee] mt-2.5 leading-relaxed select-all tags-text"></p>
            </div>
          </div>
          <button
            type="button"
            class="copy-btn w-full min-h-[54px] py-3.5 px-5 rounded-xl bg-[#fe2c55] hover:bg-[#e6254b] active:scale-[0.97] text-white font-bold text-base flex items-center justify-center gap-2 shadow-lg shadow-[#fe2c55]/20 transition-all cursor-pointer select-none"
          >
            <span class="btn-label">📋 Copiar Descripción</span>
          </button>
        \`;
        card.querySelector('h2').textContent = clip.title;
        card.querySelector('.desc-text').textContent = clip.description;
        card.querySelector('.tags-text').textContent = (clip.hashtags || []).join(' ');

        card.querySelector('.del-clip-btn').addEventListener('click', async () => {
          clips = clips.filter(c => c.id !== clip.id);
          saveClipsLocal();
          renderClips();
          if (currentUser && clip.id) {
            try { await deleteDoc(doc(db, 'clips', clip.id)); } catch (e) {}
          }
        });

        const btn = card.querySelector('.copy-btn');
        const label = card.querySelector('.btn-label');
        let timer = null;

        btn.addEventListener('click', async () => {
          await copyToClipboard(fullText);
          totalCopiedSession++;
          document.getElementById('totalCopiedCounter').textContent = totalCopiedSession + ' copiados hoy';
          if (currentUser && clip.id) {
            try {
              await updateDoc(doc(db, 'clips', clip.id), {
                copiedCount: (clip.copiedCount || 0) + 1,
                updatedAt: serverTimestamp()
              });
            } catch (e) {}
          }
          btn.classList.remove('bg-[#fe2c55]', 'hover:bg-[#e6254b]', 'shadow-[#fe2c55]/20');
          btn.classList.add('bg-emerald-500', 'text-zinc-950', 'scale-[0.98]', 'shadow-emerald-500/25');
          label.textContent = '✅ ¡Copiado!';
          if (timer) clearTimeout(timer);
          timer = setTimeout(() => {
            btn.classList.add('bg-[#fe2c55]', 'hover:bg-[#e6254b]', 'shadow-[#fe2c55]/20');
            btn.classList.remove('bg-emerald-500', 'text-zinc-950', 'scale-[0.98]', 'shadow-emerald-500/25');
            label.textContent = '📋 Copiar Descripción';
          }, 2000);
        });

        grid.appendChild(card);
      });
    }

    loadClipsLocal();
    const rawTextarea = document.getElementById('rawTextarea');
    const savedRaw = localStorage.getItem(STORAGE_RAW_KEY);
    rawTextarea.value = savedRaw !== null ? savedRaw : '';

    document.getElementById('seqPrevBtn').addEventListener('click', () => {
      if (!clips.length) return;
      saveSeqIndex((seqIndex - 1 + clips.length) % clips.length);
      renderSequentialBox();
    });

    document.getElementById('seqNextBtn').addEventListener('click', () => {
      if (!clips.length) return;
      saveSeqIndex((seqIndex + 1) % clips.length);
      renderSequentialBox();
    });

    document.getElementById('seqCopyBtn').addEventListener('click', async () => {
      if (!clips.length) return;
      const safeIdx = Math.min(Math.max(0, seqIndex), clips.length - 1);
      const current = clips[safeIdx];
      await copyToClipboard(formatClipboardText(current));
      totalCopiedSession++;
      document.getElementById('totalCopiedCounter').textContent = totalCopiedSession + ' copiados hoy';

      if (currentUser && current.id) {
        try {
          await updateDoc(doc(db, 'clips', current.id), {
            copiedCount: (current.copiedCount || 0) + 1,
            updatedAt: serverTimestamp()
          });
        } catch (e) {}
      }

      const copiedNum = current.number;
      const nextIdx = (safeIdx + 1) % clips.length;
      saveSeqIndex(nextIdx);
      renderSequentialBox();

      const feedback = document.getElementById('seqFeedbackBadge');
      feedback.textContent = '· ✅ ¡Clip #' + copiedNum + ' copiado!';
      feedback.classList.remove('hidden');
      if (seqTimer) clearTimeout(seqTimer);
      seqTimer = setTimeout(() => {
        feedback.classList.add('hidden');
      }, 1800);
    });

    onAuthStateChanged(auth, async (user) => {
      const loginGate = document.getElementById('loginGateScreen');
      const workspace = document.getElementById('appWorkspace');
      const errorBox = document.getElementById('loginErrorBox');

      if (unsubscribeSnapshot) {
        unsubscribeSnapshot();
        unsubscribeSnapshot = null;
      }

      if (user && user.email && user.email.trim().toLowerCase() === AUTHORIZED_EMAIL.toLowerCase()) {
        currentUser = user;
        loginGate.classList.add('hidden');
        workspace.classList.remove('hidden');
        errorBox.classList.add('hidden');

        const q = query(collection(db, 'clips'), where('ownerId', '==', user.uid));
        unsubscribeSnapshot = onSnapshot(q, (snapshot) => {
          if (snapshot.empty) {
            clips = [];
            saveClipsLocal();
            renderClips();
            return;
          }
          const cloudClips = [];
          snapshot.forEach(d => {
            const data = d.data();
            cloudClips.push({
              id: d.id,
              number: data.number,
              title: data.title,
              description: data.description,
              hashtags: data.hashtags || [],
              copiedCount: data.copiedCount || 0
            });
          });
          cloudClips.sort((a, b) => Number(a.number) - Number(b.number));
          clips = cloudClips;
          saveClipsLocal();
          renderClips();
        });
      } else {
        currentUser = null;
        loginGate.classList.remove('hidden');
        workspace.classList.add('hidden');
        if (user) {
          errorBox.textContent = 'Acceso denegado: "' + user.email + '" no está autorizado. Solo ' + AUTHORIZED_EMAIL + ' puede ingresar.';
          errorBox.classList.remove('hidden');
          await signOut(auth);
        }
      }
    });

    document.getElementById('googleLoginBtn').addEventListener('click', async () => {
      const errorBox = document.getElementById('loginErrorBox');
      errorBox.classList.add('hidden');
      try {
        await signInWithPopup(auth, provider);
      } catch (err) {
        errorBox.textContent = err.message || 'No se pudo iniciar sesión con Google';
        errorBox.classList.remove('hidden');
      }
    });

    document.getElementById('logoutBtn').addEventListener('click', async () => {
      await signOut(auth);
    });

    const togglePanel = () => {
      const panel = document.getElementById('pastePanel');
      panel.classList.toggle('hidden');
    };
    document.getElementById('toggleDrawerBtnDesktop').addEventListener('click', togglePanel);
    document.getElementById('toggleDrawerBtnMobile').addEventListener('click', togglePanel);

    const handleClearEverything = async () => {
      clips = [];
      saveSeqIndex(0);
      rawTextarea.value = '';
      localStorage.setItem(STORAGE_RAW_KEY, '');
      saveClipsLocal();
      renderClips();
      if (currentUser) await deleteAllClipsInFirestore();
    };

    document.getElementById('clearAllBtn').addEventListener('click', handleClearEverything);
    document.getElementById('deleteAllToolbarBtn').addEventListener('click', handleClearEverything);

    document.getElementById('replaceClipsBtn').addEventListener('click', async () => {
      const parsed = parseClipsInput(rawTextarea.value);
      if (parsed.length > 0) {
        clips = parsed;
        saveSeqIndex(0);
        saveClipsLocal();
        renderClips();
        if (currentUser) await syncClipsToFirestore(parsed, true);
        document.getElementById('pastePanel').classList.add('hidden');
      } else {
        await handleClearEverything();
        document.getElementById('pastePanel').classList.add('hidden');
      }
    });

    document.getElementById('appendClipsBtn').addEventListener('click', async () => {
      const parsed = parseClipsInput(rawTextarea.value);
      if (parsed.length > 0) {
        clips = [...parsed, ...clips];
        saveClipsLocal();
        renderClips();
        if (currentUser) await syncClipsToFirestore(parsed, false);
        document.getElementById('pastePanel').classList.add('hidden');
      }
    });

    document.getElementById('loadDemoBtn').addEventListener('click', async () => {
      clips = DEFAULT_CLIPS;
      saveSeqIndex(0);
      rawTextarea.value = JSON.stringify(DEFAULT_CLIPS, null, 2);
      localStorage.setItem(STORAGE_RAW_KEY, rawTextarea.value);
      saveClipsLocal();
      renderClips();
      if (currentUser) await syncClipsToFirestore(DEFAULT_CLIPS, true);
    });

    document.getElementById('clearAllBtn').addEventListener('click', () => {
      rawTextarea.value = '';
      localStorage.removeItem(STORAGE_RAW_KEY);
    });

    const searchInput = document.getElementById('searchInput');
    const clearBtn = document.getElementById('clearSearchBtn');
    searchInput.addEventListener('input', (e) => {
      searchQuery = e.target.value;
      clearBtn.classList.toggle('hidden', !searchQuery);
      clearBtn.classList.toggle('flex', !!searchQuery);
      renderClips();
    });

    clearBtn.addEventListener('click', () => {
      searchInput.value = '';
      searchQuery = '';
      clearBtn.classList.add('hidden');
      clearBtn.classList.remove('flex');
      renderClips();
    });

    renderClips();
  </script>
</body>
</html>`;
}
