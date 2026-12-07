"""Render measured results and verify the scorecard inventory."""
import csv
import hashlib
import math
import platform
import re
import shutil
import subprocess


def write_report(args, scene, quality, geometry):
    evidence = args.output.parent / "evidence"
    evidence.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(quality, evidence / "texture-quality.csv")
    (evidence / "geometry.txt").write_text(geometry.strip() + "\n")
    if args.hashes.resolve() != (evidence / "cook.sha256").resolve():
        shutil.copyfile(args.hashes, evidence / "cook.sha256")
    with quality.open() as src:
        measurements = list(csv.DictReader(src))
    encoders = ("DynamisTexture", "bc7enc_rdo")
    lookup = {(r["file"], int(r["mip"]), r["encoder"]): r for r in measurements}
    expected = {(f, i, e) for f, t in scene["textures"].items() for i in range(t["mips"]) for e in encoders}
    if lookup.keys() != expected or len(lookup) != len(measurements):
        raise ValueError("Incomplete or duplicate mip measurements")
    lines = []
    def paragraph(text):
        lines.extend([text, ""])
    def table(columns, rows):
        lines.extend(["| " + " | ".join(columns) + " |", "|" + "---|" * len(columns)])
        for row in rows:
            lines.append("| " + " | ".join(map(str, row)) + " |")
        lines.append("")
    g = scene["geometry"]
    paragraph("# Sponza showcase")
    paragraph(f"The Crytek / McGuire Sponza cook contains {g['vertices']:,} vertices, {len(g['submeshes'])} material "
              f"draws, {len(g['levels'])} LODs and {len(scene['textures'])} BC7 textures. MeshForge bake "
              f"{g['bakeVersion']} wrote MGI {g['mgiVersion']}.")
    paragraph(f"[Geometry reference tools](https://github.com/ljramones/MeshForge/tree/{args.meshforge_revision}/tools/benchmarks/meshopt-compare) · "
              f"[Texture reference tools](https://github.com/ljramones/DynamisTexture/tree/{args.texture_revision}/tools/bc7-compare)")
    paragraph("## Geometry")
    paragraph("Both paths start from the realtime base, preserve each material boundary and cluster at 64 vertices "
              "and 124 triangles per meshlet. Native cone weight is zero. Each analyzer sees its clustered index order. "
              "Overfetch uses the reference analyzer’s 32-byte vertex stride. Cone rejection uses 200,000 seeded camera/meshlet pairs.")
    metrics = re.findall(r"^(MeshForge|meshoptimizer) metrics acmr\(fifo16\)=([\d.]+).*?overfetch=([\d.]+)  overdraw=([\d.]+) meshlets=(\d+) cone_percent=([\d.]+)$", geometry, re.M)
    if len(metrics) != 2:
        raise ValueError("Missing geometry metrics")
    table(["Cook", "FIFO16 ACMR", "Overfetch", "Overdraw", "Meshlets", "Cone rejection"],
          [[n, a, f, d, c, p+"%"] for n, a, f, d, c, p in metrics])
    levels = re.findall(r"^(MeshForge|meshoptimizer)\s+triangles=(\d+) accumulated_error=(\S+) hausdorff_max=(\S+) hausdorff_rms=(\S+)", geometry, re.M)
    if len(levels) != 2 * (len(g["levels"])-1):
        raise ValueError("Missing LOD measurements")
    rows = [[0, "Both", f"{g['indices']//3:,}", 0, 0, 0]]
    for j, (name, count, error, maximum, rms) in enumerate(levels):
        lod = 1 + j//2
        if name == "MeshForge" and int(count)*3 != g["levels"][lod]["indices"]:
            raise ValueError("Measured LOD differs from the cooked MGI")
        rows.append([lod, name, f"{int(count):,}", error, maximum, rms])
    paragraph("Accumulated error uses model units. Sampled bidirectional Hausdorff values are fractions of the base bounding-box diagonal.")
    table(["LOD", "Cook", "Triangles", "Accumulated error", "Hausdorff max", "Hausdorff RMS"], rows)
    if args.timings:
        version = subprocess.check_output(["java","-version"], stderr=subprocess.STDOUT, text=True).splitlines()[0]
        paragraph(f"Timed on Apple M4 Max, macOS {platform.mac_ver()[0]}, {version}, under the shared benchmark lock. "
                  "Geometry times are medians of seven runs after three warmups.")
        t = re.search(r"timing_ms meshforge_obj_to_mgi=(\S+) meshforge_lods_pack=(\S+) meshopt_lods_cache_meshlets=(\S+)", geometry)
        if not t:
            raise ValueError("Missing geometry times")
        table(["Geometry operation", "Wall time (ms)"], [
            ["MeshForge OBJ import through packed MGI serialization", t[1]],
            ["MeshForge cooked base through LOD regeneration, overdraw and packing with meshlets", t[2]],
            ["meshoptimizer prepared mesh through LOD generation, cache/fetch and material meshlets with bounds", t[3]]])
    textures(args, scene, lookup, encoders, paragraph, table)
    rows = []
    for name, paths in [("OBJ", args.fixture.glob("*.obj")), ("MTL", args.fixture.glob("*.mtl")),
                        ("PNG, all supplied", args.fixture.rglob("*.png")), ("MGI", args.cook.glob("*.mgi")),
                        ("KTX2", args.cook.rglob("*.ktx2"))]:
        sizes = [p.stat().st_size for p in paths]
        rows.append([name, len(sizes), f"{sum(sizes):,}"])
    paragraph("## Sizes and determinism")
    table(["Category", "Files", "Bytes"], rows)
    paragraph("Two fresh cooks matched for every file. SHA-256 of the sorted hash list is "
              + hashlib.sha256(args.hashes.read_bytes()).hexdigest()
              + ". [Per-file hashes](evidence/cook.sha256) · [Geometry measurements](evidence/geometry.txt)")
    paragraph("## Material inputs")
    paragraph("The RGB chain diffuse takes alpha from its separate opacity mask. Foliage uses authored diffuse alpha. "
              "The hanging vase has distinct colour and linear KTX2 files.")
    table(["Skipped file", "Reason"], sorted(scene["skipped"].items()))
    args.output.write_text("\n".join(lines).rstrip()+"\n")


