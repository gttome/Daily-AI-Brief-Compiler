"""Generate chapter MP3s, downloads and matching transcript offsets offline."""
import hashlib
import json
import subprocess
import tempfile
from pathlib import Path
import numpy as np
import onnxruntime as ort
from kokoro_onnx import Kokoro
from pronunciation import spoken

RATE = 24000


def mp3(raw, target):
    subprocess.run(['ffmpeg','-nostdin','-loglevel','error','-y','-f','s16le','-ar',str(RATE),'-ac','1','-i',str(raw),'-codec:a','libmp3lame','-b:a','64k',str(target)],check=True)
    duration = float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',str(target)]))
    if abs(duration-raw.stat().st_size/(2*RATE)) > .25:
        raise ValueError(f'invalid encoded duration for {target.name}')


def build_audio(title, items, dest, prefix, model_dir, cache):
    opts=ort.SessionOptions()
    opts.intra_op_num_threads=2
    opts.inter_op_num_threads=1
    ort.disable_telemetry_events()
    engine=Kokoro.from_session(ort.InferenceSession(str(model_dir/'model.onnx'),sess_options=opts,providers=['CPUExecutionProvider']),str(model_dir/'voices.bin'))
    cache.mkdir(parents=True,exist_ok=True)
    def cue(line):
        phrase = spoken(line)
        key = hashlib.sha256(('heart-v1-0.99\0'+phrase).encode()).hexdigest()
        path = cache/(key+'.pcm')
        if not path.exists():
            samples, hz = engine.create(phrase,voice='af_heart',speed=.99,lang='en-us')
            if hz != RATE or not len(samples) or not np.isfinite(samples).all() or np.max(np.abs(samples)) < .02:
                raise ValueError('invalid narration for '+line[:65])
            temp = path.with_suffix('.tmp')
            temp.write_bytes(np.int16(np.clip(samples*.93,-1,1)*32767).tobytes()+bytes(int(RATE*.32)*2))
            temp.replace(path)
        return path.read_bytes()

    def record(lines, raw):
        cues=[]
        with raw.open('wb') as out:
            for line in lines:
                cues.append({'text':line,'start':out.tell()/(2*RATE)})
                out.write(cue(line))
        return cues

    def encode(raw):
        with raw.open('rb') as track:
            digest = hashlib.file_digest(track,'sha256').hexdigest()[:24]
        path = dest/(digest+'.mp3')
        if not path.exists():
            mp3(raw,path)
        return prefix+path.name

    versions={}
    with tempfile.TemporaryDirectory() as temp:
        raw = Path(temp)/'chapter.pcm'
        full = Path(temp)/'edition.pcm'
        sources={}
        for item in items:
            source=item.get('source')
            if source and source.get('passages'):
                caps=record(source['passages'],raw)
                sources[item['id']]={'url':source['url'],'captions':caps,'file':encode(raw)}
        for version in ('short','full'):
            chapters=[]
            with full.open('wb') as download:
                for idx,item in enumerate(items):
                    lines=[item['title'],*item[version]]
                    if idx==0:
                        lines.insert(0,'Welcome to the '+title+'.')
                    captions=record(lines,raw)
                    start=download.tell()/(2*RATE)
                    for c in captions:
                        c['start']+=start
                    chapter={k:item[k] for k in ('id','anchor','title','article') if k in item}
                    if item.get('source'):
                        chapter['source']=sources.get(item['id'],{'url':item['source']['url']})
                    chapters.append(dict(chapter,start=start,paragraphs=captions,file=encode(raw)))
                    with raw.open('rb') as track:
                        import shutil
                        shutil.copyfileobj(track,download)
            versions[version]=dict(chapters=chapters,duration=full.stat().st_size/(2*RATE),download=encode(full))
    return versions
