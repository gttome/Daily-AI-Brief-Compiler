"""Generate chapter MP3s, downloads and matching transcript offsets offline."""
import hashlib
import json
import os
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path

import numpy as np
import onnxruntime as ort
from kokoro_onnx import Kokoro
from pronunciation import spoken

RATE=24000


def mp3(raw,target):
    subprocess.run(['ffmpeg','-nostdin','-loglevel','error','-y','-f','s16le','-ar',str(RATE),'-ac','1','-i',str(raw),'-codec:a','libmp3lame','-b:a','64k',str(target)],check=True)
    duration=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',str(target)]))
    if abs(duration-raw.stat().st_size/(2*RATE))>.25:
        raise ValueError(f'invalid encoded duration for {target.name}')


class Narrator:
    def __init__(self,models,cache):
        opts=ort.SessionOptions()
        opts.intra_op_num_threads=2
        opts.inter_op_num_threads=1
        ort.disable_telemetry_events()
        session=ort.InferenceSession(str(models/'model.onnx'),sess_options=opts,providers=['CPUExecutionProvider'])
        self.engine=Kokoro.from_session(session,str(models/'voices.bin'))
        self.cache=cache
        cache.mkdir(parents=True,exist_ok=True)

    def cue(self,line):
        phrase=spoken(line)
        key=hashlib.sha256(('heart-v1-0.99\0'+phrase).encode()).hexdigest()
        path=self.cache/(key+'.pcm')
        if not path.exists():
            samples,hz=self.engine.create(phrase,voice='af_heart',speed=.99,lang='en-us')
            if hz!=RATE or not len(samples) or not np.isfinite(samples).all() or np.max(np.abs(samples))<.02:
                raise ValueError('invalid narration for '+line[:65])
            tmp=path.with_suffix('.tmp')
            tmp.write_bytes(np.int16(np.clip(samples*.93,-1,1)*32767).tobytes()+bytes(int(RATE*.32)*2))
            tmp.replace(path)
        return path.read_bytes()

    def record(self,lines,raw):
        cues=[]
        with raw.open('wb') as out:
            for line in lines:
                cues.append({'text':line,'start':out.tell()/(2*RATE)})
                out.write(self.cue(line))
        return cues


def encode(raw,dest,prefix):
    with raw.open('rb') as track:
        digest=hashlib.file_digest(track,'sha256').hexdigest()[:24]
    path=dest/(digest+'.mp3')
    if not path.exists():
        temp=raw.with_suffix('.mp3')
        mp3(raw,temp)
        shutil.copyfile(temp,path)
    return prefix+path.name


def render_sources(request,job):
    recording=Narrator(Path(request['models']),Path(request['cache']))
    for number,(key,source) in enumerate(request['sources'].items()):
        raw=job/'source.pcm'
        try:
            captions=recording.record(source['passages'],raw)
            file=encode(raw,job,request['prefix'])
            entry={'url':source['url'],'captions':captions,'file':file}
            tmp=job/'entry.tmp'
            tmp.write_text(json.dumps([key,entry]))
            tmp.replace(job/f'{number}.json')
        except (ValueError,RuntimeError,subprocess.CalledProcessError) as error:
            print(f'Source recording skipped for {key}: {error}',flush=True)


def add_sources(items,versions,dest,prefix,models,cache,temp,private_dir=None):
    sources={c['id']:c['source'] for c in items if c.get('source',{}).get('passages')}
    if not sources:
        return {}
    # Spend the existing bounded rendering time on public originals first.
    sources=dict(sorted(sources.items(),key=lambda pair:not pair[1].get('public_credit')))
    job=temp/'sources'
    job.mkdir()
    request=temp/'request.json'
    request.write_text(json.dumps(dict(sources=sources,prefix=prefix,models=str(models.resolve()),cache=str(cache.resolve()))))
    deadline=os.environ.get('READER_SOURCE_DEADLINE')
    timeout=max(0,int(deadline)-time.time()) if deadline else None
    try:
        subprocess.run([sys.executable,__file__,str(request),str(job)],check=True,timeout=timeout)
    except (subprocess.TimeoutExpired,subprocess.CalledProcessError):
        print('Source worker stopped. Keeping complete recordings and both Brief editions.',flush=True)
    verified={}
    private_files={}
    for receipt in job.glob('*.json'):
        key,entry=json.loads(receipt.read_text())
        name=entry['file'].rsplit('/',1)[-1]
        if private_dir is not None:
            target=private_dir/name
            shutil.copyfile(job/name,target)
            private_files[key]=target
            if not sources[key].get('public_credit'):
                continue
            entry['credit']=sources[key]['public_credit']
        shutil.copyfile(job/name,dest/name)
        verified[key]=entry
    for edition in versions.values():
        for chapter in edition['chapters']:
            if chapter['id'] in verified:
                chapter['source']=verified[chapter['id']]
    return private_files


def build_audio(title,items,dest,prefix,model_dir,cache,practice=None,private_dir=None):
    recording=Narrator(model_dir,cache)
    versions={}
    with tempfile.TemporaryDirectory() as work:
        temp=Path(work)
        raw=temp/'chapter.pcm'
        full=temp/'edition.pcm'
        # Fail on the exact rendered duration before spending time on edition audio.
        if practice:
            from practice import record_practice, attach_practice
            companions={key:record_practice(recording,entry,raw,dest,prefix) for key,entry in practice.items()}
        for version in ('short','full'):
            chapters=[]
            with full.open('wb') as download:
                for idx,item in enumerate(items):
                    lines=[item['title'],*item[version]]
                    if idx==0:
                        lines.insert(0,'Welcome to the '+title+'.')
                    captions=recording.record(lines,raw)
                    start=download.tell()/(2*RATE)
                    for c in captions:
                        c['start']+=start
                    chapter={k:item[k] for k in ('id','anchor','title','article','page','trend') if k in item}
                    if item.get('source'):
                        chapter['source']=dict(item['source']) if private_dir is None else {'url':item['source']['url']}
                    chapters.append(dict(chapter,start=start,paragraphs=captions,file=encode(raw,dest,prefix)))
                    with raw.open('rb') as track:
                        shutil.copyfileobj(track,download)
            versions[version]=dict(chapters=chapters,duration=full.stat().st_size/(2*RATE),download=encode(full,dest,prefix))
        del recording
        private_files=add_sources(items,versions,dest,prefix,model_dir,cache,temp,private_dir)
        if practice:
            attach_practice(versions,companions)
    return (versions,private_files) if private_dir is not None else versions


if __name__=='__main__':
    render_sources(json.loads(Path(sys.argv[1]).read_text()),Path(sys.argv[2]))
