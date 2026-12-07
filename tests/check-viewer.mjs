// Exercise the browser's actual manifest checks on the assembled viewer bundle.
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import path from "node:path";
import {loadScene} from "../viewer/scene.mjs";

const root = process.argv[2];
let change;
globalThis.fetch = async file => {
    const bytes = await readFile(path.join(root, file));
    if (file === "scene/scene.json" && change) {
        const doc = JSON.parse(bytes);
        change(doc);
        return Response.json(doc);
    }
    return new Response(bytes);
};

const {mesh, textures} = await loadScene();
assert.ok(mesh.levels.length >= 3);
assert.ok(textures.size > 0);
change = doc => { doc.geometry.levels[1].indices += 3; };
await assert.rejects(loadScene(), /LOD counts or error mismatch/);
change = doc => { doc.files[doc.geometry.file].sha256 = "0".repeat(64); };
await assert.rejects(loadScene(), /SHA-256 mismatch/);
console.log("Viewer checks passed, including mismatched LOD counts and asset digest.");
