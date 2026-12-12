"""Offline verification only. No scheduler access or writes."""
import hashlib
import json
from pathlib import Path
import sys

here = Path(__file__).resolve().parent
manifest = json.loads((here / "manifest.json").read_text(encoding="utf-8"))
errors = []

def check(ok, reason):
    if not ok:
        errors.append(reason)

def digest(text):
    return hashlib.sha256(text.encode("utf-8")).hexdigest()

tasks = manifest["tasks"]
roles = {item["role"]: item for item in tasks}
check(len(tasks) == 6 and set(roles) == {"compiler","guard","images","top10","rights","weekly"}, "Task set changed")
for task in tasks:
    role = task["role"]
    text = (here / task["prompt_file"]).read_text(encoding="utf-8")
    check(digest(text) == task["template_sha256"], role + " prompt differs")
    check("libfile_" not in text and "Automation_" not in text, role + " contains private IDs")
    check(task["is_enabled"] and task["default_timezone"] == "America/Chicago", role + " state or zone")
    check(task["thread_mode"] == ("new_chat" if role == "images" else "existing_chat"), role + " thread")
    expected = {"weekly":"flexible_schedule","rights":"condition_watch"}.get(role,"exact_schedule")
    check(task["timing_mode"] == expected, role + " timing")
    check("DTSTART;TZID=America/Chicago:" in task["schedule"], role + " start")
    for binding in task["private_bindings"]:
        check(text.count("{{"+binding+"}}") == 1, role + " missing placeholder")
    if role != "rights":
        check(len(text) == task["prompt_characters"], role + " length")
for role, rule in {
    "images":"DAILY;BYHOUR=8,21;BYMINUTE=15,45;BYSECOND=0;BYSETPOS=2,3",
    "guard":"DAILY;BYHOUR=6,20,23;BYMINUTE=55;BYSECOND=0",
    "compiler":"DAILY;BYHOUR=19;BYMINUTE=15;BYSECOND=0",
    "top10":"DAILY;BYHOUR=17;BYMINUTE=0;BYSECOND=0",
    "rights":"HOURLY;INTERVAL=1;BYMINUTE=15;BYSECOND=0",
    "weekly":"WEEKLY;BYDAY=FR"
}.items():
    check(("RRULE:FREQ="+rule) in roles[role]["schedule"].splitlines(),role+" rule")
check("T160000" in roles["weekly"]["schedule"],"Weekly review time")
check(len(manifest["workflows"]) == 2, "Workflow count")
for job in manifest["workflows"]:
    path = here.parents[2] / job["path"]
    data = path.read_text(encoding="utf-8")
    check(digest(data.rstrip()+"\n") == job["normalized_sha256"], str(path)+" changed")
    check("cron: '"+job["cron_utc"]+"'" in data, str(path)+" cron")
if errors:
    sys.exit("\n".join(errors))
print("Verified six prompt templates and schedules plus two scheduled workflow files.")
