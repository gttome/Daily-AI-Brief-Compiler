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
  const recordings = new Set();
  const release=receipt.audio_release;
  const remote=new Map();
  if(release){
    if(release.date!==date||!/^audio-20[0-9]{2}-[0-9]{2}-[0-9]{2}-[0-9a-f]{20}$/.test(release.tag)||
       !release.tag.startsWith('audio-'+date+'-')||!data.releaseTransitions)throw Error('Incorrect public audio release');
    const prefix='https://github.com/gttome/Daily-AI-Brief-Compiler/releases/download/'+release.tag+'/';
    if(data.choicePrompts!==prefix||!release.assets.length||release.assets.length>200)throw Error('Wrong release URL or size');
    for(const row of release.assets){
      if(!/^[a-z0-9-]+\.mp3$/.test(row.name)||!/^[a-f0-9]{64}$/.test(row.sha256)||
         !Number.isSafeInteger(row.bytes)||row.bytes<512||remote.has(prefix+row.name))throw Error('Invalid release entry');
      remote.set(prefix+row.name,row);
      files.add(prefix+row.name);
    }
  }
  const relative = file => {
    if(remote.has(file))return file;
    const u = new URL(file,root);
    if (u.origin !== root.origin || !u.pathname.startsWith(root.pathname)) throw new Error('Unexpected audio asset URL');
    return u.pathname.slice(root.pathname.length);
  };
  for (const edition of Object.values(data.versions)) {
    files.add(relative(edition.download));
    for (const chapter of edition.chapters) {
      files.add(relative(chapter.file));
      if (chapter.source?.file) {
        const file=relative(chapter.source.file);
        files.add(file);
        recordings.add(file);
      }
    }
  }
  if (receipt.article_recordings) {
    const expected=receipt.article_recordings.filter(row=>row.state==='recorded');
    if (expected.length!==receipt.source_recordings) throw new Error('Incorrect recorded article count');
    for (const edition of Object.values(data.versions)) {
      const articles=edition.chapters.filter(ch=>ch.article);
      if (articles.length!==6 || receipt.article_recordings.length!==6) throw new Error('Missing article results');
      for (const [i,ch] of articles.entries()) {
        const row=receipt.article_recordings[i];
        if (row.story_id!==ch.id || row.publisher_url!==ch.source.url || row.file!==ch.source.file ||
            (row.state==='recorded')!==Boolean(ch.source.file)) throw new Error('Incorrect recording for '+ch.id);
      }
    }
  }
  let privateManifest;
  if (receipt.private_source_recordings !== undefined) {
    const rows=receipt.article_recordings;
    const count=rows.filter(row=>row.state==='private_recorded'||row.private_recorded).length;
    const assets=receipt.private_audio_assets||[];
    if(count!==receipt.private_source_recordings || assets.length!==(count ? count+2 : 0)) throw Error('Private track count mismatch');
    if(count){
      privateManifest=assets.find(file=>file.endsWith('/manifest.json'));
      if(!privateManifest?.startsWith(dir+'private/') ||
         !/^[a-f0-9]{16}\/manifest\.json$/.test(privateManifest.slice((dir+'private/').length))) throw Error('Wrong private catalog');
      const folder=path.posix.dirname(privateManifest)+'/';
      const catalog=JSON.parse(await fs.readFile(path.join(site,privateManifest),'utf8'));
      if(catalog.version!==2 || catalog.edition!==date || catalog.tracks.length!==6 ||
         !assets.some(file=>file.startsWith(folder)&&/^player-[a-f0-9]{16}\.js$/.test(file.slice(folder.length)))) throw Error('Invalid private edition');
      for(const [i,track] of catalog.tracks.entries()){
        if(track.url!==rows[i].publisher_url || (track.size>0)!==(rows[i].state==='private_recorded'||!!rows[i].private_recorded)) throw Error('Wrong private source binding');
        if(track.size>0 && !assets.includes(folder+(i+1)+'.bin')) throw Error('Missing encrypted track');
      }
      for(const file of assets){files.add(file);recordings.add(file)}
    }
  }
  if (date >= '2026-12-08' || receipt.in_practice) {
    const rows=receipt.in_practice;
    if (!Array.isArray(rows)||rows.length!==6||new Set(rows.map(r=>r.file)).size!==6) throw Error('Expected six distinct In Practice MP3s');
    for (const edition of Object.values(data.versions)) {
      const chapters=edition.chapters.filter(c=>c.article);
      if(chapters.length!==rows.length) throw Error('Wrong companion count');
      for(const [i,ch] of chapters.entries()){
        const t=ch.source?.deepDive,r=rows[i];
        if(!t||r.story_id!==ch.id||r.publisher_url!==ch.source.url||r.file!==t.file||r.duration!==t.duration||
           !(t.duration>=120&&t.duration<=180)||!t.captions?.length||!t.prompt)throw Error('Wrong companion for '+ch.id);
        for(const asset of [t.file,t.prompt]){const file=relative(asset);files.add(file);recordings.add(file)}
      }
    }
  }
  if(data.choicePrompts||receipt.podcasts){
    const rows=receipt.podcasts;
    if(rows?.length!==6||new Set(rows.map(r=>r.file)).size!==6)throw Error('Expected six distinct podcasts');
    for(const edition of Object.values(data.versions)){
      for(const [i,c] of edition.chapters.filter(c=>c.article).entries()){
        const t=c.source.podcast,r=rows[i];
        if(!t||r.story_id!==c.id||t.file!==r.file||t.duration!==r.duration||!t.captions?.length)throw Error('Incorrect podcast for '+c.id);
        files.add(relative(t.file));recordings.add(relative(t.file));
      }
    }
    for(const key of ['intro','next','videos','unavailable','article','podcast','practice','article-podcast','article-practice','podcast-practice','article-podcast-practice']){
      files.add(relative(data.choicePrompts+key+'.mp3'));
    }
  }
  for (const file of ['reader.js','commands/speech/listener.js','media/ask.mp3']) files.add(relative(runtime+file));
  if (date < '2026-12-14') {
    files.add(relative(runtime+'media/time-voice.mp3'));
  } else {
    // Check the actual deployed loader and the exact local or shared assets it uses.
    for (const [loader, dependencies] of [
      ['commands/time-voice.js',['media/time-voice.']],
      ['commands/answers.js',['commands/model.json','commands/tf.min.js','commands/metadata.json']],
      ['commands/speech/vosk.js',['commands/speech/engine-worker.js']]
    ]) {
      const script=relative(runtime+loader);
      urls.push(script);
      const code=await fs.readFile(path.join(site,script),'utf8');
      for(const file of dependencies) {
        const matches=['','../ba11eda93c350c97/'].filter(prefix=>code.includes("readerRuntime+'"+prefix+file+"'"));
        if(matches.length!==1) throw Error('Ambiguous or missing runtime dependency '+file);
        const target=runtime+matches[0]+file;
        if(file==='media/time-voice.') {
          urls.push(relative(target+'mp3'),relative(target+'json'));
        } else {
          urls.push(relative(target));
          if(file==='commands/model.json') {
            const model=JSON.parse(await fs.readFile(path.join(site,relative(target)),'utf8'));
            for(const group of model.weightsManifest) for(const shard of group.paths)
              urls.push(relative(new URL(shard,new URL(target,root))));
          }
        }
      }
    }
  }
  for (const file of urls) {
    const res = await fetch(new URL(file,root),{signal:AbortSignal.timeout(20000)});
    if (!res.ok) throw new Error(file+' HTTP '+res.status);
    const bytes = Buffer.from(await res.arrayBuffer());
    if (file.endsWith('.html')) {
      if(privateManifest&&!bytes.toString().includes('/'+privateManifest+'"')) throw Error('Missing private player on '+file);
      if (!bytes.toString().includes('/'+catalog+'"')) throw new Error('Missing edition player at '+file);
    } else if (hash(bytes)!==hash(await fs.readFile(path.join(site,file)))) throw new Error('Invalid '+file);
  }
  const queue=[...files];
  async function checkFiles() {
    while(queue.length) {
      const file=queue.pop();
      if(remote.has(file)){
        const r=remote.get(file);
        const res=await fetch(file,{signal:AbortSignal.timeout(60000)});
        if(res.status!==200)throw Error('Audio missing '+r.name);
        const bytes=Buffer.from(await res.arrayBuffer());
        if(bytes.length!==r.bytes||hash(bytes)!==r.sha256)throw Error('Released audio mismatch '+r.name);
        continue;
      }
      if (recordings.has(file)) {
        const res=await fetch(new URL(file,root),{signal:AbortSignal.timeout(90000)});
        if (res.status!==200) throw new Error('Could not read whole recording '+file);
        const live=Buffer.from(await res.arrayBuffer());
        if (!live.length || hash(live)!==hash(await fs.readFile(path.join(site,file)))) throw new Error('Incomplete source MP3 '+file);
        continue;
      }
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
  return {date,pages:3,assets:files.size,released_mp3s:remote.size,release_tag:release?.tag,in_practice:receipt.in_practice?.length||0,source_recordings:receipt.source_recordings,private_source_recordings:receipt.private_source_recordings,article_recordings:receipt.article_recordings};
}
if (import.meta.url===pathToFileURL(process.argv[1]).href) console.log(JSON.stringify(await verifyAudio(...process.argv.slice(2))));
