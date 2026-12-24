import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const source = readFileSync(new URL('../edition-audio/player/commands/reader-commands.js', import.meta.url), 'utf8');
const commands = new Function(source + '\nreturn ReaderCommands;')();
const section = 'Top 10 Trending AI Topics';
const first = section + ': 1. A changing daily headline';
const titles = ['Watchlist', first, '2. A story about trending topics', 'About this brief'];

test('spoken shortcuts and full title both find the opening ranked chapter', () => {
  for (const name of ['Top ten','Top 10','trending','trending topics',section,'top ten trending a i topics',first]) {
    const cmd = commands.parse('Page ' + name);
    assert.equal(cmd.type, 'page');
    assert.deepEqual(commands.pages(cmd.value,titles,true),[1]);
    assert.deepEqual(commands.pages(cmd.value,titles),[1]);
  }
  assert.deepEqual(commands.pages('About',titles,true),[3]);
  assert.deepEqual(commands.pages('Top ten',[section],true),[0]);
});

test('unrelated titles, partial commands and other ranks cannot trigger a direct jump', () => {
  for (const title of [section + ': 10. Later', section + ': 2. Later', 'Discuss ' + first, section + ': 1.']) {
    assert.deepEqual(commands.pages('Top ten',[title],true),[]);
  }
  for (const name of ['trending topic','top','topics','page 99','top 10 today']) {
    assert.deepEqual(commands.pages(name,titles,true),[]);
  }
});

test('ambiguous exact matches remain ambiguous', () => {
  assert.deepEqual(commands.pages('trending',[first,'Trending'],true),[0,1]);
});
