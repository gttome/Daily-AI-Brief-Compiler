import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const source = readFileSync(new URL('../edition-audio/player/reader.js', import.meta.url), 'utf8');
const start = source.indexOf('function rememberCompanionSeek(){');
const end = source.indexOf('function restore(wasPlaying)', start);
assert.ok(start >= 0 && end > start);

// Exercise the reader callbacks without requesting audio or microphone access.
function fixture(from, flags = {}) {
  const events = {}, saved = [], jumps = [];
  const audio = {
    currentTime: from, paused: true, ended: false, seeking: false,
    play() { this.paused = false; return Promise.resolve(); },
    addEventListener(name, callback) { events[name] = callback; }
  };
  const build = new Function('audio', 'saved', 'jumps', 'flags', `
    let state='external', stoppedSourceTime=audio.currentTime, countdownHeld=true;
    let { pendingSeek=null, articleRun=null, yielded=false }=flags;
    if(flags.state)state=flags.state;
    function cancelTimeReport(){}
    function persist(){saved.push(stoppedSourceTime??audio.currentTime)}
    function seekRecording(t){jumps.push(t)}
    ${source.slice(start,end)}
    return { resumePlayback, bookmark:()=>stoppedSourceTime };
  `);
  return { ...build(audio, saved, jumps, flags), audio, saved, jumps, events };
}

test('Continue respects a completed native seek, including backwards and zero', () => {
  for(const [from, to] of [[15.56201,80.021477],[73.613115,116.713075],[60,3],[30,0]]) {
    const f=fixture(from);
    f.audio.currentTime=to;
    f.events.seeked();
    assert.equal(f.audio.paused,true);
    assert.deepEqual(f.saved,[to]);
    f.resumePlayback();
    assert.deepEqual(f.jumps,[]);
    assert.equal(f.audio.paused,false);
  }
});

test('Continue between seeking and seeked uses the pending native position', () => {
  const f=fixture(10);
  f.audio.currentTime=66;
  f.audio.seeking=true;
  f.resumePlayback();
  f.audio.seeking=false;
  f.events.seeked();
  assert.deepEqual(f.jumps,[]);
  assert.deepEqual(f.saved,[66]);
  assert.equal(f.audio.paused,false);
});

test('ordinary Stop retains its bookmark without a native seek', () => {
  const f=fixture(55);
  f.audio.currentTime=56;
  f.resumePlayback();
  assert.deepEqual(f.jumps,[55]);
});

test('unrelated media and controlled operations cannot replace a saved offset', () => {
  for(const flags of [{state:'brief'},{yielded:true},{articleRun:{}},{pendingSeek:{}},
    {ended:true},{error:{}},{currentTime:NaN}]) {
    const f=fixture(10,flags);
    Object.assign(f.audio,{currentTime:22},flags);
    f.events.seeked();
    assert.equal(f.bookmark(),10);
    assert.deepEqual(f.saved,[]);
  }
});
