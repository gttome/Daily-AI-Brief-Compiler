import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';

// Isolated callback-level regression. The browser lifecycle, prompts, rights
// and exact next-media playback remain separate staged and live checks.
const source = readFileSync(new URL('../edition-audio/player/reader.js', import.meta.url), 'utf8');
const line = source.split('\n').find(x => x.includes('audio.onended=()=>{if(serial!==id||countdownHeld||yielded)'));
assert.ok(line, 'sourceArticle natural-end callback must be located');
function complete(options, heard, kind, flags = {}) {
  const calls = [], audio = {}, heardChoices = new Set(heard);
  const args = {
    audio, serial: flags.stale ? 2 : 1, id: 1,
    countdownHeld: Boolean(flags.held), yielded: Boolean(flags.yielded),
    hasChoices: () => !flags.noChoices, heardChoices, kind,
    optionsFor: () => options, i: flags.last ? 1 : 0,
    listeningMenu: i => calls.push(['menu', i]),
    announceNext: i => calls.push(['advance', i]),
    editions: { full: { chapters: [{}, {}] } }, version: 'full',
    ask: () => calls.push(['ask']), advance: () => calls.push(['end'])
  };
  Function(...Object.keys(args), line)(...Object.values(args));
  audio.onended();
  return { calls, heard: [...heardChoices] };
}
test('only remaining choices are offered; exhausted natural companion completion advances', () => {
  assert.deepEqual(complete(['podcast','practice'], [], 'podcast').calls, [['menu',0]]);
  assert.deepEqual(complete(['podcast','practice'], ['podcast'], 'practice').calls, [['advance',0]]);
  assert.deepEqual(complete(['podcast','practice'], ['practice'], 'podcast').calls, [['advance',0]]);
  assert.deepEqual(complete(['podcast','practice','article'], ['practice'], 'podcast').calls, [['menu',0]]);
  assert.deepEqual(complete(['podcast','practice','article'], ['practice','podcast'], 'article').calls, [['advance',0]]);
});
test('stale, stopped and yielded callbacks cannot advance', () => {
  for (const flag of ['stale','held','yielded'])
    assert.deepEqual(complete(['podcast','practice'], ['podcast'], 'practice', {[flag]:true}).calls, []);
});
test('non-choice narration retains its explicit item boundary or final end', () => {
  assert.deepEqual(complete([], [], 'article', { noChoices: true }).calls, [['ask']]);
  assert.deepEqual(complete([], [], 'article', { noChoices: true, last: true }).calls, [['end']]);
});
