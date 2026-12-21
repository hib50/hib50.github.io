/* Original Blender equirectangular render, with perspective projection. */
(()=>{
'use strict';
const canvas=document.getElementById('panorama'),viewport=document.getElementById('viewport');
let context,source,sw,sh,loading,active=false,yaw=0,pitch=-.045,pending=0,fast=false,buffer,zoom=1,focusFrame=0;
const TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),base=[0,1.92,-1.2];
const vfov=()=>((canvas.clientWidth/canvas.clientHeight<.8?76:62)*Math.PI/180)/zoom;
function prepare(){
 if(source)return Promise.resolve();if(loading)return loading;
 loading=new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>{try{
  const scratch=document.createElement('canvas');sw=scratch.width=img.naturalWidth;sh=scratch.height=img.naturalHeight;
  const r=scratch.getContext('2d',{willReadFrequently:true});r.drawImage(img,0,0);source=new Uint32Array(r.getImageData(0,0,sw,sh).data.buffer);URL.revokeObjectURL(img.src);context=canvas.getContext('2d',{alpha:false});resolve();
 }catch(e){reject(e)}};img.onerror=()=>reject(Error('Panoramic image unavailable'));
 window.labAssets().then(m=>Promise.all(m.panoramaParts.map(f=>fetch('./assets/portal/'+f).then(r=>{if(!r.ok)throw Error('Panorama data unavailable');return r.arrayBuffer()})))).then(parts=>img.src=URL.createObjectURL(new Blob(parts,{type:'image/jpeg'}))).catch(reject);
 });return loading;
}
function draw(){
 pending=0;if(!active||!source||!context)return;
 const cw=canvas.clientWidth,ch=canvas.clientHeight||1,scale=Math.min(fast?1:Math.min(devicePixelRatio,1.45),(fast?760:1920)/Math.max(cw,ch)),w=Math.max(1,Math.round(cw*scale)),h=Math.max(1,Math.round(ch*scale));
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;buffer=null;}if(!buffer)buffer=context.createImageData(w,h);
 const pixels=new Uint32Array(buffer.data.buffer),tan=Math.tan(vfov()/2),xScale=tan*w/h,cp=Math.cos(pitch),sp=Math.sin(pitch);let i=0;
 for(let y=0;y<h;y++){const yy=(1-2*(y+.5)/h)*tan,ry=cp*yy+sp,rz=cp-sp*yy;
 for(let x=0;x<w;x++){const rx=(2*(x+.5)/w-1)*xScale,lon=Math.atan2(rx,rz)+yaw,lat=Math.atan2(ry,Math.hypot(rx,rz)),u=(.5+lon/TAU)*sw,vy=clamp((.5-lat/Math.PI)*sh,0,sh-1.001);
  const u0=((Math.floor(u)%sw)+sw)%sw,v0=Math.floor(vy);
  if(fast){pixels[i++]=source[v0*sw+u0];continue;}
  const a=source[v0*sw+u0],b=source[v0*sw+(u0+1)%sw],c=source[(v0+1)*sw+u0],d=source[(v0+1)*sw+(u0+1)%sw],fx=u-Math.floor(u),fy=vy-v0;
  const wa=(1-fx)*(1-fy),wb=fx*(1-fy),wc=(1-fx)*fy,wd=fx*fy;
  const red=((a&255)*wa+(b&255)*wb+(c&255)*wc+(d&255)*wd+.5)|0,green=(((a>>>8)&255)*wa+((b>>>8)&255)*wb+((c>>>8)&255)*wc+((d>>>8)&255)*wd+.5)|0,blue=(((a>>>16)&255)*wa+((b>>>16)&255)*wb+((c>>>16)&255)*wc+((d>>>16)&255)*wd+.5)|0;
  pixels[i++]=(255<<24)|(blue<<16)|(green<<8)|red;
 }}
 context.putImageData(buffer,0,0);window.labUI?.updateHotspots();
}
function schedule(){if(!pending)pending=requestAnimationFrame(draw);}
function project(p){
 const dx=p[0]-base[0],dy=p[1]-base[1],f=base[2]-p[2],cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
 const x=cy*dx-sy*f,z=sy*dx+cy*f,y=cp*dy-sp*z,viewZ=sp*dy+cp*z;if(viewZ<.08)return null;
 const w=canvas.clientWidth,h=canvas.clientHeight,tan=Math.tan(vfov()/2);return{x:w/2+x/viewZ/tan*h/2,y:h/2-y/viewZ/tan*h/2,depth:viewZ};
}
function motion(y,p,z){
 cancelAnimationFrame(focusFrame);const start=performance.now(),a=yaw,b=pitch,c=zoom,delta=((y-a+Math.PI*3)%TAU)-Math.PI;
 function step(now){const k=clamp((now-start)/700,0,1),e=k*k*(3-2*k);yaw=a+delta*e;pitch=b+(p-b)*e;zoom=c+(z-c)*e;fast=k<1;schedule();if(k<1)focusFrame=requestAnimationFrame(step);}
 focusFrame=requestAnimationFrame(step);
}
window.labPanorama={prepare,async activate(){await prepare();active=true;yaw=0;pitch=-.045;zoom=1;fast=false;viewport.classList.add('pano-ready');draw();},deactivate(){active=false;cancelAnimationFrame(focusFrame);viewport.classList.remove('pano-ready');},get active(){return active},project,
 look(dx,dy){if(!active)return;cancelAnimationFrame(focusFrame);fast=true;yaw=(yaw-dx*.004)%TAU;pitch=clamp(pitch+dy*.004,-1.23,1.23);schedule();},finish(){if(!active)return;fast=false;schedule();},focus(s){const dx=s.p[0]-base[0],dy=s.p[1]-base[1],f=base[2]-s.p[2];motion(Math.atan2(dx,f),Math.atan2(dy,Math.hypot(dx,f)),1.1);},unfocus(){motion(yaw,pitch,1);}
};
window.addEventListener('resize',schedule);
})();
