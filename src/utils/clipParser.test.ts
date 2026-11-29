import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseClipsInput,
  filterClips,
  formatFullClipboardText,
  DEFAULT_CLIPS,
} from './clipParser';
import {
  AUTHORIZED_EMAIL,
  isAuthorizedUserEmail,
  getNextSequentialIndex,
  getPrevSequentialIndex,
  findFirstPendingClipIndex,
} from './sequentialQueue';

test('parseClipsInput parses JSON array of clips with 5 hashtags', () => {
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
  assert.equal(parsed[0].title, 'Clip 71 - Lávate tu calzón');
  assert.equal(parsed[0].hashtags.length, 5);
});

test('parseClipsInput parses plain text blocks of clips and auto-completes 5 hashtags', () => {
  const rawText = `Clip 71 - Lávate tu calzón
No puedo creer que dijo eso en vivo jajaja #humor #clips #streamer #fyp #viral

Clip 88 - Reacción inesperada
Miren la cara que pone al final del video #reaccion #gaming`;

  const parsed = parseClipsInput(rawText);
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].number, '71');
  assert.equal(parsed[0].title, 'Clip 71 - Lávate tu calzón');
  assert.equal(parsed[0].hashtags.length, 5);
  assert.equal(parsed[1].number, '88');
  assert.equal(parsed[1].hashtags.length, 5);
});

test('filterClips filters accurately by number, title keyword, or hashtag', () => {
  const byNum = filterClips(DEFAULT_CLIPS, '71');
  assert.equal(byNum.length, 1);
  assert.equal(byNum[0].number, '71');

  const byKeyword = filterClips(DEFAULT_CLIPS, 'calzón');
  assert.equal(byKeyword.length, 1);
  assert.equal(byKeyword[0].id, 'clip-71');

  const byHashtag = filterClips(DEFAULT_CLIPS, '#gaming');
  assert.equal(byHashtag.length, 1);
  assert.equal(byHashtag[0].number, '72');
});

test('formatFullClipboardText combines description and hashtags cleanly', () => {
  const text = formatFullClipboardText({
    description: '¡Qué clip tan brutal!',
    hashtags: ['#clips', '#humor', '#tiktok', '#fyp', '#viral'],
  });

  assert.equal(text, '¡Qué clip tan brutal!\n\n#clips #humor #tiktok #fyp #viral');
});

test('isAuthorizedUserEmail strictly allows only chat.gpt.sandoval@gmail.com', () => {
  assert.equal(isAuthorizedUserEmail(AUTHORIZED_EMAIL), true);
  assert.equal(isAuthorizedUserEmail('CHAT.GPT.SANDOVAL@GMAIL.COM '), true);
  assert.equal(isAuthorizedUserEmail('otro.usuario@gmail.com'), false);
  assert.equal(isAuthorizedUserEmail(null), false);
});

test('sequential queue advances 71 -> 72 -> 73 and wraps cleanly', () => {
  assert.equal(getNextSequentialIndex(0, 6), 1);
  assert.equal(getNextSequentialIndex(1, 6), 2);
  assert.equal(getNextSequentialIndex(5, 6), 0);
  assert.equal(getPrevSequentialIndex(0, 6), 5);

  const sample = [
    { ...DEFAULT_CLIPS[0], copiedCount: 1 },
    { ...DEFAULT_CLIPS[1], copiedCount: 0 },
  ];
  assert.equal(findFirstPendingClipIndex(sample), 1);
});
