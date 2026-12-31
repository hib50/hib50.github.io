/* One downward gesture, one section. Horizontal motion and upward scrolling
   never navigate the tour. Keyboard navigation remains deliberate. */
(function(root){
'use strict';
function normalizedDelta(v,mode=0,height=800){return (Number(v)||0)*(mode===1?16:mode===2?height:1);}
function readPanel(panel,delta){
 if(!panel||!delta)return delta;
 const top=Number(panel.scrollTop)||0,max=Math.max(0,panel.scrollHeight-panel.clientHeight);
 if(max<=2)return delta;
 const dest=Math.min(max,Math.max(0,top+delta));
 panel.scrollTop=dest;
 // Never jump away on the same gesture that reveals the last line of text.
 return Math.abs(dest-top)>0.5?0:delta;
}
function createTourInput(advance,{now=()=>performance.now(),schedule=(fn,ms)=>setTimeout(fn,ms),cancel=id=>clearTimeout(id),cooldown=480,gap=175,threshold=12}={}){
 let lastAdvance=-Infinity,lastInput=-Infinity,total=0,latched=false,timer=null;
 function reset(clearCooldown=false){if(timer!==null)cancel(timer);timer=null;total=0;latched=false;lastInput=-Infinity;if(clearCooldown)lastAdvance=-Infinity;}
 function block(){if(timer!==null)cancel(timer);timer=null;total=0;latched=true;lastInput=now();}
 function act(dir){const ok=advance(dir)!==false;if(ok)lastAdvance=now();return ok;}
 function wheel(delta){
  if(!Number.isFinite(delta)||!delta)return false;
  const t=now();
  if(t-lastInput>gap){latched=false;total=0;}
  lastInput=t;
  if(delta<0){if(timer!==null){cancel(timer);timer=null;}latched=true;total=0;return false;}
  if(latched)return false;
  total+=delta;if(total<threshold)return false;
  latched=true;total=0;
  const delay=Math.max(0,cooldown-(t-lastAdvance));
  if(delay){timer=schedule(()=>{timer=null;act(1);},delay);return false;}
  return act(1);
 }
 function step(dir){reset();block();return act(Math.sign(dir));}
 return {wheel,step,reset,block};
}
root.TourInput={normalizedDelta,readPanel,createTourInput};
if(typeof module!=='undefined'&&module.exports)module.exports=root.TourInput;
})(typeof window!=='undefined'?window:globalThis);
