#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
source scripts/ci-dependencies.sh
: "${MAVEN_REPOSITORY:?Set MAVEN_REPOSITORY to a fresh directory}"
scripts/ci-dependencies.sh
inventory() {
    (cd "$MAVEN_REPOSITORY" && find org/dynamisengine -type f \( -name '*.jar' -o -name '*.pom' \) -print0 |
        sort -z | xargs -0 shasum -a 256)
}
mkdir -p target
inventory > target/bundled-dependencies.sha256
export MAVEN_OPTS="-Dmaven.repo.local=$MAVEN_REPOSITORY ${MAVEN_OPTS:-}"
scripts/build.sh -B -ntp "-Dmeshforge.version=$MESHFORGE_VERSION"
inventory > target/resolved-dependencies.sha256
cmp target/bundled-dependencies.sha256 target/resolved-dependencies.sha256
node --test tests/*.test.mjs
scripts/fetch-sponza.py
scripts/cook.py target/first
scripts/cook.py target/second
python3 scripts/verify-cooks.py target/first target/second --output target/cook.sha256
python3 scripts/bundle-viewer.py target/first target/viewer
node tests/check-viewer.mjs target/viewer
python3 scripts/scorecard.py --cook target/first --hashes target/cook.sha256 \
    --meshforge-revision "$MESHFORGE_REFERENCE_COMMIT" --texture-revision "$TEXTURE_REFERENCE_COMMIT" \
    --output target/review/showcase-sponza.md
