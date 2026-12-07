import {loadScene} from "./scene.mjs";
import {checkMaterials} from "./material-check.mjs";
import {uploadTexture} from "./ktx2.mjs";

const canvas = document.querySelector("canvas");
const status = document.querySelector("#status"), lod = document.querySelector("#lod"), mode = document.querySelector("#mode");
function fail(error) {
    status.className = "bad";
    status.textContent = "Self-check failed · " + error.message;
    console.error(error);
}

const shader = `
struct Camera { eye: vec4f, forward: vec4f, right: vec4f, up: vec4f, options: vec4f };
@group(0) @binding(0) var<uniform> camera: Camera;
@group(1) @binding(0) var atlas: texture_2d<f32>;
@group(1) @binding(1) var textureSampler: sampler;
@group(1) @binding(2) var<uniform> tint: vec4f;
struct Vertex { @builtin(position) clip: vec4f, @location(0) normal: vec3f,
    @location(1) uv: vec2f, @location(2) @interpolate(flat) id: u32 };
@vertex fn vs(@location(0) p:vec3f, @location(1) n:vec4f, @location(2) uv:vec2f,
             @builtin(instance_index) id:u32) -> Vertex {
    let d = p - camera.eye.xyz;
    let z = dot(d,camera.forward.xyz);
    var v: Vertex;
    v.clip = vec4f(dot(d,camera.right.xyz)*camera.options.x, dot(d,camera.up.xyz)*camera.options.y,
        z * 10000.0 / 9999.0 - 10000.0 / 9999.0, z);
    // The OBJ importer has already converted V to the texture origin.
    v.normal=n.xyz; v.uv=uv; v.id=id;
    return v;
}
fn palette(id:u32) -> vec3f {
    let h = f32((id * 2654435761u) >> 16u) / 65536.0;
    return 0.40 + 0.34 * cos(6.2831853 * (h + vec3f(0.0,0.67,0.33)));
}
@fragment fn fs(v: Vertex) -> @location(0) vec4f {
    let sample = textureSample(atlas, textureSampler, v.uv);
    if (tint.w > 0.0 && sample.a < 0.5) { discard; }
    var color = sample.rgb * tint.xyz;
    if (camera.options.z == 1.0) { color = palette(v.id); }
    if (camera.options.z == 2.0) { color = palette(u32(camera.options.w) + 1u); }
    let light = 0.46 + 0.54 * abs(dot(normalize(v.normal),normalize(vec3f(-0.35,0.82,0.45))));
    let linear = clamp(color * light, vec3f(0), vec3f(1));
    return vec4f(select(12.92 * linear, 1.055 * pow(linear,vec3f(1.0/2.4)) - 0.055, linear > vec3f(0.0031308)),1);
}`;

function gpuBuffer(device, label, usage, bytes) {
    const buffer = device.createBuffer({label, size: Math.max(4, Math.ceil(bytes.byteLength / 4) * 4),
        usage, mappedAtCreation:true});
    new Uint8Array(buffer.getMappedRange()).set(new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength));
    buffer.unmap();
    return buffer;
}

