import {check, Cursor, range} from "./binary.mjs";

export function readKtx2(bytes) {
    const input = new Cursor(bytes);
    const magic = [0xab, 0x4b, 0x54, 0x58, 0x20, 0x32, 0x30, 0xbb, 0x0d, 0x0a, 0x1a, 0x0a];
    check(magic.every(value => value === input.u8()), "Invalid KTX2 identifier");
    const vkFormat = input.u32(), typeSize = input.u32(), width = input.u32(), height = input.u32();
    check((vkFormat === 145 || vkFormat === 146) && typeSize === 1 && width > 0 && height > 0, "Expected BC7 KTX2");
    const depth = input.u32(), layers = input.u32(), faces = input.u32(), count = input.u32(), compression = input.u32();
    check(depth === 0 && layers === 0 && faces === 1 && compression === 0, "Expected single 2D BC7 image");
    check(count > 0 && count <= 1 + Math.floor(Math.log2(Math.max(width, height))), "Invalid mip count");
    input.take(32);
    const levels = [];
    for (let i = 0; i < count; i++) {
        const offset = input.u64(), length = input.u64(), plain = input.u64();
        const w = Math.max(1, Math.floor(width / 2 ** i)), h = Math.max(1, Math.floor(height / 2 ** i));
        const blocksX = Math.ceil(w / 4), blocksY = Math.ceil(h / 4);
        check(length === plain && length === blocksX * blocksY * 16, "Invalid BC7 mip size");
        levels.push({bytes: range(bytes, offset, length), width: w, height: h, blocksX, blocksY});
    }
    return {vkFormat, width, height, levels, format: vkFormat === 146 ? "bc7-rgba-unorm-srgb" : "bc7-rgba-unorm"};
}

export function uploadTexture(device, image, label) {
    const texture = device.createTexture({label, size: [image.width, image.height],
        format: image.format, mipLevelCount: image.levels.length,
        usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST});
    image.levels.forEach((mip, mipLevel) => {
        device.queue.writeTexture({texture, mipLevel}, mip.bytes, {bytesPerRow: mip.blocksX * 16},
            [mip.blocksX * 4, mip.blocksY * 4]);
    });
    return texture;
}
