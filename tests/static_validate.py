from pathlib import Path
import json, re, subprocess, wave

ROOT = Path(__file__).resolve().parents[1]
html = (ROOT / "index.html").read_text(encoding="utf-8")
js = (ROOT / "game.js").read_text(encoding="utf-8")

subprocess.run(["node", "--check", str(ROOT / "game.js")], check=True)
json.loads((ROOT / "manifest.webmanifest").read_text(encoding="utf-8"))

ids = re.findall(r'id="([^"]+)"', html)
assert len(ids) == len(set(ids)), "Duplicitní HTML ID"
used_ids = set(re.findall(r'\$\("([^"]+)"\)', js))
assert not (used_ids - set(ids)), f"Chybějící HTML ID: {sorted(used_ids-set(ids))}"

refs = set(re.findall(r'(?:src|href)="\./([^"?#]+)', html))
assert not [x for x in refs if not (ROOT/x).exists()], "Chybějící lokální asset"
assert 'const CAMERA_ZOOM = 1.5;' in js
assert not re.search(r'\bcube\b|BoxGeometry|krychl', js, re.I)
assert len(re.findall(r'context:', js)) == 5
assert len(re.findall(r'reason:', js)) == 5
assert len(re.findall(r'tasks:', js)) == 5
for name in ("field", "meadow", "forest", "night", "city"):
    with wave.open(str(ROOT / f"assets/audio/music/{name}.wav"), "rb") as w:
        assert w.getnframes() > 0
print("Static validation: PASS")
