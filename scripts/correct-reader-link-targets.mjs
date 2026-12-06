import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {openReaderLinksSeparately} from '../compiler/reader-links.mjs';

const [root,date,receipt] = process.argv.slice(2);
if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw Error('Invalid edition');
const read = route => fs.readFileSync(path.join(root,route),'utf8');
const dated = 'briefs/'+date+'/';
const current = read('index.html').includes('data-brief-date="'+date+'"');
const routes = [...(current ? ['index.html','latest.html','sources/index.html'] : []),dated+'index.html'];
const ranking = dated+'trending-topics/index.html';
if (fs.existsSync(path.join(root,ranking))) routes.push(ranking);
const changed = [];
for (const route of routes) {
  const html = read(route);
  const normalized = openReaderLinksSeparately(html,route);
  if (normalized === html) continue;
  fs.writeFileSync(path.join(root,route),normalized);
  changed.push({route,current_sha256:createHash('sha256').update(normalized).digest('hex')});
}
if (receipt) {
  if (date !== '2026-12-06' || !routes.includes(ranking)) throw Error('Missing approved December 6 ranking');
  fs.writeFileSync(receipt,JSON.stringify({schema_version:'dec06-reader-links-v1',result:'PASS',edition_date:date,current,files_changed:changed.length,changed},null,2));
}
