import firebaseConfig from '../../firebase-applet-config.json';
import { ClipItem, SAMPLE_PASTE_TEXT } from './clipParser';
import { AUTHORIZED_EMAIL } from './sequentialQueue';

export function generateStandaloneHtml(clips: ClipItem[]): string {
  const serializedClips = JSON.stringify(clips, null, 2);
  const serializedFirebaseConfig = JSON.stringify(firebaseConfig, null, 2);
  const serializedSampleText = JSON.stringify(SAMPLE_PASTE_TEXT);

  return `<!doctype html>
<html lang="es" class="dark">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=5.0" />
  <title>ClipCopy TikTok — Gestor Rápido de Descripciones</title>
  <meta name="description" content="SPA Mobile-First optimizada para cliperos de TikTok: carga, filtra y sincroniza descripciones con hashtags entre todos tus dispositivos." />
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;600;700&family=Plus+Jakarta+Sans:wght@400;600;700&display=swap" rel="stylesheet">
  <script src="https://cdn.tailwindcss.com"></script>
  <style>
    body {
      background-color: #0f0f12;
      color: #f4f4f6;
      font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
      -webkit-tap-highlight-color: transparent;
    }
    .font-mono { font-family: 'JetBrains Mono', monospace; }
    .tabular-nums { font-variant-numeric: tabular-nums; }
  </style>
</head>
<body class="min-h-screen bg-[#0f0f12] text-[#f4f4f6] antialiased selection:bg-[#fe2c55] selection:text-white">
  <!-- LOGIN PRIVADO DE FRENTE (${AUTHORIZED_EMAIL}) -->
  <div id="loginGateScreen" class="min-h-screen flex items-center justify-center p-4">
    <div class="max-w-sm w-full bg-[#1a1a24] border border-white/15 rounded-2xl p-6 text-center">
      <h1 class="text-2xl font-bold tracking-tight text-white mb-1.5">
        ClipCopy <span class="text-[#25f4ee]">TikTok</span>
      </h1>
      <p class="text-xs text-zinc-400 mb-5">Acceso privado sincronizado en todos tus dispositivos.</p>
      <div class="bg-[#0f0f12] border border-white/10 rounded-xl p-3 mb-5 text-left">
        <div class="text-[11px] text-zinc-400 mb-0.5">Cuenta autorizada:</div>
        <div class="text-xs font-mono font-semibold text-[#25f4ee] break-all">${AUTHORIZED_EMAIL}</div>
      </div>
      <div id="loginErrorBox" class="hidden bg-[#fe2c55]/15 border border-[#fe2c55]/40 rounded-xl p-3 mb-4 text-xs text-[#fe2c55] text-left"></div>
      <button id="googleLoginBtn" type="button" class="w-full min-h-[54px] py-3.5 px-5 rounded-xl bg-[#fe2c55] hover:bg-[#e6254b] active:scale-[0.98] text-white font-bold text-base flex items-center justify-center gap-2 transition-all cursor-pointer">
        <span>🔐 Ingresar con Google</span>
      </button>
    </div>
  </div>

  <!-- WORKSPACE ULTRA LIMPIO -->
  <div id="appWorkspace" class="hidden">
    <header class="sticky top-0 z-30 bg-[#0f0f12]/95 backdrop-blur-md border-b border-white/10">
      <div class="max-w-5xl mx-auto px-3 sm:px-6 py-2 flex items-center gap-2 sm:gap-3">
        <span class="hidden sm:flex text-base font-bold tracking-tight text-white whitespace-nowrap shrink-0 items-center gap-1 mr-1">
          ClipCopy <span class="text-[#25f4ee]">TikTok</span>
        </span>
        <div class="relative flex-1">
          <input id="searchInput" type="search" placeholder="Buscar #191 o palabra..." aria-label="Buscar clip" class="w-full min-h-[44px] pl-9 pr-8 py-2 bg-[#1a1a24] border border-white/15 rounded-xl text-sm text-white placeholder-zinc-400 focus:outline-none focus:border-[#25f4ee]" />
          <svg class="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"></circle><path d="m21 21-4.3-4.3"></path></svg>
          <button id="clearSearchBtn" type="button" aria-label="Limpiar búsqueda" class="hidden absolute right-1 top-1/2 -translate-y-1/2 w-8 h-8 items-center justify-center text-zinc-400 hover:text-white">✕</button>
        </div>
        <button id="toggleDrawerBtn" type="button" class="min-h-[44px] px-3.5 sm:px-4 py-2 rounded-xl bg-[#1a1a24] hover:bg-zinc-800 border border-white/15 text-xs sm:text-sm font-bold text-white shrink-0 cursor-pointer whitespace-nowrap">
          📥 Pegar
        </button>
        <button id="logoutBtn" type="button" aria-label="Cerrar sesión" title="Cerrar sesión" class="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-[#1a1a24] hover:bg-zinc-800 border border-white/10 text-zinc-400 hover:text-white shrink-0 cursor-pointer">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9"></path></svg>
        </button>
      </div>
    </header>

    <main class="max-w-5xl mx-auto px-3 sm:px-6 pt-3.5 pb-16">
      <!-- PANEL COLAPSABLE DE PEGADO -->
      <section id="pastePanel" class="hidden mb-5 bg-[#1a1a24] border border-white/15 rounded-2xl p-4 sm:p-5">
        <div class="flex items-center justify-between gap-2 mb-3">
          <h2 class="text-base font-bold text-white">📥 Pegar clips</h2>
          <div class="flex items-center gap-1.5">
            <button id="loadDemoBtn" type="button" class="min-h-[38px] px-3 py-1 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-[#25f4ee] cursor-pointer">Ejemplo 191</button>
            <button id="clearBoxBtn" type="button" class="min-h-[38px] px-3 py-1 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-zinc-300 cursor-pointer">Limpiar</button>
          </div>
        </div>
        <textarea id="rawTextarea" rows="6" placeholder="Pega tu lista aquí (las líneas === y símbolos se limpian solos)..." class="w-full p-3 rounded-xl bg-[#0f0f12] border border-white/15 text-sm text-zinc-100 placeholder-zinc-500 font-mono leading-relaxed focus:outline-none focus:border-[#25f4ee] mb-2.5"></textarea>
        <div id="detectPreview" class="text-xs text-zinc-400 mb-3 tabular-nums">Pega tus clips con formato CLIP 191 / Opción 1 / Opción 2</div>
        <div class="flex flex-wrap items-center justify-between gap-2">
          <button id="clearAllBtn" type="button" class="min-h-[44px] px-3.5 py-2 rounded-xl bg-red-950/60 hover:bg-[#fe2c55] border border-[#fe2c55]/30 text-xs font-semibold text-zinc-200 cursor-pointer">Borrar todos</button>
          <div class="flex items-center gap-2">
            <button id="appendClipsBtn" type="button" class="min-h-[44px] px-3.5 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs sm:text-sm font-semibold text-white cursor-pointer">+ Añadir</button>
            <button id="replaceClipsBtn" type="button" class="min-h-[44px] px-4 py-2 rounded-xl bg-[#fe2c55] hover:bg-[#e6254b] text-xs sm:text-sm font-bold text-white cursor-pointer">Guardar</button>
          </div>
        </div>
      </section>

      <!-- RECUADRO SECUENCIAL ARRIBA -->
      <section id="sequentialBox" class="mb-5 bg-[#1a1a24] border border-[#25f4ee]/40 rounded-2xl p-4 sm:p-5">
        <div class="flex items-start justify-between gap-3 mb-3">
          <div class="flex items-baseline gap-3 min-w-0">
            <span id="seqNumber" class="text-3xl sm:text-4xl font-mono font-bold text-[#25f4ee] leading-none tabular-nums shrink-0"></span>
            <div class="min-w-0">
              <h1 id="seqTitle" class="text-sm sm:text-base font-bold text-white leading-snug break-words"></h1>
              <div class="flex items-center gap-2 text-xs text-zinc-400 mt-0.5 tabular-nums">
                <span id="seqProgressLabel">1 / 1</span>
                <span id="seqFeedbackBadge" class="hidden text-emerald-400 font-semibold"></span>
              </div>
            </div>
          </div>
          <div class="flex items-center gap-1 shrink-0">
            <button id="seqPrevBtn" type="button" aria-label="Clip anterior" class="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-[#0f0f12] hover:bg-zinc-800 border border-white/10 text-zinc-300 hover:text-white cursor-pointer">◀</button>
            <button id="seqNextBtn" type="button" aria-label="Clip siguiente" class="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-[#0f0f12] hover:bg-zinc-800 border border-white/10 text-zinc-300 hover:text-white cursor-pointer">▶</button>
          </div>
        </div>

        <div id="seqOptionsBar" class="hidden inline-flex items-center gap-1 p-1 mb-3 bg-[#0f0f12] border border-white/10 rounded-xl"></div>

        <div class="py-3 border-t border-white/10 mb-3.5">
          <p id="seqDesc" class="text-[15px] sm:text-base text-zinc-100 whitespace-pre-line leading-relaxed select-all"></p>
          <p id="seqTags" class="mt-2.5 text-xs sm:text-sm font-mono text-[#25f4ee] leading-relaxed select-all break-words"></p>
        </div>

        <button id="seqCopyBtn" type="button" class="w-full min-h-[56px] py-3.5 px-5 rounded-xl bg-[#fe2c55] hover:bg-[#e6254b] active:scale-[0.97] text-white font-bold text-base flex items-center justify-center gap-2 transition-all cursor-pointer select-none">
          <span id="seqCopyBtnLabel">📋 Copiar</span>
        </button>
      </section>

      <!-- RESUMEN + VACIAR -->
      <div class="flex items-center justify-between gap-2 mb-3.5 pt-2 border-t border-white/10 text-xs text-zinc-400">
        <span id="clipsCounter" class="font-semibold text-zinc-200 tabular-nums">Todos (0)</span>
        <button id="deleteAllToolbarBtn" type="button" class="text-xs font-semibold text-zinc-400 hover:text-[#fe2c55] cursor-pointer">🗑️ Vaciar</button>
      </div>

      <!-- GRID DE CLIPS -->
      <div id="clipsGrid" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5"></div>
    </main>
  </div>

  <script type="module">
    import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.1.0/firebase-app.js';
    import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/11.1.0/firebase-auth.js';
    import { getFirestore, collection, doc, query, where, onSnapshot, writeBatch, getDocs, serverTimestamp, updateDoc, deleteDoc } from 'https://www.gstatic.com/firebasejs/11.1.0/firebase-firestore.js';

    const AUTHORIZED_EMAIL = '${AUTHORIZED_EMAIL}';
    const FIREBASE_CONFIG = ${serializedFirebaseConfig};
    const SAMPLE_TEXT = ${serializedSampleText};
    const DEFAULT_CLIPS = ${serializedClips};

    const app = initializeApp(FIREBASE_CONFIG);
    const db = getFirestore(app, FIREBASE_CONFIG.firestoreDatabaseId);
    const auth = getAuth(app);
    const provider = new GoogleAuthProvider();

    const STORAGE_KEY = 'tiktok_cliperos_clips_v1';
    const STORAGE_SEQ_KEY = 'tiktok_cliperos_seq_index_v1';
    const STORAGE_INIT_KEY = 'tiktok_cliperos_initialized_v1';

    let clips = [];
    let seqIndex = Number(localStorage.getItem(STORAGE_SEQ_KEY) || 0) || 0;
    let seqOptionIdx = 0;
    let searchQuery = '';
    let currentUser = null;
    let unsubscribeSnapshot = null;
    let seqTimer = null;

    const SEPARATOR_LINE_RE = /^[\\s=\\-_*─━═~•·+|/\\\\#]{3,}$/;
    const CLIP_HEADER_RE = /^(?:[\\p{Emoji}\\p{Extended_Pictographic}\\s>*#•·\\-–—|]*?)clip\\s*#?\\s*(\\d+)(?:\\s*[-–—:.)|]\\s*(.*))?$/iu;
    const NUMBERED_HEADER_RE = /^(?:[*#>\\s]*?)#?(\\d{1,5})\\s*[-–—:|)]\\s+(.+)$/u;
    const OPTION_HEADER_RE = /^(?:[\\p{Emoji}\\p{Extended_Pictographic}\\s>*#•·\\-–—|]*?)(?:opci[oó]n|option)\\s*(\\d+)?\\s*(?:[-–—:|.]\\s*(.*))?$/iu;
    const HASHTAG_ONLY_LINE_RE = /^(?:#[\\p{L}\\p{N}_]+[\\s,]*)+$/u;

    function isDecorativeSeparator(line) {
      const t = (line || '').trim();
      if (!t || /#[\\p{L}\\p{N}_]+/u.test(t)) return false;
      return SEPARATOR_LINE_RE.test(t);
    }

    function cleanDecorativeMarkdown(text) {
      return (text || '').replace(/^[=*_\\-#─━═~>\\s]+/, '').replace(/[=*_─━═~]+$/, '').replace(/\\*\\*/g, '').trim();
    }

    function extractHashtags(text) {
      const m = (text || '').match(/#[\\p{L}\\p{N}_]+/gu);
      if (!m) return [];
      return [...new Set(m)];
    }

    function splitBodyAndTags(lines) {
      const descLines = [];
      const tags = [];
      for (const raw of lines) {
        const line = raw.trim();
        if (isDecorativeSeparator(line)) continue;
        if (!line) {
          if (descLines.length > 0 && descLines[descLines.length - 1] !== '') descLines.push('');
          continue;
        }
        if (HASHTAG_ONLY_LINE_RE.test(line)) {
          for (const t of extractHashtags(line)) if (!tags.includes(t)) tags.push(t);
          continue;
        }
        descLines.push(line);
      }
      while (descLines.length && descLines[descLines.length - 1] === '') descLines.pop();
      let desc = descLines.join('\\n').trim();
      if (tags.length === 0 && desc) {
        const trailing = desc.match(/((?:\\s*#[\\p{L}\\p{N}_]+)+)\\s*$/u);
        if (trailing) {
          for (const t of extractHashtags(trailing[1])) if (!tags.includes(t)) tags.push(t);
          const stripped = desc.slice(0, trailing.index).trim();
          if (stripped) desc = stripped;
        }
      }
      return { description: desc, hashtags: tags };
    }

    function parseOptionsFromBody(bodyLines) {
      const buckets = [];
      let current = null;
      const preamble = [];
      for (const raw of bodyLines) {
        if (isDecorativeSeparator(raw)) continue;
        const m = raw.trim().match(OPTION_HEADER_RE);
        if (m) {
          if (current) buckets.push(current);
          const num = m[1] || String(buckets.length + 1);
          const inline = (m[2] || '').trim();
          current = { label: 'Opción ' + num, lines: inline ? [inline] : [] };
        } else if (current) {
          current.lines.push(raw);
        } else {
          preamble.push(raw);
        }
      }
      if (current) buckets.push(current);
      if (buckets.length > 0) {
        const built = buckets.map((b, i) => {
          const { description, hashtags } = splitBodyAndTags(b.lines);
          return (description || hashtags.length) ? { label: b.label || ('Opción ' + (i + 1)), description: description || hashtags.join(' '), hashtags } : null;
        }).filter(Boolean);
        if (built.length) return built;
      }
      const { description, hashtags } = splitBodyAndTags(preamble);
      return (description || hashtags.length) ? [{ label: 'Opción 1', description: description || hashtags.join(' '), hashtags }] : [];
    }

    function parseClipsInput(rawInput) {
      const trimmed = (rawInput || '').trim();
      if (!trimmed) return [];
      if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
        try {
          const parsed = JSON.parse(trimmed);
          const list = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.clips) ? parsed.clips : [parsed]);
          const res = [];
          list.forEach((item, idx) => {
            if (!item || typeof item !== 'object') return;
            const num = String(item.number || item.numero || (idx + 1));
            const title = cleanDecorativeMarkdown(String(item.title || item.titulo || ('Clip ' + num)));
            const opts = Array.isArray(item.options) && item.options.length ? item.options : [{
              label: 'Opción 1',
              description: String(item.description || item.descripcion || title),
              hashtags: Array.isArray(item.hashtags) ? item.hashtags : extractHashtags(String(item.description || ''))
            }];
            res.push({ id: String(item.id || ('clip-' + num + '-' + idx)), number: num, title, description: opts[0].description, hashtags: opts[0].hashtags, options: opts, copiedCount: Number(item.copiedCount || 0) });
          });
          if (res.length) return res;
        } catch (e) {}
      }

      const sections = [];
      let current = null;
      for (const rawLine of trimmed.split(/\\r?\\n/)) {
        const line = rawLine.trim();
        if (isDecorativeSeparator(line)) continue;
        if (!line) { if (current) current.bodyLines.push(''); continue; }
        const cm = line.match(CLIP_HEADER_RE);
        if (cm) {
          if (current) sections.push(current);
          current = { number: cm[1], title: cleanDecorativeMarkdown(cm[2] || '') || ('Clip ' + cm[1]), bodyLines: [] };
          continue;
        }
        if (!OPTION_HEADER_RE.test(line) && !HASHTAG_ONLY_LINE_RE.test(line) && !current) {
          const nm = line.match(NUMBERED_HEADER_RE);
          if (nm) {
            current = { number: nm[1], title: cleanDecorativeMarkdown(nm[2] || '') || ('Clip ' + nm[1]), bodyLines: [] };
            continue;
          }
        }
        if (!current) {
          const numMatch = line.match(/\\d+/);
          const num = numMatch ? numMatch[0] : String(sections.length + 1);
          current = { number: num, title: cleanDecorativeMarkdown(line), bodyLines: [] };
        } else {
          current.bodyLines.push(rawLine);
        }
      }
      if (current) sections.push(current);

      const suffix = Date.now().toString(36);
      return sections.map((sec, idx) => {
        const options = parseOptionsFromBody(sec.bodyLines);
        if (!options.length) return null;
        return {
          id: 'clip-' + sec.number + '-' + idx + '-' + suffix,
          number: sec.number,
          title: sec.title,
          description: options[0].description,
          hashtags: options[0].hashtags,
          options,
          copiedCount: 0
        };
      }).filter(Boolean);
    }

    function getClipOptions(clip) {
      return (Array.isArray(clip.options) && clip.options.length) ? clip.options : [{ label: 'Opción 1', description: clip.description, hashtags: clip.hashtags || [] }];
    }

    function formatClipboardText(opt) {
      const d = (opt.description || '').trim();
      const t = (opt.hashtags || []).join(' ').trim();
      return t ? (d + '\\n\\n' + t) : d;
    }

    async function copyToClipboard(text) {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        try { await navigator.clipboard.writeText(text); return true; } catch (e) {}
      }
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    }

    function saveClipsLocal() {
      localStorage.setItem(STORAGE_INIT_KEY, 'true');
      localStorage.setItem(STORAGE_KEY, JSON.stringify(clips));
    }

    function saveSeqIndex(idx) {
      seqIndex = idx;
      seqOptionIdx = 0;
      localStorage.setItem(STORAGE_SEQ_KEY, String(seqIndex));
    }

    async function deleteAllClipsInFirestore() {
      if (!currentUser) return;
      const q = query(collection(db, 'clips'), where('ownerId', '==', currentUser.uid));
      const snap = await getDocs(q);
      if (snap.empty) return;
      const batch = writeBatch(db);
      snap.forEach(d => batch.delete(d.ref));
      await batch.commit();
    }

    async function syncClipsToFirestore(newClips, replaceExisting = true) {
      if (!currentUser) return;
      const batch = writeBatch(db);
      if (replaceExisting) {
        const q = query(collection(db, 'clips'), where('ownerId', '==', currentUser.uid));
        const snap = await getDocs(q);
        snap.forEach(d => batch.delete(d.ref));
      }
      newClips.forEach((c, idx) => {
        const cleanId = String(c.id || ('clip-' + c.number + '-' + idx)).replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 80);
        const docId = (currentUser.uid.slice(0, 20) + '_' + cleanId).slice(0, 120);
        const opts = getClipOptions(c).slice(0, 10).map((o, oi) => ({
          label: String(o.label || ('Opción ' + (oi + 1))).slice(0, 60),
          description: String(o.description || c.title).slice(0, 4000),
          hashtags: (o.hashtags || []).slice(0, 20)
        }));
        batch.set(doc(db, 'clips', docId), {
          ownerId: currentUser.uid,
          number: String(c.number || '1').slice(0, 32),
          title: String(c.title || 'Clip').slice(0, 240),
          description: opts[0].description,
          hashtags: opts[0].hashtags,
          options: opts,
          copiedCount: Math.max(0, Math.floor(Number(c.copiedCount || 0))),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
    }

    function renderSequentialBox() {
      const box = document.getElementById('sequentialBox');
      if (!clips.length) { box.classList.add('hidden'); return; }
      box.classList.remove('hidden');
      const safeIdx = Math.min(Math.max(0, seqIndex), clips.length - 1);
      const current = clips[safeIdx];
      const opts = getClipOptions(current);
      const safeOptIdx = Math.min(seqOptionIdx, opts.length - 1);
      const activeOpt = opts[safeOptIdx];
      const nextClip = clips[(safeIdx + 1) % clips.length];

      document.getElementById('seqNumber').textContent = current.number;
      document.getElementById('seqTitle').textContent = current.title;
      document.getElementById('seqProgressLabel').textContent = (safeIdx + 1) + ' / ' + clips.length;
      document.getElementById('seqDesc').textContent = activeOpt.description;
      document.getElementById('seqTags').textContent = (activeOpt.hashtags || []).join(' ');
      document.getElementById('seqCopyBtnLabel').textContent = clips.length > 1
        ? ('📋 Copiar ' + current.number + ' → sigue ' + nextClip.number)
        : ('📋 Copiar ' + current.number);

      const bar = document.getElementById('seqOptionsBar');
      bar.innerHTML = '';
      if (opts.length > 1) {
        bar.classList.remove('hidden');
        opts.forEach((o, i) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.textContent = o.label;
          b.className = 'min-h-[36px] px-3.5 py-1 rounded-lg text-xs cursor-pointer ' + (i === safeOptIdx ? 'bg-[#25f4ee] text-zinc-950 font-bold' : 'text-zinc-400 hover:text-white font-semibold');
          b.addEventListener('click', () => { seqOptionIdx = i; renderSequentialBox(); });
          bar.appendChild(b);
        });
      } else {
        bar.classList.add('hidden');
      }
    }

    function renderClips() {
      renderSequentialBox();
      const grid = document.getElementById('clipsGrid');
      const q = searchQuery.trim().toLowerCase();
      const filtered = !q ? clips : clips.filter(c =>
        c.number.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        getClipOptions(c).some(o => o.description.toLowerCase().includes(q) || (o.hashtags || []).some(t => t.toLowerCase().includes(q)))
      );
      document.getElementById('clipsCounter').textContent = 'Todos (' + filtered.length + ')';
      document.getElementById('deleteAllToolbarBtn').classList.toggle('hidden', clips.length === 0);
      grid.innerHTML = '';

      if (!filtered.length) {
        grid.innerHTML = '<div class="col-span-full bg-[#1a1a24] border border-white/10 rounded-2xl p-8 text-center"><p class="text-base font-bold text-white mb-1">No hay clips cargados</p><p class="text-xs text-zinc-400">Toca "📥 Pegar" para cargar tu lista.</p></div>';
        return;
      }

      filtered.forEach(clip => {
        const opts = getClipOptions(clip);
        let cardOptIdx = 0;
        const card = document.createElement('article');
        card.className = 'bg-[#1a1a24] border border-white/10 rounded-2xl p-4 flex flex-col justify-between gap-3';
        const renderCardInner = () => {
          const activeOpt = opts[cardOptIdx];
          card.innerHTML = \`
            <div>
              <div class="flex items-start justify-between gap-2 mb-2.5">
                <button type="button" class="jump-btn flex items-baseline gap-2.5 text-left min-w-0 cursor-pointer">
                  <span class="text-xl font-mono font-bold text-[#25f4ee] tabular-nums shrink-0">\${clip.number}</span>
                  <h2 class="text-sm font-bold text-white leading-snug break-words card-title"></h2>
                </button>
                <button type="button" class="del-btn min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-zinc-400 hover:text-[#fe2c55] cursor-pointer" aria-label="Eliminar">🗑️</button>
              </div>
              <div class="opts-row"></div>
              <div class="pt-2.5 border-t border-white/10">
                <p class="text-sm text-zinc-100 whitespace-pre-line leading-relaxed select-all card-desc"></p>
                <p class="mt-2 text-xs font-mono text-[#25f4ee] leading-relaxed select-all break-words card-tags"></p>
              </div>
            </div>
            <button type="button" class="copy-btn w-full min-h-[50px] py-3 px-4 rounded-xl bg-[#fe2c55] hover:bg-[#e6254b] active:scale-[0.97] text-white font-bold text-sm sm:text-base cursor-pointer">
              📋 Copiar \${clip.number}
            </button>
          \`;
          card.querySelector('.card-title').textContent = clip.title;
          card.querySelector('.card-desc').textContent = activeOpt.description;
          card.querySelector('.card-tags').textContent = (activeOpt.hashtags || []).join(' ');

          if (opts.length > 1) {
            const row = card.querySelector('.opts-row');
            row.className = 'inline-flex items-center gap-1 p-0.5 mb-2.5 bg-[#0f0f12] border border-white/10 rounded-lg';
            opts.forEach((o, i) => {
              const ob = document.createElement('button');
              ob.type = 'button';
              ob.textContent = o.label;
              ob.className = 'min-h-[32px] px-2.5 py-1 rounded-md text-xs cursor-pointer ' + (i === cardOptIdx ? 'bg-[#25f4ee] text-zinc-950 font-bold' : 'text-zinc-400 font-semibold');
              ob.addEventListener('click', () => { cardOptIdx = i; renderCardInner(); });
              row.appendChild(ob);
            });
          }

          card.querySelector('.jump-btn').addEventListener('click', () => {
            const idx = clips.findIndex(c => c.id === clip.id);
            if (idx >= 0) { saveSeqIndex(idx); renderSequentialBox(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
          });

          card.querySelector('.del-btn').addEventListener('click', async () => {
            clips = clips.filter(c => c.id !== clip.id);
            saveClipsLocal();
            renderClips();
            if (currentUser && clip.id) { try { await deleteDoc(doc(db, 'clips', clip.id)); } catch (e) {} }
          });

          const cbtn = card.querySelector('.copy-btn');
          cbtn.addEventListener('click', async () => {
            await copyToClipboard(formatClipboardText(activeOpt));
            cbtn.classList.remove('bg-[#fe2c55]', 'hover:bg-[#e6254b]');
            cbtn.classList.add('bg-emerald-500', 'text-zinc-950');
            cbtn.textContent = '✅ ¡Copiado!';
            if (currentUser && clip.id) {
              try { await updateDoc(doc(db, 'clips', clip.id), { copiedCount: (clip.copiedCount || 0) + 1, updatedAt: serverTimestamp() }); } catch (e) {}
            }
            setTimeout(() => {
              cbtn.classList.add('bg-[#fe2c55]', 'hover:bg-[#e6254b]');
              cbtn.classList.remove('bg-emerald-500', 'text-zinc-950');
              cbtn.textContent = '📋 Copiar ' + clip.number;
            }, 2000);
          });
        };
        renderCardInner();
        grid.appendChild(card);
      });
    }

    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved !== null) {
      try { clips = JSON.parse(saved); } catch (e) { clips = []; }
    } else if (localStorage.getItem(STORAGE_INIT_KEY) === 'true') {
      clips = [];
    } else {
      clips = DEFAULT_CLIPS;
    }

    const rawTextarea = document.getElementById('rawTextarea');
    const updatePreview = () => {
      const det = parseClipsInput(rawTextarea.value);
      const el = document.getElementById('detectPreview');
      if (det.length) {
        el.innerHTML = '<span class="text-emerald-400 font-semibold">✓ ' + det.length + (det.length === 1 ? ' clip detectado: ' : ' clips detectados: ') + det.slice(0, 6).map(c => '#' + c.number).join(', ') + '</span>';
      } else {
        el.textContent = 'Pega tus clips con formato CLIP 191 / Opción 1 / Opción 2';
      }
    };
    rawTextarea.addEventListener('input', updatePreview);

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
      const opts = getClipOptions(current);
      const activeOpt = opts[Math.min(seqOptionIdx, opts.length - 1)];
      await copyToClipboard(formatClipboardText(activeOpt));
      if (currentUser && current.id) {
        try { await updateDoc(doc(db, 'clips', current.id), { copiedCount: (current.copiedCount || 0) + 1, updatedAt: serverTimestamp() }); } catch (e) {}
      }
      const copiedNum = current.number;
      if (clips.length > 1) saveSeqIndex((safeIdx + 1) % clips.length);
      renderSequentialBox();
      const fb = document.getElementById('seqFeedbackBadge');
      fb.textContent = '· ✓ ' + copiedNum + ' copiado';
      fb.classList.remove('hidden');
      if (seqTimer) clearTimeout(seqTimer);
      seqTimer = setTimeout(() => fb.classList.add('hidden'), 1800);
    });

    onAuthStateChanged(auth, async (user) => {
      const loginGate = document.getElementById('loginGateScreen');
      const workspace = document.getElementById('appWorkspace');
      const errorBox = document.getElementById('loginErrorBox');
      if (unsubscribeSnapshot) { unsubscribeSnapshot(); unsubscribeSnapshot = null; }
      if (user && user.email && user.email.trim().toLowerCase() === AUTHORIZED_EMAIL.toLowerCase()) {
        currentUser = user;
        loginGate.classList.add('hidden');
        workspace.classList.remove('hidden');
        const q = query(collection(db, 'clips'), where('ownerId', '==', user.uid));
        unsubscribeSnapshot = onSnapshot(q, (snapshot) => {
          if (snapshot.empty) { clips = []; saveClipsLocal(); renderClips(); return; }
          const cloudClips = [];
          snapshot.forEach(d => {
            const data = d.data();
            cloudClips.push({ id: d.id, number: String(data.number || '1'), title: String(data.title || 'Clip'), description: String(data.description || ''), hashtags: data.hashtags || [], options: data.options, copiedCount: data.copiedCount || 0 });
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
          errorBox.textContent = 'Acceso denegado: "' + user.email + '" no está autorizado.';
          errorBox.classList.remove('hidden');
          await signOut(auth);
        }
      }
    });

    document.getElementById('googleLoginBtn').addEventListener('click', () => signInWithPopup(auth, provider));
    document.getElementById('logoutBtn').addEventListener('click', () => signOut(auth));
    document.getElementById('toggleDrawerBtn').addEventListener('click', () => document.getElementById('pastePanel').classList.toggle('hidden'));
    document.getElementById('loadDemoBtn').addEventListener('click', () => { rawTextarea.value = SAMPLE_TEXT; updatePreview(); });
    document.getElementById('clearBoxBtn').addEventListener('click', () => { rawTextarea.value = ''; updatePreview(); });

    const clearAll = async () => {
      clips = [];
      saveSeqIndex(0);
      rawTextarea.value = '';
      saveClipsLocal();
      renderClips();
      if (currentUser) await deleteAllClipsInFirestore();
    };
    document.getElementById('clearAllBtn').addEventListener('click', clearAll);
    document.getElementById('deleteAllToolbarBtn').addEventListener('click', clearAll);

    document.getElementById('replaceClipsBtn').addEventListener('click', async () => {
      const parsed = parseClipsInput(rawTextarea.value);
      if (parsed.length) {
        clips = parsed;
        saveSeqIndex(0);
        saveClipsLocal();
        renderClips();
        if (currentUser) await syncClipsToFirestore(parsed, true);
      } else {
        await clearAll();
      }
      document.getElementById('pastePanel').classList.add('hidden');
    });

    document.getElementById('appendClipsBtn').addEventListener('click', async () => {
      const parsed = parseClipsInput(rawTextarea.value);
      if (parsed.length) {
        clips = [...clips, ...parsed];
        saveClipsLocal();
        renderClips();
        if (currentUser) await syncClipsToFirestore(parsed, false);
        rawTextarea.value = '';
        updatePreview();
        document.getElementById('pastePanel').classList.add('hidden');
      }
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
