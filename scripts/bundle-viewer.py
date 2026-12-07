#!/usr/bin/env python3
import argparse
import hashlib
import json
from pathlib import Path
import shutil
import tempfile
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
from cook import ROOT, java

MAX_TOTAL, MAX_FILE = 60_000_000, 15_000_000


def fits(stage):
    sizes = [p.stat().st_size for p in stage.rglob("*") if p.is_file()]
    return max(sizes) <= MAX_FILE and sum(sizes) <= MAX_TOTAL


def build(source, output):
    scene = json.loads((source / "scene.json").read_text())
    if output.exists():
        raise ValueError("Viewer output already exists")
    output.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=output.parent) as temp:
        stage = Path(temp) / "viewer"
        shutil.copytree(ROOT / "viewer", stage)
        assets = stage / "scene"
        shutil.copytree(source, assets)
        if not fits(stage):
            args = []
            for file, tex in scene["textures"].items():
                args.extend([source / file, assets / file])
                if tex["mips"] > 1:
                    tex["width"] = max(1, tex["width"] // 2)
                    tex["height"] = max(1, tex["height"] // 2)
                    tex["mips"] -= 1
            java("viewer-textures", *args)
            for file in scene["textures"]:
                data = (assets / file).read_bytes()
                scene["files"][file] = dict(sha256=hashlib.sha256(data).hexdigest(), bytes=len(data))
            scene["viewerMipOffset"] = 1
            (assets / "scene.json").write_text(json.dumps(scene, sort_keys=True, indent=2) + "\n")
        if not fits(stage):
            raise ValueError("Viewer exceeds a publishing limit after omitting the top texture mip")
        stage.rename(output)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("cook", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--archive", type=Path, help="also write a reproducible transport ZIP")
    args = parser.parse_args()
    build(args.cook, args.output)
    if args.archive:
        args.archive.parent.mkdir(parents=True, exist_ok=True)
        with ZipFile(args.archive, "x") as archive:
            for file in sorted(f for f in args.output.rglob("*") if f.is_file()):
                entry = ZipInfo(file.relative_to(args.output).as_posix())
                entry.external_attr = 0o100644 << 16
                archive.writestr(entry, file.read_bytes(), compress_type=ZIP_DEFLATED, compresslevel=9)
