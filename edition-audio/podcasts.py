"""Bind original two-host discussions to edition sources, narrate and index them."""
import hashlib
import itertools
import json
import re
import subprocess
from pathlib import Path

LABELS={'article':'Read article','podcast':'Podcast','practice':'In Practice'}

def load_dialogues(path,date,chapters):
    data=json.loads(Path(path).read_text())
    rows=data['articles']
    if data['edition_date']!=date or len(rows)!=6 or set(rows)!={c['id'] for c in chapters}:
        raise ValueError('Podcast handoff must match the six selected articles')
    for c in chapters:
        entry=rows[c['id']]
        lines=entry['dialogue']
        if entry['url']!=c['source']['url'] or not entry['title'].strip():
            raise ValueError('Podcast source mismatch for '+c['id'])
        if not isinstance(lines,list) or not all(re.fullmatch(r'[HM]\|[^|]+',s) for s in lines) or {s[0] for s in lines}!=set('HM'):
            raise ValueError('Missing two-host dialogue for '+c['id'])
        if len(' '.join(lines).split())<500:
            raise ValueError('Full discussion missing for '+c['id'])
    return rows

def render_podcasts(path,date,versions,dest,prefix,models,reuse=None):
    import numpy as np
    from narrate import Narrator,RATE
    from pronunciation import pronunciation_terms
    chapters=[c for c in versions['short']['chapters'] if c.get('article')]
    entries=load_dialogues(path,date,chapters)
    engine=Narrator(models,models/'pcm').engine
    folder=dest/'podcasts'
    folder.mkdir(exist_ok=True)
    base=prefix+'podcasts/'
    def speak(words,host):
        chunks=[]
        for sentence in re.split(r'(?<=[.!?])\s+',words):
            parts=re.split(r'\b(Mazda|OpenAI|AI)\b',sentence)
            terms={'Mazda':'mˈɑːzdə','OpenAI':'ˈoʊpən ˌeɪ ˈaɪ','AI':'ˌeɪ ˈaɪ'}
            phones=' '.join(terms[p] if p in terms else engine.tokenizer.phonemize(pronunciation_terms(p),lang='en-us') for p in parts if p.strip())
            samples,hz=engine.create(phones,voice={'H':'af_heart','M':'am_michael'}[host],speed=.99,is_phonemes=True)
            active=np.flatnonzero(np.abs(samples)>.003)
            if hz!=RATE or not len(active) or not np.isfinite(samples).all():raise ValueError('Invalid speech')
            chunks.extend([samples[max(0,active[0]-720):active[-1]+960],np.zeros(3500)])
        return np.concatenate(chunks)
    def encode(samples,path):
        pcm=(np.clip(samples,-1,1)*32767).astype('<i2')
        subprocess.run(['ffmpeg','-nostdin','-loglevel','error','-y','-f','s16le','-ar',str(RATE),'-ac','1','-i','-','-af','loudnorm=I=-19:TP=-1.5:LRA=8','-ar','44100','-b:a','64k',str(path)],input=pcm.tobytes(),check=True)
    prompts={'next':'Moving to the next article.','videos':'Moving on to the videos.','unavailable':'Full article narration is unavailable. You can read the original using the publisher link.'}
    for n in range(1,4):
        for options in itertools.combinations(LABELS,n):
            labels=', or '.join(LABELS[k] for k in options)
            prompts['-'.join(options)]='Say '+labels+', or Next to move on. You can also select a button.'
    prompts['intro']='Article listening choices. Full article narration is unavailable. The original is linked at the publisher. With voice commands enabled, '+prompts['podcast-practice']
    for key,words in prompts.items():encode(speak(words,'H'),folder/(key+'.mp3'))
    tracks={}
    for c in chapters:
        story=c['id']
        entry=entries[story]
        if reuse and story in reuse:
            tracks[story]=reuse[story]
            continue
        cues=[];chunks=[];elapsed=0
        for line in entry['dialogue']:
            host,words=line.split('|',1)
            samples=speak(words,host)
            cues.append({'start':elapsed/RATE,'text':words})
            chunks.extend([samples,np.zeros(5100)])
            elapsed+=len(samples)+5100
        mix=np.concatenate(chunks)
        for delay,level in [(283,.023),(461,.012)]:mix[delay:]+=level*mix[:-delay].copy()
        name=hashlib.sha256(json.dumps(entry,sort_keys=True).encode()).hexdigest()[:20]+'.mp3'
        encode(mix,folder/name)
        tracks[story]={'title':entry['title'],'file':base+name,'captions':cues,'duration':round(elapsed/RATE,3)}
        print('Podcast rendered',story,tracks[story]['duration'],flush=True)
    if len({t['file'] for t in tracks.values()})!=6:raise ValueError('Duplicate episode media')
    for v in versions.values():
        for c in v['chapters']:
            if c.get('article'):c['source']['podcast']=tracks[c['id']]
    return base,tracks
