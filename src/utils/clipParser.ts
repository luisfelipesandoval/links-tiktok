export interface ClipOption {
  label: string;
  description: string;
  hashtags: string[];
}

export interface ClipItem {
  id: string;
  number: string;
  title: string;
  description: string;
  hashtags: string[];
  options?: ClipOption[];
  copiedCount?: number;
  lastCopiedAt?: number;
}

export const SAMPLE_PASTE_TEXT = `==================================================
CLIP 191 - ¡CAJA DE COLINOS CON ARAÑA! ("¿POR QUÉ MIENTES SI ACÁ NO HAY NADA?")
==================================================

Opción 1:
¡Quiso sorprenderla en plena calle con una caja vacía de pasta dental diciendo que había una araña! 🕷️📦😅 Karolina la abrió al instante: "¿Por qué mientes si acá no hay nada?" 😂🔥

#Karolina #CallePeru #HumorPeruano #ViralPeru #TikTokPeru

Opción 2:
Intentó meterle floro con una caja amarilla de colinos en plena repartición 🕷️📦🤣 ¡No se la dejaron pasar ni medio segundo! 💥✨

#Karolina #Comedia #EnVivo #PeruViral #Peru`;

export const DEFAULT_CLIPS: ClipItem[] = [
  {
    id: 'clip-191',
    number: '191',
    title: '¡CAJA DE COLINOS CON ARAÑA! ("¿POR QUÉ MIENTES SI ACÁ NO HAY NADA?")',
    description:
      '¡Quiso sorprenderla en plena calle con una caja vacía de pasta dental diciendo que había una araña! 🕷️📦😅 Karolina la abrió al instante: "¿Por qué mientes si acá no hay nada?" 😂🔥',
    hashtags: ['#Karolina', '#CallePeru', '#HumorPeruano', '#ViralPeru', '#TikTokPeru'],
    options: [
      {
        label: 'Opción 1',
        description:
          '¡Quiso sorprenderla en plena calle con una caja vacía de pasta dental diciendo que había una araña! 🕷️📦😅 Karolina la abrió al instante: "¿Por qué mientes si acá no hay nada?" 😂🔥',
        hashtags: ['#Karolina', '#CallePeru', '#HumorPeruano', '#ViralPeru', '#TikTokPeru'],
      },
      {
        label: 'Opción 2',
        description:
          'Intentó meterle floro con una caja amarilla de colinos en plena repartición 🕷️📦🤣 ¡No se la dejaron pasar ni medio segundo! 💥✨',
        hashtags: ['#Karolina', '#Comedia', '#EnVivo', '#PeruViral', '#Peru'],
      },
    ],
    copiedCount: 0,
  },
];

