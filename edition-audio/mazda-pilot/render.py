"""Render the editorial master and reader prompts with the edition's local Kokoro models."""
import json
import re
import subprocess
import sys
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[0]))
from narrate import Narrator, RATE

models, destination = map(Path, sys.argv[1:3])
destination.mkdir(parents=True, exist_ok=True)
engine = Narrator(models, destination / 'cache').engine
voices = {'H': 'af_heart', 'M': 'am_michael'}
terms = {'Mazda': 'mˈɑːzdə', 'OpenAI': 'ˈoʊpən ˌeɪ ˈaɪ', 'AI': 'ˌeɪ ˈaɪ'}

def render(line, host):
    result = []
    for sentence in re.split(r'(?<=[.!?])\s+', line):
        parts = re.split(r'\b(Mazda|OpenAI|AI)\b', sentence)
        phonemes = ' '.join(terms[part] if part in terms else engine.tokenizer.phonemize(part, lang='en-us') for part in parts if part.strip())
        turn, hz = engine.create(phonemes, voice=voices[host], speed=.99, is_phonemes=True)
        active = np.flatnonzero(np.abs(turn) > .003)
        assert hz == RATE and len(active) and np.isfinite(turn).all()
        result.extend([turn[max(0,active[0]-720):active[-1]+960], np.zeros(3500)])
    return np.concatenate(result)

def encode(path, samples, bitrate):
    pcm = (np.clip(samples,-1,1)*32767).astype('<i2')
    subprocess.run(['ffmpeg','-loglevel','error','-y','-f','s16le','-ar',str(RATE),'-ac','1','-i','-','-af','loudnorm=I=-19:TP=-1.5:LRA=8','-ar','44100','-b:a',bitrate,str(path)],input=pcm.tobytes(),check=True)

tracks, cues, elapsed = [], [], 0
for line in (HERE/'dialogue.txt').read_text().splitlines():
    host, words = line.split('|',1)
    samples = render(words,host)
    cues.append({'start':elapsed/RATE,'text':words})
    tracks.extend([samples, np.zeros(5100)])
    elapsed += len(samples)+5100
mix=np.concatenate(tracks)
for delay, level in [(283,.023),(461,.012)]:
    mix[delay:] += level*mix[:-delay].copy()
encode(destination/'podcast.mp3',mix,'96k')
(destination/'captions.json').write_text(json.dumps(cues,ensure_ascii=False))
prompts = {
    'menu': 'Mazda listening choices. Article narration is unavailable. You can read the original using the publisher link. With voice commands on, say Podcast for the full discussion, In Practice for the short application, or Next for the next item. You can also select a button. Take your time.',
    'practice': 'Podcast complete. Say In Practice to hear the short application, or Next to move on.',
    'remaining-podcast': 'In Practice complete. Say Podcast for the full discussion, or Next to move on.',
    'next': 'Moving to the next article.',
    'videos': 'Moving on to the videos.',
    'unavailable': 'Article narration is unavailable. The original is linked at the publisher.',
}
for name, words in prompts.items():
    encode(destination/(name+'.mp3'),render(words,'H'),'64k')
