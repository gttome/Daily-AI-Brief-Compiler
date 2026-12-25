import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const source = readFileSync(new URL('../edition-audio/player/reader.js', import.meta.url), 'utf8');
const helper = source.match(/function chapterOptions\(chapters\)\{[\s\S]*?\n\}/)[0];
class Option {
  constructor(text, value) { this.text = text; this.value = String(value); }
}
const menu = new Function('Option', 'return ' + helper)(Option);

test('Top 10 closes the menu without changing jump targets or playback order', () => {
  const ranks = Array.from({length: 10}, (_, i) => ({title: 'Rank ' + (i+1), trend: i+1}));
  const chapters = Object.freeze([
    {title: 'Story', article: 1, source: {file: 'licensed.mp3'}},
    {title: 'Watchlist'}, ...ranks, {title: 'Takeaway'}, {title: 'About'}
  ]);
  const options = menu(chapters);
  assert.deepEqual(options.slice(-10).map(o => o.text), ranks.map(r => r.title));
  assert.deepEqual(options.slice(0,4).map(o => o.text), ['Read article · Story','Watchlist','Takeaway','About']);
  assert.deepEqual(options.map(o => Number(o.value)), [0,1,12,13,2,3,4,5,6,7,8,9,10,11]);
  assert.match(source, /chapter\.replaceChildren\(\.\.\.chapterOptions\(ed\.chapters\)\)/);
  assert.match(source, /const selected=Number\(chapter\.value\)/);
});

test('an edition without ranked chapters retains its menu and rights labels', () => {
  const options = menu([{title: 'Summary', article: 1}, {title: 'Sources'}]);
  assert.deepEqual(options.map(o => [o.text,o.value]), [['Summary','0'],['Sources','1']]);
});
