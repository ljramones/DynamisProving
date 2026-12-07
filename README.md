# Sponza showcase

DynamisProving cooks the Crytek / Morgan McGuire Sponza with MeshForge and DynamisTexture. The static WebGPU viewer uploads the MGI vertex and index streams and BC7 KTX2 mips directly. [Scorecard](docs/showcase-sponza.md) · [Review images](docs/screenshots)

## Cook and view

Use JDK 25, Maven, Python 3.11 or later, Node 24 and Khronos KTX-Software 4.4.2. The showcase pins MeshForge 2.0.0-alpha.3 and DynamisTexture 0.1.0. Set `MAVEN_REPOSITORY` to a fresh Maven repository and run `scripts/ci-dependencies.sh` to install the checksum-verified bundles. Set `MAVEN_OPTS="-Dmaven.repo.local=$MAVEN_REPOSITORY"` for the build. CI uses the same bundles.

```sh
scripts/showcase.sh target/first
scripts/cook.py target/second
python3 scripts/verify-cooks.py target/first target/second --output target/cook.sha256
python3 scripts/bundle-viewer.py target/first target/viewer --archive target/sponza-viewer.zip
node tests/check-viewer.mjs target/viewer
scripts/serve-viewer.sh
```

Open http://127.0.0.1:8000 in Chrome with WebGPU BC texture compression. Drag to orbit, Shift-drag to pan and scroll to zoom. The LOD control selects the index stream. Meshlet colouring uses the base level’s descriptors. The meshlet counter counts descriptor-based draws. Coarser levels contain indexed material ranges.

The fixture fetch verifies all 57 files against the checked-in SHA-256 manifest. To use the same fixture from a local checkout, run `scripts/fetch-sponza.py --meshforge /path/to/MeshForge` before cooking. The cook and viewer both include the original attribution.

## Regenerate the scorecard

```sh
python3 scripts/scorecard.py --cook target/first --hashes target/cook.sha256 \
  --meshforge-revision 4910738fc2f90a1b82e69c5101491c5bd707cd00 \
  --texture-revision fe268b840a19394b936720d6f364a7054d0d956e
```

The example uses the A4 release tag’s reference tools. CI reads its reference commits from the release pins. The script fetches the two comparison tools, builds their native reference and compiles the small showcase adapters against the resolved bundles. Set `MAVEN_REPOSITORY` to the Maven repository used for the build. Use `--timings` on the shared M4 Max to add CPU encode times and geometry wall times under the benchmark lock. The hosted Linux job omits timings.

To recapture the review images, serve the viewer and launch Chrome with a separate profile and a loopback debugging port. Pass that Chrome endpoint, the viewer URL and the destination to `node scripts/capture.mjs`.
