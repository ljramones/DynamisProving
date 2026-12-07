// Capture an existing localhost viewer tab in Chrome via its loopback DevTools endpoint.
import {mkdir,writeFile} from "node:fs/promises";
const [endpoint,viewer,dest]=process.argv.slice(2);
const pages=await(await fetch(endpoint+"/json/list")).json();
const page=pages.find(p=>p.type==="page" && p.url.startsWith(viewer));
if(!page) throw Error("Open the local viewer in the Chrome instance first");
const socket = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve,reject)=>{socket.onopen=resolve;socket.onerror=reject;});
let id=0;const pending=new Map();
socket.onmessage=e=>{const m=JSON.parse(e.data);if(!m.id)return;const q=pending.get(m.id);
    if(!q)return;pending.delete(m.id);if(m.error)q.reject(Error(m.error.message));else q.resolve(m.result);};
function call(method,params={}){return new Promise((resolve,reject)=>{const n=++id;pending.set(n,{resolve,reject});
    socket.send(JSON.stringify({id:n,method,params}));});}
async function evaluate(expression){const r=await call("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});
    if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description??"Page script failed");return r.result.value;}
await call("Emulation.setDeviceMetricsOverride",{width:1440,height:900,deviceScaleFactor:1,mobile:false});
await mkdir(dest,{recursive:true});
const views=[
    ["lod-0","lod=0"],["lod-1","lod=1"],["lod-2","lod=2"],["meshlets","lod=0&mode=1"],["lod-colour","lod=2&mode=2"],
    ["foliage-near","lod=0&target=118,158,194&distance=113&yaw=-2.62&pitch=0.025"],
    ["foliage-far","lod=0&target=118,158,194&distance=405&yaw=-2.62&pitch=0.025"]
];
for(const [label,query] of views){
    await call("Page.navigate",{url:viewer+"?"+query});
    let status;
    for(let i=0;i<120;i++){
        await new Promise(r=>setTimeout(r,250));
        status=await evaluate("document.querySelector('#status')?.textContent");
        if(status?.includes("failed"))throw Error(status);
        if(status?.includes("passed"))break;
    }
    if(!status?.includes("passed"))throw Error("Viewer check timed out: "+status);
    await evaluate("new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))");
    const result=await call("Page.captureScreenshot",{format:"png",fromSurface:true});
    await writeFile(dest+"/"+label+".png",Buffer.from(result.data,"base64"));
    console.log(label,status,await evaluate("document.querySelector('#stats').textContent"));
}
const hardware=await evaluate("(async()=>{const a=await navigator.gpu.requestAdapter({powerPreference:'high-performance'});return {vendor:a.info.vendor,architecture:a.info.architecture,description:a.info.description,bc7:a.features.has('texture-compression-bc'),userAgent:navigator.userAgent};})()");
console.log(JSON.stringify(hardware));socket.close();
