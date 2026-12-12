#!/usr/bin/env python3
"""Create a deterministic, store-uploadable ZIP from extension/ only."""
import json
from pathlib import Path
import re
import sys
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
EXTENSION = ROOT / "extension"
manifest = json.loads((EXTENSION / "manifest.json").read_text(encoding="utf-8"))
package = json.loads((ROOT / "package.json").read_text(encoding="utf-8"))
version = manifest["version"]
if not re.fullmatch(r"\d+\.\d+\.\d+", version) or version != package["version"]:
    sys.exit("Manifest and package versions must match (X.Y.Z).")
if len(sys.argv) > 2 or (len(sys.argv) == 2 and sys.argv[1] != f"v{version}"):
    sys.exit(f"Expected tag v{version}; update both version files before tagging.")
files = sorted(p for p in EXTENSION.rglob("*") if p.is_file())
if not files or any(p.is_symlink() or any(part.startswith(".") for part in p.relative_to(EXTENSION).parts) for p in files):
    sys.exit("Unexpected symlink or hidden file in extension/.")
if any(p.suffix not in {".js", ".json", ".png", ".html", ".css", ".svg"} for p in files):
    sys.exit("Unexpected file type in extension/; inspect before packaging.")
output = ROOT / "dist" / f"quick-markdown-exporter-v{version}.zip"
output.parent.mkdir(exist_ok=True)
with ZipFile(output, "w", compression=ZIP_DEFLATED, compresslevel=9) as archive:
    for p in files:
        info = ZipInfo(p.relative_to(EXTENSION).as_posix(), date_time=(2020, 1, 1, 0, 0, 0))
        info.compress_type = ZIP_DEFLATED
        info.external_attr = 0o100644 << 16
        archive.writestr(info, p.read_bytes(), compresslevel=9)
    license_info = ZipInfo("LICENSE", date_time=(2020, 1, 1, 0, 0, 0))
    license_info.compress_type = ZIP_DEFLATED
    license_info.external_attr = 0o100644 << 16
    archive.writestr(license_info, (ROOT / "LICENSE").read_bytes(), compresslevel=9)
with ZipFile(output) as archive:
    assert "manifest.json" in archive.namelist()
    assert archive.testzip() is None
print(output.relative_to(ROOT))
