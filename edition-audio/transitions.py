"""Record destination prompts with the edition's existing Heart narrator."""
from pathlib import Path
from tempfile import TemporaryDirectory

from narrate import Narrator, mp3


def render_transitions(chapters, folder, models):
    folder.mkdir(parents=True, exist_ok=True)
    voice = Narrator(models, models/'pcm')
    prompts = {'welcome': 'The reader will wait for your choice between items. With voice commands enabled, you can finish at any time by saying end edition or end brief. You can also use the End edition button.'}
    for i, chapter in enumerate(chapters):
        kind = ('trending topic' if chapter.get('trend') else 'article' if chapter.get('article') else 'video' if '-video-' in chapter['id']
                else 'podcast' if '-podcast-' in chapter['id'] else 'page')
        prompts['move-'+kind.replace(' ', '-')] = 'Moving to the next '+kind+'.'
        if i:
            prompts['offer-'+str(i)] = (
                f"Up next, {kind}. {chapter['title']}. "
                "Say Next to hear it, Repeat to hear the current item again, or End brief to finish. I will wait.")
    with TemporaryDirectory() as temp:
        raw = Path(temp)/'prompt.pcm'
        for name, line in prompts.items():
            voice.record([line], raw)
            mp3(raw, folder/(name+'.mp3'))