// Matches decorative separator lines like ====, ----, ____, ****, ────, ━━━━, ~~~~
const SEPARATOR_LINE_RE = /^[\s=\-_*─━═~•·+|/\\#]{3,}$/;

// Matches explicit CLIP header lines:
// e.g. "CLIP 191 - Título", "**CLIP 191: Título**", "🎬 Clip #191 — Título", "CLIP 191"
const CLIP_HEADER_RE =
  /^(?:[\p{Emoji}\p{Extended_Pictographic}\s>*#•·\-–—|]*?)clip\s*#?\s*(\d+)(?:\s*[-–—:.)|]\s*(.*))?$/iu;

// Matches standalone numbered clip header when not an "Opción N" line:
// e.g. "191 - Título del clip" or "#191 - Título"
const NUMBERED_HEADER_RE =
  /^(?:[*#>\s]*?)#?(\d{1,5})\s*[-–—:|)]\s+(.+)$/u;

// Matches option headers inside a clip:
// e.g. "Opción 1:", "Opcion 2:", "**Opción 1:**", "Option 1 - Corta:", "🔹 Opción 2:"
const OPTION_HEADER_RE =
  /^(?:[\p{Emoji}\p{Extended_Pictographic}\s>*#•·\-–—|]*?)(?:opci[oó]n|option)\s*(\d+)?\s*(?:[-–—:|.]\s*(.*))?$/iu;

// Matches a line that consists ONLY of hashtags (and spaces/commas)
const HASHTAG_ONLY_LINE_RE = /^(?:#[\p{L}\p{N}_]+[\s,]*)+$/u;

export function isDecorativeSeparator(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed) return false;
  // Don't treat a hashtag line like "#Peru #Viral" as a separator
  if (/#[\p{L}\p{N}_]+/u.test(trimmed)) return false;
  return SEPARATOR_LINE_RE.test(trimmed);
}

export function cleanDecorativeMarkdown(text: string): string {
  return text
    .replace(/^[=*_\-#─━═~>\s]+/, '')
    .replace(/[=*_─━═~]+$/, '')
    .replace(/\*\*/g, '')
    .trim();
}

export function extractHashtagsFromText(text: string): string[] {
  const matches = text.match(/#[\p{L}\p{N}_]+/gu);
  if (!matches) return [];
  const unique: string[] = [];
  for (const tag of matches) {
    if (!unique.includes(tag)) {
      unique.push(tag);
    }
  }
  return unique;
}

export function normalizeHashtags(
  tags: string[] | string | undefined,
  textToExtractFrom?: string
): string[] {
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
    extracted = extractHashtagsFromText(textToExtractFrom);
  }

  const unique: string[] = [];
  for (const tag of extracted) {
    if (!unique.includes(tag)) {
      unique.push(tag);
    }
  }
  return unique;
}

export function extractClipNumber(title: string, fallbackIndex: number): string {
  const match = title.match(/(?:clip\s*#?\s*|#)(\d+)/i) || title.match(/^(\d+)\b/);
  return match ? match[1] : String(fallbackIndex);
}

export function stripLeadingClipNumber(title: string, clipNumber: string): string {
  const cleaned = cleanDecorativeMarkdown(title);
  const withoutPrefix = cleaned
    .replace(new RegExp(`^clip\\s*#?\\s*${clipNumber}\\s*[-–—:.)|]*\\s*`, 'i'), '')
    .replace(new RegExp(`^#?${clipNumber}\\s*[-–—:.)|]+\\s*`, 'i'), '')
    .trim();
  return withoutPrefix || `Clip ${clipNumber}`;
}

export function getClipOptions(clip: ClipItem): ClipOption[] {
  if (Array.isArray(clip.options) && clip.options.length > 0) {
    return clip.options;
  }
  return [
    {
      label: 'Opción 1',
      description: clip.description,
      hashtags: clip.hashtags || [],
    },
  ];
}

export function getActiveClipOption(clip: ClipItem, optionIndex = 0): ClipOption {
  const opts = getClipOptions(clip);
  const safeIdx = Math.min(Math.max(0, optionIndex), opts.length - 1);
  return opts[safeIdx];
}

export function formatFullClipboardText(
  clip: Pick<ClipItem, 'description' | 'hashtags'>
): string {
  const cleanDesc = (clip.description || '').trim();
  const tagsLine = (clip.hashtags || []).join(' ').trim();
  if (!tagsLine) return cleanDesc;
  if (cleanDesc.endsWith(tagsLine)) {
    return cleanDesc;
  }
  return `${cleanDesc}\n\n${tagsLine}`;
}

function splitOptionBodyAndHashtags(rawLines: string[]): {
  description: string;
  hashtags: string[];
} {
  const nonSeparatorLines = rawLines
    .map((l) => l.trim())
    .filter((l) => !isDecorativeSeparator(l));

  const descLines: string[] = [];
  const collectedTags: string[] = [];

  for (const line of nonSeparatorLines) {
    if (!line) {
      // Preserve single paragraph break inside description if we already have text
      if (descLines.length > 0 && descLines[descLines.length - 1] !== '') {
        descLines.push('');
      }
      continue;
    }

    if (HASHTAG_ONLY_LINE_RE.test(line)) {
      const tags = extractHashtagsFromText(line);
      for (const t of tags) {
        if (!collectedTags.includes(t)) collectedTags.push(t);
      }
      continue;
    }

    descLines.push(line);
  }

  // Trim trailing empty lines
  while (descLines.length > 0 && descLines[descLines.length - 1] === '') {
    descLines.pop();
  }

  let description = descLines.join('\n').trim();

  // If no dedicated hashtag line was found, extract trailing inline hashtags from description
  if (collectedTags.length === 0 && description) {
    const trailingTagsMatch = description.match(/((?:\s*#[\p{L}\p{N}_]+)+)\s*$/u);
    if (trailingTagsMatch) {
      const inlineTags = extractHashtagsFromText(trailingTagsMatch[1]);
      for (const t of inlineTags) {
        if (!collectedTags.includes(t)) collectedTags.push(t);
      }
      const stripped = description.slice(0, trailingTagsMatch.index).trim();
      if (stripped) {
        description = stripped;
      }
    }
  }

  return {
    description,
    hashtags: collectedTags,
  };
}

function parseOptionsFromClipBody(bodyLines: string[]): ClipOption[] {
  const cleanedLines = bodyLines.filter((l) => !isDecorativeSeparator(l));

  const optionBuckets: Array<{ label: string; lines: string[] }> = [];
  let currentBucket: { label: string; lines: string[] } | null = null;
  let preambleLines: string[] = [];

  for (const rawLine of cleanedLines) {
    const trimmed = rawLine.trim();
    const optMatch = trimmed.match(OPTION_HEADER_RE);

    if (optMatch) {
      if (currentBucket) {
        optionBuckets.push(currentBucket);
      }
      const optNum = optMatch[1] || String(optionBuckets.length + 1);
      const inlineContent = (optMatch[2] || '').trim();
      currentBucket = {
        label: `Opción ${optNum}`,
        lines: inlineContent ? [inlineContent] : [],
      };
    } else if (currentBucket) {
      currentBucket.lines.push(rawLine);
    } else {
      preambleLines.push(rawLine);
    }
  }

  if (currentBucket) {
    optionBuckets.push(currentBucket);
  }

  // If explicit Opción 1 / Opción 2 blocks were found, build one ClipOption per block
  if (optionBuckets.length > 0) {
    const builtOptions: ClipOption[] = [];
    optionBuckets.forEach((bucket, idx) => {
      const { description, hashtags } = splitOptionBodyAndHashtags(bucket.lines);
      if (description || hashtags.length > 0) {
        builtOptions.push({
          label: bucket.label || `Opción ${idx + 1}`,
          description: description || hashtags.join(' '),
          hashtags,
        });
      }
    });
    if (builtOptions.length > 0) {
      return builtOptions;
    }
  }

  // Otherwise treat the entire body as a single clean option
  const { description, hashtags } = splitOptionBodyAndHashtags(preambleLines);
  if (!description && hashtags.length === 0) {
    return [];
  }
  return [
    {
      label: 'Opción 1',
      description: description || hashtags.join(' '),
      hashtags,
    },
  ];
}

export function parseClipsInput(rawInput: string): ClipItem[] {
  const trimmed = rawInput.trim();
  if (!trimmed) return [];

  // 1. JSON format support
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
          item.title ??
            item.titulo ??
            item.name ??
            item.nombre ??
            `Clip ${item.number ?? item.numero ?? idx + 1}`
        ).trim();
        const num = String(
          item.number ?? item.numero ?? extractClipNumber(rawTitle, idx + 1)
        );
        const cleanTitle = stripLeadingClipNumber(rawTitle, num);

        let options: ClipOption[] | undefined;
        if (Array.isArray(item.options) && item.options.length > 0) {
          options = (item.options as Array<Record<string, unknown>>)
            .map((opt, oIdx) => {
              const desc = String(opt.description ?? opt.descripcion ?? '').trim();
              const tags = normalizeHashtags(
                (opt.hashtags ?? opt.tags) as string[] | string | undefined,
                desc
              );
              return {
                label: String(opt.label ?? `Opción ${oIdx + 1}`).trim(),
                description: desc,
                hashtags: tags,
              };
            })
            .filter((o) => o.description || o.hashtags.length > 0);
        }

        let rawDesc = String(
          item.description ??
            item.descripcion ??
            item.text ??
            item.texto ??
            item.caption ??
            options?.[0]?.description ??
            ''
        ).trim();

        const rawTags = (item.hashtags ?? item.tags ?? item.etiquetas) as
          | string[]
          | string
          | undefined;
        const hashtags =
          options && options[0]
            ? options[0].hashtags
            : normalizeHashtags(rawTags, rawDesc);

        if (!rawTags && !options && rawDesc) {
          const stripped = rawDesc.replace(/(?:\s*#[\p{L}\p{N}_]+)+\s*$/u, '').trim();
          if (stripped) rawDesc = stripped;
        }

        const primaryDesc = options?.[0]?.description || rawDesc || cleanTitle;

        results.push({
          id: String(item.id ?? `clip-${num}-${idx}`),
          number: num,
          title: cleanTitle,
          description: primaryDesc,
          hashtags,
          options:
            options && options.length > 0
              ? options
              : [{ label: 'Opción 1', description: primaryDesc, hashtags }],
          copiedCount: Number(item.copiedCount ?? 0),
        });
      });

      if (results.length > 0) return results;
    } catch {
      // Fall through to structured plain-text parser
    }
  }

  // 2. Structured plain-text parser (handles ====, CLIP 191 - ..., Opción 1:, Opción 2:, hashtags)
  const rawLines = trimmed.split(/\r?\n/);

  interface RawClipSection {
    number: string;
    title: string;
    bodyLines: string[];
  }

  const sections: RawClipSection[] = [];
  let currentSection: RawClipSection | null = null;

  for (const rawLine of rawLines) {
    const line = rawLine.trim();

    // Completely ignore decorative separator lines (e.g. ========================)
    if (isDecorativeSeparator(line)) {
      continue;
    }

    if (!line) {
      if (currentSection) {
        currentSection.bodyLines.push('');
      }
      continue;
    }

    // Check explicit "CLIP 191 - ..." header first
    const clipMatch = line.match(CLIP_HEADER_RE);
    if (clipMatch) {
      if (currentSection) {
        sections.push(currentSection);
      }
      const num = clipMatch[1];
      const rawTitlePart = cleanDecorativeMarkdown(clipMatch[2] || '');
      currentSection = {
        number: num,
        title: rawTitlePart || `Clip ${num}`,
        bodyLines: [],
      };
      continue;
    }

    // Check numbered clip header like "191 - Título" ONLY if it is NOT an Option line and NOT a hashtag line
    if (!OPTION_HEADER_RE.test(line) && !HASHTAG_ONLY_LINE_RE.test(line)) {
      const numMatch = line.match(NUMBERED_HEADER_RE);
      if (numMatch && !currentSection) {
        const num = numMatch[1];
        const rawTitlePart = cleanDecorativeMarkdown(numMatch[2] || '');
        currentSection = {
          number: num,
          title: rawTitlePart || `Clip ${num}`,
          bodyLines: [],
        };
        continue;
      }
    }

    if (!currentSection) {
      // Fallback if user pasted text with no CLIP header at all
      const num = extractClipNumber(line, sections.length + 1);
      const cleanFirst = cleanDecorativeMarkdown(line);
      currentSection = {
        number: num,
        title: stripLeadingClipNumber(cleanFirst, num),
        bodyLines: [],
      };
    } else {
      currentSection.bodyLines.push(rawLine);
    }
  }

  if (currentSection) {
    sections.push(currentSection);
  }

  const parsedClips: ClipItem[] = [];
  const timestampSuffix = Date.now().toString(36);

  sections.forEach((sec, idx) => {
    const options = parseOptionsFromClipBody(sec.bodyLines);

    // If a clip header had no body lines (e.g. user pasted just 1 line), use the title cleanly
    if (options.length === 0) {
      if (!sec.title || isDecorativeSeparator(sec.title)) return;
      const fallbackTags = extractHashtagsFromText(sec.title);
      const cleanDesc =
        sec.title.replace(/(?:\s*#[\p{L}\p{N}_]+)+\s*$/u, '').trim() || sec.title;
      parsedClips.push({
        id: `clip-${sec.number}-${idx}-${timestampSuffix}`,
        number: sec.number,
        title: sec.title,
        description: cleanDesc,
        hashtags: fallbackTags,
        options: [
          {
            label: 'Opción 1',
            description: cleanDesc,
            hashtags: fallbackTags,
          },
        ],
        copiedCount: 0,
      });
      return;
    }

    const primary = options[0];
    parsedClips.push({
      id: `clip-${sec.number}-${idx}-${timestampSuffix}`,
      number: sec.number,
      title: sec.title,
      description: primary.description,
      hashtags: primary.hashtags,
      options,
      copiedCount: 0,
    });
  });

  return parsedClips;
}

export function filterClips(clips: ClipItem[], query: string): ClipItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return clips;

  return clips.filter((clip) => {
    const inNumber =
      clip.number.toLowerCase().includes(q) ||
      `clip ${clip.number}`.toLowerCase().includes(q) ||
      `#${clip.number}`.toLowerCase().includes(q);
    const inTitle = clip.title.toLowerCase().includes(q);
    const inDesc = clip.description.toLowerCase().includes(q);
    const inTags = (clip.hashtags || []).some((tag) =>
      tag.toLowerCase().includes(q)
    );
    const inOptions = (clip.options || []).some(
      (opt) =>
        opt.description.toLowerCase().includes(q) ||
        opt.hashtags.some((t) => t.toLowerCase().includes(q))
    );
    return inNumber || inTitle || inDesc || inTags || inOptions;
  });
}
