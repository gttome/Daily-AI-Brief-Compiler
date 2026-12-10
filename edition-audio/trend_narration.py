"""Narration of the exact published dated ranking, not its preview strip."""
from lxml import html

def text(node):
    return ' '.join(node.text_content().split())

def trend_chapters(page, date):
    doc = html.fromstring(page)
    canonical = doc.xpath('//link[@rel="canonical"]/@href')
    if len(canonical) != 1 or not canonical[0].endswith('/briefs/'+date+'/trending-topics/'):
        raise ValueError('Ranking edition identity mismatch')
    rows = doc.xpath('//ol[@id="topic-ranking"]/li')
    if len(rows) != 10 or [r.get('value') for r in rows] != [str(i) for i in range(1,11)]:
        raise ValueError('Expected ten ordered ranking topics')
    result=[]
    guide = 'The rank is editorial research priority, not measured global popularity. Views count platform plays or impressions, points reflect community voting, and likes, comments and reposts measure different actions. Counts are not unique people and must not be added together. Tracker and indexed estimates are not direct observations. Missing measurement times mean the age is unknown.'
    for rank,row in enumerate(rows,1):
        headings=row.xpath('./h2')
        paragraphs=row.xpath('./p')
        if len(headings)!=1 or len(paragraphs)<3 or not text(headings[0]) or not text(paragraphs[0]):
            raise ValueError('Incomplete ranked topic '+str(rank))
        summary=text(paragraphs[0])
        why=text(paragraphs[1])
        if not why.startswith('Why it made the list'):
            raise ValueError('Missing ranking explanation')
        details=[text(p) for p in paragraphs[1:]]
        for block in row.xpath('./div[contains(@class,"trend-row-coverage")]'):
            details.append('Also in the brief. '+'. '.join(text(n) for n in block.xpath('./div')))
        short=[summary]
        full=[summary,*details]
        if rank==1:
            short.insert(0,guide)
            full.insert(0,guide)
        result.append(dict(id='trending' if rank==1 else 'trending-'+str(rank),anchor='audio-trending' if rank==1 else 'audio-trending-'+str(rank),title=('Top 10 Trending AI Topics: ' if rank==1 else '')+str(rank)+'. '+text(headings[0]),trend=rank,short=short,full=full))
    return result
