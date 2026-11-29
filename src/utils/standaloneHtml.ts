import { ClipItem } from './clipParser';

export function generateStandaloneHtml(clips: ClipItem[]): string {
  const serializedClips = JSON.stringify(clips, null, 2);

  return `<!doctype html>
<html lang="es" class="dark">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=5.0" />
  <title>ClipCopy TikTok — Gestor Rápido de Descripciones</title>
  <meta name="description" content="SPA Mobile-First optimizada para cliperos de TikTok: carga, filtra y copia descripciones con hashtags al instante." />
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
  <!-- Barra superior fija con buscador instantáneo -->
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
          <p class="text-xs text-zinc-400">Se guarda automáticamente en el localStorage de tu celular.</p>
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
        <span id="saveStatus" class="text-xs text-zinc-400">Guardado automático en localStorage activo</span>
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
            Guardar y Reemplazar Lista
          </button>
        </div>
      </div>
    </section>

    <!-- Barra de resumen -->
    <div class="flex items-center justify-between gap-2 mb-4 text-xs text-zinc-400">
      <div class="flex items-center gap-2 tabular-nums">
        <span id="clipsCounter" class="font-semibold text-zinc-200">0 clips listos</span>
        <span>·</span>
        <span>Memoria local activa</span>
      </div>
      <span id="totalCopiedCounter" class="tabular-nums text-zinc-400">0 copiados hoy</span>
    </div>

    <!-- Grid de tarjetas de clips -->
    <div id="clipsGrid" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"></div>
  </main>

  <script>
    const STORAGE_KEY = 'tiktok_cliperos_clips_v1';
    const STORAGE_RAW_KEY = 'tiktok_cliperos_raw_v1';
    const DEFAULT_CLIPS = ${serializedClips};
    const DEFAULT_HASHTAGS = ['#clips', '#tiktok', '#viral', '#fyp', '#parati'];

    let clips = [];
    let searchQuery = '';
    let totalCopiedSession = 0;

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

    function saveClips() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(clips));
      } catch (e) {}
    }

    function loadClips() {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) {
            clips = parsed;
            return;
          }
        }
      } catch (e) {}
      clips = DEFAULT_CLIPS;
      saveClips();
    }

    function renderClips() {
      const grid = document.getElementById('clipsGrid');
      const counter = document.getElementById('clipsCounter');
      const q = searchQuery.trim().toLowerCase();
      const filtered = !q ? clips : clips.filter(c =>
        c.number.toLowerCase().includes(q) ||
        ('clip ' + c.number).toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        (c.hashtags || []).some(t => t.toLowerCase().includes(q))
      );

      counter.textContent = filtered.length + (filtered.length === 1 ? ' clip disponible' : ' clips disponibles');
      grid.innerHTML = '';

      if (filtered.length === 0) {
        grid.innerHTML = '<div class="col-span-full bg-[#1a1a24] border border-white/10 rounded-2xl p-8 text-center"><p class="text-base font-semibold text-white mb-1">No se encontraron clips</p><p class="text-xs text-zinc-400">Prueba con otro número o palabra clave.</p></div>';
        return;
      }

      filtered.forEach(clip => {
        const fullText = formatClipboardText(clip);
        const card = document.createElement('article');
        card.className = 'bg-[#1a1a24] border border-white/10 hover:border-white/20 rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4 transition-colors';
        card.innerHTML = \`
          <div>
            <div class="flex items-start justify-between gap-2 mb-2.5">
              <h2 class="text-base sm:text-lg font-bold text-white leading-snug"></h2>
              <span class="font-mono text-xs text-[#25f4ee] shrink-0 tabular-nums">#\${clip.number}</span>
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

        const btn = card.querySelector('.copy-btn');
        const label = card.querySelector('.btn-label');
        let timer = null;

        btn.addEventListener('click', async () => {
          await copyToClipboard(fullText);
          totalCopiedSession++;
          document.getElementById('totalCopiedCounter').textContent = totalCopiedSession + ' copiados hoy';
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

    document.addEventListener('DOMContentLoaded', () => {
      loadClips();
      const rawTextarea = document.getElementById('rawTextarea');
      const savedRaw = localStorage.getItem(STORAGE_RAW_KEY);
      rawTextarea.value = savedRaw || JSON.stringify(clips, null, 2);

      rawTextarea.addEventListener('input', () => {
        try {
          localStorage.setItem(STORAGE_RAW_KEY, rawTextarea.value);
          const parsed = parseClipsInput(rawTextarea.value);
          if (parsed.length > 0) {
            clips = parsed;
            saveClips();
            renderClips();
            document.getElementById('saveStatus').textContent = '✅ Auto-guardado (' + parsed.length + ' clips detectados)';
          }
        } catch (e) {}
      });

      const togglePanel = () => {
        const panel = document.getElementById('pastePanel');
        panel.classList.toggle('hidden');
      };
      document.getElementById('toggleDrawerBtnDesktop').addEventListener('click', togglePanel);
      document.getElementById('toggleDrawerBtnMobile').addEventListener('click', togglePanel);

      document.getElementById('replaceClipsBtn').addEventListener('click', () => {
        const parsed = parseClipsInput(rawTextarea.value);
        if (parsed.length > 0) {
          clips = parsed;
          saveClips();
          renderClips();
          document.getElementById('pastePanel').classList.add('hidden');
        }
      });

      document.getElementById('appendClipsBtn').addEventListener('click', () => {
        const parsed = parseClipsInput(rawTextarea.value);
        if (parsed.length > 0) {
          clips = [...parsed, ...clips];
          saveClips();
          renderClips();
          document.getElementById('pastePanel').classList.add('hidden');
        }
      });

      document.getElementById('loadDemoBtn').addEventListener('click', () => {
        clips = DEFAULT_CLIPS;
        rawTextarea.value = JSON.stringify(DEFAULT_CLIPS, null, 2);
        localStorage.setItem(STORAGE_RAW_KEY, rawTextarea.value);
        saveClips();
        renderClips();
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
    });
  </script>
</body>
</html>`;
}
