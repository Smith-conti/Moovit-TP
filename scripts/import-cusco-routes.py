"""Import public Moovit PDFs. Requires pdfplumber; fail if stop counts disagree.

Run from repository root. Source PDFs are retained for auditing. No coordinates,
departure tables or return routes are inferred from stop names.
"""
import json
import re
import time
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path
import pdfplumber

ROOT = Path(__file__).resolve().parent.parent
SOURCES = [("RTU-23", "765057"), ("RTU-18", "754438"), ("RTU-02", "754430"),
           ("RTU-01", "754429"), ("RTU-04", "754431"), ("RTU-05", "765048"),
           ("RTU-09", "754433"), ("RTU-10", "765051"), ("RTU-15", "765054"), ("RTU-17", "754437")]
folder = ROOT / "data" / "cusco-route-sources"
folder.mkdir(exist_ok=True)
output = []
for code, source_id in SOURCES:
    url = f"https://appassets.mvtdev.com/map/188/l/5498/{source_id}.pdf"
    path = folder / f"{code}.pdf"
    if not path.exists():
        urllib.request.urlretrieve(url, path)
        time.sleep(1.1)
    directions = []
    current = None
    with pdfplumber.open(path) as pdf:
        for page in pdf.pages:
            # Left column contains the ordered stops; right contains timetable.
            for line in page.crop((0, 0, 299, page.height)).extract_text_lines():
                text = line["text"].strip()
                if text.startswith("Sentido:"):
                    current = {"name": text.removeprefix("Sentido:").strip(), "count": 0, "stops": [], "page": page.page_number}
                    directions.append(current)
                elif current and re.fullmatch(r"\d+ paradas", text):
                    current["count"] = int(text.split()[0])
                elif current and abs(line["x0"] - 36) < 0.5 and abs(line["chars"][0]["size"] - 10.5) < 0.2:
                    current["stops"].append(text)
        all_text = "\n".join(page.extract_text() for page in pdf.pages)
        durations = re.findall(r"Duración del viaje: (\d+) min", all_text)
        for index, direction in enumerate(directions):
            direction["durationMinutes"] = int(durations[index]) if index < len(durations) else None
            direction["sourceUrl"] = f"{url}#page={direction['page']}"
            if len(direction["stops"]) != direction["count"]:
                raise ValueError(f"{code} {direction['name']}: expected {direction['count']}, extracted {len(direction['stops'])}")
        if len(directions) != 2 or any(not d["durationMinutes"] for d in directions):
            raise ValueError(f"Incomplete directions or durations: {code}")
    output.append({"code": code, "sourceUrl": url, "directions": directions})
    print(code, [(d["name"], d["count"], d["durationMinutes"]) for d in directions], flush=True)
(ROOT / "src/data/cusco-route-sequences.json").write_text(json.dumps({"retrievedOn": datetime.now(timezone(timedelta(hours=-5))).date().isoformat(), "routes": output}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
