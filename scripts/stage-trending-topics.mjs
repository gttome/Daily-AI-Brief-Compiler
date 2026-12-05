import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {verifyConsumedTop10Report} from '../operations/top10-handoff-check.mjs';
import {stageTrendingTopics} from '../compiler/trending-topics.mjs';

const [site, date, inputFile, receiptFile, bundleFile, coverageFile] = process.argv.slice(2);
const input = JSON.parse(fs.readFileSync(inputFile,'utf8'));
const {source_commit:commit, cycle_date:cycle, source_path:sourcePath} = input;
if (!/^[a-f0-9]{40}$/.test(commit) || !/^\d{4}-\d{2}-\d{2}$/.test(cycle) ||
    sourcePath !== 'signals/ai-topic-top10/' + cycle + '.json') throw Error('Invalid report source');
const object = commit + ':' + sourcePath;
const proof = verifyConsumedTop10Report({
  input, cycle, edition:date, sourcePath, commit,
  blob:execFileSync('git',['rev-parse','--verify',object],{encoding:'utf8'}).trim(),
  raw:execFileSync('git',['show',object],{maxBuffer:4*1024*1024})
});
if (proof.result !== 'EXACT_GIT_REPORT_VERIFIED') throw Error(proof.reasons.join(', '));
const bundle = JSON.parse(fs.readFileSync(bundleFile,'utf8'));
const coverage = coverageFile && fs.existsSync(coverageFile) ? JSON.parse(fs.readFileSync(coverageFile,'utf8')) : null;
const receipt = stageTrendingTopics(site,date,input,bundle,coverage);
fs.writeFileSync(receiptFile,JSON.stringify(receipt,null,2)+'\n');
console.log('Staged trending topics for ' + date + ' across ' + receipt.files_changed + ' routes');