async function start() {
    const {mesh, textures, scene} = await loadScene();
    if (!navigator.gpu) throw Error("WebGPU is unavailable");
    const adapter = await navigator.gpu.requestAdapter({powerPreference:"high-performance"});
    if (!adapter?.features.has("texture-compression-bc")) throw Error("BC7 texture support is required");
    const device = await adapter.requestDevice({requiredFeatures:["texture-compression-bc"]});
    device.addEventListener("uncapturederror", e => fail(e.error));
    device.lost.then(info => fail(Error(info.message || "GPU device lost")));
    device.pushErrorScope("validation");
    const gpuTextures = new Map();
    let textureBytes = 0;
    for (const [file,img] of textures) {
        gpuTextures.set(file,uploadTexture(device,img,file).createView());
        for (const mip of img.levels) textureBytes += mip.bytes.length;
    }
    const fallback = device.createTexture({size:[1,1],format:"rgba8unorm",
        usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});
    device.queue.writeTexture({texture:fallback},new Uint8Array([255,255,255,255]),{},[1,1]);
    const white = fallback.createView();
    const sampler = device.createSampler({addressModeU:"repeat",addressModeV:"repeat",
        magFilter:"linear",minFilter:"linear",mipmapFilter:"linear",maxAnisotropy:8});
    const context = canvas.getContext("webgpu"), format = navigator.gpu.getPreferredCanvasFormat();
    context.configure({device,format,alphaMode:"opaque"});
    const module = device.createShaderModule({code:shader});
    const attributes = [["POSITION","F32x3","float32x3"],["NORMAL","SNORM8x4","snorm8x4"],["UV","F32x2","float32x2"]]
        .map(([semantic,expected,format],shaderLocation) => {
            const attr=mesh.attributes.find(entry=>entry.semantic===semantic && entry.set===0);
            if (attr?.format!==expected) throw Error("Unexpected packed format for "+semantic);
            return {shaderLocation,format,offset:attr.offset};
        });
    const pipeline = await device.createRenderPipelineAsync({layout:"auto",
        vertex:{module,entryPoint:"vs",buffers:[{arrayStride:mesh.stride,attributes}]},
        fragment:{module,entryPoint:"fs",targets:[{format}]},primitive:{topology:"triangle-list"},
        depthStencil:{format:"depth24plus",depthWriteEnabled:true,depthCompare:"less"}});
    const uniforms = device.createBuffer({size:80,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});
    const cameraGroup = device.createBindGroup({layout:pipeline.getBindGroupLayout(0),
        entries:[{binding:0,resource:{buffer:uniforms}}]});
    const groups = new Map();
    for (const [name,mat] of Object.entries(scene.materials)) {
        const file=mat.textures.map_Kd;
        const tint=gpuBuffer(device,name,GPUBufferUsage.UNIFORM,
            new Float32Array([...(mat.diffuse??[1,1,1]),scene.textures[file]?.usage==="COLOR_CUTOUT"?1:0]));
        groups.set(name,device.createBindGroup({layout:pipeline.getBindGroupLayout(1),entries:[
            {binding:0,resource:file?gpuTextures.get(file):white},{binding:1,resource:sampler},
            {binding:2,resource:{buffer:tint}}]}));
    }
    await checkMaterials(device, pipeline, format, attributes, mesh.stride, uniforms, cameraGroup, groups);
    const vb=gpuBuffer(device,"Packed vertices",GPUBufferUsage.VERTEX,mesh.vb);
    const ib=mesh.levels.map(level=>gpuBuffer(device,"LOD indices",GPUBufferUsage.INDEX,level.indices.bytes));
    mesh.levels.forEach((level,i)=>lod.add(new Option(String(i),String(i))));
    document.querySelector("#mip").textContent=scene.viewerMipOffset ? "Viewer textures start at source mip 1" : "";
    const query=new URLSearchParams(location.search);
    lod.value=String(Math.min(mesh.levels.length-1,Math.max(0,Number(query.get("lod"))||0)));
    mode.value=String(Math.min(2,Math.max(0,Number(query.get("mode"))||0)));
    let target, distance, yaw, pitch;
    function reset() {
        target=[180,340,-15];distance=960;yaw=Math.PI-0.13;pitch=0.01;
        if (query.has("target")) {
            const values=query.get("target").split(",").map(Number);
            if(values.length===3 && values.every(Number.isFinite)) target=values;
            distance=Math.max(12,Number(query.get("distance"))||distance);
            yaw=Number(query.get("yaw")??yaw); pitch=Number(query.get("pitch")??pitch);
        }
    }
    reset();
    let depth, lastSize="", pending=false;
    function redraw() { if(!pending) { pending=true; requestAnimationFrame(frame); } }
    function frame() {
        pending=false;
        const w=Math.max(1,Math.round(canvas.clientWidth*devicePixelRatio)),h=Math.max(1,Math.round(canvas.clientHeight*devicePixelRatio));
        if(lastSize!==w+"x"+h) {
            lastSize=w+"x"+h;canvas.width=w;canvas.height=h;depth?.destroy();
            depth=device.createTexture({size:[w,h],format:"depth24plus",usage:GPUTextureUsage.RENDER_ATTACHMENT});
        }
        const i=Number(lod.value),level=mesh.levels[i], m=Number(mode.value);
        const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
        const forward=[-cp*cy,-sp,-cp*sy],right=[sy,0,-cy],up=[-cy*sp,cp,-sy*sp];
        const eye=target.map((x,j)=>x-distance*forward[j]);
        device.queue.writeBuffer(uniforms,0,new Float32Array([...eye,1,...forward,0,...right,0,...up,0,1.55*h/w,1.55,m,i]));
        const enc=device.createCommandEncoder();
        const pass=enc.beginRenderPass({colorAttachments:[{view:context.getCurrentTexture().createView(),
            clearValue:[0.24,0.31,0.37,1],loadOp:"clear",storeOp:"store"}],depthStencilAttachment:{
            view:depth.createView(),depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"discard"}});
        pass.setPipeline(pipeline);pass.setBindGroup(0,cameraGroup);pass.setVertexBuffer(0,vb);
        pass.setIndexBuffer(ib[i],level.indices.width===2?"uint16":"uint32");
        const ranges=m===1?level.meshlets:level.draws;
        let current;
        ranges.forEach((row,id)=>{
            if(!row.indexCount)return;
            if(current!==row.material){current=row.material;pass.setBindGroup(1,groups.get(current));}
            pass.drawIndexed(row.indexCount,1,row.firstIndex,0,id);
        });
        pass.end();device.queue.submit([enc.finish()]);
        const drawnTriangles=ranges.reduce((sum, draw)=>sum+draw.indexCount/3,0);
        document.querySelector("#stats").textContent=drawnTriangles.toLocaleString()+" triangles · "
            +(m===1?level.meshlets.length:0).toLocaleString()+" meshlets drawn · "+textureBytes.toLocaleString()+" texture bytes";
    }
    function controls(){
        mode.options[1].disabled=Number(lod.value)!==0;
        if(mode.options[1].disabled && mode.value==="1") mode.value="0";
        redraw();
    }
    lod.onchange=controls;mode.onchange=controls;
    document.querySelector("#reset").onclick=()=>{reset();redraw();};
    let drag;
    canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY];};
    canvas.onpointerup=canvas.onpointercancel=()=>{drag=null;};
    canvas.onpointermove=e=>{
        if(!drag)return;
        const dx=e.clientX-drag[0],dy=e.clientY-drag[1];drag=[e.clientX,e.clientY];
        if(e.shiftKey){target[0]-=Math.sin(yaw)*dx*distance/700;target[2]+=Math.cos(yaw)*dx*distance/700;target[1]+=dy*distance/700;}
        else {yaw-=dx*0.005;pitch=Math.max(-1.47,Math.min(1.47,pitch+dy*0.005));}
        redraw();
    };
    canvas.onwheel=e=>{e.preventDefault();distance=Math.min(6500,Math.max(8,distance*Math.exp(e.deltaY*0.001)));redraw();};
    new ResizeObserver(redraw).observe(canvas);
    controls();frame();await device.queue.onSubmittedWorkDone();
    const error=await device.popErrorScope();if(error)throw error;
    status.className="good";status.textContent="Self-check passed · "+mesh.levels.length+" LODs · "+textures.size+" textures";
}
start().catch(fail);
