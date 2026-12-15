"""Read-only cutover check. Run with three dated JSON receipts, oldest first."""
import datetime as dt
import json
import sys
from zoneinfo import ZoneInfo

CT = ZoneInfo("America/Chicago")
FIRST = dt.date(2026, 12, 16)
CHECKS = ("reader", "media", "watchlist", "top10", "images", "review",
          "aar", "rights_readback", "no_duplicate", "no_fallback", "no_open_blocker")


def local(value):
    stamp = dt.datetime.fromisoformat(value)
    if stamp.tzinfo is None:
        raise ValueError("timezone required")
    return stamp.astimezone(CT)


def eligible(rows, now):
    if len(rows) != 3:
        return False
    previous = None
    for row in rows:
        day = dt.date.fromisoformat(row["edition"])
        prior = day - dt.timedelta(days=1)
        if day < FIRST or (previous and prior != previous):
            return False
        previous = day
        if row["result"] != "PASS" or any(row[k] is not True for k in CHECKS):
            return False
        if row["rights_rows"] != 6 or row["image_count"] != 6 or row["visual_checks"] != 24:
            return False
        if row["rights_owner"] != "monitor" or row["guard_owner"] != "monitor":
            return False
        cutoff = dt.datetime.combine(day, dt.time(15), CT)
        if not cutoff <= local(row["assessed_at"]) <= now:
            return False
        if local(row["published_at"]) > cutoff.replace(hour=8):
            return False
        if not dt.datetime.combine(prior, dt.time(17), CT) <= local(row["published_at"]) <= local(row["rights_at"]) <= cutoff:
            return False
        for key, date, hour in (("evening", prior, 20), ("late", prior, 23), ("morning", day, 6)):
            t = local(row[key])
            start = dt.datetime.combine(date, dt.time(hour, 30), CT)
            if not start <= t < start + dt.timedelta(hours=1):
                return False
        for k in ("reader_ref", "images_ref", "aar_ref", "monitor_ref"):
            if not isinstance(row[k], str) or not row[k].strip():
                return False
    return True


if __name__ == "__main__":
    try:
        rows = []
        for path in sys.argv[1:]:
            with open(path, encoding="utf-8") as f:
                rows.append(json.load(f))
        ok = eligible(rows, dt.datetime.now(CT))
    except (KeyError, ValueError, TypeError, OSError):
        ok = False
    print("ELIGIBLE_FOR_RECHECK" if ok else "HOLD")
    sys.exit(0 if ok else 1)
