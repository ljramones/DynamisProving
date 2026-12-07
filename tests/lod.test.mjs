import test from "node:test";
import assert from "node:assert/strict";
import {readLods} from "../viewer/mgi.mjs";

function fixture(width) {
    const stream = new Uint8Array(4 + 20 + 2 * 20 + Math.ceil(3 * width / 4) * 4);
    const view = new DataView(stream.buffer);
    let offset = 0;
    const u32 = value => { view.setUint32(offset, value, true); offset += 4; };
    u32(1);
    view.setFloat64(offset, 0.125, true);
    offset += 8;
    [width, 3, 2, 0, 0, 0, 0, 1, 0, 3, 3, 1, 0].forEach(u32);
    for (const vertex of [2, 0, 1]) {
        if (width === 2) view.setUint16(offset, vertex, true);
        else view.setUint32(offset, vertex, true);
        offset += width;
    }
    return stream;
}

const base = [{material: "oak"}, {material: 7}];
for (const width of [2, 4]) {
    test("LOD_TABLE inherits typed materials and reads " + width * 8 + "-bit indices", () => {
        const [level] = readLods(fixture(width), base, 3);
        assert.equal(level.error, 0.125);
        assert.deepEqual(level.draws.map(row => [row.indexCount, row.material]), [[0, "oak"], [3, 7]]);
        assert.deepEqual([0, 1, 2].map(level.indices.indexAt), [2, 0, 1]);
    });
}

test("LOD_TABLE rejects truncated streams, trailing bytes and invalid vertex references", () => {
    const bytes = fixture(2);
    assert.throws(() => readLods(bytes.subarray(0, -1), base, 3));
    assert.throws(() => readLods(new Uint8Array([...bytes, 0]), base, 3));
    assert.throws(() => readLods(bytes, base, 2));
});

test("LOD_TABLE preserves material order and permits unused indices", () => {
    const src = fixture(4);
    const bytes = new Uint8Array(src.length + 24);
    bytes.set(src);
    const v = new DataView(bytes.buffer);
    v.setUint32(16, 9, true);  // Nine indices, with the middle triangle unassigned.
    v.setUint32(24, 6, true);  // First material draws the last triangle.
    v.setUint32(28, 3, true);
    const [level] = readLods(bytes, base, 3);
    assert.deepEqual(level.draws.map(d => [d.firstIndex, d.material]), [[6, "oak"], [0, 7]]);
    v.setUint32(24, 0, true);
    assert.throws(() => readLods(bytes, base, 3), /Overlapping LOD draws/);
});
