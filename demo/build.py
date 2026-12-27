"""Make the files of the public demo from the website. Run: python demo/build.py"""
import hashlib
import shutil
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(ROOT))
import server  # noqa: E402  the same list of public files as the local demo

FILES, PAGES = HERE / "files", HERE / "pages"
VIDEO = "assets/lamborghini.mp4"
TYPES = {**server.STATIC, ".mp4": "video/mp4"}


def swap(text, old, new):
    assert text.count(old) == 1, f"the page changed, find a new place for: {new}"
    return text.replace(old, new)


for folder in (FILES, PAGES):
    shutil.rmtree(folder, ignore_errors=True)
    folder.mkdir()
media = {f"/assets/{slug}.webp" for slug in server.CARS | {"logo", "hero-poster", "lamborghini-poster", "new-manila"}}
sources = {name: ROOT / name[1:] for name in media | server.DESIGN if (ROOT / name[1:]).is_file()}

# The Worker can have 64 MiB, and Safari needs H.264. Make the small video one time only.
small = HERE / ".wrangler/lamborghini.mp4"
if not small.is_file() or small.stat().st_mtime < (ROOT / VIDEO).stat().st_mtime:
    small.parent.mkdir(exist_ok=True)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", ROOT / VIDEO, "-vf", "scale=720:-2", "-c:v", "libx264", "-preset", "slow", "-crf", "30", "-pix_fmt", "yuv420p",
                    "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", small], check=True)
sources["/" + VIDEO] = small

# The files go into the Worker as data: files/7.bin, with one list of address, type, version and data.
lines, rows = [], []
for n, (name, source) in enumerate(sorted(sources.items())):
    data = source.read_bytes()
    if source.suffix == ".js":
        data = data.replace(b"Local demo", b"Demo")
    (FILES / f"{n}.bin").write_bytes(data)
    lines.append(f"import f{n} from './{n}.bin';")
    rows.append(f"  {name!r}: [{TYPES[Path(name).suffix]!r}, '{hashlib.sha256(data).hexdigest()[:16]}', f{n}],")
(FILES / "list.js").write_text("\n".join([*lines, "export default {", *rows, "};", ""]))

# The pages are not in that list, so that no address opens a staff page without the password.
page = (ROOT / "index.html").read_text("utf-8")
page = swap(page, "Dexite Studios · Local demo.", "Dexite Studios · Demo website.")
page = swap(page, "Local demo. Staff can see submitted details on this computer.", "This is a demo. We do not make a real reservation and we do not save your email or phone number.")
page = swap(page, '<span class="label">Local demo</span>', '<span class="label">Demo, not a real reservation</span>')
(PAGES / "index.html").write_text(page, "utf-8")
for name in ("staff.html", "brand.html"):
    (PAGES / name).write_text((ROOT / name).read_text("utf-8").replace("Local demo", "Demo"), "utf-8")
print(len(sources), "files,", round(sum(f.stat().st_size for f in FILES.iterdir()) / 1e6, 1), "MB")
