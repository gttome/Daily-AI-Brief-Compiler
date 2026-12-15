"""Build chapter cues from the edition the Compiler actually rendered."""
import json
import re
from pathlib import Path
from urllib.parse import urlsplit
from lxml import html

HERE = Path(__file__).resolve().parent


def text(node):
    return ' '.join(node.text_content().split())


def read_edition(page, date, source_file=None, trend_page=None):
    doc = html.fromstring(page)
    title = text(doc.xpath('//main/h1')[0])
    stories = doc.xpath('//section[contains(@class,"edition-overview")]//a[starts-with(@href,"#")]')
    plans = []
    supplement = json.loads(source_file.read_text()) if source_file and source_file.exists() else {}
    if supplement and supplement.get('edition_date') != date:
        print('Ignoring source narration supplied for a different edition', flush=True)
        supplement={}
    sources = supplement.get('articles', {})
    consumed = set()
    for number, link in enumerate(stories, 1):
        anchor = link.get('href')[1:]
        marker = doc.xpath('//*[@id=$id]', id=anchor)[0]
        block = marker
        while block.getparent() is not None and block.getparent().tag != 'main':
            block = block.getparent()
        paragraphs = []
        publisher = None
        story_id = None
        for sibling in block.itersiblings():
            if not isinstance(sibling.tag, str):
                continue
            if sibling.get('data-feedback-story-id'):
                story_id = sibling.get('data-feedback-story-id')
                break
            if sibling.tag == 'p':
                value = text(sibling)
                if re.match(r'^(Summary|Why it matters):', value):
                    paragraphs.append(value)
                if value.startswith(('Source:', 'Listen / watch:')):
                    publisher = next(iter(sibling.xpath('.//a/@href')), None)
        if not story_id or not paragraphs:
            raise ValueError(f'incomplete chapter {anchor}')
        entry = dict(id=story_id, anchor=anchor, title=text(link), short=paragraphs[:1], full=paragraphs)
        if number <= 6:
            entry['article'] = number
            if not publisher or urlsplit(publisher).scheme not in ('https', 'http'):
                raise ValueError(f'no publisher link for {story_id}')
            entry['source'] = {'url': publisher}
            if story_id in sources:
                source = sources[story_id]
                passages = source.get('paragraphs') if isinstance(source,dict) else None
                if (isinstance(passages,list) and passages and all(isinstance(p,str) and p.strip() for p in passages)
                    and source.get('url')==publisher and isinstance(source.get('permission'),str) and source['permission'].strip()):
                    entry['source']['passages'] = passages
                    if source.get('public_narration') is True:
                        entry['source']['public_credit']=source['permission']
                    consumed.add(story_id)
        plans.append(entry)
    if len(plans) != 10 or len({c['id'] for c in plans}) != len(plans):
        raise ValueError('edition overview or supplied source IDs are inconsistent')
    for story_id in sorted(set(sources)-consumed):
        print('Skipped unverified source audio for '+story_id, flush=True)
    expected_date = set(doc.xpath('//*[@data-feedback-brief-date]/@data-feedback-brief-date'))
    if expected_date != {date}:
        raise ValueError('edition feedback date mismatch')
    extras = json.loads((HERE/'pages.json').read_text())
    watch = doc.xpath('//section[contains(@class,"watchlist-preview")]')
    if watch:
        cues = [text(e) for e in watch[0].xpath('./p|./ul/li') if text(e)]
        if cues:
            plans.append(dict(id='watchlist',anchor='watchlist-preview-heading',title='Emerging AI Watchlist',short=cues[:1],full=cues))
    trend = doc.xpath('//*[contains(concat(" ",normalize-space(@class)," ")," trend-strip ")]')
    if trend:
        from trend_narration import trend_chapters
        if trend_page is None:
            raise ValueError('Dated ranking page required for complete narration')
        plans.extend(trend_chapters(trend_page,date))
    takeaway = doc.xpath('//*[@id="editorial-takeaway"]/following-sibling::p[1]')
    if takeaway:
        plans.append(dict(id='takeaway',anchor='editorial-takeaway',title='Editorial takeaway',short=[text(takeaway[0])],full=[text(takeaway[0])]))
    for key, item in extras.items():
        plans.append(dict(id=key,anchor='audio-'+key,title=item['title'],short=item['paragraphs'][:1],full=item['paragraphs']))
    closing=doc.xpath('//*[@id="p1-close"]/p')
    if closing:
        for c in plans:
            if c['id']=='continue-learning':
                for version in ('short','full'):
                    c[version]=[text(closing[0]),*c[version]]
    for section in plans[len(stories):]:
        if not section.get('trend'):
            section['page'] = True
    return title, plans
