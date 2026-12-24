// Match a complete utterance so words embedded in a narrated sentence do not act as commands.
const ReaderCommands = (() => {
 const normalize = value => value.toLowerCase().normalize('NFKD').replace(/[’']/g,'').replace(/[^a-z0-9. ]+/g,' ').replace(/\.(?!\d)/g,' ').trim().replace(/\s+/g,' ');
 const groups = {
  length:['how long is this article','how long is the article','what is the article length','article length','total time','how long is the recording','how long is it','what is the total time'],
  remaining:['how much time is left','how much time do i have left','how much longer','how much time is remaining','time remaining','time left','how much of the article is left','how much time is left in this article','how long is left','how much time is left in the article','how much time do i have left in this article','how long until the end'],
  end:['end edition','end brief'],
  timing:['time check','article progress'],
  stop:['stop','pause','stop reading'], resume:['continue','resume','keep reading'],
  forward:['jump forward','forward fifteen seconds'], backward:['jump back','jump backward','back fifteen seconds'],
  next:['next','next item'], previous:['previous','previous item','back one item'],
  repeat:['repeat','repeat this item','restart this item'], help:['help','what can i say'],
  close:['close help'], cancel:['cancel'], yes:['yes','read it'], no:['no','skip it'],
  faster:['faster','speed up'], slower:['slower','slow down'], normal:['normal speed']
 };
 const numbers = ['one first','two second','three third','four fourth','five fifth','six sixth'];
 function articleNumber(words){
  const n = numbers.findIndex(pair => pair.split(' ').includes(words));
  if(n>=0)return n+1;
  if(/^\d+(?:st|nd|rd|th)?$/.test(words))return parseInt(words,10);
  return null;
 }
 const speedNames = {'point eight five':'0.85','zero point eight five':'0.85','one':'1','one and a quarter':'1.25','one point two five':'1.25','one and a half':'1.5','one point five':'1.5','two':'2','double':'2'};
 function parse(raw){
  const words=normalize(raw);
  for(const [type,aliases] of Object.entries(groups))if(aliases.includes(words))return {type};
  if(words==='choose an article')return {type:'article',value:''};
  if(words==='choose a page')return {type:'page',value:''};
  let match=words.match(/^(?:go to |read )?(?:the )?article(?: (?:number )?(.+))?$/) || words.match(/^(?:read |go to )?(?:the )?(.+) article$/);
  if(match)return {type:'article',value:match[1]||''};
  match=words.match(/^(?:go to |read |open )?(?:the )?page(?: (.+))?$/) || words.match(/^(?:go to |read |open )?(?:the )?(.+) page$/);
  if(match)return {type:'page',value:match[1]||''};
  match=words.match(/^(?:set )?speed(?: to)? (.+?)(?: times| x|x)?$/);
  if(match)return {type:'speed',value:speedNames[match[1]]||match[1]};
  return null;
 }
 const aliases = {'emerging ai watchlist':['watchlist','watch list','emerging watchlist'],'continue learning':['learning'],'top 10 trending ai topics':['top ten','top 10','trending','trending topics'],'subscribe':['subscription'],'generative ai professional series':['professional series','book series'],'sources':['source list'],'build your own brief':['build your own','build'],'about this brief':['about']};
 function pages(input,titles,exactOnly=false){
  const wanted=normalize(input).replace(/\bten\b/g,'10');
  if(!wanted)return [];
  const entries=titles.map(title=>{
   const name=normalize(title);
   // The Top 10 begins with the first ranked headline, not a separate menu page.
   // Keep full-title navigation and bind shortcuts to rank one only.
   if(/^top 10 trending ai topics:\s+1\.\s+\S/i.test(title)){
    const section='top 10 trending ai topics';
    return [name,section,'top 10 trending a i topics',...aliases[section]];
   }
   return [name,...(aliases[name]||[]).map(normalize)];
  });
  const hits=exact=>entries.flatMap((entry,i)=>entry.some(value=>exact?value===wanted:(' '+value+' ').includes(' '+wanted+' '))?[i]:[]);
  const exact=hits(true);return exactOnly||exact.length?exact:hits(false);
 }
 function grammar(titles){
  const phrases=new Set(['[unk]',...Object.values(groups).flat(),'page','article','choose an article','choose a page']);
  for(const [i,pair] of numbers.entries()){
   const [cardinal,ordinal]=pair.split(' ');
   for(const phrase of [cardinal,ordinal,'article '+cardinal,'article number '+cardinal,'read the '+ordinal+' article'])phrases.add(phrase);
  }
  for(const name of [...titles,...Object.values(aliases).flat()]){
   const n=normalize(name).replace(/\b10\b/g,'ten').replace(/\bai\b/g,'a i');
   for(const phrase of [n,'page '+n,'read the '+n+' page'])phrases.add(phrase);
  }
  for(const speed of Object.keys(speedNames))phrases.add('set speed to '+speed);
  return [...phrases];
 }
 return {parse,articleNumber,pages,normalize,grammar};
})();
