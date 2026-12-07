#!/usr/bin/env python3
"""Compare every output byte and validate each KTX2. Geometry is validated by MgiPackedMeshCodec during cook."""
import argparse
import hashlib
from pathlib import Path
import subprocess

def hashes(directory):
    return {p.relative_to(directory).as_posix(): hashlib.sha256(p.read_bytes()).hexdigest()
            for p in sorted(directory.rglob("*")) if p.is_file()}

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("first", type=Path)
    parser.add_argument("second", type=Path)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    first, second = hashes(args.first), hashes(args.second)
    if not first or first != second:
        raise SystemExit("Output mismatch: " + str([f for f in first.keys() | second.keys() if first.get(f) != second.get(f)]))
    for file in first:
        if file.endswith(".ktx2"):
            subprocess.run(["ktx", "validate", str(args.first / file)], check=True)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text("".join(f"{sha}  {name}\n" for name, sha in first.items()))
    print(f"{len(first)} files byte-identical; {sum(f.endswith('.ktx2') for f in first)} KTX2 files validated.")
