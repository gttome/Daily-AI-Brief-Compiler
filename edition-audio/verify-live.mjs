import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';

const hash = bytes => createHash('sha256').update(bytes).digest('hex');

export async function verifyAudio(site, base, date) {
  const dir = 'briefs/' + date + '/audio/';
  const receipt = JSON.parse(await fs.readFile(path.join(site,dir,'readiness.json'),'utf8'));
  if (receipt.date !== date) throw new Error('Mismatched audio edition');
  const catalog = dir + receipt.manifest;
  const raw = await fs.readFile(path.join(site, catalog),'utf8');
  const data = JSON.parse(raw.split('\nconst readerEdition=')[1].trim().slice(0,-1));
  const runtime = JSON.parse(raw.split('\n')[0].slice('const readerRuntime='.length,-1));
  const urls = ['index.html','latest.html',dir+'../index.html',catalog,dir+'readiness.json'];
  const root = new URL(base);
  const files = new Set();
  const relative = file => {
    const u = new URL(file,root);
    if (u.origin !== root.origin || !u.pathname.startsWith(root.pathname)) throw new Error('Unexpected audio asset URL');
    return u.pathname.slice(root.pathname.length);
  };
  for (const edition of Object.values(data.versions)) {
    files.add(relative(edition.download));
    for (const chapter of edition.chapters) {
      files.add(relative(chapter.file));
      if (chapter.source?.file) files.add(relative(chapter.source.file));
    }
  }
  for (const file of ['reader.js','commands/speech/listener.js','media/ask.mp3','media/time-voice.mp3']) files.add(relative(runtime+file));
  for (const file of urls) {
    const res = await fetch(new URL(file,root),{signal:AbortSignal.timeout(20000)});
    if (!res.ok) throw new Error(file+' HTTP '+res.status);
    const bytes = Buffer.from(await res.arrayBuffer());
    if (file.endsWith('.html')) {
      if (!bytes.toString().includes('/'+catalog+'"')) throw new Error('Missing edition player at '+file);
    } else if (hash(bytes)!==hash(await fs.readFile(path.join(site,file)))) throw new Error('Invalid '+file);
  }
  const queue=[...files];
  async function checkFiles() {
    while(queue.length) {
      const file=queue.pop();
      const res=await fetch(new URL(file,root),{headers:{Range:'bytes=0-511'},signal:AbortSignal.timeout(20000)});
      if (!res.ok) throw new Error(file+' HTTP '+res.status);
      const live=Buffer.from(await res.arrayBuffer()).subarray(0,512);
      const fd=await fs.open(path.join(site,file));
      try {
        const prefix=Buffer.alloc(512);
        const {bytesRead}=await fd.read(prefix,0,512,0);
        if (!prefix.subarray(0,bytesRead).equals(live)) throw new Error('Incorrect asset '+file);
      } finally { await fd.close(); }
    }
  }
  await Promise.all(Array.from({length:4},checkFiles));
  return {date,pages:3,assets:files.size,source_recordings:receipt.source_recordings};
}
if (import.meta.url===pathToFileURL(process.argv[1]).href) console.log(JSON.stringify(await verifyAudio(...process.argv.slice(2))));
