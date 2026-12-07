#!/usr/bin/env bash
set -euo pipefail
# Published release coordinates and reference tool revisions.
MESHFORGE_VERSION=2.0.0-alpha.3
MESHFORGE_SHA256=692b0a1c73f52d7e2728bf1b7d3255e456f9485c4ad6402a95f443c7b4d35c80
MESHFORGE_REFERENCE_COMMIT=4910738fc2f90a1b82e69c5101491c5bd707cd00
TEXTURE_VERSION=0.1.0
TEXTURE_SHA256=1836e6c2a8a2eaa8e77211e661198fbde79bd89c8e039572ec0dc03a517d22c7
TEXTURE_REFERENCE_COMMIT=fe268b840a19394b936720d6f364a7054d0d956e
if [[ "${BASH_SOURCE[0]}" != "$0" ]]; then return; fi
: "${MAVEN_REPOSITORY:?Set MAVEN_REPOSITORY to a fresh Maven repository}"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
bundle() {
    local repo=$1 prefix=$2 version=$3 digest=$4
    local stem="$prefix-$version"
    curl -fsSL --retry 3 -o "$tmp/$stem.zip" "https://github.com/ljramones/$repo/releases/download/v$version/$stem-maven.zip"
    (cd "$tmp" && echo "$digest  $stem.zip" | shasum -a 256 -c - && unzip -qo "$stem.zip" "$stem/repository/*")
    mkdir -p "$MAVEN_REPOSITORY"
    cp -R "$tmp/$stem/repository/." "$MAVEN_REPOSITORY/"
}
case "${1:-all}" in
    all)
        [[ -n "$MESHFORGE_VERSION" && "$MESHFORGE_SHA256" =~ ^[0-9a-f]{64}$ && "$MESHFORGE_REFERENCE_COMMIT" =~ ^[0-9a-f]{40}$ ]] || {
            echo "A4 release version, digest and reference commit are required for CI." >&2
            exit 1
        } ;;
    peers) ;;
    *) echo 'Usage: ci-dependencies.sh [all|peers]' >&2; exit 2 ;;
esac
bundle dynamis-parent dynamis-parent 1.0.1 255cb2855ca4829ac965c10b99d61c046fd1b9b4b0f46ddaaade1c54ed761bff
bundle vectrix vectrix 4.1.0 ec7321e0e8c98859a84167aec7307f6880d1246f1b096841cee627be6c47abc8
bundle DynamisGltf dynamis-gltf 1.1.0 be5593b9350f1742f4d933a6c49d1565e22d4cf8a05fc76187db61663d8a4866
bundle DynamisTexture dynamis-texture "$TEXTURE_VERSION" "$TEXTURE_SHA256"
if [[ "${1:-all}" == all ]]; then bundle MeshForge meshforge "$MESHFORGE_VERSION" "$MESHFORGE_SHA256"; fi
