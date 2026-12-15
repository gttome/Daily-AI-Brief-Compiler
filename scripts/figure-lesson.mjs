// Called only on routes already selected for replacement. Never add a deployment.
const escape = text => text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
export function refreshFigures(page,date,images,review){
  if(!page.includes('data-brief-date="'+date+'"'))return page;
  const pieces=page.replace(/<!--p1-figure-->[\s\S]*?<!--\/p1-figure-->/g,'')
    .split(/(<div [^>]*data-feedback-story-id="[^"]+"[^>]*>)/);
  for(let i=1;i<pieces.length;i+=2){
    const id=pieces[i].match(/data-feedback-story-id="([^"]+)"/)[1];
    const image=images.find(x=>pieces[i-1].includes('src="'+x.url+'"'));
    if(!image||!review||review.date!==date||review.off?.includes?.('figures'))continue;
    const row=review.stories?.[id];
    if(image.story_id && id!=='dab-story-compiler-'+date+'-'+image.story_id){
      console.warn('Unmatched image and lesson',id);
      continue;
    }
    if(!row||row.imageRevision!==image.sha256||![row.question,row.explanation,row.visualCue].every(x=>typeof x==='string'&&x.trim())
        ||row.question.trim().split(/\s+/).length>20||row.explanation.trim().split(/\s+/).length>45){
      console.warn('Figure lesson pending review',id);
      continue;
    }
    pieces[i-1]=pieces[i-1].replace(/<p><img [^>]*><\/p>/g,tag=>!tag.includes('src="'+image.url+'"')?tag:
      tag+'<!--p1-figure--><div class="p1" data-revision="'+image.sha256+'"><strong>Look closely</strong><p>'+
      escape(row.question)+'</p><details><summary>Show explanation</summary><p>'+escape(row.explanation)+'</p></details></div><!--/p1-figure-->');
  }
  return pieces.join('');
}
