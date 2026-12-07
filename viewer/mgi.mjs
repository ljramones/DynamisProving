import {check, Cursor, range} from "./binary.mjs";

function indices(bytes, width, count, vertices) {
    check(width === 2 || width === 4, "Unsupported index width");
    check(count % 3 === 0 && bytes.length === Math.ceil(width * count / 4) * 4, "Invalid index buffer size");
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const indexAt = width === 2 ? i => view.getUint16(i * 2, true) : i => view.getUint32(i * 4, true);
    for (let i = 0; i < count; i++) check(indexAt(i) < vertices, "Index outside shared vertex stream");
    return {bytes, width, count, indexAt};
}

// MGI 2.1 stores additional draws over the base vertices. Materials are inherited by draw ordinal.
export function readLods(bytes, baseDraws, vertices) {
    const input = new Cursor(bytes);
    const levels = [];
    const count = input.u32();
    let previous = 0;
    for (let i = 0; i < count; i++) {
        const error = input.f64(), width = input.u32(), n = input.u32(), drawCount = input.u32();
        check(Number.isFinite(error) && error >= previous, "Invalid cumulative LOD error");
        check(width === 2 || width === 4, "Invalid LOD index width");
        check(n % 3 === 0 && drawCount === Math.max(1, baseDraws.length), "Invalid LOD counts");
        const draws = [];
        for (let j = 0; j < drawCount; j++) {
            const firstIndex = input.u32(), indexCount = input.u32(), target = input.u32();
            const method = input.u32(), status = input.u32();
            check(firstIndex % 3 === 0 && indexCount % 3 === 0 && firstIndex + indexCount <= n
                && target % 3 === 0 && method <= 1 && status <= 3, "Invalid LOD draw");
            draws.push({firstIndex, indexCount, target, method, status, material: baseDraws[j]?.material ?? null});
        }
        // Material order is independent of index order. Gaps are legal; populated draws cannot overlap.
        const populated = draws.filter(draw => draw.indexCount > 0).sort((a, b) => a.firstIndex - b.firstIndex);
        for (let j = 1; j < populated.length; j++) {
            check(populated[j].firstIndex >= populated[j - 1].firstIndex + populated[j - 1].indexCount,
                "Overlapping LOD draws");
        }
        const stream = input.take(Math.ceil(width * n / 4) * 4);
        levels.push({error, draws, indices: indices(stream, width, n, vertices), meshlets: []});
        previous = error;
    }
    input.end();
    return levels;
}

export function readMgi(bytes) {
    const h = new Cursor(bytes);
    check(h.u32() === 0x3149474d, "Invalid MGI magic");
    const major = h.u32(), minor = h.u32();
    check(major === 2 && minor <= 1, "Expected cooked MGI 2.0 or 2.1");
    h.u32();
    const n = h.u32(), directory = h.u64();
    check(h.u32() === 1, "Expected one packed mesh");
    h.u32();
    const entries = new Cursor(range(bytes, directory, 32 * n));
    const chunks = new Map();
    for (let i = 0; i < n; i++) {
        const type = entries.u32();
        entries.u32();
        const start = entries.u64(), size = entries.u64();
        entries.take(8);
        check(!chunks.has(type), "Duplicate MGI chunk");
        chunks.set(type, range(bytes, start, size));
    }
    const chunk = id => {
        check(chunks.has(id), "Missing MGI chunk 0x" + id.toString(16));
        return chunks.get(id);
    };
    const tab = new Cursor(chunk(0x1001));
    const vertices = tab.u32(), stride = tab.u32(), width = tab.u32(), count = tab.u32();
    const drawCount = tab.u32(), meshletStride = tab.u32();
    tab.end();
    const vb = chunk(0x1003);
    check(stride > 0 && vertices * stride === vb.length, "Invalid vertex stream");
    const schema = new Cursor(chunk(0x1002)), attributes = [];
    while (schema.remaining) {
        const semantic = schema.string(), set = schema.u32(), format = schema.string(), offset = schema.u32();
        check(offset < stride, "Attribute outside stride");
        attributes.push({semantic, set, format, offset});
    }
    const base = indices(chunk(0x1004), width, count, vertices);
    const drawData = new Cursor(chunk(0x1005)), draws = [];
    for (let i = 0; i < drawCount; i++) {
        const firstIndex = drawData.u32(), indexCount = drawData.u32(), type = drawData.u8();
        check(type <= 2 && firstIndex + indexCount <= count, "Invalid base draw");
        const material = type === 2 ? drawData.string() : type === 1 ? drawData.i32() : null;
        draws.push({firstIndex, indexCount, material});
    }
    drawData.end();
    const meshlets = [];
    if (chunks.has(0x1101)) {
        const desc = new Cursor(chunk(0x1101)), remap = new Cursor(chunk(0x1102)), triangles = new Cursor(chunk(0x1103));
        check(meshletStride >= 32 && desc.remaining % meshletStride === 0, "Invalid meshlet stride");
        while (desc.remaining) {
            const d = new Cursor(desc.take(meshletStride));
            const firstTriangle = d.u32(), nTriangles = d.u32(), firstIndex = d.u32(), indexCount = d.u32();
            const nVertices = d.u32(), owner = d.u32(), vertexOffset = d.u32(), triangleOffset = d.u32();
            const draw = draws[owner];
            check(draw && firstIndex === firstTriangle * 3 && indexCount === nTriangles * 3 && nTriangles > 0
                && firstIndex >= draw.firstIndex && firstIndex + indexCount <= draw.firstIndex + draw.indexCount
                && nVertices > 0 && nVertices <= 256 && vertexOffset * 4 === remap.offset
                && triangleOffset === triangles.offset, "Invalid meshlet ranges");
            const globals = Array.from({length: nVertices}, () => remap.u32());
            for (let j = 0; j < indexCount; j++) {
                check(globals[triangles.u8()] === base.indexAt(firstIndex + j), "Meshlet topology mismatch");
            }
            meshlets.push({firstIndex, indexCount, material: draw.material});
        }
        remap.end();
        triangles.end();
    }
    const levels = [{error: 0, draws, indices: base, meshlets}];
    if (chunks.has(0x1200)) {
        check(minor >= 1, "LOD_TABLE requires MGI 2.1");
        levels.push(...readLods(chunk(0x1200), draws, vertices));
    }
    const box = new Cursor(chunk(0x1006));
    const bounds = Array.from({length: 6}, () => box.f32());
    box.end();
    return {version: major + "." + minor, vertices, stride, vb, attributes, levels, bounds};
}
