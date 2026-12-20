"""Build the offline campus directory using only checked-in data and Python 3."""
from pathlib import Path
import json
import re

here = Path(__file__).resolve().parent
target = here.parents[1] / "web" / "data" / "campus.js"
places = json.loads((here / "places.json").read_text(encoding="utf8"))
allowed = {"id", "name", "aliases", "location", "source", "category", "parentId", "x", "y", "code"}
for i, place in enumerate(places):
    if place["id"] != i or set(place) - allowed:
        raise ValueError(f"Unexpected ID or fields at {i}")
    if not all(0 < place[k] < 1 for k in ("x", "y")):
        raise ValueError(f"Invalid diagram position at {i}")
    if re.search(r"@|https?://|\d{8,}", json.dumps(place, ensure_ascii=False)):
        raise ValueError(f"Unexpected link or identifier at {i}")
    visited = {i}
    parent = place["parentId"]
    while parent is not None:
        if parent in visited or not 0 <= parent < len(places):
            raise ValueError(f"Invalid parent at {i}")
        visited.add(parent)
        parent = places[parent]["parentId"]
    place.update(lat=None, lng=None, verified=False)

rows = ",\n".join(json.dumps(v, ensure_ascii=False) for v in places)
network = (here / "network.js").read_text(encoding="utf-8-sig")
target.parent.mkdir(exist_ok=True, parents=True)
target.write_bytes(("(()=>{\nconst places=[\n" + rows + "\n];\n" + network).encode("utf8"))
