"""Conservative inventory. Grants are not proof of upload or account quota."""
import json,subprocess,datetime,re
from pathlib import Path
def run(*args):return subprocess.check_output(args,timeout=35,text=True).strip()
def git(*args):return run('git',*args)
def read(ref,path):return json.loads(git('show',ref+':'+path))
def preserve_monitor_summary(dest, live, result):
    """Retain only an existing summary corroborated by the same final selector."""
    if live.get('stage') != 'final' or not dest.is_file():
        return
    prior = json.loads(dest.read_bytes())
    archive = prior.get('drive_archive')
    if not isinstance(archive, dict) or not archive:
        return
    receipt = Path('recovery', live['edition'] + '.json')
    if not receipt.is_file():
        return
    record = json.loads(receipt.read_bytes())
    proof = record.get('sites_final_live_verification') or {}
    sequence = live.get('sequence')
    media = live.get('media')
    if (any(prior.get(k) != live[k] for k in ('edition', 'history', 'stage'))
            or record.get('edition_date') != live['edition']
            or archive != (record.get('monitor_final') or {}).get('archive')
            or archive.get('result') != 'VERIFIED' or archive.get('owner_only') is not True
            or archive.get('offline_verify_only') != 'PASS' or archive.get('missed_verified_versions') != 0
            or archive.get('history') != live['history'] or proof.get('history') != live['history']
            or proof.get('stage') != 'final' or type(sequence) is not int
            or archive.get('selector_sequence') != sequence or proof.get('sequence') != sequence
            or not re.fullmatch('[0-9a-f]{64}', media or '')
            or (proof.get('entries') or {}).get('data/media.json') != media
            or proof.get('selector_commit') != git('rev-parse', 'origin/reader-live')):
        return
    # No Drive access or new attestation. Never inherit capacity, grants or object totals.
    result['drive_archive'] = archive
    result['drive_verification'] = prior.get('drive_verification', result['drive_verification'])

def report():
    git('fetch','--no-tags','origin','+refs/heads/reader-live:refs/remotes/origin/reader-live','+refs/heads/media-intake:refs/remotes/origin/media-intake')
    live=read('origin/reader-live','active.json')
    day=live['edition']
    hist=live['history']
    assert re.fullmatch('[0-9a-f]{40}',hist)
    table=read(hist,'site/data/media.json') if live.get('media') else {}
    keys=set(table.values())
    granted={}
    for path in git('ls-tree','--name-only','-r','origin/media-intake','grants').splitlines():
        granted.update(read('origin/media-intake',path)['files'])
    total=sum(granted[k] for k in keys)
    files=git('diff','--name-only','--diff-filter=ACM','1c79a3ebee69546afe3c9f8b114b239affac05e7',hist,'--','site').splitlines()
    suspect=[p for p in files if not p.endswith(('.txt','.js','.json','.html','.md','.xml','.ics','.mjs','.css'))]
    repo_kib=int(run('gh','api','repos/gttome/Daily-AI-Brief-Compiler','--jq','.size'))
    dest=Path('daily',day,'storage-sites.json')
    before=sorted(p for p in Path('daily').glob('20??-??-??/storage-sites.json') if p.parent.name<day)
    prev=json.loads(before[-1].read_bytes()) if before else {}
    span=(datetime.date.fromisoformat(day)-datetime.date.fromisoformat(prev.get('edition','2026-12-15'))).days
    growth=total-prev.get('published_object_bytes',0)
    rate=growth/span if span>0 else None
    result=dict(edition=day,history=hist,stage=live['stage'],github_kib=repo_kib,github_delta_kib=repo_kib-prev.get('github_kib',1702096),
        unexpected_git_files=suspect,unexpected_git_bytes=sum(int(git('cat-file','-s',hist+':'+p)) for p in suspect),
        published_object_bytes=total,distinct_objects=len(keys),published_routes=len(table),daily_growth_bytes=rate,
        deduplicated_bytes=sum(granted[k] for k in table.values())-total,
        authorized_unreferenced_bytes=sum(granted[k] for k in granted.keys()-keys),
        additional_bytes={str(n):round(n*rate) if rate!=None else None for n in (90,365,1095)},
        provider_capacity=None,actual_bucket_bytes=None,drive_verification='private monitor receipt required',
        checked=datetime.datetime.now(datetime.timezone.utc).isoformat())
    preserve_monitor_summary(dest, live, result)
    dest.parent.mkdir(parents=True,exist_ok=True)
    payload=json.dumps(result,indent=2,allow_nan=False)+'\n'
    if json.loads(payload)!=result:
        raise ValueError('Sites storage report failed JSON round trip')
    dest.write_text(payload,encoding='utf-8')
    print(json.dumps(result))
    if suspect:print('::warning::Unexpected Git reader objects. Investigate immediately.')
if __name__=='__main__':report()
