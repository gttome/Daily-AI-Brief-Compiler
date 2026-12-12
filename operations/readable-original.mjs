// Decision support for the existing editorial producer, before selection lock.
// No network requests, rights inference, mutations, or publication dependencies.
export function originalSearchSources(registry){
 return registry.resources.filter(r=>r.content_types.includes('article')).map(r=>({
  resource_id:r.resource_id,url:r.url,enabled:r.enabled,qualification_only:!r.enabled
 }));
}
const text=x=>typeof x==='string'&&x.trim().length>0;
function readable(story,approvals){
 const row=approvals?.[story.id];
 return !!(row&&row.public_narration===true&&row.full_text_reviewed===true&&
  text(row.permission)&&text(row.permission_reference)&&text(story.source?.url)&&
  row.url===story.source.url&&Array.isArray(row.paragraphs)&&row.paragraphs.length&&row.paragraphs.every(text));
}
export function preferReadableOriginal({stories,value_order,approvals={},alternatives=[],attempted_ids=[]},registry){
 const keep={action:'KEEP_SIX',publication_blocked:false};
 try{
  if(!Array.isArray(stories)||stories.length!==6||new Set(stories.map(s=>s.id)).size!==6||
     !stories.every(s=>text(s.id)&&text(s.source?.url)))return {...keep,reason:'invalid_draft'};
  const ready=stories.filter(s=>readable(s,approvals)).map(s=>s.id);
  if(ready.length)return {...keep,reason:'already_readable',readable_ids:ready};
  const sources=originalSearchSources(registry),seen=new Set(attempted_ids);
  const remaining=sources.filter(r=>!seen.has(r.resource_id));
  const fallback={...keep,remaining,reason:remaining.length?'search_remaining_if_time':'no_qualified_original'};
  if(!Array.isArray(value_order)||value_order.length!==6||!stories.every(s=>value_order.includes(s.id)))return {...fallback,reason:'missing_editorial_order'};
  const enabled=new Set(sources.filter(r=>r.enabled).map(r=>r.resource_id));
  // Both lists are strongest first. Only accept a pair reviewed in its final six-story context.
  const options=alternatives.filter(a=>a?.quality_passed===true&&a.story&&text(a.story.id)&&
   enabled.has(a.resource_id)&&seen.has(a.resource_id)&&readable(a.story,approvals)&&
   !stories.some(s=>s.id===a.story.id||s.source.url===a.story.source.url));
  for(const id of [...value_order].reverse()){
   const slot=stories.find(s=>s.id===id);
   const match=options.find(a=>text(slot.focus)&&slot.focus===a.story.focus&&
    typeof slot.agent_skills==='boolean'&&slot.agent_skills===a.story.agent_skills&&
    Array.isArray(a.validated_replacements)&&a.validated_replacements.includes(id));
   if(match)return {action:'REPLACE_ONE',publication_blocked:false,remove:id,add:match.story.id,
    readable_ids:[match.story.id],remaining};
  }
  return fallback;
 }catch{return {...keep,reason:'optional_review_unavailable'}}
}
