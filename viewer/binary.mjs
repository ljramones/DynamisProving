export function check(condition, message) {
    if (!condition) throw new Error(message);
}

const utf8 = new TextDecoder("utf-8", {fatal: true});

export class Cursor {
    constructor(bytes) {
        this.bytes = bytes;
        this.view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
        this.offset = 0;
    }

    get remaining() { return this.bytes.length - this.offset; }

    take(n) {
        check(Number.isSafeInteger(n) && n >= 0 && n <= this.remaining, "Truncated binary range");
        const start = this.offset;
        this.offset += n;
        return this.bytes.subarray(start, this.offset);
    }

    read(method, width) {
        const start = this.offset;
        this.take(width);
        return this.view[method](start, true);
    }

    u8()  { return this.read("getUint8", 1); }
    u32() { return this.read("getUint32", 4); }
    i32() { return this.read("getInt32", 4); }
    f32() { return this.read("getFloat32", 4); }
    f64() { return this.read("getFloat64", 8); }
    u64() {
        const n = Number(this.read("getBigUint64", 8));
        check(Number.isSafeInteger(n), "File offset exceeds the exact integer range");
        return n;
    }
    string() { return utf8.decode(this.take(this.u32())); }
    end() { check(this.remaining === 0, "Unexpected trailing bytes"); }
}

export function range(bytes, start, size) {
    check(Number.isSafeInteger(start) && Number.isSafeInteger(size) && start >= 0 && size >= 0
        && start <= bytes.length && size <= bytes.length - start, "Range exceeds file");
    return bytes.subarray(start, start + size);
}