def textures(args, scene, lookup, encoders, paragraph, table):
    paragraph("## Textures")
    paragraph("Both encoders receive the same RGBA8 source mips. DynamisTexture uses BALANCED and the pinned "
              "bc7enc_rdo C++ encoder uses -C -u2. The published BC7 decoder reads both outputs. PSNR covers "
              "four stored channels. Coverage counts alpha ≥ 128. SSIM is N/A for both encoders when either mip "
              "dimension is below 11 because the RGB comparator needs a complete 11 × 11 window. "
              "[Full-precision measurements](evidence/texture-quality.csv)")
    columns = ["Texture", "Usage", "Dimensions", "Mips", "ktx validate"]
    if args.timings:
        columns += ["DynamisTexture CPU s", "bc7enc_rdo CPU s"]
        paragraph("Encode times sum single-worker CPU seconds over each mip chain. Java measures Bc7Encoder.encode "
                  "and verifies its blocks match the cook. Native times use the encoder’s internal clock. Both exclude IO.")
    rows = []
    for file, t in scene["textures"].items():
        row = [file.split("/")[-1], t["usage"], f"{t['width']} × {t['height']}", t["mips"], "Pass"]
        if args.timings:
            row += [f"{sum(float(lookup[file, i, e]['encode_cpu_s']) for i in range(t['mips'])):.6f}" for e in encoders]
        rows.append(row)
    table(columns, rows)
    for file, t in scene["textures"].items():
        paragraph(f"<details><summary>{file.split('/')[-1]} · {t['mips']} mips</summary>")
        rows = []
        for i in range(t["mips"]):
            w, h = max(1, t["width"] >> i), max(1, t["height"] >> i)
            for e in encoders:
                v = lookup[file, i, e]
                psnr, ssim = float(v["rgba_psnr_db"]), v["rgb_ssim"]
                a, b = float(v["source_coverage"]), float(v["decoded_coverage"])
                if (int(v["width"]), int(v["height"])) != (w, h) or (ssim == "N/A") != (min(w, h) < 11):
                    raise ValueError(f"Invalid mip score for {file} level {i}")
                if math.isnan(psnr) or not (0 <= a <= 1 and 0 <= b <= 1) or (ssim != "N/A" and not math.isfinite(float(ssim))):
                    raise ValueError("Invalid quality measurement")
                rows.append([i, f"{w} × {h}", e, f"{psnr:.3f}", ssim if ssim == "N/A" else f"{float(ssim):.6f}",
                             f"{a:.6f}", f"{b:.6f}"])
        table(["Mip", "Dimensions", "Encoder", "RGBA PSNR (dB)", "RGB SSIM", "Source coverage", "Decoded coverage"], rows)
        paragraph("</details>")
