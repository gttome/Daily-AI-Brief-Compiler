"""Read-only observation from the existing reporter. No publication dependency."""
import json
import re
import statistics
import subprocess
from datetime import date, timedelta, datetime
from pathlib import Path

REPO = 'repos/gttome/Daily-AI-Brief-Compiler/'
HISTORY = 'refs/remotes/origin/shadow-pages-history'


def output(*args):
    return subprocess.check_output(args, text=True, timeout=35).strip()


def optional(fn):
    try:
        return fn()
    except (OSError, ValueError, KeyError, TypeError, subprocess.SubprocessError):
        return None


def api(path, query):
    return json.loads(output('gh', 'api', (REPO + path).rstrip('/'), '--jq', query))


def inventory(path, query):
    pages = output('gh', 'api', REPO + path + '?per_page=100', '--paginate', '--jq', query)
    rows = [json.loads(line) for line in pages.splitlines()]
    ids = [r['id'] for r in rows]
    if not pages or len(ids) != len(set(ids)):
        return None
    return sum(r['bytes'] for r in rows)


def totals(tree):
    rows = [line.split(None, 4) for line in tree.splitlines()]
    sizes = {path: int(size) for mode, kind, oid, size, path in rows if kind == 'blob'}
    if not sizes:
        raise ValueError('No archived site')
    return sum(sizes.values())


def review(size, prior, audio, images, recent):
    delta = size - prior if prior is not None else None
    rate = max([1500000, delta or 0] + recent)
    available = 970000000 - size
    days = max(0, available // rate)
    action = ('Escalate capacity now' if days < 2 else 'Prepare capacity change' if days <= 14
              else 'Compare next measurement')
    return dict(site_bytes=size, growth_bytes=delta, reader_free_bytes=available,
                final_free_bytes=1000000000-size, planning_bytes_per_day=rate,
                estimated_days=days, audio_tag=audio.get('tag'),
                audio_release_bytes=sum(x['bytes'] for x in audio.get('assets', [])),
                pinned_images=sum(bool(i.get('delivery_url')) for i in images),
                action=action, backup_verified=None)


def main():
    head = output('git', 'rev-parse', HISTORY)
    def read(path):
        return json.loads(output('git', 'show', head + ':site/' + path))
    paths = output('git', 'ls-tree', '-r', '--name-only', head, 'site/briefs')
    edition = max(re.findall(r'^site/briefs/(20\d\d-\d\d-\d\d)/index.html$', paths, re.M))
    cycle = date.fromisoformat(edition) - timedelta(days=1)
    dest = Path('daily') / str(cycle)
    combined = json.loads((dest/'combined.json').read_text())
    release = read('image-jobs/'+edition+'/release.json')
    if (combined['edition_date'] != edition or release['edition_date'] != edition
            or release['result'] != 'RELEASED_VERIFIED'):
        return
    receipt = read('briefs/'+edition+'/audio/readiness.json')
    if receipt['date'] != edition:
        return
    saved = dest/'storage.json'
    if saved.exists() and json.loads(saved.read_text()).get('history') == head:
        return
    def earlier(i):
        f = dest.parent / str(cycle-timedelta(days=i)) / 'storage.json'
        return optional(lambda: json.loads(f.read_text())) or {}
    week = [earlier(i) for i in range(1, 8)]
    def measured(key):
        return [row[key] for row in week if isinstance(row.get(key), (int, float))]
    size = totals(output('git', 'ls-tree', '-rl', head, 'site/'))
    report = review(size, week[0].get('site_bytes'), receipt.get('audio_release') or {},
                    release['images'], measured('growth_bytes')[:3])
    report.update(edition=edition, history=head,
                  compiler_seconds=combined.get('evidence_reconciliation', {}).get(
                      'compiler_timing', {}).get('initial_execution_elapsed_seconds'),
                  work_percent=combined.get('work_usage_percent'),
                  repo_kib=optional(lambda: api('', '.size')),
                  release_bytes=optional(lambda: inventory('releases',
                      '.[] | {id,bytes:([.assets[].size]|add // 0)}')),
                  artifact_bytes=optional(lambda: inventory('actions/artifacts',
                      '.artifacts[] | {id,bytes:(if .expired then 0 else .size_in_bytes end)}')))
    # Examine approved Git objects locally without another checkout or network call.
    pin = release.get('staged_package_head', '')
    report['review_bytes'] = None
    if re.fullmatch('[a-f0-9]{40}',pin):
        report['review_bytes'] = optional(lambda: totals(output(
            'git','ls-tree','-rl',pin,'external-image-packages/'+edition+'/reviews/')))
    def duration():
        run = api('actions/workflows/daily-operations-report.yml/runs?status=success&per_page=1',
                  '.workflow_runs[0] | [.run_started_at,.updated_at]')
        start, end = [datetime.fromisoformat(s.replace('Z','+00:00')) for s in run]
        return (end-start).total_seconds()
    report['previous_report_run_seconds'] = optional(duration)
    for key in ['repo_kib','release_bytes','artifact_bytes']:
        old = week[0].get(key)
        report[key+'_delta'] = report[key]-old if old is not None and report[key] is not None else None
    values = measured('growth_bytes')
    report['prior_week_growth_samples'] = len(values)
    report['prior_week_median_growth'] = statistics.median(values) if values else None
    for name, value in report.items():
        print(name, value if value is not None else 'UNKNOWN')
    tmp = Path('storage-observation.tmp')
    tmp.write_text(json.dumps(report, indent=2)+'\n')
    tmp.replace(saved)


if __name__ == '__main__':
    main()
