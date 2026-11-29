export interface ClipItem {
  id: string;
  number: string;
  title: string;
  description: string;
  hashtags: string[];
  copiedCount?: number;
  lastCopiedAt?: number;
}

export const DEFAULT_CLIPS: ClipItem[] = [
  {
    id: 'clip-71',
    number: '71',
    title: 'Clip 71 - Lávate tu calzón',
    description: '¡No puedo creer que dijo eso en pleno directo! 😂 La reacción del chat no tiene precio cuando empieza a hablar de tareas básicas de la casa.',
    hashtags: ['#clips', '#humor', '#streamer', '#momentosdivertidos', '#fyp'],
    copiedCount: 0,
  },
  {
    id: 'clip-72',
    number: '72',
    title: 'Clip 72 - El susto del siglo en directo',
    description: 'Casi rompe el micrófono del grito que pegó 😱 ¿Alguna vez te asustaron así mientras jugabas de madrugada? Miren hasta el final.',
    hashtags: ['#gaming', '#susto', '#clipsdivertidos', '#twitchclips', '#parati'],
    copiedCount: 0,
  },
  {
    id: 'clip-73',
    number: '73',
    title: 'Clip 73 - Consejo millonario de madrugada',
    description: 'A las 3 AM salen las verdades más duras 💡 Escuchen bien este consejo porque aplica para cualquiera que esté empezando a crear contenido hoy.',
    hashtags: ['#motivacion', '#creadores', '#podcastclips', '#consejos', '#viral'],
    copiedCount: 0,
  },
  {
    id: 'clip-74',
    number: '74',
    title: 'Clip 74 - Debate intenso sobre comida callejera',
    description: '¿Tacos de pastor o asada? 🌮 Se armó la discusión más seria de todo el stream y nadie quería dar su brazo a torcer.',
    hashtags: ['#comida', '#debate', '#humorlatino', '#streamers', '#tiktokclips'],
    copiedCount: 0,
  },
  {
    id: 'clip-75',
    number: '75',
    title: 'Clip 75 - Karma instantáneo en partida clasificatoria',
    description: 'Por festejar antes de tiempo le pasó lo peor que te puede pasar en el último segundo 💀 El silencio incómodo después lo dice todo.',
    hashtags: ['#karma', '#fails', '#gamer', '#epicfail', '#fypシ'],
    copiedCount: 0,
  },
  {
    id: 'clip-76',
    number: '76',
    title: 'Clip 76 - Anécdota del primer trabajo',
    description: 'Todos tuvimos un primer día desastroso pero esto supera cualquier historia 😂 ¿Cuál fue tu peor error en tu primer día de trabajo?',
    hashtags: ['#anecdotas', '#storytime', '#risas', '#clipsespanol', '#parati'],
    copiedCount: 0,
  },
];

const DEFAULT_HASHTAGS = ['#clips', '#tiktok', '#viral', '#fyp', '#parati'];

