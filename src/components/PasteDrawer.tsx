import React, { useState } from 'react';
import { ClipItem, DEFAULT_CLIPS, parseClipsInput } from '../utils/clipParser';
import { generateStandaloneHtml } from '../utils/standaloneHtml';
import { copyTextToClipboard } from '../utils/clipboard';

interface PasteDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  rawText: string;
  onRawTextChange: (newText: string) => void;
  onReplaceClips: (clips: ClipItem[]) => void;
  onAppendClips: (clips: ClipItem[]) => void;
  onClearAllClips: () => void;
  currentClips: ClipItem[];
}

export const PasteDrawer: React.FC<PasteDrawerProps> = ({
  isOpen,
  onClose,
  rawText,
  onRawTextChange,
  onReplaceClips,
  onAppendClips,
  onClearAllClips,
  currentClips,
}) => {
  const [statusMessage, setStatusMessage] = useState<string>(
    'Guardado automático activo'
  );
  const [copiedHtmlCode, setCopiedHtmlCode] = useState(false);

  if (!isOpen) return null;

  const detectedClips = parseClipsInput(rawText);

  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    onRawTextChange(val);
    const parsed = parseClipsInput(val);
    if (parsed.length > 0) {
      setStatusMessage(
        `✅ ${parsed.length} ${
          parsed.length === 1 ? 'clip listo' : 'clips listos'
        } para guardar`
      );
    } else if (!val.trim()) {
      setStatusMessage('Caja vacía — pulsa "Eliminar Todos los Clips" si deseas dejar la lista en cero');
    }
  };

  const handleLoadSampleJson = () => {
    const formatted = JSON.stringify(DEFAULT_CLIPS, null, 2);
    onRawTextChange(formatted);
    onReplaceClips(DEFAULT_CLIPS);
    setStatusMessage('✅ Lista de ejemplo cargada y guardada');
  };

  const handleLoadSampleText = () => {
    const textSample = `Clip 71 - Lávate tu calzón
¡No puedo creer que dijo eso en pleno directo! 😂 La reacción del chat no tiene precio cuando empieza a hablar de tareas básicas de la casa. #clips #humor #streamer #momentosdivertidos #fyp

Clip 72 - El susto del siglo en directo
Casi rompe el micrófono del grito que pegó 😱 ¿Alguna vez te asustaron así mientras jugabas de madrugada? Miren hasta el final. #gaming #susto #clipsdivertidos #twitchclips #parati

Clip 73 - Consejo millonario de madrugada
A las 3 AM salen las verdades más duras 💡 Escuchen bien este consejo porque aplica para cualquiera que esté empezando a crear contenido hoy. #motivacion #creadores #podcastclips #consejos #viral`;
    onRawTextChange(textSample);
    const parsed = parseClipsInput(textSample);
    onReplaceClips(parsed);
    setStatusMessage(`✅ Texto de ejemplo cargado (${parsed.length} clips)`);
  };

  const handleDownloadStandaloneHtml = () => {
    const htmlContent = generateStandaloneHtml(currentClips);
    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'index.html';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleCopyStandaloneHtml = async () => {
    const htmlContent = generateStandaloneHtml(currentClips);
    await copyTextToClipboard(htmlContent);
    setCopiedHtmlCode(true);
    window.setTimeout(() => setCopiedHtmlCode(false), 2000);
  };

  return (
    <section
      aria-label="Zona de Pegado de Descripciones"
      className="mb-6 bg-[#1a1a24] border border-white/15 rounded-2xl p-4 sm:p-5 shadow-2xl"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-white">
            📥 Cargar / Pegar Descripciones
          </h2>
          <p className="text-xs text-zinc-400">
            Pega un JSON o lista de texto y guárdalo para sincronizarlo en todos tus dispositivos.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleLoadSampleText}
            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-[#25f4ee] transition-colors cursor-pointer whitespace-nowrap"
          >
            Ejemplo Texto
          </button>
          <button
            type="button"
            onClick={handleLoadSampleJson}
            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-zinc-200 transition-colors cursor-pointer whitespace-nowrap"
          >
            Ejemplo JSON
          </button>
          <button
            type="button"
            onClick={() => {
              onRawTextChange('');
              setStatusMessage('Área de texto limpia');
            }}
            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-zinc-300 transition-colors cursor-pointer whitespace-nowrap"
          >
            Limpiar Caja
          </button>
          <button
            type="button"
            onClick={() => {
              onRawTextChange('');
              onClearAllClips();
              setStatusMessage('🗑️ Todos los clips fueron eliminados de este dispositivo y de la nube');
            }}
            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-red-950/70 hover:bg-[#fe2c55] border border-[#fe2c55]/40 text-xs font-bold text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            🗑️ Eliminar Todos los Clips
          </button>
        </div>
      </div>

      <label htmlFor="clips-raw-textarea" className="sr-only">
        Pegar JSON o lista de clips
      </label>
      <textarea
        id="clips-raw-textarea"
        rows={7}
        value={rawText}
        onChange={handleTextareaChange}
        placeholder={`Pega tu JSON o lista de clips aquí:\n\nClip 71 - Lávate tu calzón\nDescripción completa del clip con sus 5 hashtags #clips #humor #streamer #fyp #viral`}
        className="w-full p-3.5 rounded-xl bg-[#0f0f12] border border-white/15 text-sm text-zinc-100 placeholder-zinc-500 font-mono leading-relaxed focus:outline-none focus:border-[#25f4ee] mb-3"
      />

      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
        <span className="text-xs text-zinc-300 tabular-nums">{statusMessage}</span>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              if (detectedClips.length > 0) {
                onAppendClips(detectedClips);
                onClose();
              }
            }}
            disabled={detectedClips.length === 0}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 text-xs sm:text-sm font-semibold text-white transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap"
          >
            + Añadir ({detectedClips.length})
          </button>
          <button
            type="button"
            onClick={() => {
              if (detectedClips.length > 0) {
                onReplaceClips(detectedClips);
              } else {
                onClearAllClips();
              }
              onClose();
            }}
            className="min-h-[44px] px-5 py-2 rounded-xl bg-[#fe2c55] hover:bg-[#e6254b] text-xs sm:text-sm font-bold text-white transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap"
          >
            Guardar y Ver Tarjetas ({detectedClips.length})
          </button>
        </div>
      </div>

      {/* Exportación de index.html autocontenido para Vercel */}
      <div className="mt-3 pt-1 flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-zinc-400">
          <span className="font-semibold text-zinc-200">Código Autocontenido (Vercel):</span>{' '}
          Descarga o copia un solo archivo <code className="text-[#25f4ee] font-mono">index.html</code> con tus clips actuales listos.
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopyStandaloneHtml}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
              copiedHtmlCode
                ? 'bg-emerald-500 text-zinc-950 font-bold'
                : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-white/10'
            }`}
          >
            {copiedHtmlCode ? '✅ HTML Copiado' : 'Copiar index.html'}
          </button>
          <button
            type="button"
            onClick={handleDownloadStandaloneHtml}
            className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#25f4ee]/15 hover:bg-[#25f4ee]/25 border border-[#25f4ee]/40 text-xs font-semibold text-[#25f4ee] transition-colors cursor-pointer whitespace-nowrap"
          >
            ⬇ Descargar index.html
          </button>
        </div>
      </div>
    </section>
  );
};
