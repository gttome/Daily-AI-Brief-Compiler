"""Bind editorial audio to the exact six published stories, then render each track once."""
import json
from pathlib import Path

QUESTION = 'Would you like to hear In Practice?'


def load_practice(path, date, articles):
    handoff = json.loads(Path(path).read_text())
    entries = handoff.get('articles', {})
    if handoff.get('edition_date') != date or len(articles) != 6 or set(entries) != {c['id'] for c in articles}:
        raise ValueError('In Practice requires six scripts for the exact dated article IDs')
    for chapter in articles:
        entry = entries[chapter['id']]
        if entry.get('url') != chapter['source']['url']:
            raise ValueError('Incorrect publisher URL for '+chapter['id'])
        for key in ('publisher','title','description','invitation'):
            if not isinstance(entry.get(key),str) or not entry[key].strip():
                raise ValueError('Missing '+key+' for '+chapter['id'])
        if not isinstance(entry.get('paragraphs'),list) or not entry['paragraphs'] or not all(isinstance(p,str) and p.strip() for p in entry['paragraphs']):
            raise ValueError('Missing original narration for '+chapter['id'])
        if 'in practice' not in entry['invitation'].lower() or entry['publisher'].lower() not in entry['invitation'].lower():
            raise ValueError('Invitation must name the publisher and In Practice for '+chapter['id'])
    return entries


MIN_PRACTICE_SECONDS = 120
MAX_PRACTICE_SECONDS = 180


def practice_duration(narrator, entry, raw):
    from narrate import RATE
    cues = narrator.record(entry['paragraphs'], raw)
    duration = raw.stat().st_size / (2*RATE)
    if not MIN_PRACTICE_SECONDS <= duration <= MAX_PRACTICE_SECONDS:
        raise ValueError(f"In Practice for {entry['title']} ran {duration:.1f} seconds; revise the script to 120–180 seconds")
    return cues, duration


def measure_practice(entries, model_dir, pcm_cache):
    from narrate import Narrator
    from tempfile import TemporaryDirectory
    narrator = Narrator(Path(model_dir), Path(pcm_cache))
    with TemporaryDirectory() as tmp:
        pcm=Path(tmp)/'practice.pcm'
        result={}
        for key, entry in entries.items():
            _, duration=practice_duration(narrator, entry, pcm)
            result[key]=round(duration,3)
        return result


def record_practice(narrator, entry, raw, dest, prefix):
    from narrate import encode
    narrator.record([entry['invitation']],raw)
    prompt = encode(raw,dest,prefix)
    cues, duration = practice_duration(narrator, entry, raw)
    return {key:entry[key] for key in ('title','publisher','description')} | {
        'question':QUESTION, 'file':encode(raw,dest,prefix), 'prompt':prompt,
        'captions':cues, 'duration':round(duration,3)}


def attach_practice(versions, recordings):
    for version in versions.values():
        for chapter in version['chapters']:
            if chapter.get('article'):
                chapter['source']['deepDive'] = recordings[chapter['id']]
