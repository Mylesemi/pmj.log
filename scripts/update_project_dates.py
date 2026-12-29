"""Update public project timestamps without using an AI or private repo tokens.
Public GitHub commit dates are authoritative. Public Vercel pages without an
accessible repository can use a stable strong ETag to detect content changes.
A failed/unavailable source keeps the last confirmed date.
"""
import json
import os
import re
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import Request, urlopen
from urllib.error import HTTPError

ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT / "project-updates.json"
# Only publicly visible repositories. Private repository names are not published.
PUBLIC = {
    "land-scout": "land-scout", "movi": "movi", "nadle": "nadle",
    "sigma": "sigma", "taxis-web": "taxis", "dedu": "dedu",
}

def commit_date(repo):
    url = f"https://api.github.com/repos/Mylesemi/{repo}/commits/main"
    headers = {"User-Agent": "PlogUpdateDates/1.0", "Accept": "application/vnd.github+json"}
    token = os.environ.get("GITHUB_TOKEN")
    if token:
        headers["Authorization"] = "Bearer " + token
    with urlopen(Request(url, headers=headers), timeout=12) as res:
        return json.load(res)["commit"]["committer"]["date"]

def daily_news_revision():
    # The public feed updates independently of the application deployment.
    url = "https://daily-news-in-english.semimirr.chatgpt.site/api/editions"
    with urlopen(Request(url, headers={"User-Agent": "PlogUpdateDates/1.0"}), timeout=25) as res:
        editions = json.load(res).get("editions", [])
    revisions = []
    for edition in editions:
        value = edition.get("revision")
        if not isinstance(value, str):
            continue
        try:
            moment = datetime.fromisoformat(value.replace("Z", "+00:00"))
            if moment.tzinfo is not None and moment <= datetime.now(timezone.utc):
                revisions.append(moment)
        except ValueError:
            continue
    return max(revisions).isoformat() if revisions else None

def fingerprint(url):
    p = urlsplit(url)
    if p.scheme != "https" or not p.hostname or not p.hostname.endswith(".vercel.app") or p.username or p.password:
        return None
    with urlopen(Request(url, method="HEAD", headers={"User-Agent": "PlogUpdateDates/1.0"}), timeout=12) as res:
        if urlsplit(res.geturl()).hostname != p.hostname:
            return None
        tag = res.headers.get("etag","").strip()
        # Only strong public content fingerprints; never treat a request timestamp as a deployment.
        return tag if re.fullmatch(r'"[a-fA-F0-9]{16,128}"', tag) else None

def newer(entry, value):
    if not value:
        return False
    try:
        current = datetime.fromisoformat(entry.get("updated_at","").replace("Z","+00:00"))
        if current.tzinfo is None: current=current.replace(tzinfo=timezone.utc)
        candidate = datetime.fromisoformat(value.replace("Z","+00:00"))
        if candidate.tzinfo is None: candidate=candidate.replace(tzinfo=timezone.utc)
        return candidate > current
    except (ValueError, TypeError):
        return True

def refresh(projects, data):
    now = datetime.now(timezone.utc).isoformat()
    for project in projects:
        ident=project["id"]
        entry=data.setdefault("items",{}).setdefault(ident,{})
        try:
            if ident in PUBLIC:
                value=commit_date(PUBLIC[ident])
                if newer(entry,value):
                    entry["updated_at"]=value
                    entry.pop("date_only",None)
            elif ident == "daily-news-in-english":
                value = daily_news_revision()
                if newer(entry, value):
                    entry["updated_at"] = value
                    entry.pop("date_only", None)
            elif project.get("url") and not entry.get("source_blocked"):
                tag=fingerprint(project["url"])
                if not tag: continue
                prior=entry.get("public_etag")
                if prior and tag!=prior and newer(entry,now):
                    entry["updated_at"]=now
                    entry.pop("date_only",None)
                entry["public_etag"]=tag
        except HTTPError as exc:
            # An access-protected site is not probed again in unattended runs.
            if ident not in PUBLIC and exc.code in (401,403):
                entry["source_blocked"]=True
            print(ident,"HTTP",exc.code,"- kept prior timestamp")
        except (OSError,ValueError,KeyError) as exc:
            print(ident,type(exc).__name__,"- kept prior timestamp")
        if not entry:
            data["items"].pop(ident,None)
    return data

if __name__=="__main__":
    data=json.loads(DEST.read_text())
    data=refresh(json.loads((ROOT/"projects.json").read_text())["items"],data)
    DEST.write_text(json.dumps(data,ensure_ascii=False,indent=2)+"\n")
