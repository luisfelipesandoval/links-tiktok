import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseClipsInput,
  filterClips,
  formatFullClipboardText,
  SAMPLE_PASTE_TEXT,
  DEFAULT_CLIPS,
} from './clipParser';
import {
  AUTHORIZED_EMAIL,
  isAuthorizedUserEmail,
  getNextSequentialIndex,
  getPrevSequentialIndex,
  findFirstPendingClipIndex,
} from './sequentialQueue';

test('parseClipsInput parses exact user format with ==== lines and Opción 1 / Opción 2 cleanly', () => {
  const parsed = parseClipsInput(SAMPLE_PASTE_TEXT);

  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].number, '191');
  assert.equal(
    parsed[0].title,
    '¡CAJA DE COLINOS CON ARAÑA! ("¿POR QUÉ MIENTES SI ACÁ NO HAY NADA?")'
  );
  assert.equal(parsed[0].options?.length, 2);

  // Opción 1
  assert.equal(parsed[0].options?.[0].label, 'Opción 1');
  assert.match(parsed[0].options?.[0].description || '', /^¡Quiso sorprenderla/);
  assert.doesNotMatch(parsed[0].options?.[0].description || '', /====|Opción 1/);
  assert.deepEqual(parsed[0].options?.[0].hashtags, [
    '#Karolina',
    '#CallePeru',
    '#HumorPeruano',
    '#ViralPeru',
    '#TikTokPeru',
  ]);

  // Opción 2
  assert.equal(parsed[0].options?.[1].label, 'Opción 2');
  assert.match(parsed[0].options?.[1].description || '', /^Intentó meterle floro/);
  assert.doesNotMatch(parsed[0].options?.[1].description || '', /====|Opción 2/);
  assert.deepEqual(parsed[0].options?.[1].hashtags, [
    '#Karolina',
    '#Comedia',
    '#EnVivo',
    '#PeruViral',
    '#Peru',
  ]);
});

test('parseClipsInput parses multiple consecutive CLIP blocks with separators without creating ghost clips', () => {
  const multiClipText = `${SAMPLE_PASTE_TEXT}

==================================================
CLIP 192 - REACCIÓN INESPERADA EN VIVO
==================================================

Opción 1:
No vas a creer lo que respondió frente a todos 😱🔥

#Karolina #Peru #ViralPeru #TikTokPeru #Humor

Opción 2:
Se quedó sin palabras en pleno directo 😂💥

#Comedia #Viral #EnVivo #Peru #Fyp`;

  const parsed = parseClipsInput(multiClipText);
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].number, '191');
  assert.equal(parsed[1].number, '192');
  assert.equal(parsed[1].title, 'REACCIÓN INESPERADA EN VIVO');
  assert.equal(parsed[1].options?.length, 2);
  assert.equal(parsed[1].options?.[1].hashtags.length, 5);
});

test('parseClipsInput parses JSON array of clips', () => {
  const jsonInput = JSON.stringify([
    {
      number: 71,
      title: 'Clip 71 - Lávate tu calzón',
      description: 'Momento épico del stream en vivo.',
      hashtags: ['#humor', '#clips', '#tiktok', '#viral', '#fyp'],
    },
  ]);

  const parsed = parseClipsInput(jsonInput);
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].number, '71');
  assert.equal(parsed[0].title, 'Lávate tu calzón');
  assert.equal(parsed[0].hashtags.length, 5);
});

test('filterClips filters by clip number, title, option description, or hashtag', () => {
  const byNum = filterClips(DEFAULT_CLIPS, '191');
  assert.equal(byNum.length, 1);
  assert.equal(byNum[0].number, '191');

  const byOption2Text = filterClips(DEFAULT_CLIPS, 'floro');
  assert.equal(byOption2Text.length, 1);

  const byHashtag = filterClips(DEFAULT_CLIPS, '#Comedia');
  assert.equal(byHashtag.length, 1);
});

test('formatFullClipboardText combines description and hashtags cleanly without symbols', () => {
  const text = formatFullClipboardText({
    description: '¡Qué clip tan brutal!',
    hashtags: ['#Karolina', '#CallePeru', '#HumorPeruano', '#ViralPeru', '#TikTokPeru'],
  });

  assert.equal(
    text,
    '¡Qué clip tan brutal!\n\n#Karolina #CallePeru #HumorPeruano #ViralPeru #TikTokPeru'
  );
});

test('isAuthorizedUserEmail strictly allows only chat.gpt.sandoval@gmail.com', () => {
  assert.equal(isAuthorizedUserEmail(AUTHORIZED_EMAIL), true);
  assert.equal(isAuthorizedUserEmail('CHAT.GPT.SANDOVAL@GMAIL.COM '), true);
  assert.equal(isAuthorizedUserEmail('otro.usuario@gmail.com'), false);
  assert.equal(isAuthorizedUserEmail(null), false);
});

test('sequential queue advances cleanly and wraps around', () => {
  assert.equal(getNextSequentialIndex(0, 6), 1);
  assert.equal(getNextSequentialIndex(1, 6), 2);
  assert.equal(getNextSequentialIndex(5, 6), 0);
  assert.equal(getPrevSequentialIndex(0, 6), 5);

  const sample = [
    { ...DEFAULT_CLIPS[0], copiedCount: 1 },
    { ...DEFAULT_CLIPS[0], id: 'clip-192', number: '192', copiedCount: 0 },
  ];
  assert.equal(findFirstPendingClipIndex(sample), 1);
});
