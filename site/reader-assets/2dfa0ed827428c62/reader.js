(()=>{
'use strict';
const $ = id => document.getElementById(id);
const audio=$('lab-audio'),panel=$('lab-panel'),versions=[...document.querySelectorAll('[data-version-picker]')],chapter=$('lab-chapters'),rate=$('lab-speed'),stage=$('choice'),msg=$('choice-msg');
const editions=readerEdition.versions;
if(editions.short.chapters.some(c=>c.source?.podcast?.preview||c.source?.deepDive?.preview)){
 const hint=document.createElement('p');
 hint.textContent='Podcast and In Practice show the length at normal speed and what you will hear. Choose Next to move on. Open How it works or Show explanation to read optional details.';
 $('reader-help')?.append(hint);
}
const promptBase=readerEdition.choicePrompts;
const transitions=promptBase+(readerEdition.releaseTransitions?'transition-':'transitions/');
const labelsByKind={article:'Read article',podcast:'Podcast',practice:'In Practice'};
function optionsFor(i){
 const s=sourceAt(i);
 return Object.keys(labelsByKind).filter(k=>(k==='article'?s:k==='practice'?s?.deepDive:s?.podcast)?.file);
}
function trackTime(seconds){
 if(!Number.isFinite(seconds)||Math.round(seconds)<1)return 'Length unavailable';
 const n=Math.round(seconds),h=Math.floor(n/3600),m=Math.floor(n/60)%60;
 const pad=x=>String(x).padStart(2,'0');
 return (h?h+':'+pad(m):m)+':'+pad(n%60)+' at 1×';
}
const heardChoices = new Set();
let choiceTrack = '', choiceControls;
function hasChoices(i){return !!(sourceAt(i)?.podcast||sourceAt(i)?.deepDive?.preview)}
function sourceAt(i){return editions[version].chapters[i]?.source}
// Resolve the currently published program, not a stale audio-manifest URL.
// Editorial corrections can change a media source while preserving narration.
function syncMediaSource(){
 const link=$('lab-media-source');
 if(!link)return;
 link.hidden=true;link.removeAttribute('href');link.removeAttribute('aria-label');
 const item=editions[version].chapters[index];
 if(!item)return;
 // The Brief's own article podcast has no external episode; link to its original article.
 if(state==='external'&&choiceTrack==='podcast'&&item.article&&/^https?:\/\//i.test(item.source?.url||'')){
  link.href=item.source.url;link.textContent='Read original article';
  link.setAttribute('aria-label','Read original article — '+item.title+' (opens in a new tab)');link.hidden=false;
  return;
 }
 if(!['brief','boundary'].includes(state))return;
 const kind=nextKind(item);
 if(kind!=='video'&&kind!=='podcast')return;
 const ids=new Set([item.id,item.id.replace('-compiler-','-')]);
 const candidates=[...document.querySelectorAll('a[data-action="source_clicks"][data-item-id]')]
  .filter(a=>ids.has(a.dataset.itemId)&&['Source:','Listen / watch:'].includes(a.closest('p')?.querySelector('strong')?.textContent.trim()));
 const urls=[...new Set(candidates.map(a=>a.href).filter(url=>/^https?:\/\//i.test(url)))];
 if(urls.length!==1)return;
 const label=kind==='video'?'Watch original video':'Listen to original podcast';
 link.href=urls[0];link.textContent=label;link.setAttribute('aria-label',label+' — '+item.title+' (opens in a new tab)');
 link.hidden=false;
}
const playerAssets=new URL(document.currentScript.dataset.media||'media/',document.currentScript.src);
const pagePrompts=new URL('page-prompts/',document.currentScript.src);
const namedPages=new Set(['watchlist','trending','takeaway','continue-learning','subscribe','professional-series','sources','build-your-own','about']);
function choiceButtons(i,menu){
 const group=document.createElement('div');
 group.className='article-listen';group.setAttribute('role','group');group.setAttribute('aria-label','Article listening choices');
 function add(label,action,disabled=false){
  const button=document.createElement('button');
  button.type='button';button.className='lab-btn';button.textContent=label;button.disabled=disabled;button.setAttribute('aria-label',label);
  button.onclick=()=>{claimPlayback();if(!menu)heardChoices.clear();action()};group.append(button);return button;
 }
 if(!sourceAt(i).file)add('Read article',()=>{},true);
 for(const kind of optionsFor(i)){
  if(menu&&heardChoices.has(kind))continue;
  const button=add(labelsByKind[kind],()=>sourceArticle(i,0,0,kind==='article',kind));
  if(kind==='article')continue;
  const key=kind==='practice'?'deepDive':'podcast',track=sourceAt(i)[key],meta=track.preview;
  if(!meta||meta.story!==editions[version].chapters[i].id||meta.kind!==key)continue;
  const row=document.createElement('div'),info=document.createElement('span'),time=document.createElement('strong');
  row.className='track-preview';info.id='track-'+(menu?'menu':'story')+'-'+i+'-'+key;
  const valid=meta.file===track.file&&/^[a-f0-9]{64}$/.test(meta.audioRevision);
  time.textContent=trackTime(valid?meta.durationSeconds:null);
  info.append(time,document.createTextNode(valid?' '+meta.description:''));
  button.setAttribute('aria-describedby',info.id);
  group.append(row);row.append(button,info);
 }
 if(menu)add('Next',()=>announceNext(i));
 const note=document.createElement('small'),link=document.createElement('a');
 link.href=sourceAt(i).url;link.target='_blank';link.rel='noopener noreferrer';link.textContent=accessFor(sourceAt(i)).name+' ↗';
 if(!sourceAt(i).file)group.querySelector('button').title='Public article narration unavailable';
 note.dataset.articleAccess=String(i);note.append(sourceAt(i).file?(sourceAt(i).credit||'')+' ':'Original · ',link);group.append(note);
 return group;
}
function startEdition(i){
 cleanup();index=i;state='welcome';showPlayer();const id=serial;
 $('lab-now').textContent='Listen to this edition';
 $('lab-passage').textContent='The reader waits between items. Say End edition or End brief to finish.';
 audio.src=transitions+'welcome.mp3';audio.playbackRate=Number(rate.value);
 const begin=()=>{if(id===serial&&!yielded&&!countdownHeld)go(i)};
 audio.onended=begin;audio.onerror=begin;audio.play().catch(()=>{if(id===serial)status.textContent='Select Continue to begin.'});
}
function nextKind(item){
 return item.trend?'trending topic':item.article?'article':item.id.includes('-video-')?'video':item.id.includes('-podcast-')?'podcast':'page';
}
function boundary(i){
 if(yielded || state==='done')return;
 const target=editions[version].chapters[i+1];
 if(!target)return finishEdition();
 cleanup();index=i;state='boundary';showPlayer();const id=serial;
 $('question-slot').append(stage);stage.hidden=false;audio.hidden=true;
 const label='Up next · '+nextKind(target)+' · '+target.title;
 $('choice-question').textContent=label;$('lab-now').textContent=editions[version].chapters[i].title;
 $('choice-subtitle').textContent='Say Next, Repeat, or End brief. The reader will wait.';
 $('lab-passage').textContent=label+'. '+$('choice-subtitle').textContent;msg.textContent='';
 $('answer-yes').hidden=false;$('answer-yes').textContent='Next';
 $('answer-no').hidden=false;$('answer-no').textContent='Repeat';endPages.hidden=false;
 $('open-publisher').hidden=true;retry.hidden=true;
 const ready=()=>{if(id===serial){questionFinished=true;updatePlayButton()}};
 if(!promptBase){ready();$('answer-yes').focus({preventScroll:true});persist();return}
 audio.src=transitions+'offer-'+(i+1)+'.mp3';audio.playbackRate=Number(rate.value);
 audio.onended=ready;audio.onerror=ready;audio.play().catch(ready);
 $('answer-yes').focus({preventScroll:true});persist();
}
function announceNext(i){
 if(yielded||state==='done'||state==='listening-transition')return;
 const target=editions[version].chapters[i+1];
 if(!target)return finishEdition();
 if(!promptBase)return go(i+1,true,0,false,true);
 cleanup();index=i;state='listening-transition';showPlayer();
 const id=serial,kind=nextKind(target);
 $('lab-now').textContent='Moving to the next '+kind+' · '+target.title;
 $('lab-passage').textContent=$('lab-now').textContent;
 audio.src=transitions+'move-'+kind.replace(/ /g,'-')+'.mp3';audio.playbackRate=Number(rate.value);
 const next=()=>{if(id===serial&&!yielded&&!countdownHeld)go(i+1,true,0,false,true)};
 audio.onended=next;audio.onerror=next;audio.play().catch(()=>{if(id===serial)status.textContent='Select Continue to move on.'});
}
function listeningMenu(i,notice=''){
 const remaining=optionsFor(i).filter(kind=>!heardChoices.has(kind));
 if(!remaining.length)return boundary(i);
 cleanup();index=i;state='listening-menu';configure();showPlayer();const id=serial;
 $('question-slot').append(stage);stage.hidden=false;audio.hidden=true;
 $('answer-yes').hidden=true;$('answer-no').hidden=true;$('open-publisher').hidden=true;
 const labels=remaining.map(kind=>labelsByKind[kind]);
 $('choice-question').textContent='Article listening choices';
 $('choice-subtitle').textContent='Say '+[...labels,'Next'].join(', or ')+', or choose below.';
 $('lab-now').textContent=editions[version].chapters[i].title;
 $('lab-passage').textContent=$('choice-subtitle').textContent;msg.textContent='';
 choiceControls=choiceButtons(i,true);stage.append(choiceControls);
 choiceControls.querySelector('button:enabled').focus();
 const clip=!sourceAt(i).file&&remaining.length===2?'intro':remaining.join('-');
 function prompt(name,done){
  audio.src=promptBase+name+'.mp3';audio.playbackRate=Number(rate.value);
  const finish=()=>{if(serial===id&&!yielded)done()};
  audio.onended=finish;audio.onerror=finish;audio.play().catch(()=>{if(serial===id){questionFinished=true;updatePlayButton()}});
 }
 const choices=()=>prompt(clip,()=>{questionFinished=true;updatePlayButton()});
 if(notice)prompt(notice,choices);else choices();
 persist();
}
function optionalPage(i){
 const chapter=editions[version].chapters[i];
 return !!chapter && !chapter.trend && (chapter.page || namedPages.has(chapter.id));
}
function askingPage(){return state==='ask' && optionalPage(index)}
const unavailableAudio=new URL('article-unavailable.mp3',playerAssets).href;
const decemberSources=new Map([
 ['https://openai.com/index/bringing-dots-to-more-people-in-chatgpt/',['OpenAI',false]],
 ['https://www.stepsecurity.io/blog/trojanpony-fake-ai-agent-skill-forks-analysis',['StepSecurity',false]],
 ['https://arxiv.org/html/2612.05930v1',['arXiv',true]],
 ['https://cursor.com/changelog/multiplayer-slack',['Cursor',true]],
 ['https://bair.berkeley.edu/blog/2026/12/02/fcs2/',['Berkeley AI Research',true]],
 ['https://hatchery.build/blog/the-bitter-lesson-for-agent-memory',['Hatchery',false]]
]);
function accessFor(source){
 const verified=readerEdition.date==='2026-12-07' && decemberSources.get(source.url);
 const name=source.deepDive?.publisher||(verified?verified[0]:new URL(source.url).hostname.replace(/^www\./,''));
 const readAtPublisher=!!verified&&!verified[1]&&!source.deepDive&&!source.file&&!source.passages?.length;
 let reason;
 if(source.deepDive)reason=source.deepDive.description;
 else if(source.file)reason='The Brief has a full recording from '+name+'.';
 else if(source.passages?.length)reason='The Brief includes the full article text. Kokoro Heart reads it on this device.';
 else if(readAtPublisher)reason='The Brief has no full recording, and the reader could not load the article text directly from '+name+'.';
 else if(verified)reason=name==='Berkeley AI Research'?'The reader can load the reviewed article from Berkeley AI Research’s archive. Kokoro Heart reads it on this device.':'The reader can load the full text from '+name+'. Kokoro Heart reads it on this device.';
 return {name,readAtPublisher,reason};
}
function setSourceLink(i){
 const target=$('open-publisher');
 target.href=sourceAt(i).url;
 target.textContent=(sourceAt(i).deepDive?'Read original at ':'Read at ')+accessFor(sourceAt(i)).name;
}
const editionName = document.querySelector('main h1').textContent.trim();
const key = 'brief-reader:' + readerEdition.date;
const mic = $('voice-answer');
let saved={};try{saved=JSON.parse(localStorage.getItem(key))||{}}catch{}
// Migrate a listener's place from the original Mazda pilot.
if(saved.mode==='pilot-menu')saved.mode='listening-menu';
saved.heardChoices??=saved.pilotHeard;
saved.choiceTrack??=saved.pilotTrack;
let version=saved.version==='full'?'full':'short', index=0, state='idle', serial=0,controller;
// A paused reader retains control so only that reader can hear "Continue".
const ownerKey='brief-reader:playback-owner';
const readerId='reader-'+(window.crypto?.randomUUID?.() || Math.random().toString(36).slice(2));
let claimed=false, yielded=false, claimOrder='', ownershipChannel;
try{if(window.BroadcastChannel)ownershipChannel=new window.BroadcastChannel(ownerKey)}catch{}
function claimPlayback(){
 yielded=false;claimed=true;
 claimOrder=Date.now()+'-'+readerId;
 try{localStorage.setItem(ownerKey,claimOrder)}catch{}
 ownershipChannel?.postMessage(claimOrder);
}
function receiveClaim(order){
 if(!claimed || typeof order!=='string' || !order.includes('-reader-'))return;
 // Storage is authoritative if both tabs issue a claim together.
 let latest;
 try{latest=localStorage.getItem(ownerKey)}catch{}
 if(latest?.includes('-reader-'))order=latest;
 else if(order<claimOrder)return;
 if(order===claimOrder)return;
 claimed=false;yielded=true;
 if(pendingSeek){pendingSeek.abort.abort();pendingSeek=null;}
 articleRun?.pause();audio.pause();clearClock();clearFollowup();cancelTimeReport(false);clearMicAtEnd();
 countdownHeld=true;modalWasPlaying=false;
 status.textContent='Paused because another Listening Room tab started.';
}
if(ownershipChannel)ownershipChannel.onmessage=e=>receiveClaim(e.data);
window.addEventListener('storage',e=>{if(e.key===ownerKey)receiveClaim(e.newValue)});
function persist(){if(yielded||['idle','done','notice'].includes(state))return;try{localStorage.setItem(key,JSON.stringify({version,chapterId:editions[version].chapters[index].id,pos:articleRun?(articleRun.active===articleRun.index?audio.currentTime:articleRun.offset):(pendingSeek?.target??stoppedSourceTime??audio.currentTime),mode:state,choiceTrack,heardChoices:[...heardChoices],originalTrack,articlePart:articleRun?.index,nextQuestion,rate:rate.value}))}catch{}}
const stamp=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
// Keep the ranked block last in the menu. Navigation and resume still use
// the original recording indices, including for pages after the ranked block.
function chapterOptions(chapters){
 const regular=[],ranked=[];
 chapters.forEach((c,i)=>{
  const label=c.article&&c.source?.file?'Read article · '+c.title:c.title;
  const group=c.trend?ranked:regular;
  group.push(new Option(label,i));
 });
 return regular.concat(ranked);
}
function configure(){
 for(const select of versions)select.value=version;
 const ed=editions[version];chapter.replaceChildren(...chapterOptions(ed.chapters));
 chapter.value=String(index);syncMediaSource();$('lab-download').href=ed.download;$('lab-download').download=editionName.replace(/[^a-zA-Z0-9]+/g,'_')+'_'+version+'.mp3';

}
let micRequest, activation, micGeneration=0, micReady=false, questionFinished=false;
let localSession=null;
let nativeVoice=null, micStream=null, voiceRunning=false, restartTimer, startGuard;
let articleRun=null, articleInput=null;
let originalTrack=false, nextQuestion=false, stoppedSourceTime=null;
let pendingSeek=null, localRecordingUrl=null;

function discardSeek(){
 if(pendingSeek)pendingSeek.abort.abort();
 pendingSeek=null;
 if(localRecordingUrl)URL.revokeObjectURL(localRecordingUrl);
 localRecordingUrl=null;
}
function seekRecording(position,play){
 const target=Math.min(position,Math.max(0,audio.duration-.1));
 if(pendingSeek){pendingSeek.target=target;pendingSeek.play=play;return}
 const ranges=audio.seekable;
 if(!ranges || localRecordingUrl || Array.from({length:ranges.length},(_,i)=>i).some(i=>ranges.start(i)<=target && ranges.end(i)>=target)){
  audio.currentTime=target;
  if(play&&audio.paused)audio.play().catch(()=>{status.textContent='Select Continue to resume.'});
  return;
 }
 // Some hosts stream the whole MP3 and advertise no seekable range. The same
 // bytes in a local object URL support accurate seeking without server ranges.
 const operation={id:serial,target,play,abort:new AbortController()};
 pendingSeek=operation;
 const source=audio.currentSrc || audio.src;
 audio.pause();status.textContent='Preparing to jump to your place…';
 fetch(source,{signal:operation.abort.signal}).then(async response=>{
  if(!response.ok)throw Error('Audio download failed');
  const blob=await response.blob();
  if(operation!==pendingSeek||serial!==operation.id||yielded)return;
  const originalError=audio.onerror;
  localRecordingUrl=URL.createObjectURL(blob);
  audio.onerror=()=>{
   if(operation!==pendingSeek)return;
   discardSeek();audio.onloadedmetadata=null;audio.onerror=originalError;audio.src=source;
   status.textContent='The jump could not be completed. Select Continue to replay the recording.';
  };
  audio.onloadedmetadata=()=>{
   if(operation!==pendingSeek||serial!==operation.id||yielded)return;
   const resume=operation.play;audio.onerror=originalError;pendingSeek=null;stoppedSourceTime=null;audio.onloadedmetadata=null;
   audio.currentTime=Math.min(operation.target,Math.max(0,audio.duration-.1));
   audio.playbackRate=Number(rate.value);status.textContent='';persist();
   if(resume)audio.play().catch(()=>{status.textContent='Select Continue to resume.'});
  };
  audio.src=localRecordingUrl;
 }).catch(()=>{
  if(operation!==pendingSeek)return;
  pendingSeek=null;status.textContent='Could not load the recording for this jump. Select Continue or try the jump again.';
 });
}
let clockTimer, deadline=0, speechGrace=0, countdownHeld=false;
let followup=null, followTimer, promptSpeaking=false, promptGeneration=0, modalWasPlaying=false;
const micStatus=$('mic-status'), retry=$('voice-retry'), clock=$('answer-clock');
const help=$('reader-help'), commandMenu=$('command-menu'), status=$('command-status');
const modalOpen=()=>help.open || commandMenu.open;
function showMic(label=''){
 $('voice-hint').hidden=mic.checked;
 const el=$('voice-indicator');el.hidden=!label;el.textContent=label;const toggle=$('player-mic');toggle.textContent=mic.checked?'Turn voice off':'Enable voice';toggle.setAttribute('aria-pressed',String(mic.checked));
}
const inputDevice=$('input-device'), monitor=$('input-monitor');
let chosenDevice='';
async function showInput(track,current){
 monitor.hidden=false;
 const active=track.getSettings?.().deviceId||chosenDevice;
 inputDevice.replaceChildren(new Option(track.label||'System default',active));
 $('input-level').value=0;$('input-health').textContent='Waiting for microphone input…';
 try{
  const devices=await navigator.mediaDevices.enumerateDevices();
  if(!current())return;
  const inputs=devices.filter(d=>d.kind==='audioinput');
  if(inputs.length){
   inputDevice.replaceChildren(new Option('System default',''),...inputs.filter(d=>d.deviceId!=='default').map((d,i)=>new Option(d.label||'Microphone '+(i+1),d.deviceId)));
   inputDevice.value=inputs.some(d=>d.deviceId===active)&&active!=='default'?active:'';
  }
 }catch{}
}
inputDevice.onchange=()=>{
 chosenDevice=inputDevice.value;
 ++micGeneration;activation=null;
 enableMic();
};
function stopListening(){
 micRequest?.abort();micRequest=null;
}
function clearClock(){
 clearTimeout(clockTimer);deadline=0;speechGrace=0;clock.hidden=true;
}
function heardStart(){
 if(deadline && !speechGrace && performance.now()<=deadline){
  speechGrace=performance.now()+4000;
 }
}
function startClock(){
 if(yielded||state!=='ask'||!questionFinished||deadline||countdownHeld||followup||modalOpen())return;
 if(mic.checked && (activation || ((localSession || nativeVoice) && !voiceRunning) || (!localSession && !nativeVoice && micReady && !micRequest)))return;
 deadline=performance.now()+6000;
 clock.hidden=false;
 msg.textContent='';
 const tick=()=>{
  if(!deadline)return;
  const now=performance.now(), seconds=Math.ceil((deadline-now)/1000);
  if(seconds<=0 && now>=speechGrace){
   clearClock();msg.textContent='Waiting for your choice.';
   return;
  }
  clock.textContent=seconds>0?'Waiting for your answer · '+seconds+'…':'Finishing your answer…';
  clockTimer=setTimeout(tick,Math.min(200,Math.max(10,deadline-now>0?deadline-now:speechGrace-now)));
 };
 tick();
}
function stopPrompt(){
 promptGeneration++;promptSpeaking=false;clearTimeout(followTimer);
 if(window.speechSynthesis?.speaking)window.speechSynthesis.cancel();
}
function clearFollowup(){stopPrompt();followup=null;}
let followPanel;
function cleanup(){
 followPanel?.disconnect();followPanel=null;
 choiceControls?.remove();choiceControls=null;choiceTrack='';
 articleRun?.pause();articleRun=null;articleInput?.remove();articleInput=null;
 discardSeek();
 cancelTimeReport(false);$('article-clock').hidden=true;$('hear-time').hidden=true;
 endPages.hidden=true;$('open-publisher').hidden=false;
 $('answer-no').hidden=false;nextQuestion=false;stoppedSourceTime=null;++serial;stopListening();clearClock();clearFollowup();countdownHeld=false;
 controller?.abort();controller=null;questionFinished=false;
 audio.onended=null;audio.onerror=null;audio.onloadedmetadata=null;audio.ontimeupdate=null;audio.pause();
 $('prompt-tools').hidden=true;stage.hidden=true;$('lab-transcript').hidden=true;audio.hidden=false;status.textContent='';
}
function micError(e){
 if(['NotAllowedError','not-allowed','service-not-allowed'].includes(e?.name))return 'Microphone permission was denied. Allow access to try again, or use Commands.';
 if(e?.name==='TimeoutError')return 'Voice setup timed out. Check microphone access, then enable voice commands again or use Commands.';
 if(e?.name==='NotFoundError')return 'No microphone was found. Connect one or use Commands.';
 return 'Hands-free input is unavailable. Use Commands, or choose Yes or No on screen.';
}
function disconnectVoice(){
 localSession?.abort();localSession=null;monitor.hidden=true;$('heard-command').textContent='';
 clearTimeout(startGuard);clearTimeout(restartTimer);voiceRunning=false;showMic();
 const old=nativeVoice;nativeVoice=null;if(old){old.onend=null;old.onresult=null;old.onerror=null;old.onstart=null;old.onspeechstart=null;old.abort();}
 micStream?.getTracks().forEach(track=>track.stop());micStream=null;
 stopListening();micReady=false;
}
async function boundedVoiceSetup(start){
 const deadline=AbortSignal.timeout(30000);
 return new Promise((resolve,reject)=>{
  const expired=()=>reject(deadline.reason);
  deadline.addEventListener('abort',expired,{once:true});
  start(deadline).then(resolve,reject).finally(()=>deadline.removeEventListener('abort',expired));
 });
}
async function localAnswers(generation){
 try{
  await boundedVoiceSetup(()=>VoiceAnswers.enable());if(generation!==micGeneration)return;
  micReady=true;showMic('Voice answers at prompts');micStatus.textContent='Yes and No are available at source prompts. Use Commands for other actions.';
 }catch(e){if(generation!==micGeneration)return;mic.checked=false;showMic();micStatus.textContent=micError(e);if(!panel.hidden)showMic(micStatus.textContent);}
}
let lastVoiceCommand='';
function acceptVoiceText(text){
 if(yielded)return false;
 if(ReaderCommands.parse(text)?.type==='end')return execute(text);
 if((state==='welcome'||state==='listening-transition')&&ReaderCommands.parse(text)?.type!=='stop'&&!audio.paused)return false;
 if(state==='boundary'&&!questionFinished&&!audio.paused&&ReaderCommands.parse(text)?.type!=='stop')return false;
 if(state==='ask'&&!questionFinished&&!audio.paused&&ReaderCommands.parse(text)?.type!=='stop')return false;
 if(state==='listening-menu' && !questionFinished && !audio.paused && ReaderCommands.normalize(text)!=='stop')return false;
 // A duration announcement contains numbers and time units. Accept complete transport commands
 // during that announcement without interpreting its own speech as a follow-up answer.
 if(promptSpeaking && !(timeReport && ['stop','resume','next','previous','repeat','page','article'].includes(ReaderCommands.parse(text)?.type)))return false;
 if(!audio.paused && state!=='ask'){
  const phrase=ReaderCommands.normalize(text);
  const sentences=($('lab-passage').textContent||'').split(/[.!?;]+/).map(ReaderCommands.normalize);
  if(phrase && sentences.includes(phrase))return false;
 }
 let spoken=ReaderCommands.normalize(text);
 // A recognizer can include the preceding command at an item boundary.
 if(!audio.paused && lastVoiceCommand && spoken.startsWith(lastVoiceCommand+' ')){
  const tail=spoken.slice(lastVoiceCommand.length+1);
  if(ReaderCommands.parse(tail))spoken=tail;
 }
 // Only an intentional navigation request may interrupt a reading. Recognizers
 // can return a single word from the speakers, even with echo cancellation.
 const navigation=ReaderCommands.parse(spoken);
 if(navigation && ['article','page'].includes(navigation.type) && !followup){
  const articleOption=state==='listening-menu' && questionFinished &&
   ['read article','read the article','article'].includes(spoken);
  const explicitChooser=spoken==='choose an article'||spoken==='choose a page';
  if(!articleOption && !explicitChooser){
   if(!navigation.value){
    if(!countdownHeld || spoken!==navigation.type)return false;
   }else if(navigation.type==='article'){
    const number=ReaderCommands.articleNumber(navigation.value);
    if(!editions[version].chapters.some(c=>c.article===number && number>0))return false;
   }else if(ReaderCommands.pages(navigation.value,editions[version].chapters.map(c=>c.title),true).length!==1){
    return false;
   }
   if(!countdownHeld && !audio.paused){
    const passage=' '+ReaderCommands.normalize($('lab-passage').textContent)+' ';
    if(passage.includes(' '+spoken+' '))return false;
   }
  }
 }
 const accepted=execute(spoken);
 if(accepted)lastVoiceCommand=spoken;
 return accepted;
}
async function enableMic(){
 claimPlayback();
 if(activation)return activation;
 const generation=++micGeneration;disconnectVoice();mic.checked=true;
 showMic('Starting microphone…');micStatus.textContent='Allow microphone access when asked.';
 const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
 activation=(async()=>{
  if(typeof LocalCommands!=='undefined'){
   const session=new AbortController();localSession=session;
   const current=()=>generation===micGeneration && localSession===session && !session.signal.aborted;

   try{
    await LocalCommands.start({
     signal:session.signal,deviceId:chosenDevice,player:audio,
     onStatus:message=>{if(current()){showMic(message);micStatus.textContent=message}},
     onDevice:track=>{if(current())showInput(track,current)},
     onLevel:rms=>{if(current())$('input-level').value=Math.min(100,Math.max(0,(20*Math.log10(Math.max(rms,1e-6))+85)*1.3));},
     onHealth:message=>{
      if(!current())return;
      const health=$('input-health');
      if(health.textContent!==message)health.textContent=message;
      const badge=message.startsWith('No input')?'Waiting for microphone input':message||'Listening for commands';
      if($('voice-indicator').textContent!==badge)showMic(badge);
     },
     listenHere:()=>!yielded,grammar:ReaderCommands.grammar(editions[version].chapters.map(c=>c.title)).concat(promptBase?['podcast','in practice','read article','read the article','options']:[]),
     onText:text=>{
      if(!current())return false;
      const accepted=acceptVoiceText(text.replace(/\ba i\b/g,'ai'));
      if(accepted)$('heard-command').textContent='Heard “'+text+'”';
      return accepted;
     },
     onSpeech:()=>{if(current()&&!promptSpeaking)heardStart()},
     onFailure:()=>{if(!current())return;clearMicAtEnd();micStatus.textContent='Microphone interrupted. Select Enable voice to reconnect.';showMic('Microphone interrupted');prepareAnswer();}
    });
    if(!current())return;
    voiceRunning=true;micReady=true;showMic('Listening for commands');
    micStatus.textContent='Listening for commands. Say “Stop” to pause or “Continue” to resume.';
    return;
   }catch(e){
    if(!current())return;
    console.warn('On-device voice input:',e.name,e.message);
    session.abort();localSession=null;
    if(e.name==='MicrophoneTimeout'){mic.checked=false;showMic(e.message);micStatus.textContent=e.message;return}
    if(e.name==='OverconstrainedError'){chosenDevice='';mic.checked=false;showMic('Selected microphone disconnected. Enable voice to use the default.');micStatus.textContent=$('voice-indicator').textContent;return}
    if(e.name==='NotAllowedError'||e.name==='NotFoundError'){
     mic.checked=false;showMic();micStatus.textContent=micError(e);if(!panel.hidden)showMic(micStatus.textContent);return;
    }
    showMic('Trying browser voice recognition…');micStatus.textContent='Trying browser voice recognition…';
   }
  }
  if(!Recognition){await localAnswers(generation);return;}
  try{
   const stream=await boundedVoiceSetup(async deadline=>{
    const input=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true},video:false});
    if(deadline.aborted)input.getTracks().forEach(track=>track.stop());
    return input;
   });
   if(generation!==micGeneration){stream.getTracks().forEach(t=>t.stop());return}
   micStream=stream;
   const rec=new Recognition();nativeVoice=rec;
   rec.lang='en-US';rec.continuous=true;rec.interimResults=true;
   const handled=new Set();
   const valid=()=>nativeVoice===rec && generation===micGeneration;
   function unavailable(reason){
    if(!valid())return;
    disconnectVoice();
    if(reason==='not-allowed'||reason==='service-not-allowed'){
     mic.checked=false;micStatus.textContent=micError({name:reason});prepareAnswer();return;
    }
    micStatus.textContent='Preparing source-prompt voice answers. Other actions are available under Commands.';
    localAnswers(generation).finally(()=>{if(generation===micGeneration)prepareAnswer()});
   }
   function start(){
    if(!valid())return;
    try{startGuard=setTimeout(()=>unavailable('timeout'),4500);rec.start();}
    catch{unavailable('unavailable')}
   }
   rec.onstart=()=>{if(!valid())return;clearTimeout(startGuard);handled.clear();voiceRunning=true;micReady=true;
    showMic('Browser voice recognition');micStatus.textContent='Listening for commands. Say “Stop” to pause or “Continue” to resume.';prepareAnswer();};
   rec.onspeechstart=()=>{if(valid()&&!promptSpeaking)heardStart()};
   rec.onresult=e=>{
    if(!valid())return;
    for(let i=e.resultIndex;i<e.results.length;i++){
     if(handled.has(i))continue;
     const text=e.results[i][0].transcript.trim();
     if(!e.results[i].isFinal){
      if(state==='ask' && questionFinished)heardStart();
      if(!/^(stop|pause|stop reading)$/i.test(text))continue;
     }
     if(acceptVoiceText(text))handled.add(i);
    }
   };
   rec.onend=()=>{if(!valid())return;voiceRunning=false;showMic('Reconnecting microphone…');clearTimeout(startGuard);
    restartTimer=setTimeout(start,150);};
   rec.onerror=e=>{if(!valid()||e.error==='no-speech'||e.error==='aborted')return;unavailable(e.error)};
   start();
  }catch(e){if(generation!==micGeneration)return;disconnectVoice();mic.checked=false;showMic();micStatus.textContent=micError(e);if(!panel.hidden)showMic(micStatus.textContent);}
 })().finally(()=>{if(generation===micGeneration){activation=null;prepareAnswer();}});
 return activation;
}
function prepareAnswer(){
 if(state!=='ask'||!questionFinished||countdownHeld||modalOpen()||followup)return;
 if(!mic.checked || nativeVoice || localSession){startClock();return;}
 if(!micReady||micRequest)return;
 const current=new AbortController();micRequest=current;
 VoiceAnswers.listen(current.signal,startClock,heardStart).then(word=>{
  if(current.signal.aborted||state!=='ask')return;
  if(word==='yes')yes();else if(word==='no')decline();
 }).catch(()=>{if(!current.signal.aborted){mic.checked=false;micStatus.textContent=micError();startClock();}});
}
function passage(){
 if(state!=='brief')return;
 const c=editions[version].chapters[index],t=c.start+audio.currentTime;
 $('lab-passage').textContent=(c.paragraphs.filter(p=>p.start<=t).pop()||c.paragraphs[0]).text;
}
async function go(i,play=true,pos=0,alreadyPlaying=false,pageAccepted=false){
 if(hasChoices(i)||hasChoices(index)&&i!==index)heardChoices.clear();
 if(optionalPage(i)&&!pageAccepted){index=i;configure();return ask()}
 const align=state!=='brief'||index!==i;
 if(alreadyPlaying)++serial;else cleanup();
 const id=serial;index=i;state='brief';showPlayer();$('lab-resume').hidden=true;
 configure();$('lab-now').textContent=editions[version].chapters[i].title; $('lab-note').textContent='';
 document.querySelectorAll('.lab-story').forEach(b=>b.toggleAttribute('data-current',Number(b.dataset.labStart)===index));
 if(!alreadyPlaying)audio.src=editions[version].chapters[i].file;
 audio.playbackRate=Number(rate.value);
 audio.onloadedmetadata=()=>{if(serial===id&&pos>0)seekRecording(pos,!audio.paused&&!countdownHeld)};
 audio.onended=()=>{if(id!==serial||yielded||countdownHeld)return;const current=editions[version].chapters[i],next=editions[version].chapters[i+1];if(current.trend && next?.trend===current.trend+1){go(i+1,true,0,false,true);return}if(sourceAt(i)?.url)ask();else boundary(i)};
 audio.ontimeupdate=()=>{passage();if(state==='brief'&&!audio.ended)persist()};
 const loadFailure='The recording could not load. Check your connection. To retry, open Commands and choose Read selected page.';
 audio.onerror=()=>{if(id===serial)$('lab-note').textContent=loadFailure};
 passage();if(align||editions[version].chapters[i].article)alignItem(i,id);if(play&&!alreadyPlaying)try{await audio.play()}catch{if(id===serial)$('lab-note').textContent=audio.error?loadFailure:'Select Continue to resume.'}
}
function advance(){
 if(yielded||state==='done')return;
 if(index+1<editions[version].chapters.length)return announceNext(index);
 finishEdition();
}
function finishEdition(){
 detail.hidden=true;
 const announce=mic.checked;closeModal(help,false);closeModal(commandMenu,false);cleanup();state='done';$('edition-end').textContent='End of the edition.';$('voice-hint').parentElement?.append(micStatus);setupCard.hidden=false;panel.hidden=true;index=0;configure();prepareIdleAudio();clearMicAtEnd();$('lab-resume').hidden=true;pendingChapter=null;$('listen-setup-title').focus({preventScroll:true});$('lab-note').textContent='End of '+editionName+'.';
 if(announce && window.speechSynthesis && window.SpeechSynthesisUtterance)window.speechSynthesis.speak(new window.SpeechSynthesisUtterance('End of the edition.'));try{localStorage.removeItem(key)}catch{}
}
function ask(next=false){
 if(yielded)return;
 const page=optionalPage(index)?editions[version].chapters[index]:null;
 if(next)return boundary(index);
 if(hasChoices(index))return listeningMenu(index);
 if(!page&&!sourceAt(index)?.url){advance();return}
 if(!page&&!next&&accessFor(sourceAt(index)).readAtPublisher){showUnavailable(index);return}
 cleanup();const id=serial;state='ask';nextQuestion=next;showPlayer();stage.hidden=false;audio.hidden=true;
 $('question-slot').append(stage);$('prompt-tools').append(retry,$('open-publisher'));$('prompt-tools').hidden=false;
 const nextIsArticle=!!editions[version].chapters[index+1]?.article;
 const question=page?'Would you like me to read '+page.title+'?':next?(nextIsArticle?'Would you like me to read the next article?':'You have finished the articles. Would you like to continue to the next section?'):(sourceAt(index).deepDive?.question||'Read the full article?');
 $('choice-question').textContent=question;$('lab-passage').textContent=$('choice-question').textContent;
 $('choice-subtitle').textContent=page?'Yes reads this page. Skip moves to the next choice.':next?'':accessFor(sourceAt(index)).reason||'';
 $('answer-yes').hidden=false;$('answer-yes').textContent='Yes';$('answer-no').textContent=next?'No':'Skip';
 retry.hidden=mic.checked;retry.textContent=mic.checked?'Listen for my answer':'Answer by voice';
 if(page){
  $('open-publisher').hidden=true;endPages.hidden=false;$('lab-resume').hidden=true;
  $('lab-now').textContent=page.title;$('lab-note').textContent='';
 }else setSourceLink(index);
 msg.textContent='';
 $('answer-yes').focus({preventScroll:true});persist();
 const afterQuestion=()=>{if(id!==serial||questionFinished)return;questionFinished=true;updatePlayButton();prepareAnswer()};
 audio.onended=afterQuestion;audio.onerror=afterQuestion;
 const source=sourceAt(index);
 const publisherPrompt=!page&&!next&&!source.file&&!source.passages?.length&&decemberSources.get(source.url)?.[1]&&readerEdition.date==='2026-12-07';
 audio.src=page?new URL((namedPages.has(page.id)?page.id:'page')+'.mp3',pagePrompts).href:!next&&source.deepDive?source.deepDive.prompt:publisherPrompt?new URL('ask-publisher-text.mp3',playerAssets).href:
   readerRuntime+(next?(nextIsArticle?'media/ask-next.mp3':'media/ask-section.mp3'):'media/ask.mp3');
 audio.playbackRate=Number(rate.value);audio.play().catch(afterQuestion);
}
function showArticleText(text,deepDive=false){
  articleInput?.remove();
  const details=document.createElement('details'),label=document.createElement('summary'),field=document.createElement('textarea');
  label.textContent=deepDive?'Read the In Practice transcript':'View article text';field.setAttribute('aria-label',deepDive?'In Practice transcript':'Full article text');
  field.readOnly=true;field.rows=4;field.style.width='100%';field.value=text;
  details.append(label,field);stage.append(details);articleInput=details;
}
function bindRecordedStatus(podcast,deepDive,signal){
 const label=podcast?'Podcast':deepDive?'In Practice':'Source article';
 const playing=podcast?'Playing the full two-host podcast.':deepDive?'Playing the Brief’s original analysis in Kokoro Heart.':'Reading the source article in Kokoro Heart.';
 $('article-progress').setAttribute('aria-label',label+' playback progress');
 msg.textContent='Loading '+label+'…';
 // The current recording owns these announcements until cleanup aborts its controller.
 audio.addEventListener('playing',()=>{
  if(!audio.paused&&!audio.ended&&!audio.error)msg.textContent=playing;
 },{signal});
 audio.addEventListener('pause',()=>{
  if(audio.paused&&!audio.ended&&!audio.error)msg.textContent=label+' paused.';
 },{signal});
 return label;
}
async function sourceArticle(i,pos=0,part=0,original=false,kind='practice'){
 if(hasChoices(i)&&original&&!sourceAt(i).file)return listeningMenu(i,'unavailable');
 if(original)kind='article';
 if(hasChoices(i)&&!optionsFor(i).includes(kind))return listeningMenu(i);
 const podcast=hasChoices(i)&&kind==='podcast';
 if(!sourceAt(i)?.url)return;
 if(accessFor(sourceAt(i)).readAtPublisher)return showUnavailable(i);
 const deepDive=!original&&sourceAt(i).deepDive,recording=podcast?sourceAt(i).podcast:deepDive||sourceAt(i);
 if(!recording.file)return readOnDemand(i,pos,part);
 cleanup();if(hasChoices(i))choiceTrack=kind;originalTrack=original;const id=serial;state='external';$('source-tools').append(stage);stage.querySelector('.choice-actions').append($('open-publisher'));index=i;configure();showPlayer();
 controller=new AbortController();audio.hidden=false;stage.hidden=false;$('lab-resume').hidden=true;
 $('choice-question').textContent=podcast?'Full podcast':deepDive?'In Practice':'Full source article';$('choice-subtitle').textContent=podcast?sourceAt(i).podcast.title:deepDive?deepDive.title:editions[version].chapters[i].title;
 $('lab-now').textContent=editions[version].chapters[i].title;$('lab-note').textContent='';
 $('lab-passage').textContent='';$('answer-yes').hidden=true;$('voice-retry').hidden=true;
 $('answer-no').textContent=hasChoices(i)?'Listening choices':'Return to the Brief';setSourceLink(i);
 document.querySelectorAll('.lab-story').forEach(b=>b.toggleAttribute('data-current',Number(b.dataset.labStart)===i));
 const trackLabel=bindRecordedStatus(podcast,deepDive,controller.signal);
 audio.src=recording.file;
 audio.onloadedmetadata=()=>{if(serial===id && pos>0)seekRecording(pos,!audio.paused&&!countdownHeld)};audio.playbackRate=Number(rate.value);
 $('article-clock').hidden=false;$('hear-time').hidden=false;updateArticleClock();
 audio.onended=()=>{if(serial!==id||countdownHeld||yielded)return;if(hasChoices(i)){heardChoices.add(kind);if(optionsFor(i).some(option=>!heardChoices.has(option)))listeningMenu(i);else announceNext(i)}else if(i+1<editions[version].chapters.length)ask(true);else advance()};
 audio.onerror=()=>{if(serial===id && hasChoices(i)){listeningMenu(i);msg.textContent='Playback failed. Choose an option to retry.';return}if(serial===id)showUnavailable(i,'The audio file for this article could not be played. You can read the original at the publisher.');};
 audio.play().catch(()=>{if(serial===id && !audio.error && audio.paused)msg.textContent='Select Continue to hear '+trackLabel+'.'});
 {
  const captions=recording.captions;
  $('more-tools').append($('source-tools'));showArticleText(captions.map(cue=>cue.text).join('\n'),!!deepDive);if(podcast){articleInput.querySelector('summary').textContent='Read podcast transcript';articleInput.querySelector('textarea').setAttribute('aria-label','Podcast transcript')}
  const show=()=>{if(id!==serial)return;let j=captions.length-1;while(j>0&&captions[j].start>audio.currentTime)j--;
   $('lab-passage').textContent=captions[j].text};
  audio.ontimeupdate=()=>{show();persist()};show();alignItem(i,id);
 }
}
function showUnavailable(i,reason){
 cleanup();index=i;state='notice';const id=serial,source=sourceAt(i),access=accessFor(source);
 configure();showPlayer();$('question-slot').after($('source-tools'));$('source-tools').append(stage);
 stage.querySelector('.choice-actions').append($('open-publisher'));stage.hidden=false;audio.hidden=true;
 setSourceLink(i);$('lab-now').textContent=editions[version].chapters[i].title;$('lab-note').textContent='';
 $('choice-question').textContent='Read the original at '+access.name;
 $('choice-subtitle').textContent=editions[version].chapters[i].title;
 msg.textContent=reason||access.reason;
 $('lab-passage').textContent=msg.textContent;
 $('answer-yes').hidden=true;retry.hidden=true;$('answer-no').textContent='Continue the Brief';
 const box=document.createElement('details'),label=document.createElement('summary');
 label.textContent='Read text I provide';const field=document.createElement('textarea'),button=document.createElement('button');
 field.setAttribute('aria-label','Article text to read on this device');field.rows=4;field.maxLength=500000;
 field.spellcheck=false;field.style.width='100%';button.type='button';button.className='lab-btn';button.textContent='Read in Kokoro Heart';
 button.onclick=()=>{const text=field.value.trim();if(text)readOnDemand(i,0,0,text);else field.focus()};
 box.append(label,field,button);stage.append(box);articleInput=box;
 audio.onended=()=>{if(serial===id)updatePlayButton()};
 audio.onerror=()=>{if(serial===id)$('lab-note').textContent='The spoken notice could not load. Use the publisher link or continue the Brief.'};
 audio.src=unavailableAudio;audio.playbackRate=Number(rate.value);
 audio.play().catch(()=>{if(serial===id&&!audio.error)$('lab-note').textContent='Select Continue to hear the notice.'});
}
async function readOnDemand(i,position,part,suppliedText){
 cleanup();index=i;state='on-demand';const id=serial;controller=new AbortController();
 const signal=controller.signal;configure();showPlayer();stage.hidden=false;audio.hidden=true;
 $('question-slot').after($('source-tools'));
 $('source-tools').append(stage);stage.querySelector('.choice-actions').append($('open-publisher'));
 setSourceLink(i);$('choice-question').textContent='Full article · Kokoro Heart';
 $('choice-subtitle').textContent=editions[version].chapters[i].title;
 $('lab-now').textContent=editions[version].chapters[i].title;$('lab-passage').textContent='';
 $('answer-yes').hidden=true;retry.hidden=true;$('answer-no').textContent='Return to the Brief';
 msg.textContent='Opening the publisher’s article…';alignItem(i,id);
 const current=()=>id===serial&&!signal.aborted;
 articleRun=new OnDemandArticle.Reading(audio,signal,{
  rate:()=>Number(rate.value),
  wait:()=>{msg.textContent='Preparing the next passage on this device…'},
  part:(line,n,total)=>{msg.textContent='Kokoro Heart · passage '+n+' of '+total;$('lab-passage').textContent=line;updatePlayButton();persist()},
  error:message=>{if(!current())return;
   if(message.startsWith('Heart could not generate')){showUnavailable(i,'The text from '+accessFor(sourceAt(i)).name+' loaded, but this device could not generate its narration.');return}
   msg.textContent=message;updatePlayButton()},
  end:()=>{if(current())ask(true)}
 });
 audio.ontimeupdate=()=>{if(current())persist()};
 const begin=text=>{
  if(!current())return;
  showArticleText(text);
  msg.textContent='Preparing Kokoro Heart on this device. First use downloads the voice model.';
  try{articleRun.start(text,part,position)}catch{showUnavailable(i,'The full text loaded, but this device could not start Kokoro Heart.')}
 };
 try{
  const source=sourceAt(i);
  const text=suppliedText||(source.passages?.length?source.passages.join('\n'):await OnDemandArticle.read(source.url,signal));
  begin(text);
 }
 catch{
  if(!current())return;
  showUnavailable(i,'The Brief has no full recording, and the reader could not load this article from '+accessFor(sourceAt(i)).name+'.');
 }
 updatePlayButton();
}
function yes(){
 if(state==='boundary')return announceNext(index);
 if(askingPage())return go(index,true,0,false,true);
 if(state==='waiting'||(state==='ask'&&nextQuestion))return advance();
 if(state==='ask')return sourceArticle(index);
}
function decline(){
 if(state==='boundary')return go(index,true,0,false,true);
 if(hasChoices(index)&&state==='external')return listeningMenu(index);
 if(askingPage())return index+1<editions[version].chapters.length?go(index+1):finishEdition();
 if(state!=='ask'||!nextQuestion)return announceNext(index);
 cleanup();state='waiting';showPlayer();stage.hidden=false;audio.hidden=true;
 $('choice-question').textContent='Reading paused.';
 $('lab-passage').textContent='Say “Continue” or select Continue when you are ready for the next item.';
 $('choice-subtitle').textContent='';msg.textContent=$('lab-passage').textContent;
 $('answer-no').hidden=true;$('answer-yes').hidden=false;$('answer-yes').textContent='Continue';
 updatePlayButton();persist();
}
document.querySelectorAll('[data-direct-source]').forEach(b=>b.onclick=()=>{
 claimPlayback();sourceArticle(Number(b.dataset.directSource));
});
const endPages=document.createElement('button');
endPages.type='button';endPages.hidden=true;endPages.textContent='End edition';
$('answer-no').after(endPages);
$('finish-edition').onclick=()=>{claimPlayback();finishEdition()};
endPages.onclick=()=>{claimPlayback();finishEdition()};
$('answer-yes').onclick=()=>{claimPlayback();yes()};$('answer-no').onclick=()=>{claimPlayback();decline()};
retry.onclick=()=>{
 if(state!=='ask')return;
 if(!questionFinished){audio.pause();questionFinished=true}
 clearClock();stopListening();countdownHeld=false;
 if(!mic.checked || !micReady){enableMic();return}
 prepareAnswer();
};
function clearMicAtEnd(){
 ++micGeneration;activation=null;disconnectVoice();mic.checked=false;showMic();micStatus.textContent='';
}
$('player-mic').onclick=()=>{mic.checked=!mic.checked;mic.onchange()};
mic.onchange=()=>{
 if(mic.checked){if(state==='ask')clearClock();enableMic();return}
 clearMicAtEnd();prepareAnswer();
};
window.addEventListener('keydown',e=>{
 if(modalOpen()||followup)return;
 if(state==='boundary'&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.repeat&&!e.isComposing&&!e.target.closest?.('input,textarea,[contenteditable=true]')&&['y','n'].includes(e.key.toLowerCase())){e.preventDefault();e.key.toLowerCase()==='y'?yes():decline();return}
 if((state!=='ask' && state!=='brief') || (!askingPage()&&!sourceAt(index)?.url) || e.ctrlKey || e.altKey || e.metaKey || e.repeat || e.isComposing)return;
 const el=e.target;
 if(el instanceof Element && (el.isContentEditable || el.matches('textarea,input:not([type=checkbox]):not([type=button])')))return;
 const k=(e.key||'').toLowerCase();
 if(k==='y' || k==='n'){e.preventDefault();e.stopPropagation();claimPlayback();k==='y'?(state==='ask'?yes():sourceArticle(index)):decline();}
},true);
const readDetails = $('read-details'), readBefore = $('read-before');
function readAlongLabels() {
 const label = 'Read along';
 readBefore.textContent = label;
 readBefore.setAttribute('aria-pressed', String(readDetails.open));
 $('read-caption').textContent = label;
}
readBefore.onclick = () => { readDetails.open = !readDetails.open; readAlongLabels(); };
readDetails.addEventListener('toggle', readAlongLabels);
const setupCard = document.querySelector('.listen-setup');
const playToggle=$('play-toggle'), moreToggle=$('more-toggle'), moreTools=$('more-tools');
function showPlayer(){
 const fromSetup=setupCard.contains?.(document.activeElement);
 $('edition-end').textContent='';
 setupCard.hidden=true;panel.hidden=false;syncMediaSource();
 $('more-tools').append(micStatus);
 if(fromSetup)playToggle.focus({preventScroll:true});
}
function updatePlayButton(){
 const running=articleRun ? articleRun.playing : state!=='waiting' && (pendingSeek ? pendingSeek.play : timeReport || (state==='ask' && questionFinished ? !countdownHeld : !audio.paused));
 playToggle.textContent=running?'Pause':'Continue';
}
playToggle.onclick=()=>{
 claimPlayback();
 execute(playToggle.textContent==='Pause'?'Stop':'Continue');
 updatePlayButton();
};
for(const event of ['play','playing','pause','ended','emptied'])audio.addEventListener(event,updatePlayButton);
moreToggle.onclick=()=>{
 moreTools.hidden=!moreTools.hidden;
 moreToggle.setAttribute('aria-expanded',String(!moreTools.hidden));
};
$('player-help').onclick=e=>openModal(help,e.currentTarget);
const editionStart = setupCard.querySelector('[data-lab-start]');
let setupSeen = false;
if ('IntersectionObserver' in window) {
 const notice = new IntersectionObserver(entries => {
  if (entries.some(entry => entry.intersectionRatio >= .75)) {
   setupSeen = true;
   notice.disconnect();
  }
 }, {threshold:.75});
 notice.observe($('voice-answer').closest('.listen-setting'));
}
// Add playback buttons beside existing content, without rebuilding editorial HTML or ratings.
const detail=document.createElement('section');
detail.hidden=true;
detail.setAttribute('aria-label','Current reader chapter');
detail.append(document.createElement('h2'),document.createElement('p'));
document.querySelector('.edition-overview').before(detail);
for(const [i,c] of editions[version].chapters.entries()){
 let target=c.id==='trending'?document.querySelector('.trend-strip'):document.getElementById(c.anchor);
 if(!target)continue;
 if(c.id==='trending')target.id=c.anchor;
 // The General media section also has a heading with the same id as its preceding anchor.
 const heading=c.article?articleHeading(target):target.tagName==='SPAN'?target.parentElement.nextElementSibling:target;
 if(!heading)continue;
 const button=document.createElement('button');
 button.type='button';button.className='lab-btn lab-story';button.dataset.labStart=String(i);
 button.textContent=c.article?'Summary':'Play this section';button.setAttribute('aria-label',(c.article?'Play article summary':button.textContent)+' — '+c.title);
 heading.after(button);
 if(hasChoices(i)){
  const group=choiceButtons(i,false);
  button.replaceWith(group);group.prepend(button);
  continue;
 }
 if(c.source?.url){
  const source=document.createElement('button');
  source.type='button';source.className='lab-btn';source.dataset.directSource=String(i);
  const access=accessFor(c.source);
  source.textContent=c.source.deepDive?'Listen to In Practice':access.readAtPublisher?'Hear article availability':'Listen to full article';source.onclick=()=>{claimPlayback();sourceArticle(i)};
  button.after(source);
  if(access.reason){
   const info=document.createElement('p'),link=document.createElement('a');
   info.dataset.articleAccess=String(i);link.textContent=(c.source.deepDive?'Read original at ':'Read at ')+access.name;
   link.href=c.source.url;link.target='_blank';link.rel='noopener noreferrer';
   info.append(access.reason+' ',link);source.after(info);
   const readable=readerEdition.date==='2026-12-07'&&decemberSources.get(c.source.url)?.[1];
   if(c.source.deepDive&&(c.source.file||c.source.passages?.length||readable)){
    const full=document.createElement('button');
    full.type='button';full.className='lab-btn';full.textContent='Listen to the original article';
    full.onclick=()=>{claimPlayback();sourceArticle(i,0,0,true)};info.after(full);
   }
  }
 }
}
let pendingChapter = null;
const editionLabel = editionStart.textContent;
for (const button of document.querySelectorAll('[data-lab-start]')) {
 button.onclick = () => {
  const requested = Number(button.dataset.labStart);
  if (button !== editionStart && state === 'idle' && !setupSeen) {
   pendingChapter = requested;
   editionStart.textContent = (editions[version].chapters[requested].article?'Play article summary · ':'Play section · ') + editions[version].chapters[requested].title;
   setupCard.scrollIntoView({block:'center'});
   $('listen-setup-title').focus({preventScroll:true});
   return;
  }
  const chapterIndex = button === editionStart && pendingChapter !== null ? pendingChapter : requested;
  pendingChapter = null;
  if(button===editionStart)rate.value="1";
  editionStart.textContent = editionLabel;
  claimPlayback();if(button===editionStart&&promptBase)startEdition(chapterIndex);else go(chapterIndex);
 };
}
for(const v of versions)v.onchange=()=>{if(v.value===version)return;const started=state!=='idle'&&state!=='done',play=state==='brief'&&!audio.paused;version=v.value;configure();if(started)go(index,play);else {prepareIdleAudio();$('lab-resume').hidden=true}};
chapter.onchange=()=>{
 const selected=Number(chapter.value);
 if(state==='idle'||state==='done'){index=selected;pendingChapter=selected;prepareIdleAudio();return}
 claimPlayback();go(selected);
};rate.onchange=()=>{audio.playbackRate=Number(rate.value);updateArticleClock();persist()};
if(['0.85','1','1.25','1.5','2'].includes(saved.rate))rate.value=saved.rate;
for(const a of document.querySelectorAll('[data-publisher-listen]'))a.addEventListener('click',()=>{audio.pause()});
const savedIndex=editions[version].chapters.findIndex(c=>c.id===saved.chapterId);
if(savedIndex>=0){
 $('lab-resume').hidden=false;$('lab-resume').textContent='Resume';
 $('lab-resume').onclick=()=>{
  claimPlayback();
  if(['boundary','listening-transition'].includes(saved.mode))boundary(savedIndex);
  else if(hasChoices(savedIndex)&&['listening-menu','external'].includes(saved.mode)){
   index=savedIndex;for(const kind of saved.heardChoices||[])if(optionsFor(savedIndex).includes(kind))heardChoices.add(kind);
   if(saved.mode==='external')sourceArticle(index,Number(saved.pos)||0,0,saved.choiceTrack==='article',saved.choiceTrack||'practice');else listeningMenu(index);
  }else if(saved.mode==='external' && (sourceAt(savedIndex)?.deepDive||sourceAt(savedIndex)?.file))sourceArticle(savedIndex,Number(saved.pos)||0,0,!!saved.originalTrack);
  else if(saved.mode==='waiting'&&savedIndex+1<editions[version].chapters.length)go(savedIndex+1);
  else if(saved.mode==='on-demand' && sourceAt(savedIndex)?.url)sourceArticle(savedIndex,Number(saved.pos)||0,Number(saved.articlePart)||0,true);
  else if(saved.mode==='ask' && sourceAt(savedIndex)?.url){index=savedIndex;ask(!!saved.nextQuestion)}
  else if(saved.mode==='brief')go(savedIndex,true,Number(saved.pos)||0,false,true);
  else go(savedIndex);
 };
}
function prepareIdleAudio(){
 const item=editions[version].chapters[index];
 audio.src=optionalPage(index)?new URL((namedPages.has(item.id)?item.id:'page')+'.mp3',pagePrompts).href:item.file;
 audio.playbackRate=Number(rate.value);
}
window.addEventListener('pagehide',()=>{if(state!=='done')persist();clearMicAtEnd();cleanup()});configure();prepareIdleAudio();

function alignItem(i,id){
 const item=editions[version].chapters[i];
 detail.hidden=true;
 if(!item.article && !item.trend && !document.querySelector('[data-reader-home]'))return;
 if(item.trend){
  // The existing Read along disclosure owns the transcript. Never duplicate it in the page.
  detail.hidden=true;
  detail.firstElementChild.textContent='';
  detail.lastElementChild.textContent='';
  return;
 }
 let target=document.getElementById(item.anchor);
 detail.hidden=!!target;
 if(!target){
  detail.firstElementChild.textContent=item.title;
  detail.lastElementChild.textContent=item.paragraphs.slice(1).map(p=>p.text).join(' ');
  target=detail;
 }
 if(!target || serial!==id)return;
 followPanel?.disconnect();followPanel=null;
 if(item.article)target=articleHeading(target);
 const shell=$('reader-shell');
 shell.scrollTop=0;
 let previousGap=null;
 function place(){
  if(serial!==id||index!==i||panel.hidden||!target.isConnected)return;
  const gap=target.getBoundingClientRect().top;
  // Respect manual scrolling after the article comes into view.
  if(previousGap!==null&&Math.abs(gap-previousGap)>3)return;
  const offset=shell.getBoundingClientRect().height+10;
  window.scrollBy({top:gap-offset,behavior:'instant'});
  previousGap=target.getBoundingClientRect().top;
 }
 place();
 if(item.article&&window.ResizeObserver){
  followPanel=new ResizeObserver(place);
  followPanel.observe(shell);
 }
}
function articleHeading(marker){
 if(marker.matches('h2,h3'))return marker;
 let node=marker.tagName==='SPAN'?marker.parentElement:marker;
 for(let n=0;n<3&&node;n++){
  node=node.nextElementSibling;
  if(node?.matches('h2,h3'))return node;
 }
 return marker;
}
// Native scrubbing changes the media position without going through seekRecording.
// Drop the Stop bookmark so persistence and Continue follow the new position.
function rememberCompanionSeek(){
 if(state!=='external'||yielded||articleRun||pendingSeek||stoppedSourceTime===null)return;
 if(audio.ended||audio.error||!Number.isFinite(audio.currentTime))return;
 stoppedSourceTime=null;
 persist();
}
audio.addEventListener('seeked',rememberCompanionSeek);
function resumePlayback(){
 if(state==='boundary'&&questionFinished){announceNext(index);return}
 if(state==='listening-menu'&&questionFinished){listeningMenu(index);return}
 if(yielded)return;
 cancelTimeReport(false);
 if(pendingSeek){pendingSeek.play=true;countdownHeld=false;return}
 if(articleRun){countdownHeld=false;articleRun.resume();return}
 if(state==='waiting'||(state==='notice'&&(audio.ended||audio.error))){advance();return}
 if(state==='idle'||state==='done'){rate.value='1';go(0);return}
 countdownHeld=false;
 if(audio.seeking)rememberCompanionSeek();
 if(state==='external'&&stoppedSourceTime!==null){
  const target=stoppedSourceTime;stoppedSourceTime=null;
  if(Math.abs(audio.currentTime-target)>.02){seekRecording(target,true);return}
 }
 if(state==='ask'&&questionFinished){prepareAnswer();return}
 if(audio.paused)audio.play().catch(()=>{status.textContent='Select Play to continue.'});
}
function restore(wasPlaying){
 if(state==='ask'&&questionFinished){if(!countdownHeld)prepareAnswer();return}
 if(wasPlaying)resumePlayback();
}
function cancelFollowup(){
 if(!followup)return;
 const playing=followup.playing;clearFollowup();status.textContent='';restore(playing);
}
function promptFor(type,text,retry=false){
 const playing=followup?followup.playing:(articleRun?articleRun.playing:!audio.paused);
 articleRun?.pause();
 stopPrompt();clearClock();stopListening();audio.pause();followup={type,playing,retry};
 status.textContent=text;
 const token=promptGeneration;
 const wait=()=>{if(token!==promptGeneration)return;promptSpeaking=false;clearTimeout(followTimer);followTimer=setTimeout(cancelFollowup,7000);};
 if(window.speechSynthesis && window.SpeechSynthesisUtterance){
  const question=new window.SpeechSynthesisUtterance(text);question.lang='en-US';
  promptSpeaking=true;question.onend=wait;question.onerror=wait;
  followTimer=setTimeout(()=>{if(token===promptGeneration){window.speechSynthesis.cancel();wait();}},6500);
  window.speechSynthesis.speak(question);
 }else wait();
}
function destination(type,value){
 const titles=editions[version].chapters.map(c=>c.title);
 if(!value){promptFor(type,type==='page'?'Which page would you like me to read?':'Which article, one through six?');return}
 const n=ReaderCommands.articleNumber(value);
 const hits=type==='article'?editions[version].chapters.flatMap((c,i)=>c.article===n && n!==null?[i]:[]):ReaderCommands.pages(value,titles);
 if(hits.length===1){go(hits[0]);return}
 if(followup?.retry){cancelFollowup();status.textContent='Selection canceled.';return}
 const hint=type==='article'?'Choose an article from one to six.':hits.length?'Which page? '+hits.slice(0,3).map(i=>titles[i]).join(', or ' )+'?':'Which page? Try Sources, Watchlist, or About.';
 promptFor(type,hint,true);
}
function openModal(dialog,opener){
 if(dialog.open)return;
 if(timeReport)cancelTimeReport(true);
 if(followup)cancelFollowup();
 modalWasPlaying=articleRun?articleRun.playing:!audio.paused;articleRun?.pause();audio.pause();clearClock();stopListening();
 dialog._opener=opener||document.activeElement;dialog.showModal();
}
function closeModal(dialog,restoreAudio=true){
 if(!dialog.open)return;
 dialog.close();dialog._opener?.focus({preventScroll:true});
 if(restoreAudio)restore(modalWasPlaying);
}
function setPace(cmd){
 const values=[...rate.options].map(o=>o.value);
 let next=cmd.value;
 if(cmd.type==='normal')next='1';
 if(cmd.type==='faster'||cmd.type==='slower')next=values[Math.max(0,Math.min(values.length-1,values.indexOf(rate.value)+(cmd.type==='faster'?1:-1)))];
 if(!values.includes(next)){status.textContent='Available speeds: '+values.join(', ')+'.';return}
 rate.value=next;rate.onchange();status.textContent='Speed '+next+'×.';
}
function execute(raw){
 const words=ReaderCommands.normalize(raw);
 if(ReaderCommands.parse(raw)?.type==='end'){if(state==='done')return false;finishEdition();return true}
 if(!help.open&&!commandMenu.open&&hasChoices(index)){
  if(state==='external'&&words==='next'){announceNext(index);return true}
  if(state==='listening-menu' && ['podcast','in practice','read article','read the article','article','options','next'].includes(words)){
   if(words==='next')announceNext(index);
   else if(words!=='options'&&(!words.includes('article')||sourceAt(index).file)){
    const kind=words==='podcast'?'podcast':words==='in practice'?'practice':'article';
    if(!optionsFor(index).includes(kind)||heardChoices.has(kind))listeningMenu(index);else sourceArticle(index,0,0,kind==='article',kind);
   }else listeningMenu(index,words==='options'?'':'unavailable');
   return true;
  }
  if(state==='external'&&choiceTrack&&words==='repeat'){sourceArticle(index,0,0,choiceTrack==='article',choiceTrack);return true}
 }
 const cmd=ReaderCommands.parse(raw);
 if(help.open){
  if(cmd?.type==='close'||cmd?.type==='cancel'){closeModal(help);return true}
  return false;
 }
 if(commandMenu.open)return false;
 if(cmd && ['length','remaining','timing'].includes(cmd.type)){return reportArticleTime(cmd.type)}
 if(timeReport && cmd)cancelTimeReport(!['stop','resume','next','previous','article','page','repeat'].includes(cmd.type));
 if(cmd?.type==='cancel'){
  if(followup)cancelFollowup();else if(state==='ask')decline();
  return true;
 }
 if(followup && !cmd){destination(followup.type,ReaderCommands.normalize(raw));return true}
 if(!cmd)return false;
 if(cmd.type==='help'){openModal(help);return true}
 if(cmd.type==='article'||cmd.type==='page'){destination(cmd.type,cmd.value);return true}
 if(followup){if(cmd.type==='stop'||cmd.type==='resume')clearFollowup();else cancelFollowup()}
 switch(cmd.type){
  case 'stop':
   if(state==='idle'||state==='done')return false;
   if(pendingSeek)pendingSeek.play=false;
   articleRun?.pause();audio.pause();
   if(state==='external')stoppedSourceTime=pendingSeek?.target??audio.currentTime;
   clearClock();stopListening();countdownHeld=true;persist();status.textContent='';updatePlayButton();break;
  case 'resume':status.textContent='';resumePlayback();updatePlayButton();break;
  case 'forward':case 'backward':{
   if(articleRun){countdownHeld=false;return articleRun.jump(cmd.type==='forward'?15:-15)}
   if(!['brief','external'].includes(state)||!Number.isFinite(audio.duration)||audio.duration<=0)return false;
   const limit=Math.max(0,audio.duration-.1);
   const from=pendingSeek?.target??audio.currentTime;
   stoppedSourceTime=null;countdownHeld=false;
   seekRecording(Math.max(0,Math.min(limit,from+(cmd.type==='forward'?15:-15))),true);
   persist();updateArticleClock();break;
  }
  case 'next':advance();break;
  case 'previous':if(index>0)go(index-1);else status.textContent='First item.';break;
  case 'repeat':if(state==='boundary')go(index,true,0,false,true);else if(state==='notice')showUnavailable(index,msg.textContent);else if(articleRun||state==='external')sourceArticle(index,0,0,!!articleRun||originalTrack);else go(index);break;
  case 'faster':case 'slower':case 'normal':case 'speed':setPace(cmd);break;
  case 'yes':case 'no':
   if(!['ask','boundary'].includes(state)||!questionFinished)return false;
   if(state==='boundary'&&cmd.type==='no'){status.textContent='Waiting for your choice.';return true}
   cmd.type==='yes'?yes():decline();break;
  default:return false;
 }
 return true;
}
let timeReport=null;
function articleTiming(){
 const duration=audio.duration;
 if(state!=='external'||audio.error||!Number.isFinite(duration)||duration<=0)return null;
 const pos=Math.min(duration,Math.max(0,audio.currentTime||0));
 const speed=audio.playbackRate>0?audio.playbackRate:1;
 return {total:Math.ceil(duration),left:Math.ceil((duration-pos)/speed),fraction:pos/duration,speed};
}
function updateArticleClock(){
 if(state!=='external')return;
 const t=articleTiming(),bar=$('article-progress');
 $('hear-time').disabled=!t;
 if(!t){bar.removeAttribute('value');$('article-time').textContent=audio.error?'Article timing unavailable':'Loading article time…';return}
 bar.value=t.fraction;
 const label=stamp(t.left)+' left · '+stamp(t.total)+' total'+(t.speed===1?'':' at '+t.speed+'×');
 if($('article-time').textContent!==label)$('article-time').textContent=label;
}
for(const event of ['loadedmetadata','durationchange','timeupdate','seeking','seeked','ratechange','pause']){
 audio.addEventListener(event,updateArticleClock);
}
function timePhrases(seconds){
 const parts=[];
 for(const [size,unit] of [[3600,'hour'],[60,'minute'],[1,'second']]){
  const n=Math.floor(seconds/size);seconds%=size;
  if(n)parts.push(n+' '+unit);
 }
 if(!parts.length)return ['zero seconds.'];
 if(parts.length>1)parts.splice(-1,0,'and');
 return parts;
}
function cancelTimeReport(resume){
 const active=timeReport;if(!active)return;
 timeReport=null;active.controller.abort();promptSpeaking=false;updatePlayButton();
 if(resume && active.playing && state==='external' && active.id===serial && audio.paused)resumePlayback();
}
function reportArticleTime(kind){
 if(articleRun){status.textContent='On-demand narration · passage '+(articleRun.index+1)+' of '+articleRun.text.length+'.';return true}
 if(state!=='external'){status.textContent='Article timing is available while reading a full source article.';return false}
 const t=articleTiming();if(!t){updateArticleClock();return false}
 const playing=timeReport?timeReport.playing:(followup?followup.playing:!audio.paused);
 cancelTimeReport(false);
 if(followup)clearFollowup();
 audio.pause();promptSpeaking=true;
 const entry={id:serial,playing,controller:new AbortController()};timeReport=entry;updatePlayButton();
 const keys=[];
 if(kind!=='remaining')keys.push('The full recording is',...timePhrases(t.total));
 if(kind!=='length')keys.push('You have',...timePhrases(t.left),'left at this speed.');
 const answer=keys.map(k=>k.replace(/^(\d+) (hour|minute|second)$/,(_,n,unit)=>n+' '+unit+(n==='1'?'':'s'))).join(' ').replace(' You have','. You have');
 status.textContent=answer;
 const done=()=>{if(timeReport===entry)cancelTimeReport(true)};
 const timer=setTimeout(done,15000);
 TimeVoice.speak(keys,entry.controller.signal).catch(()=>{
  if(timeReport===entry)status.textContent=answer+' · Voice reply unavailable.';
 }).finally(()=>{clearTimeout(timer);done()});
 return true;
}
$('hear-time').onclick=()=>{claimPlayback();return reportArticleTime('timing')};
for(const event of ['pointerdown','keydown'])audio.addEventListener(event,()=>{if(yielded)claimPlayback()});
audio.addEventListener('play',()=>{
 if(yielded){audio.pause();return}
 if(!claimed)claimPlayback();
 if((state==='idle'||state==='done')&&!audio.paused){
  const selected=pendingChapter??index;pendingChapter=null;go(selected,true,audio.currentTime,true);return;
 }
 if(timeReport)cancelTimeReport(false);
 updatePlayButton();
});
const pageMenu=$('command-page');
editions[version].chapters.forEach((c,i)=>{
 const li=document.createElement('li');li.textContent=c.title;$('help-pages').append(li);
 pageMenu.add(new Option(c.article&&c.source?.file?'Read article · '+c.title:c.title,i));
});
for(const [action,label] of [['Stop','Stop'],['Continue','Continue'],['Jump back','Back 15 seconds'],['Jump forward','Forward 15 seconds'],['Previous','Previous'],['Next','Next'],['Repeat','Repeat item'],['End edition','End edition'],['Slower','Slower'],['Faster','Faster'],['Normal speed','1×']]){
 const b=document.createElement('button');b.type='button';b.textContent=label;
 b.onclick=()=>{
  const restoreFirst=['Faster','Slower','Normal speed','Previous'].includes(action);
  if(action!=='Stop')claimPlayback();
  closeModal(commandMenu,restoreFirst);execute(action);
 };
 commandMenu.querySelector('.command-grid').append(b);
}
$('help-open').onclick=e=>openModal(help,e.currentTarget);
$('command-open').onclick=e=>{pageMenu.value=String(index);openModal(commandMenu,e.currentTarget)};
$('help-close').onclick=()=>closeModal(help);$('command-close').onclick=()=>closeModal(commandMenu);
$('menu-help').onclick=()=>{const playing=modalWasPlaying;closeModal(commandMenu,false);openModal(help,$('command-open'));modalWasPlaying=playing;};
$('page-go').onclick=()=>{claimPlayback();closeModal(commandMenu,false);go(Number(pageMenu.value))};
for(const d of [help,commandMenu])d.addEventListener('cancel',e=>{e.preventDefault();closeModal(d)});

})();
