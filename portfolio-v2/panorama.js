/* Original Blender equirectangular render, with perspective projection. */
(()=>{
'use strict';
const canvas=document.getElementById('panorama'),gpuCanvas=document.getElementById('scene'),viewport=document.getElementById('viewport');
let context,source,sw,sh,loading,active=false,yaw=0,pitch=-.045,pending=0,fast=false,buffer,zoom=1,focusFrame=0,gpu=null;
const TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),base=[0,1.93,-.85];
const vfov=()=>{const aspect=canvas.clientWidth/(canvas.clientHeight||1);return (aspect<.8?75*Math.PI/180:2*Math.atan(Math.tan(53.3*Math.PI/360)*Math.min(1,1.6/aspect)))/zoom;};
function initGPU(img){
 try{
  const gl=gpuCanvas.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:false});if(!gl)return null;
  const compile=(type,src)=>{const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh;};
  const vs=compile(gl.VERTEX_SHADER,'attribute vec2 xy; varying vec2 uv; void main(){uv=xy;gl_Position=vec4(xy,0.,1.);}');
  const fs=compile(gl.FRAGMENT_SHADER,`precision highp float; varying vec2 uv; uniform sampler2D pano; uniform float yaw,pitch,aspect,tanf; const float PI=3.14159265359;void main(){float yy=uv.y*tanf;float rx=uv.x*tanf*aspect;float cp=cos(pitch),sp=sin(pitch);float ry=cp*yy+sp,rz=cp-sp*yy;float lon=atan(rx,rz)+yaw;float lat=atan(ry,length(vec2(rx,rz)));gl_FragColor=texture2D(pano,vec2(fract(.5+lon/(2.*PI)),clamp(.5-lat/PI,0.,1.)));}`);
  const program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
  const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);const loc=gl.getAttribLocation(program,'xy');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
  const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
  if(gl.getError()!==gl.NO_ERROR)throw Error('Panorama texture unsupported');
  const uniforms=Object.fromEntries(['yaw','pitch','aspect','tanf'].map(n=>[n,gl.getUniformLocation(program,n)]));
  return {draw(){const w=gpuCanvas.clientWidth,h=gpuCanvas.clientHeight||1,dpr=Math.min(devicePixelRatio,2,3200/Math.max(w,h));const dw=Math.max(1,Math.round(w*dpr)),dh=Math.max(1,Math.round(h*dpr));if(gpuCanvas.width!==dw||gpuCanvas.height!==dh){gpuCanvas.width=dw;gpuCanvas.height=dh;}gl.viewport(0,0,dw,dh);gl.uniform1f(uniforms.yaw,yaw);gl.uniform1f(uniforms.pitch,pitch);gl.uniform1f(uniforms.aspect,w/h);gl.uniform1f(uniforms.tanf,Math.tan(vfov()/2));gl.drawArrays(gl.TRIANGLES,0,3);}};
 }catch(e){console.warn('Panorama GPU unavailable, using CPU projection.',e);return null;}
}
gpuCanvas.addEventListener('webglcontextlost',e=>{e.preventDefault();gpu=null;viewport.classList.remove('pano-gpu');schedule()});
function prepare(){
 if(source)return Promise.resolve();if(loading)return loading;
 loading=new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>{try{
  const scratch=document.createElement('canvas');sw=scratch.width=img.naturalWidth;sh=scratch.height=img.naturalHeight;
  const r=scratch.getContext('2d',{willReadFrequently:true});r.drawImage(img,0,0);source=new Uint32Array(r.getImageData(0,0,sw,sh).data.buffer);gpu=initGPU(img);URL.revokeObjectURL(img.src);context=canvas.getContext('2d',{alpha:false});resolve();
 }catch(e){reject(e)}};img.onerror=()=>reject(Error('Panoramic image unavailable'));
 window.labAssets().then(m=>Promise.all(m.panoramaParts.map(f=>fetch('./assets/showcase/'+f).then(r=>{if(!r.ok)throw Error('Panorama data unavailable');return r.arrayBuffer()})))).then(parts=>img.src=URL.createObjectURL(new Blob(parts,{type:'image/jpeg'}))).catch(reject);
 });loading=loading.catch(e=>{loading=null;source=null;throw e});return loading;
}
function draw(){
 pending=0;if(!active||!source||!context)return;
 if(gpu){gpu.draw();viewport.classList.add('pano-gpu');window.labUI?.updateHotspots();return;}
 const cw=canvas.clientWidth,ch=canvas.clientHeight||1,scale=Math.min(fast?1:Math.min(devicePixelRatio,1.8),(fast?900:2560)/Math.max(cw,ch)),w=Math.max(1,Math.round(cw*scale)),h=Math.max(1,Math.round(ch*scale));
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
function motion(y,p,z,duration=900){
 cancelAnimationFrame(focusFrame);const start=performance.now(),a=yaw,b=pitch,c=zoom,delta=((y-a+Math.PI*3)%TAU)-Math.PI;
 function step(now){const k=clamp((now-start)/duration,0,1),e=k*k*(3-2*k);yaw=a+delta*e;pitch=b+(p-b)*e;zoom=c+(z-c)*e;fast=k<1;schedule();if(k<1)focusFrame=requestAnimationFrame(step);}
 focusFrame=requestAnimationFrame(step);
}
window.labPanorama={prepare,async activate(){await prepare();active=true;yaw=0;pitch=0;zoom=1;fast=false;viewport.classList.add('pano-ready');draw();},deactivate(){active=false;cancelAnimationFrame(focusFrame);viewport.classList.remove('pano-ready','pano-gpu');},get active(){return active},get view(){return {yaw,pitch,zoom,accelerated:!!gpu}},project,
 look(dx,dy){if(!active)return;cancelAnimationFrame(focusFrame);fast=true;yaw=(yaw-dx*.004)%TAU;pitch=clamp(pitch+dy*.004,-1.23,1.23);schedule();},finish(){if(!active)return;fast=false;schedule();},focus(s){const dx=s.p[0]-base[0],dy=s.p[1]-base[1],f=base[2]-s.p[2];motion(Math.atan2(dx,f),Math.atan2(dy,Math.hypot(dx,f)),s.zoom||1.1,s.duration??900);},unfocus(){motion(yaw,pitch,1);},orient(y,p,z=1,duration=900){motion(y,p,z,duration);},settle(){fast=false;schedule();}
};
window.addEventListener('resize',schedule);
})();
