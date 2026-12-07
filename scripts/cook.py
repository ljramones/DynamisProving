#!/usr/bin/env python3
"""Cook the verified fixture to scene.json, MGI and KTX2."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[1]


def materials(fixture):
    table, jobs, skipped = {}, {}, {}
    for line in (fixture / "sponza.mtl").read_text().splitlines():
        words = line.split()
        if not words or words[0].startswith("#"):
            continue
        key = words[0]
        if key == "newmtl":
            material = table.setdefault(words[1], {"textures": {}})
        elif key == "Kd":
            material["diffuse"] = list(map(float, words[1:4]))
        elif key.startswith("map_"):
            src = words[1].replace("\\", "/")
            if not (fixture / src).is_file():
                raise ValueError(f"Missing MTL input: {src}")
            if key == "map_bump":
                skipped[src] = "Height-to-normal conversion pending (DynamisTexture #17)."
            elif key == "map_d":
                material["opacitySource"] = src
            elif key in ("map_Ka", "map_Kd", "map_Ks"):
                usage = "DATA" if key == "map_Ks" else "COLOR"
                suffix = "-linear.ktx2" if usage == "DATA" else ".ktx2"
                dst = src.removesuffix(".png") + suffix
                jobs[dst] = (src, usage)
                material["textures"][key] = dst
            else:
                raise ValueError(f"Unhandled texture role {key}")
    masks = {m["opacitySource"] for m in table.values() if "opacitySource" in m}
    used = {src for src, _ in jobs.values()} | skipped.keys() | masks
    for path in sorted((fixture / "textures").glob("*.png")):
        name = path.relative_to(fixture).as_posix()
        if name not in used:
            skipped[name] = "No reference in sponza.mtl."
    return table, jobs, skipped


def java(operation, *args):
    classpath = (ROOT / "target/runtime-classpath").read_text().strip()
    return subprocess.check_output(["java", "-Xmx8g", "--enable-preview", "--add-modules",
        "jdk.incubator.vector", "--enable-native-access=ALL-UNNAMED", "-Djava.awt.headless=true",
        "-cp", os.pathsep.join((str(ROOT / "target/classes"), classpath)),
        "org.dynamisengine.proving.showcase.Showcase", operation, *map(str, args)], text=True).splitlines()


def cook(fixture, out):
    table, jobs, skipped = materials(fixture)
    with tempfile.TemporaryDirectory() as temp:
        plan = Path(temp) / "textures.tsv"
        masks = {m["textures"]["map_Kd"]: m["opacitySource"] for m in table.values() if "opacitySource" in m}
        plan.write_text("".join(f"{src}\t{dst}\t{usage}\t{masks.get(dst, '')}\n"
                                for dst, (src, usage) in sorted(jobs.items())))
        textures = {}
        for row in java("textures", fixture, out, plan):
            dst, usage, w, h, mips, vk, opacity = row.split("\t")
            if int(vk) not in (145, 146):
                raise ValueError(f"{dst}: expected BC7, got Vulkan format {vk}")
            textures[dst] = dict(source=jobs[dst][0], usage=usage, width=int(w), height=int(h),
                mips=int(mips), vkFormat=int(vk), colorSpace="sRGB" if int(vk) == 146 else "linear")
            if dst in masks:
                if opacity == "map_d":
                    textures[dst]["alphaSource"] = masks[dst]
                else:
                    skipped[masks[dst]] = "Diffuse already has authored cutout alpha."
    mesh, draws, levels = {}, [], []
    for row in java("geometry", fixture / "sponza.obj", out / "sponza.mgi"):
        kind, *fields = row.split("\t")
        if kind == "mesh":
            v, i, m, major, minor, bake = map(int, fields)
            mesh = dict(file="sponza.mgi", vertices=v, indices=i, meshlets=m,
                        mgiVersion=f"{major}.{minor}", bakeVersion=bake)
        elif kind == "lod":
            count, error, ranges = fields
            levels.append(dict(indices=int(count), error=float(error), draws=int(ranges)))
        elif kind == "draw":
            start, count, material = fields
            if material not in table:
                raise ValueError(f"Unresolved material {material!r}")
            draws.append(dict(firstIndex=int(start), indexCount=int(count), material=material))
    mesh["submeshes"] = draws
    mesh["levels"] = [dict(indices=mesh["indices"], error=0.0, draws=len(draws)), *levels]
    shutil.copyfile(fixture / "copyright.txt", out / "copyright.txt")
    files = {p.relative_to(out).as_posix(): dict(bytes=p.stat().st_size,
             sha256=hashlib.sha256(p.read_bytes()).hexdigest()) for p in sorted(out.rglob("*")) if p.is_file()}
    scene = dict(geometry=mesh, materials=table, textures=textures, files=files,
                 skipped=skipped, attribution="copyright.txt")
    (out / "scene.json").write_text(json.dumps(scene, sort_keys=True, indent=2) + "\n")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    parser.add_argument("--fixture", type=Path, default=ROOT / "target/fixtures/sponza")
    args = parser.parse_args()
    subprocess.run(["python3", str(ROOT / "scripts/fetch-sponza.py"), "--output", str(args.fixture)], check=True)
    if args.output.exists():
        parser.error("Output exists; select a new directory")
    args.output.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=args.output.parent) as temp:
        stage = Path(temp) / "scene"
        stage.mkdir()
        cook(args.fixture.resolve(), stage)
        stage.rename(args.output)


if __name__ == "__main__":
    main()
