"""Create a portable source release from a positive list, excluding local desktop tooling."""
import hashlib
from io import BytesIO
from tempfile import TemporaryDirectory
import json
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

root = Path(__file__).resolve().parents[1]
version = json.loads((root / "package.json").read_text(encoding="utf-8"))["version"]
project = f"outline-lens-{version}"
release = root / "release"
release.mkdir(exist_ok=True)
files = [
    "LICENSE", "README.md", "README.en.md", "package.json", "build.mjs", ".gitignore",
    "docs/development.md", "docs/images/markdown.png",
    "docs/images/chat-zh.png", "docs/images/chat-en.png",
    "src/lens.css", "src/model.js", "src/panel.js", "src/runtime.js",
    "src/documents.js", "src/markdown.js", "test/markdown.test.cjs", "test/documents.mjs",
    "scripts/archive.mjs", "scripts/source.py", "test/release.test.cjs",
    "test/browser.mjs", "test/stress.mjs", "test/metrics.mjs", "test/titlebar.mjs", "test/summary.mjs",
    "docs/acceptance.md", "docs/release-notes.md", ".gitattributes",
]
path = release / f"{project}-source.zip"
buffer = BytesIO()
with ZipFile(buffer, 'w') as archive:
    for name in sorted(files):
        source = root / name
        if source.is_symlink() or source.resolve() != source or not source.is_file():
            raise ValueError(name)
        info = ZipInfo(f"{project}/{name}")
        info.external_attr = 0o100644 << 16
        body = source.read_bytes()
        if source.suffix != ".png":
            body = body.replace(b"\r\n", b"\n")
        archive.writestr(info, body, ZIP_DEFLATED, 9)
with ZipFile(buffer) as archive:
    if archive.testzip() is not None or len(archive.namelist()) != len(files):
        raise ValueError("Invalid archive")
data = buffer.getvalue()
digest = hashlib.sha256(data).hexdigest()
checksum = path.with_name(path.name + ".sha256")
with TemporaryDirectory(dir=release) as stage:
    package = Path(stage) / path.name
    label = Path(stage) / checksum.name
    package.write_bytes(data)
    label.write_bytes(f"{digest}  {path.name}\n".encode("ascii"))
    package.replace(path)
    label.replace(checksum)
print(path.name, len(files), digest)
