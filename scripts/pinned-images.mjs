// Only the existing, reviewed PNG at the commit that passed package staging is eligible.
import fs from 'node:fs';
import assert from 'node:assert/strict';
export const siteBase='https://gttome.github.io/Daily-AI-Brief-Compiler/';
const raw='https://raw.githubusercontent.com/gttome/Daily-AI-Brief-Compiler/';
export function packagePath(date,id){
 assert.match(date,/^20\d\d-\d\d-\d\d$/);
 assert.match(id,/^[a-zA-Z0-9_-]+$/);
 return 'external-image-packages/'+date+'/images/'+id+'.png';
}
export function pinned(date,id,commit,digest){
 if(date>='2026-12-16'){
  packagePath(date,id);
  assert.match(digest,/^[0-9a-f]{64}$/);
  assert.match(commit,/^[0-9a-f]{40}$/);
  return 'https://brief-continuity.gtome.chatgpt.site/Daily-AI-Brief-Compiler/media/'+digest+'.png';
 }
 assert.match(commit,/^[0-9a-f]{40}$/);
 return raw+commit+'/'+packagePath(date,id);
}
export function publicImage(row,date,commit){
 if(!Object.hasOwn(row,'delivery_url'))return siteBase+row.route+'?v='+row.sha256.slice(0,12);
 assert.equal(row.delivery_url,pinned(date,row.story_id,commit,row.sha256));
 return row.delivery_url;
}
export function attachZoom(html,images){
 // Scope the current viewer to the exact authorized PNGs. Never change shared historic JS.
 const viewer=fs.readFileSync(new URL('../assets/premium-image-zoom.js',import.meta.url),'utf8');
 const marker="return u.protocol==='https:'";
 assert.equal(viewer.split(marker).length,2);
 const allowed=images.map(r=>r.delivery_url);
 assert.ok(allowed.every(u=>typeof u==='string'&&(u.startsWith(raw)||u.startsWith('https://brief-continuity.gtome.chatgpt.site/Daily-AI-Brief-Compiler/media/'))&&!/[<>"'\\]/.test(u)));
 const script=viewer.replace(marker,'if('+JSON.stringify(allowed)+'.includes(u.href))return true;\n        '+marker);
 assert.ok(html.includes('</body>')&&html.includes('</head>')&&!html.includes('data-pinned-viewer'));
 if(!html.includes('/assets/css/premium-image-zoom.css'))
  html=html.replace('</head>','<link rel="stylesheet" href="/Daily-AI-Brief-Compiler/assets/css/premium-image-zoom.css"></head>');
 // Size the viewer on both permanent stories and dated readers. The former
 // omit reader.css. Keep the shared historical stylesheet unchanged.
 html=html.replace('</head>',`<style data-pinned-controls>
.premium-image-enlarge-controls > button, .premium-image-enlarge-controls > a,
.premium-image-viewer-toolbar > button, .premium-image-viewer-toolbar > a {
 box-sizing:border-box; min-height:44px; min-width:44px;
 display:inline-flex; align-items:center; justify-content:center; overflow-wrap:anywhere;
}
dialog.premium-image-viewer[open] { display:flex; flex-direction:column; overflow:auto; }
.premium-image-viewer-viewport { min-height:80px; flex-shrink:1; }
</style></head>`);
 return html.replace('</body>',()=>'<script data-pinned-viewer>'+script+'</script>\n</body>');
}
export function rewritePage(html,images,one){
 const matches=[];
 for(const row of images){
  if(!html.includes('src="'+row.url+'"'))continue;
  const marker='src="'+row.url+'"';
  assert.equal(html.split(marker).length,2);
  assert.equal(html.split(row.url).length-1,one?4:1);
  assert.match(row.route,/^briefs\/images\/20\d\d-\d\d-\d\d\/dab-edition-20\d\d-\d\d-\d\d-m(?:01|02|10|11|12|14)\.png$/);
  html=html.replace(marker,'data-brief-image="'+row.route.split('/').pop()+'" '+marker).replaceAll(row.url,row.delivery_url);
  matches.push(row);
 }
 assert.equal(matches.length,one?1:6);
 return attachZoom(html,matches);
}
