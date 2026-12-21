// Self-hosted Three.js r170 (MIT). Load the compressed ES module from this site;
// no third-party CDN or network dependency at runtime.
const base=new URL('./vendor/',import.meta.url);
const read=async name=>{const r=await fetch(new URL(name,base));if(!r.ok)throw Error('Renderer dependency unavailable: '+name);return r;};
const moduleURL=code=>URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
const mf=await (await read('core-manifest.json')).json();
const payload=await Promise.all(mf.parts.map(async n=>(await read(n)).arrayBuffer()));
const code=await new Response(new Blob(payload).stream().pipeThrough(new DecompressionStream('gzip'))).text();
const coreURL=moduleURL(code);
export const THREE=await import(coreURL);
const addon=async (name,replace={})=>{let source=await (await read(name)).text();source=source.replaceAll("from 'three'","from '"+coreURL+"'");for(const [a,b] of Object.entries(replace))source=source.replaceAll(a,b);return moduleURL(source);};
const utilityURL=await addon('BufferGeometryUtils.js');
const loaderURL=await addon('GLTFLoader.js',{"../utils/BufferGeometryUtils.js":utilityURL});
const roomURL=await addon('RoomEnvironment.js');
export const {GLTFLoader}=await import(loaderURL);
export const {RoomEnvironment}=await import(roomURL);
