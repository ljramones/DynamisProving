import {check} from "./binary.mjs";
import {readMgi} from "./mgi.mjs";
import {readKtx2} from "./ktx2.mjs";

async function fetchFile(file, expected) {
    const response = await fetch("scene/" + file);
    check(response.ok, "Failed to load " + file);
    const bytes = new Uint8Array(await response.arrayBuffer());
    check(bytes.length === expected.bytes, "Size mismatch: " + file);
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    const sha = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("");
    check(sha === expected.sha256, "SHA-256 mismatch: " + file);
    return bytes;
}

export async function loadScene() {
    const response = await fetch("scene/scene.json");
    check(response.ok, "Missing scene.json");
    const scene = await response.json();
    const g = scene.geometry;
    const mesh = readMgi(await fetchFile(g.file, scene.files[g.file]));
    check(mesh.vertices === g.vertices && mesh.version === g.mgiVersion && mesh.levels.length === g.levels.length,
        "MGI header or LOD count mismatch");
    check(mesh.levels[0].indices.count === g.indices && mesh.levels[0].meshlets.length === g.meshlets,
        "Base index or meshlet count mismatch");
    mesh.levels.forEach((level, i) => {
        const expected = g.levels[i];
        check(level.indices.count === expected.indices && level.error === expected.error
            && level.draws.length === expected.draws, "LOD counts or error mismatch at level " + i);
    });
    const draws = mesh.levels[0].draws;
    check(draws.length === g.submeshes.length, "Submesh count mismatch");
    draws.forEach((draw, i) => {
        const expected = g.submeshes[i];
        check(draw.firstIndex === expected.firstIndex && draw.indexCount === expected.indexCount
            && draw.material === expected.material && Object.hasOwn(scene.materials, draw.material),
            "Submesh mismatch at draw " + i);
    });
    const textures = new Map();
    for (const [file, t] of Object.entries(scene.textures)) {
        const image = readKtx2(await fetchFile(file, scene.files[file]));
        check(image.width === t.width && image.height === t.height && image.vkFormat === t.vkFormat
            && image.levels.length === t.mips, "KTX2 metadata mismatch: " + file);
        textures.set(file, image);
    }
    for (const material of Object.values(scene.materials)) {
        for (const file of Object.values(material.textures)) check(textures.has(file), "Missing material texture " + file);
    }
    await fetchFile(scene.attribution, scene.files[scene.attribution]);
    return {scene, mesh, textures};
}