export function normalizeHashtags(tags: string[] | string | undefined, textToExtractFrom?: string): string[] {
  let extracted: string[] = [];

  if (Array.isArray(tags)) {
    extracted = tags
      .map((t) => String(t).trim())
      .filter(Boolean)
      .map((t) => (t.startsWith('#') ? t : `#${t}`));
  } else if (typeof tags === 'string' && tags.trim()) {
    extracted = tags
      .split(/[\s,]+/)
      .map((t) => t.trim())
      .filter(Boolean)
      .map((t) => (t.startsWith('#') ? t : `#${t}`));
  }

  if (extracted.length === 0 && textToExtractFrom) {
    const matches = textToExtractFrom.match(/#[\p{L}\p{N}_]+/gu);
    if (matches) {
      extracted = matches;
    }
  }

  // Deduplicate keeping order
  const unique: string[] = [];
  for (const tag of extracted) {
    if (!unique.includes(tag)) {
      unique.push(tag);
    }
  }

  // Fill up to 5 hashtags if fewer than 5 so every clip card has 5 hashtags as requested
  for (const fallback of DEFAULT_HASHTAGS) {
    if (unique.length >= 5) break;
    if (!unique.includes(fallback)) {
      unique.push(fallback);
    }
  }

  return unique;
}

export function extractClipNumber(title: string, fallbackIndex: number): string {
  const match = title.match(/(?:clip\s*#?\s*|#)(\d+)/i) || title.match(/^(\d+)\b/);
  return match ? match[1] : String(fallbackIndex);
}

export function formatFullClipboardText(clip: Pick<ClipItem, 'description' | 'hashtags'>): string {
  const cleanDesc = clip.description.trim();
  const tagsLine = clip.hashtags.join(' ').trim();
  if (!tagsLine) return cleanDesc;
  // Avoid duplicating hashtags if description already ends with the exact hashtag string
  if (cleanDesc.endsWith(tagsLine)) {
    return cleanDesc;
  }
  return `${cleanDesc}\n\n${tagsLine}`;
}

export function parseClipsInput(rawInput: string): ClipItem[] {
  const trimmed = rawInput.trim();
  if (!trimmed) return [];

  // 1. Try JSON parsing first
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed);
      const list = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed.clips)
          ? parsed.clips
          : [parsed];

      const results: ClipItem[] = [];
      list.forEach((item: Record<string, unknown>, idx: number) => {
        if (!item || typeof item !== 'object') return;
        const rawTitle = String(
          item.title ?? item.titulo ?? item.name ?? item.nombre ?? `Clip ${item.number ?? item.numero ?? idx + 1}`
        ).trim();
        let rawDesc = String(
          item.description ?? item.descripcion ?? item.text ?? item.texto ?? item.caption ?? ''
        ).trim();

        const rawTags = (item.hashtags ?? item.tags ?? item.etiquetas) as string[] | string | undefined;
        const hashtags = normalizeHashtags(rawTags, rawDesc);

        // Strip trailing inline hashtags from description if they were extracted from it
        if (!rawTags && rawDesc) {
          const stripped = rawDesc.replace(/(?:\s*#[\p{L}\p{N}_]+)+\s*$/u, '').trim();
          if (stripped) rawDesc = stripped;
        }

        const num = String(item.number ?? item.numero ?? extractClipNumber(rawTitle, idx + 1));
        const normalizedTitle = /clip\s*\d+/i.test(rawTitle)
          ? rawTitle
          : `Clip ${num} - ${rawTitle}`;

        results.push({
          id: String(item.id ?? `clip-${num}-${idx}`),
          number: num,
          title: normalizedTitle,
          description: rawDesc || normalizedTitle,
          hashtags,
          copiedCount: Number(item.copiedCount ?? 0),
        });
      });

      if (results.length > 0) return results;
    } catch {
      // Fall through to plain text parser
    }
  }

  // 2. Plain-text / Multi-clip block parsing
  // Supports separating clips by blank lines, "---", or lines starting with "Clip <num>"
  const lines = trimmed.split(/\r?\n/);
  const blocks: string[][] = [];
  let currentBlock: string[] = [];

  for (const line of lines) {
    const cleanLine = line.trim();
    if (/^---+$/.test(cleanLine)) {
      if (currentBlock.length > 0) {
        blocks.push(currentBlock);
        currentBlock = [];
      }
      continue;
    }

    const isNewClipHeader = /^(?:clip\s*#?\s*\d+|#\d+\s*[-:.]|\d+\s*[-.)]\s+)/i.test(cleanLine);
    if (isNewClipHeader && currentBlock.length > 0) {
      blocks.push(currentBlock);
      currentBlock = [cleanLine];
    } else if (cleanLine === '') {
      if (currentBlock.length > 1) {
        blocks.push(currentBlock);
        currentBlock = [];
      }
    } else {
      currentBlock.push(cleanLine);
    }
  }
  if (currentBlock.length > 0) {
    blocks.push(currentBlock);
  }

  return blocks.map((blockLines, idx) => {
    const firstLine = blockLines[0] || `Clip ${idx + 1}`;
    let title = firstLine;
    let bodyText = blockLines.slice(1).join('\n').trim();

    // If single line with a separator like "Clip 71 - Lávate tu calzón: Descripción..."
    if (!bodyText && firstLine.includes(':')) {
      const [head, ...rest] = firstLine.split(':');
      if (rest.join(':').trim()) {
        title = head.trim();
        bodyText = rest.join(':').trim();
      }
    } else if (!bodyText) {
      bodyText = firstLine;
    }

    const num = extractClipNumber(title, idx + 1);
    if (!/clip\s*\d+/i.test(title)) {
      title = `Clip ${num} - ${title.replace(/^\d+\s*[-.)]\s*/, '')}`;
    }

    const hashtags = normalizeHashtags(undefined, bodyText);
    const cleanedDesc = bodyText.replace(/(?:\s*#[\p{L}\p{N}_]+)+\s*$/u, '').trim() || bodyText;

    return {
      id: `clip-${num}-${idx}-${Date.now().toString(36)}`,
      number: num,
      title,
      description: cleanedDesc,
      hashtags,
      copiedCount: 0,
    };
  });
}

export function filterClips(clips: ClipItem[], query: string): ClipItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return clips;

  return clips.filter((clip) => {
    const inNumber = clip.number.toLowerCase().includes(q) || `clip ${clip.number}`.toLowerCase().includes(q);
    const inTitle = clip.title.toLowerCase().includes(q);
    const inDesc = clip.description.toLowerCase().includes(q);
    const inTags = clip.hashtags.some((tag) => tag.toLowerCase().includes(q));
    return inNumber || inTitle || inDesc || inTags;
  });
}
