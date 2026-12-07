// Render each material through the scene pipeline, including its packed UV input and tint.
export async function checkMaterials(device, pipeline, format, attributes, stride, uniforms, cameraGroup, groups) {
    const samples = [];
    for (let y = 0; y < 8; y++) {
        for (let x = 0; x < 8; x++) samples.push([(x + 0.5) / 8, (y + 0.5) / 8]);
    }
    // Painted stone on the Sponza arch atlas. Inverting V samples the black margin here.
    const stone = samples.push([0.5, 0.86]) - 1;
    const width = samples.length, height = groups.size;
    const vertices = device.createBuffer({size: width * 6 * stride, usage: GPUBufferUsage.VERTEX, mappedAtCreation:true});
    const data = new DataView(vertices.getMappedRange());
    const [position, normal, uv] = attributes.map(a => a.offset);
    for (const [col, [u, v]] of samples.entries()) {
        const corners = [[0,-1], [1,-1], [1,1], [0,-1], [1,1], [0,1]];
        for (const [i, [x, y]] of corners.entries()) {
            const base = (col * 6 + i) * stride;
            data.setFloat32(base + position, 2 * (2 * (col + x) / width - 1), true);
            data.setFloat32(base + position + 4, 2 * y, true);
            data.setFloat32(base + position + 8, 2, true);
            data.setInt8(base + normal + 1, 127);
            data.setFloat32(base + uv, u, true);
            data.setFloat32(base + uv + 4, v, true);
        }
    }
    vertices.unmap();
    const size = [width, height];
    const color = device.createTexture({size, format, usage:GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC});
    const depth = device.createTexture({size, format:"depth24plus", usage:GPUTextureUsage.RENDER_ATTACHMENT});
    const bytesPerRow = Math.ceil(width * 4 / 256) * 256;
    const result = device.createBuffer({size:height * bytesPerRow, usage:GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ});
    try {
        device.queue.writeBuffer(uniforms, 0, new Float32Array([0,0,0,1, 0,0,1,0, 1,0,0,0, 0,1,0,0, 1,1,0,0]));
        const enc = device.createCommandEncoder();
        const pass = enc.beginRenderPass({colorAttachments:[{view:color.createView(), clearValue:[0,0,0,0],
            loadOp:"clear", storeOp:"store"}], depthStencilAttachment:{view:depth.createView(), depthClearValue:1,
            depthLoadOp:"clear", depthStoreOp:"discard"}});
        pass.setPipeline(pipeline);
        pass.setVertexBuffer(0, vertices);
        pass.setBindGroup(0, cameraGroup);
        let row = 0;
        for (const group of groups.values()) {
            pass.setViewport(0, row++, width, 1, 0, 1);
            pass.setBindGroup(1, group);
            pass.draw(width * 6);
        }
        pass.end();
        enc.copyTextureToBuffer({texture:color}, {buffer:result, bytesPerRow}, size);
        device.queue.submit([enc.finish()]);
        await result.mapAsync(GPUMapMode.READ);
        const rgba = new Uint8Array(result.getMappedRange());
        row = 0;
        for (const name of groups.keys()) {
            const start = row++ * bytesPerRow;
            const brightness = col => Math.max(...rgba.subarray(start + col * 4, start + col * 4 + 3));
            if (!samples.slice(0, stone).some((_, col) => brightness(col) > 8))
                throw Error(name + " material samples are black or transparent");
            if (name === "arch" && brightness(stone) < 32)
                throw Error("arch stone samples black (check packed UV orientation)");
        }
    } finally {
        result.destroy();
        vertices.destroy();
        color.destroy();
        depth.destroy();
    }
}
