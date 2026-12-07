#!/usr/bin/env python3
"""Regenerate the complete Sponza scorecard from the two verified cooks and pinned reference tools."""
import argparse
import contextlib
import hashlib
import json
import os
from pathlib import Path
import platform
import re
import signal
import subprocess
import tempfile
from cook import ROOT, java, materials
from scorecard_report import write_report


def run(*args, **kwargs):
    return subprocess.run(list(map(str, args)), check=True, **kwargs)


def capture(*args):
    return run(*args, stdout=subprocess.PIPE, text=True).stdout.strip()


def reference(name, commit, folder, existing):
    if not re.fullmatch(r"[a-f0-9]{40}", commit):
        raise ValueError("Reference tools require a full Git commit: " + name)
    if existing:
        checkout = existing.resolve()
    else:
        checkout = ROOT / "target/references" / name / commit
        if not (checkout / ".git").exists():
            checkout.mkdir(parents=True, exist_ok=True)
            run("git", "-C", checkout, "init", "-q")
            run("git", "-C", checkout, "sparse-checkout", "set", folder)
            run("git", "-C", checkout, "fetch", "--filter=blob:none", "--depth=1",
                f"https://github.com/ljramones/{name}.git", commit)
            run("git", "-C", checkout, "checkout", "--detach", "FETCH_HEAD")
    if capture("git", "-C", checkout, "rev-parse", "HEAD") != commit:
        raise ValueError(f"Unexpected {name} reference commit in {checkout}")
    run("git", "-C", checkout, "diff", "--exit-code", "HEAD", "--", folder)
    return checkout / folder


def lwjgl_classpath():
    names = {("Darwin", "arm64"): "macos-arm64", ("Darwin", "x86_64"): "macos",
             ("Linux", "x86_64"): "linux", ("Linux", "aarch64"): "linux-arm64"}
    native = "natives-" + names[platform.system(), platform.machine()]
    repo = Path(os.environ.get("MAVEN_REPOSITORY", Path.home() / ".m2/repository")).resolve()
    jars = []
    for name in ("lwjgl", "lwjgl-meshoptimizer"):
        for classifier in ("", native):
            suffix = "-" + classifier if classifier else ""
            jar = repo / "org/lwjgl" / name / "3.4.1" / (name + "-3.4.1" + suffix + ".jar")
            if not jar.is_file():
                coordinate = f"org.lwjgl:{name}:3.4.1" + (":jar:" + classifier if classifier else "")
                with tempfile.TemporaryDirectory() as standalone:
                    run("mvn", "-N", "-q", f"-Dmaven.repo.local={repo}",
                        "org.apache.maven.plugins:maven-dependency-plugin:3.11.0:get",
                        "-Dartifact=" + coordinate, "-Dtransitive=false", cwd=standalone)
            jars.append(str(jar))
    return os.pathsep.join(jars)


@contextlib.contextmanager
def measurement_lock(timings):
    if not timings:
        yield
        return
    import fcntl
    if platform.system() != "Darwin" or capture("sysctl", "-n", "machdep.cpu.brand_string") != "Apple M4 Max":
        raise RuntimeError("Hardware timings require the shared M4 Max")
    def timeout(*_):
        raise TimeoutError("Timed out waiting for the shared M4 Max benchmark lock")
    with open("/tmp/dynamis-gpu-benchmark.lock", "rb") as lock:
        old = signal.signal(signal.SIGALRM, timeout)
        try:
            signal.alarm(300)
            fcntl.flock(lock, fcntl.LOCK_EX)
        finally:
            signal.alarm(0)
            signal.signal(signal.SIGALRM, old)
        yield


def regenerate(args):
    opts = ["--enable-preview", "--add-modules", "jdk.incubator.vector", "--enable-native-access=ALL-UNNAMED"]
    mesh = reference("MeshForge", args.meshforge_revision, "tools/benchmarks/meshopt-compare", args.meshforge)
    texture = reference("DynamisTexture", args.texture_revision, "tools/bc7-compare", args.texture)
    scene = json.loads((args.cook / "scene.json").read_text())
    listed = {line.split("  ", 1)[1]: line.split("  ", 1)[0] for line in args.hashes.read_text().splitlines()}
    actual = {p.relative_to(args.cook).as_posix(): hashlib.sha256(p.read_bytes()).hexdigest()
              for p in args.cook.rglob("*") if p.is_file()}
    if listed != actual:
        raise ValueError("The determinism manifest does not describe this cook")
    for file in scene["textures"]:
        run("ktx", "validate", args.cook / file)
    # The upstream launcher builds the pinned native executable. Only reference tooling is compiled.
    run("java", texture / "Bc7Compare.java", "--build-reference", "--cpp-only")
    native = Path.home() / ".cache/dynamis-texture/bc7enc_rdo/b9438627eef73a1157e84201b6fa6eb2ffd6d9f0/cpp/bc7enc"
    classpath = os.pathsep.join(((ROOT / "target/runtime-classpath").read_text().strip(), lwjgl_classpath()))
    with tempfile.TemporaryDirectory(prefix="sponza-score-", dir=ROOT / "target") as working:
        tmp = Path(working)
        classes = tmp / "classes"
        classes.mkdir()
        run("javac", "--enable-preview", "--release", "25", "--add-modules", "jdk.incubator.vector",
            "-cp", classpath, "-sourcepath", mesh, "-d", classes, ROOT / "tools/GeometryQuality.java",
            ROOT / "tools/ReferenceGeometry.java", ROOT / "tools/TextureQuality.java", texture / "Metrics.java")
        cmd = ["java", "-Xmx4g", *opts, "-cp", str(classes) + os.pathsep + classpath]
        table, jobs, _ = materials(args.fixture)
        masks = {m["textures"]["map_Kd"]: m["opacitySource"] for m in table.values() if "opacitySource" in m}
        plan = tmp / "textures.tsv"
        plan.write_text("".join(f"{src}\t{file}\t{usage}\t{masks.get(file, '')}\n"
                                for file, (src, usage) in sorted(jobs.items())))
        java("source-mips", args.fixture, tmp / "rgba", plan)
        timed = str(args.timings).lower()
        with measurement_lock(args.timings):
            geometry = capture(*cmd, "GeometryQuality", args.fixture / "sponza.obj",
                               args.cook / scene["geometry"]["file"], timed)
            quality = tmp / "quality.csv"
            run(*cmd, "TextureQuality", plan, args.fixture, args.cook, tmp / "rgba", native, tmp / "native", quality, timed)
        write_report(args, scene, quality, geometry)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cook", type=Path, required=True)
    parser.add_argument("--fixture", type=Path, default=ROOT / "target/fixtures/sponza")
    parser.add_argument("--hashes", type=Path, required=True)
    parser.add_argument("--output", type=Path, default=ROOT / "docs/showcase-sponza.md")
    parser.add_argument("--meshforge-revision", required=True)
    parser.add_argument("--texture-revision", required=True)
    parser.add_argument("--meshforge", type=Path, help="use an existing checkout of the pinned reference")
    parser.add_argument("--texture", type=Path, help="use an existing checkout of the pinned reference")
    parser.add_argument("--timings", action="store_true")
    regenerate(parser.parse_args())
