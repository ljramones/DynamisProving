#!/usr/bin/env python3
"""Fetch the attributed McGuire/Crytek scene and verify its complete file inventory."""
import argparse
import hashlib
from pathlib import Path
import shutil
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[1]
COMMIT = "94d009fd2405072314c7f4fb99306bc102052de3"


def verify(directory):
    expected = dict(line.split("  ", 1)[::-1]
                    for line in (ROOT / "fixtures/sponza.sha256").read_text().splitlines())
    actual = {p.relative_to(directory).as_posix(): hashlib.sha256(p.read_bytes()).hexdigest()
              for p in directory.rglob("*") if p.is_file()}
    if actual != expected:
        different = sorted(p for p in actual.keys() | expected.keys() if actual.get(p) != expected.get(p))
        raise SystemExit(f"Sponza fixture verification failed: {different}")
    return len(expected)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--meshforge", type=Path, help="use an existing MeshForge fixture checkout")
    parser.add_argument("--output", type=Path, default=ROOT / "target/fixtures/sponza")
    args = parser.parse_args()
    if args.output.exists():
        verify(args.output)
        return
    args.output.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=args.output.parent) as temp:
        base = Path(temp)
        if args.meshforge is None:
            checkout = base / "MeshForge"
            subprocess.run(["git", "init", "-q", str(checkout)], check=True)
            git = ["git", "-C", str(checkout)]
            subprocess.run(git + ["sparse-checkout", "set", "fixtures/sponza"], check=True)
            subprocess.run(git + ["fetch", "--filter=blob:none", "--depth=1",
                                  "https://github.com/ljramones/MeshForge.git", COMMIT], check=True)
            subprocess.run(git + ["checkout", "--detach", "FETCH_HEAD"], check=True)
        else:
            checkout = args.meshforge
        source = checkout / "fixtures/sponza"
        verify(source)
        stage = base / "verified"
        shutil.copytree(source, stage)
        count = verify(stage)
        stage.rename(args.output)
        print(f"Verified {count} Sponza files from {COMMIT}")


if __name__ == "__main__":
    main()
