import {publicImage} from './pinned-images.mjs';
// I3: actual loaded image-region evidence, not header screenshot counts.
// No semantic image PASS is inferred from browser automation.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {readImageProcessVersions} from './image-process-versions.mjs';
import {verifyImageRegionInSavedPng} from './image-capture-pixel-match.mjs';
const BASE='https://gttome.github.io/Daily-AI-Brief-Compiler/';
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const fail=s=>{throw Error('image_element24:'+s);};
export function imageViewports(edition){return {desktop:{width:1440,height:1000},mobile:{width:edition>='2026-11-03'?320:390,height:844}};}
const VIEWPORTS=imageViewports('2026-11-02');
const FOCUS_SLOTS={
 'Technical AI Engineering':['m01','m02'],
 'Applied Generative AI for Knowledge Workers':['m10','m11'],
 'Agents for Everyone':['m12','m14']
};
export function planImageElementTargets({job,manifest,prepared}){
 if(job?.schema_version!=='external-compiler-image-job-v1'||manifest?.schema_version!=='external-compiler-image-package-v1'||
   job.edition_date!==manifest.edition_date||job.execution_id!==manifest.execution_id||
   !Array.isArray(job.stories)||job.stories.length!==6||
   !Array.isArray(manifest.images)||manifest.images.length!==6)fail('invalid_six_image_source');
 const map=new Map(manifest.images.map(x=>[x.story_id,x])),counts=new Map(),slots=new Set(),targets=[];
 if(map.size!==6)fail('duplicate_manifest_story_id');
 for(const story of job.stories){
   const focus=story.complete_compiler_story?.focus,choices=FOCUS_SLOTS[focus];
   const pos=counts.get(focus)||0;counts.set(focus,pos+1);
   const img=map.get(story.story_id),slot=choices?.[pos];
   if(!img||!slot||slots.has(slot)||img.width!==1200||img.height!==630||
     img.accepted_locked!==true||img.visual_review?.result!=='PASS'||
     img.visual_review.inspected_png_sha256!==img.sha256||
     !/^[a-f0-9]{64}$/.test(img.sha256||'')||!img.alt_text?.trim()||
     !story.permanent_url?.startsWith(BASE+'stories/'+job.edition_date+'/'))
     fail('unreviewed_or_incorrect_story_binding:'+story.story_id);
   slots.add(slot);
   const imageRoute='briefs/images/'+job.edition_date+'/dab-edition-'+job.edition_date+'-'+slot+'.png';
   const row=prepared?.images.find(x=>x.story_id===story.story_id);
   if(prepared&&(row?.sha256!==img.sha256||row?.route!==imageRoute||prepared.edition_date!==job.edition_date))fail('unbound_capture');
   const imageUrl=row?.delivery_url?publicImage(row,job.edition_date,prepared.staged_package_head):BASE+imageRoute+'?v='+img.sha256.slice(0,12);
   for(const context of ['dated_brief','permanent_story']){
     const pageUrl=context==='dated_brief'?BASE+'briefs/'+job.edition_date+'/':story.permanent_url;
     for(const viewport of Object.keys(VIEWPORTS)){
       targets.push({target_id:story.story_id+':'+context+':'+viewport,story_id:story.story_id,slot,
         context,viewport,viewport_size:imageViewports(job.edition_date)[viewport],page_url:pageUrl,image_url:imageUrl,expected_sha256:img.sha256,
         expected_alt_text:img.alt_text,headline:story.complete_compiler_story.headline});
     }
   }
 }
 if(targets.length!==24||slots.size!==6||[...counts.values()].some(v=>v!==2))fail('incorrect_24_matrix');
 return targets;
}
export function evaluateImageTargetEvidence({targets,rows,reviews=[]}){
 const expected=new Map(targets.map(x=>[x.target_id,x]));
 const captured=new Map(),reviewed=new Map(reviews.map(x=>[x.target_id,x]));
 if(expected.size!==24||!Array.isArray(rows)||!Array.isArray(reviews))fail('invalid_matrix');
 const defects=[];
 for(const row of rows){
   if(!expected.has(row.target_id)||captured.has(row.target_id))defects.push('duplicate_or_unexpected_target:'+row.target_id);
   else captured.set(row.target_id,row);
 }
 if(reviewed.size!==reviews.length)defects.push('duplicate_review');
 for(const [key,t] of expected){
   const row=captured.get(key),r=reviewed.get(key);
   const date=t.image_url.match(/(?:briefs\/images|external-image-packages)\/(\d{4}-\d{2}-\d{2})\//)?.[1];
   if(date>='2026-11-03'&&JSON.stringify(row?.viewport_size)!==JSON.stringify(imageViewports(date)[t.viewport]))defects.push('viewport_not_proven:'+key);
   if(!row||row.page_url!==t.page_url||row.image_url!==t.image_url||
     row.live_image_sha256!==t.expected_sha256||row.alt_text!==t.expected_alt_text||
     row.natural_width!==1200||row.natural_height!==630||
     row.img_complete!==true||row.image_in_capture!==true||
     row.horizontal_overflow!==false||!row.screenshot_sha256||!row.screenshot_path||
     row.clip_pass!==true||
     (t.image_url.match(/(?:briefs\/images|external-image-packages)\/(\d{4}-\d{2}-\d{2})\//)?.[1]>='2026-10-29'&&
       row.image_pixel_proof?.result!=='PASS'))defects.push('target_unproven:'+key);
   if(!r||r.result!=='PASS'||!['human','semantic_pixel_inspection'].includes(r.inspection_method)||
     typeof r.reviewer!=='string'||r.reviewer.length<3||
     r.screenshot_sha256!==row?.screenshot_sha256||
     r.accepted_image_sha256!==t.expected_sha256||
     r.small_text_legible!==true||r.no_clipping_overlap_pseudotext!==true||
     r.story_mechanism_correct!==true)
     defects.push('pixel_review_unproven:'+key);
 }
 return {schema_version:'external-image-element24-verification-v1',
   result:defects.length?'BLOCKED_INCOMPLETE':'VISUAL_24_VERIFIED',
   expected_targets:24,captured_targets:captured.size,
   reviewed_pass:24-defects.filter(x=>x.startsWith('pixel_review_unproven:')).length,
   defects,automatic_screenshot_count_not_visual_pass:true};
}
export async function captureImageTargetEvidence({job,manifest,prepared,outDir,chromium,fetchImpl=fetch}){
 const targets=planImageElementTargets({job,manifest,prepared});
 if(!chromium)fail('real_chromium_driver_required');
 fs.mkdirSync(outDir,{recursive:true});
 const browser=await chromium.launch({executablePath:process.env.CHROME_BINARY,
   headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
 const rows=[];
 try{
  for(const target of targets){
   const vp=target.viewport_size,page=await browser.newPage({viewport:vp,deviceScaleFactor:1});
   try{
    // This is a read-only capture of the published reader and its static
    // assets. Exclude unrelated external widgets and feedback submissions.
    await page.route('**/*',route=>{
      const request=route.request();
      return (request.url().startsWith(BASE)||(request.resourceType()==='image'&&targets.some(t=>t.image_url===request.url())))&&['GET','HEAD'].includes(request.method())
        ?route.continue():route.abort();
    });
    const response=await page.goto(target.page_url,{waitUntil:'domcontentloaded',timeout:45000});
    if(response?.status()!==200)fail('target_page_http:'+target.target_id);
    const fileName=target.image_url.split('/').pop().split('?')[0];
    const matching=page.locator('img[src*="'+fileName+'"]');
    if(await matching.count()!==1)fail('not_exactly_one_target_image:'+target.target_id);
    // The reader requests smooth page scrolling. Measuring immediately after
    // scrollIntoView() formerly read a y>13,000px offscreen rectangle.
    // Force an immediate scroll in this temporary browser only, then wait for
    // a stable, fully visible image region. No live HTML/CSS is modified.
    await page.addStyleTag({content:'html, body { scroll-behavior: auto !important; scroll-snap-type: none !important; }'});
    await matching.evaluate(async el=>{
       if(!el.complete)await new Promise((resolve,reject)=>{
         el.addEventListener('load',resolve,{once:true});el.addEventListener('error',reject,{once:true});
         setTimeout(()=>reject(Error('image load timeout')),20000);
       });
       el.scrollIntoView({behavior:'instant',block:'center',inline:'nearest'});
    });
    await matching.scrollIntoViewIfNeeded({timeout:20000});
    await page.waitForFunction(srcPart=>{
      const target=[...document.querySelectorAll('img')].find(el=>el.src.includes(srcPart));
      if(!target||!target.complete||target.naturalWidth!==1200||target.naturalHeight!==630)return false;
      const box=target.getBoundingClientRect();
      return box.width>=150&&box.height>=75&&box.x>=-1&&box.y>=-1&&
        box.right<=innerWidth+1&&box.bottom<=innerHeight+1;
    },fileName,{timeout:20000});
    const readMeta=()=>matching.evaluate(el=>{
      const b=el.getBoundingClientRect();
      const headings=Array.from(document.querySelectorAll('h1,h2,h3')).filter(h=>h.compareDocumentPosition(el)&Node.DOCUMENT_POSITION_FOLLOWING);
      return {src:el.src,alt:el.alt,complete:el.complete,naturalWidth:el.naturalWidth,naturalHeight:el.naturalHeight,
        box:{x:b.x,y:b.y,width:b.width,height:b.height},heading:headings.at(-1)?.textContent?.trim()??'',
        overflow:document.documentElement.scrollWidth>window.innerWidth+1};
    });
    // Element screenshots may scroll the page. Measure after that step, then
    // save the full viewport so the screenshot uses the same origin as the DOM.
    const elementPng=job.edition_date>='2026-10-29'
      ?await matching.screenshot({type:'png',animations:'disabled'}):null;
    await matching.evaluate(async el=>{
      await el.decode();
      await document.fonts.ready;
      el.scrollIntoView({behavior:'instant',block:'center',inline:'nearest'});
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    });
    const meta=await readMeta();
    if(meta.src!==target.image_url||meta.alt!==target.expected_alt_text||!meta.complete||
      meta.naturalWidth!==1200||meta.naturalHeight!==630||
      meta.box.width<150||meta.box.height<75||meta.overflow||
      meta.box.x<0||meta.box.y<0||meta.box.x+meta.box.width>vp.width+1||
      meta.box.y+meta.box.height>vp.height+1)fail('image_area_or_size_invalid:'+target.target_id+':'+JSON.stringify({viewport:vp,actual:meta}));
    const file=target.target_id.replaceAll(':','--')+'.png',screenshotPath=path.join(outDir,file);
    const screenshot=await page.screenshot({path:screenshotPath,type:'png',animations:'disabled'});
    if(JSON.stringify((await readMeta()).box)!==JSON.stringify(meta.box))
      fail('image_moved_during_capture:'+target.target_id);
    const imgResponse=await fetchImpl(meta.src);
    if(imgResponse.status!==200||hash(Buffer.from(await imgResponse.arrayBuffer()))!==target.expected_sha256)
      fail('live_image_hash_mismatch:'+target.target_id);
    // Require the existing RGB proof for all editions where it already applies.
    let pixelProof={result:'SKIPPED_HISTORICAL'};
    if(elementPng){
      pixelProof=verifyImageRegionInSavedPng({capturePng:screenshot,elementPng,
        offsetX:meta.box.x,offsetY:meta.box.y});
      if(pixelProof.result!=='PASS')fail('actual_saved_capture_pixels_do_not_show_image:'+target.target_id+':'+JSON.stringify(pixelProof));
    }
    rows.push({target_id:target.target_id,page_url:target.page_url,image_url:meta.src,
      live_image_sha256:target.expected_sha256,alt_text:meta.alt,
      natural_width:meta.naturalWidth,natural_height:meta.naturalHeight,
      img_complete:true,image_in_capture:true,clip_pass:true,horizontal_overflow:false,
      screenshot_path:file,screenshot_sha256:hash(screenshot),
      image_pixel_proof:pixelProof,element_screenshot_sha256:elementPng?hash(elementPng):null,
      viewport:target.viewport,viewport_size:vp,image_box:meta.box,context_heading:meta.heading,
      pixel_review_status:'UNREVIEWED',captured_at:new Date().toISOString()});
   }finally{await page.close();}
  }
 }finally{await browser.close();}
 const output={schema_version:'external-image-element24-captures-v1',edition_date:job.edition_date,
   targets,rows,automated_capture_is_not_visual_review:true};
 fs.writeFileSync(path.join(outDir,'captures.json'),JSON.stringify(output,null,2)+'\n');
 return output;
}
async function main(){
 const [jobFile,manifestFile,outDir,receipt]=process.argv.slice(2);
 if(!outDir)fail('usage: node scripts/capture-image-element24.mjs <job> <manifest> <output-dir>');
 if(readImageProcessVersions().image_target_capture_policy!=='element24_v1'){
   console.log(JSON.stringify({result:'LEGACY_CAPTURE_SELECTED_NO_NEW_TARGETS'}));return;
 }
 const {chromium}=await import('playwright-core');
 const result=await captureImageTargetEvidence({job:JSON.parse(fs.readFileSync(jobFile)),
   manifest:JSON.parse(fs.readFileSync(manifestFile)),prepared:receipt?JSON.parse(fs.readFileSync(receipt)):undefined,outDir,chromium});
 const assessment=evaluateImageTargetEvidence({targets:result.targets,rows:result.rows});
 fs.writeFileSync(path.join(outDir,'status.json'),JSON.stringify(assessment,null,2)+'\n');
 console.log(JSON.stringify(assessment));
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))
 await main();
