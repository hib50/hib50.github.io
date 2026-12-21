/* CPU-rendered perspective view of an original Blender equirectangular panorama.
   Keeps 360-degree exploration available on browsers without WebGL. */
(() => {
  'use strict';
  const canvas = document.getElementById('panorama');
  const viewport = document.getElementById('viewport');
  let context, source, sw, sh, loading, active=false, yaw=0, pitch=-.045, pending=0, fast=false, buffer;
  const TAU=Math.PI*2, clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function prepare(){
    if(source)return Promise.resolve();
    if(loading)return loading;
    loading=new Promise((resolve,reject)=>{
      const img=new Image();
      img.onload=()=>{
        try{
          const scratch=document.createElement('canvas');sw=scratch.width=img.naturalWidth;sh=scratch.height=img.naturalHeight;
          const reader=scratch.getContext('2d',{willReadFrequently:true});reader.drawImage(img,0,0);
          source=new Uint32Array(reader.getImageData(0,0,sw,sh).data.buffer);URL.revokeObjectURL(img.src);
          context=canvas.getContext('2d',{alpha:false});resolve();
        }catch(e){reject(e);}
      };
      img.onerror=()=>reject(new Error('Panoramic image unavailable.'));
      Promise.all([0,1,2].map(i=>fetch('./assets/night/pano-0'+i+'.bin').then(r=>{if(!r.ok)throw new Error('Panorama data unavailable');return r.arrayBuffer();})))
        .then(parts=>{img.src=URL.createObjectURL(new Blob(parts,{type:'image/jpeg'}));}).catch(reject);
    });
    return loading;
  }
  function draw(){
    pending=0;if(!active||!source||!context)return;
    const cw=canvas.clientWidth,ch=canvas.clientHeight||1;
    const scale=Math.min(1,(fast?570:960)/Math.max(cw,ch));
    const w=Math.max(1,Math.round(cw*scale)),h=Math.max(1,Math.round(ch*scale));
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;buffer=null;}
    if(!buffer)buffer=context.createImageData(w,h);
    const pixels=new Uint32Array(buffer.data.buffer);
    let i=0;
    const tan=Math.tan((cw/ch<.8?76:58)*Math.PI/360);
    const xScale=tan*w/h,cp=Math.cos(pitch),sp=Math.sin(pitch);
    for(let y=0;y<h;y++){
      const yy=(1-2*(y+.5)/h)*tan, ry=cp*yy+sp,rz=cp-sp*yy;
      for(let x=0;x<w;x++){
        const rx=(2*(x+.5)/w-1)*xScale;
        const longitude=Math.atan2(rx,rz)+yaw,latitude=Math.atan2(ry,Math.hypot(rx,rz));
        const u=((Math.floor((.5+longitude/TAU)*sw)%sw)+sw)%sw;
        const v=clamp(Math.floor((.5-latitude/Math.PI)*sh),0,sh-1);
        pixels[i++]=source[v*sw+u];
      }
    }
    context.putImageData(buffer,0,0);
  }
  function schedule(){if(!pending)pending=requestAnimationFrame(draw);}
  window.labPanorama={
    async activate(){await prepare();active=true;yaw=0;pitch=-.045;fast=false;viewport.classList.add('pano-ready');draw();},
    deactivate(){active=false;viewport.classList.remove('pano-ready');},
    get active(){return active;},
    look(dx,dy){if(!active)return;fast=true;yaw=(yaw-dx*.004)%TAU;pitch=clamp(pitch+dy*.004,-1.23,1.23);schedule();},
    finish(){if(!active)return;fast=false;schedule();},
    reset(){yaw=0;pitch=-.045;fast=false;schedule();}
  };
  window.addEventListener('resize',schedule);
})();
