"""Normalize narration input only. Keep published text and Read along captions intact."""
import hashlib
import json
import re
from datetime import datetime

# Spellings are phonetic prompts for Kokoro's US-English phonemizer. "Ay"
# is spoken as "eye" and standalone "A" can be reduced to a schwa.
LETTER_NAMES = dict(zip("ABCDEFGHIJKLMNOPQRSTUVWXYZ", (
    "eigh", "bee", "see", "dee", "ee", "eff", "gee", "aitch", "eye", "jay",
    "kay", "ell", "em", "en", "oh", "pee", "cue", "ar", "ess", "tee", "you",
    "vee", "double-u", "ex", "why", "zee",
)))
INITIALISMS = (
    "AI AWS API LLM GPU BBC CNN IBM PBS US UK MIT HAI RL ECI AECI GPT GGUF PHP "
    "PLE MTP TRL SVG ECR EEG MLX OMLX QSA CLI IT SSD GRPO CPU NLP PDF HTML URL "
    "RSS HBR ASR SDK UI UX TTS"
).split()
# Longest first permits model names such as GPT4 and compounds such as OpenAI.
TERMS = re.compile(r"(?<![a-zA-Z0-9])(?P<prefix>Open|Gen)?(?P<term>" +
                   "|".join(sorted(INITIALISMS,key=len,reverse=True)) +
                   r")(?P<plural>s)?(?![a-zA-Z])")

def spell_initialisms(text):
    def expand(match):
        names = " ".join(LETTER_NAMES[c] for c in match["term"])
        return ((match["prefix"] or "") + " " + names + ("s" if match["plural"] else "")).strip()
    return TERMS.sub(expand, text)

def pronunciation_terms(text):
    return re.sub(r"\bpre[- ]?training\b", "pree, training", spell_initialisms(text), flags=re.I)

def spoken(text):
    ordinals = ('first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth thirteenth fourteenth fifteenth sixteenth seventeenth eighteenth nineteenth twentieth twenty-first twenty-second twenty-third twenty-fourth twenty-fifth twenty-sixth twenty-seventh twenty-eighth twenty-ninth thirtieth thirty-first').split()
    def date_words(match):
        date = datetime.strptime(match[0], '%B %d, %Y')
        return f"{date.strftime('%B')} {ordinals[date.day-1]}, {date.year}"
    text = re.sub(r'\b(?:January|February|March|April|May|June|July|August|September|October|November|December) \d{1,2}, \d{4}\b', date_words, text)
    text = re.sub(r'\b\d{1,3}(?:,\d{3})+\b', lambda m:m[0].replace(',',''), text)
    for old, new in [('TWIML','Twimble'), ('Qwen4','Kwen four'), ('7:15','seven fifteen')]:
        text = text.replace(old,new)
    return pronunciation_terms(text)

def cue_key(text):
    # Preserve compatible cached cues. Affected cues are keyed by their spoken form.
    corrected = pronunciation_terms(text)
    key = text if corrected == text else text + '\0' + corrected
    return hashlib.sha256(key.encode()).hexdigest()

def shared_signature(definition):
    key = json.dumps(definition,ensure_ascii=False)
    corrected = pronunciation_terms(key)
    if corrected != key:
        key += '\0' + corrected
    return hashlib.sha256(key.encode()).hexdigest()[:12]
