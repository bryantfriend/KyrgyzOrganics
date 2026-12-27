import * as T from './three.module.min.js';
import {safeImageUrl} from './content.js';
import {visitors} from './museum-visitors.js?v=chat1';

function hall(scene, works, invalidate) {
 const depth=Math.max(4,Math.ceil((works.length-2)/2))*8;
 const cube=new T.BoxGeometry();
 const stone=new T.MeshStandardMaterial({color:0x153442});
 const brass=new T.MeshStandardMaterial({color:0xe5ac58,metalness:.32,roughness:.35});
 const glow=new T.MeshBasicMaterial({color:0xffe7ab});
 const dark=new T.MeshStandardMaterial({color:0x081925});
 const ivory=new T.MeshStandardMaterial({color:0xe7d7b5});
 const mesh=(parent,geometry,material,x,y,z)=>{
   const obj=new T.Mesh(geometry,material);
   obj.position.set(x,y,z);parent.add(obj);return obj;
 };
 function box(parent,mat,x,y,z,w,h,d){
   const m=mesh(parent,cube,mat,x,y,z);m.scale.set(w,h,d);return m;
 }
 scene.add(new T.HemisphereLight(0xfff3dc,0xd7eaff,2));
 const sun=new T.DirectionalLight(0xffefcf,2);
 sun.position.set(4,8,3);scene.add(sun);
 scene.fog=new T.FogExp2(0x345465,.016);
 // Painted stone tiles and inlaid brass borders
 const tile=document.createElement('canvas');tile.width=tile.height=512;
 const ctx=tile.getContext('2d');
 for(let i=0;i<4;i++){
   const x=i%2*256,y=Math.floor(i/2)*256;
   ctx.fillStyle=i===1||i===2?'#42606a':'#38515c';ctx.fillRect(x,y,256,256);
   ctx.strokeStyle='#83918c';ctx.strokeRect(x,y,256,256);
   ctx.fillStyle='#dbb171';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+16,y);ctx.lineTo(x,y+16);ctx.fill();
 }
 const map=new T.CanvasTexture(tile);map.colorSpace=T.SRGBColorSpace;
 map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(4,depth/4);map.anisotropy=4;
 box(scene,new T.MeshStandardMaterial({map}),0,-.1,depth/2,16,.2,depth);
 box(scene,dark,0,11,depth/2,16,.2,depth);
 box(scene,new T.MeshBasicMaterial({color:0xdaf6ff}),0,10.85,depth/2,6,.1,depth);
 for(const sign of [-1,1]){
   for(const x of [3,3.15,6.8]) box(scene,brass,x*sign,.005,depth/2,.04,.01,depth);
   box(scene,brass,3*sign,10.72,depth/2,.18,.3,depth);
 }
 const arch=new T.TorusGeometry(7.6,.16,8,64,Math.PI);
 const pillar=new T.CylinderGeometry(.31,.42,6,24);
 for(let z=0;z<=depth;z+=8){
   const rib=mesh(scene,arch,brass,0,5.8,z);rib.scale.y=.65;
   for(const s of [-1,1]){
     mesh(scene,pillar,ivory,s*7.58,3,z);
     for(const y of [.32,5.8])box(scene,brass,s*7.58,y,z,1,.5,1);
   }
 }
 for(let z=0;z<depth;z+=2)box(scene,brass,0,10.65,z,6,.12,.08);
 // Suspended armillary sculptures
 for(let z=8;z<depth;z+=16){
   mesh(scene,new T.SphereGeometry(.55,32,20),glow,0,6.5,z);
   box(scene,brass,0,8.7,z,.04,4.4,.04);
   for(let i=0;i<4;i++){
     const ring=mesh(scene,new T.TorusGeometry(1+i*.36,.036,8,80),i===2?glow:brass,0,6.5,z);
     ring.rotation.set(1.15,i*.42,i*.7);
     mesh(scene,new T.SphereGeometry(.13,16,12),glow,Math.cos(i*2)*2,6+i*.32,z+Math.sin(i*2));
   }
 }
 const pictures=[],loader=new T.TextureLoader();
 const wash=document.createElement('canvas');wash.width=wash.height=256;
 const c=wash.getContext('2d'),gradient=c.createRadialGradient(128,115,0,128,115,145);
 gradient.addColorStop(0,'#ac8861');gradient.addColorStop(1,'#153442');
 c.fillStyle=gradient;c.fillRect(0,0,256,256);
 const lightMap=new T.CanvasTexture(wash);lightMap.colorSpace=T.SRGBColorSpace;
 const lit=new T.MeshBasicMaterial({map:lightMap});
 function bay(x,z,angle,width,index){
   const wall=new T.Group();scene.add(wall);wall.position.set(x,0,z);wall.rotation.y=angle;
   box(wall,stone,0,5.5,-.16,width,11,.32);
   for(const y of [.18,5.85,6.1,9.6])box(wall,brass,0,y,.06,width,.09,.14);
   for(let j=1;j<width;j++){
     box(wall,dark,j-width/2,7.9,.04,.75,2.8,.1);
     box(wall,glow,j-width/2,7.9,.1,.12,2.35,.04);
   }
   if(!works[index])return;
   mesh(wall,new T.PlaneGeometry(7.2,5.6),lit,0,2.95,.015);
   const frame=new T.Group();wall.add(frame);frame.position.set(0,2.75,.12);
   const mount=box(frame,dark,0,0,0,1,1,.14);
   const edge=box(frame,brass,0,0,.08,1,1,.08);
   const mat=box(frame,ivory,0,0,.13,1,1,.04);
   const picture=mesh(frame,new T.PlaneGeometry(),new T.MeshBasicMaterial({color:0x142d38}),0,0,.16);
   function size(aspect){
     const w=Math.min(5,3.55*aspect),h=w/aspect;
     [mount,edge,mat,picture].forEach((m,i)=>{m.scale.x=w+[.52,.43,.27,0][i];m.scale.y=h+[.52,.43,.27,0][i];});
   }
   size(1);
   picture.userData.index=index;pictures.push(picture);
   const url=safeImageUrl(works[index].imageUrl);
   if(url)loader.load(url,texture=>{
     if(!wall.parent){texture.dispose();return;}
     texture.colorSpace=T.SRGBColorSpace;
     size(texture.image.width/texture.image.height);
     picture.material.map=texture;picture.material.color.set(0xffffff);
     picture.material.needsUpdate=true;invalidate();
   },undefined,()=>{picture.userData.failed=true;invalidate();});
   const label=document.createElement('canvas');label.width=640;label.height=96;
   const pen=label.getContext('2d');pen.fillStyle='#10202c';pen.fillRect(0,0,640,96);
   pen.fillStyle='#f9dca1';pen.textAlign='center';pen.font='36px Georgia';
   pen.fillText(String(index+1).padStart(2,'0')+'   /   '+works[index].title,320,60,600);
   const plaque=new T.CanvasTexture(label);plaque.colorSpace=T.SRGBColorSpace;
   mesh(wall,new T.PlaneGeometry(2.6,.39),new T.MeshBasicMaterial({map:plaque}),0,.42,.1);
 }
 bay(0,0,0,16,0);
 bay(0,depth,Math.PI,16,works.length-1 || -1);
 for(let z=4,i=1;z<depth;z+=8)for(const sign of [-1,1]){
   bay(sign*8,z,-sign*Math.PI/2,8,i<works.length-1?i++:-1);
 }
 return {depth,pictures};
}
export function visit(panel,works){
 const renderer=new T.WebGLRenderer({antialias:false});
 const host=document.createElement('div');
 panel.append(host);
 const shadow=host.attachShadow({mode:'open'});
 shadow.innerHTML=`<style>
 dialog{width:100vw;height:100dvh;max-width:none;max-height:none;border:none;padding:0;margin:0;background:#102533;color:#fff;font:15px Arial;overflow:hidden;user-select:none}
 canvas,.pad{touch-action:none}
 header,footer,nav{position:absolute;display:flex;align-items:center;gap:8px}
 header{inset:0 0 auto;padding:18px;background:linear-gradient(#071522dd,transparent)}
 strong{font:22px Georgia;margin-right:auto;color:#ffe4ad}
 button,.pad,output{background:#081e2cd9;color:white;border:1px solid #e4c68b99;border-radius:32px;padding:12px 16px;font:inherit;cursor:pointer}
 button:hover,button[aria-pressed=true]{background:#ffdf9c;color:#102533}
 footer{bottom:max(22px,env(safe-area-inset-bottom));left:5%;right:5%;justify-content:space-between;pointer-events:none}
 footer>*{pointer-events:auto}
 .pad{width:108px;height:108px;padding:0;display:grid;place-items:center;background:radial-gradient(#fff3,#071825ba);box-shadow:inset 0 0 0 8px #ffffff16}
 .pad i{border-radius:50%;background:#ffdf9c;width:44px;height:44px;box-shadow:0 4px 12px #0006}
 output{position:absolute;bottom:150px;left:50%;transform:translateX(-50%);text-align:center;width:max-content;max-width:80%;pointer-events:none}
 section{position:absolute;inset:0;background:#071722f7;text-align:center;overflow:auto;padding:20px}
 img{display:block;margin:18px auto;max-width:100%;max-height:62dvh}
 h2{font:28px Georgia;color:#ffdf9c}
 #visitors,.person{display:flex;align-items:center;gap:10px}
 #visitors{padding:6px 15px 6px 8px;white-space:nowrap}
 .portrait{display:grid;place-items:center;width:30px;height:30px;background:var(--cloak,#e4c68b);border-radius:50%;box-shadow:inset 0 -3px #0002;flex:none}
 .portrait::before{content:"";width:22px;height:18px;border-radius:50%;margin-top:4px;background:radial-gradient(ellipse 1.5px 3px at 33% 50%,#ffdc8d 90%,transparent),radial-gradient(ellipse 1.5px 3px at 67% 50%,#ffdc8d 90%,transparent),#0b2230}
 aside{position:absolute;right:18px;top:74px;width:min(306px,calc(100% - 24px));box-sizing:border-box;max-height:calc(100% - 100px);overflow:auto;background:#081e2cf7;border:1px solid #d3ad65aa;border-radius:20px;padding:16px;box-shadow:0 12px 32px #0004}
 aside h3{font:22px Georgia;color:#ffe4ad;margin:6px 0 10px}
 #dismiss{float:right;padding:4px;width:34px;height:34px;font:20px Arial}
 #hint{clear:both;color:#d2dfdf;margin:10px 0 0;font-size:13px}
 .person{border:none;border-top:1px solid #ffffff26;border-radius:0;box-sizing:border-box;width:100%;padding:10px 2px;text-align:left;background:none}
 .person span:last-child{margin-left:auto;color:#ffdf9c;white-space:nowrap;font-size:13px}
 .person:hover span:last-child{color:inherit}
 .person bdi{overflow-wrap:anywhere}
 .portrait{position:relative}
 .portrait::after{position:absolute;top:-7px;color:#ffe09c;text-shadow:0 1px 3px #081e2c;font:15px/1 Arial}
 .portrait[data-hat=Halo]::after{content:"";top:-3px;border:1.5px solid #ffe09c;width:15px;height:4px;border-radius:50%}
 .portrait[data-hat=Cat]::after{content:"";top:-4px;background:var(--cloak);width:28px;height:12px;clip-path:polygon(0 0,40% 65%,60% 65%,100% 0,92% 100%,8% 100%)}
 .portrait[data-hat=Bloom]::after{content:"✿";left:-2px;color:#ffdedb;top:-3px}
 .portrait[data-hat=Crown]::after{content:"♛"}
 @media(max-width:600px),(max-height:500px){dialog{font-size:13px}header{padding:12px}strong{font-size:18px}button{padding:12px}.pad{height:92px;width:92px}footer{left:4%;right:4%}output{bottom:132px}aside{top:62px;right:12px;max-height:calc(100% - 74px)}}
 @media(max-width:540px){#visitors{position:absolute;left:12px;top:62px}aside{top:114px;left:12px;max-height:calc(100% - 126px)}}
 </style><dialog aria-label="SaaEl art museum">
 <header><strong>SaaEl · Museum</strong>
 <button id="visitors" aria-expanded="false" aria-controls="people" aria-label="Museum visitors"><span class="portrait"></span><span id="count" aria-live="polite">Joining…</span></button>
 <button id="motion" aria-pressed="false">Gyroscope</button><button id="exit">Exit ×</button></header>
 <output>Preparing the exhibition…</output>
 <footer><div class="pad" aria-label="Walk"><i></i></div><div>
 <button id="prev" aria-label="Previous painting">←</button>
 <button id="inspect">View 1</button>
 <button id="next" aria-label="Next painting">→</button></div></footer>
 <aside id="people" hidden><button id="dismiss" aria-label="Close visitor list">×</button>
 <h3>In the museum</h3><div id="roster"></div><p id="hint">Connecting to the hall…</p></aside>
 <section hidden><button id="back">Return to hall</button><img><h2></h2><p></p></section>
 </dialog>`;
 const $=s=>shadow.querySelector(s),dialog=$('dialog'),canvas=renderer.domElement;
 dialog.prepend(canvas);dialog.showModal();
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(66,1,.05,500);
 let dirty=true,stopped=false;
 const {depth,pictures}=hall(scene,works,()=>dirty=true);
 const events=new AbortController(),on=(el,type,fn)=>el.addEventListener(type,fn,{signal:events.signal});
 const keys=new Set(),stick=new T.Vector2(),ray=new T.Raycaster();
 let yaw=0,pitch=.1,index=0,drag,walking,last=0,raf,timer,sensorTimer,gyro=false,base;
 const clamp=T.MathUtils.clamp;
 function notice(msg){
   clearTimeout(timer);$('output').hidden=false;$('output').textContent=msg;
   timer=setTimeout(()=>$('output').hidden=true,4200);
 }
 function select(i){
   index=i;$('#inspect').textContent='View '+(i+1)+' / '+works.length;
 }
 function jump(i){
   select((i+works.length)%works.length);
   const art=pictures.find(p=>p.userData.index===index);
   const normal=art.getWorldDirection(new T.Vector3());
   art.getWorldPosition(camera.position).addScaledVector(normal,camera.aspect<.8?7:5.6);
   camera.position.y=1.8;
   yaw=Math.atan2(normal.x,normal.z);pitch=.15;base=null;dirty=true;
 }
 function resize(){
   const w=dialog.clientWidth,h=dialog.clientHeight;
   renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.setSize(w,h);
   camera.aspect=w/h;camera.fov=camera.aspect<.8?83:66;camera.updateProjectionMatrix();dirty=true;
 }
 resize();on(window,'resize',resize);jump(0);
 on(canvas,'webglcontextrestored',()=>dirty=true);
 camera.position.z=21;
 pitch=.19;
 const crowd=visitors({
   scene,camera,$,signal:events.signal,invalidate:()=>dirty=true,reset,
   position:()=>({
     x:+camera.position.x.toFixed(2),z:+camera.position.z.toFixed(2),
     yaw:+Math.atan2(Math.sin(yaw),Math.cos(yaw)).toFixed(2)
   }),
   arrive(others){
     const p=camera.position;
     if(!others.some(o=>Math.hypot(o.x-p.x,o.z-p.z)<1.3))return;
     const spots=[[0,21],[-1.6,16],[1.6,16],[-3,12],[3,12],[0,13],[-2,20],[2,20]];
     for(let z=22;z>=4;z-=2)for(let x=-6;x<=6;x+=2)spots.push([x,z]);
     const spot=spots.find(([x,z])=>others.every(o=>Math.hypot(o.x-x,o.z-z)>1.3));
     if(spot){p.x=spot[0];p.z=spot[1];dirty=true;}
   },
   find(target,heading){
     reset();
     const p=camera.position;
     // Face the visitor, choosing a side view if there's a wall in front.
     for(const offset of [0,Math.PI/4,-Math.PI/4,Math.PI/2,-Math.PI/2,Math.PI]){
       const x=target.x-4.5*Math.sin(heading+offset);
       const z=target.z-4.5*Math.cos(heading+offset);
       if(Math.abs(x)<=7&&z>=1&&z<=depth-1){p.x=x;p.z=z;break;}
     }
     yaw=Math.atan2(p.x-target.x,p.z-target.z);pitch=-.12;base=null;dirty=true;
   }
 });
 let firstFrame=true;
 function reset(){keys.clear();walking=drag=null;stick.set(0,0);$('i').style.transform='';}
 function inspect(i){
   reset();crowd.close();select(i);$('section').hidden=false;
   $('img').alt=works[i].title;$('img').src=safeImageUrl(works[i].imageUrl);
   $('section h2').textContent=works[i].title;$('section p').textContent=works[i].caption;
   $('#back').focus();
 }
 function back(){$('section').hidden=true;$('#inspect').focus();base=null;}
 $('#back').onclick=back;$('#inspect').onclick=()=>inspect(index);
 $('#next').onclick=()=>jump(index+1);$('#prev').onclick=()=>jump(index-1);
 $('#exit').onclick=()=>dialog.close();
 dialog.oncancel=e=>{
   if(!$('section').hidden){e.preventDefault();back();}
   else if(crowd.chat.active){e.preventDefault();crowd.chat.open(false);}
   else if(!$('#people').hidden){e.preventDefault();crowd.close();$('#visitors').focus();}
 };
 on(window,'blur',reset);
 on(window,'keydown',e=>{
   if(crowd.editing||!$('section').hidden)return;
   if(crowd.chat.active)return;
   if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
     e.preventDefault();crowd.chat.open(true);return;
   }
   if(/^(Key[WASD]|Arrow(Up|Down|Left|Right))$/.test(e.code)){keys.add(e.code);e.preventDefault();}
 });
 on(window,'keyup',e=>keys.delete(e.code));
 const pad=$('.pad');
 function move(e){
   if(e.pointerId!==walking)return;
   const r=pad.getBoundingClientRect();
   stick.set(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2).divideScalar(32).clampLength(0,1);
   $('i').style.transform='translate('+stick.x*30+'px,'+stick.y*30+'px)';
 }
 pad.onpointerdown=e=>{walking=e.pointerId;pad.setPointerCapture(walking);move(e);};
 pad.onpointermove=move;
 pad.onlostpointercapture=()=>{walking=null;stick.set(0,0);$('i').style.transform='';};
 canvas.onpointerdown=e=>{
   crowd.close();
   canvas.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch};
 };
 canvas.onpointermove=e=>{
   if(drag?.id!==e.pointerId)return;
   yaw=drag.yaw+(drag.x-e.clientX)*.005;
   pitch=clamp(drag.pitch+(drag.y-e.clientY)*.005,-1.4,1.4);base=null;dirty=true;
 };
 canvas.onpointerup=e=>{
   if(drag?.id!==e.pointerId||Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>6)return;
   ray.setFromCamera({x:e.clientX/dialog.clientWidth*2-1,y:1-e.clientY/dialog.clientHeight*2},camera);
   const hit=ray.intersectObjects(pictures)[0];if(hit)inspect(hit.object.userData.index);
 };
 canvas.onlostpointercapture=()=>drag=null;
 const motion=$('#motion');
 function toggle(value){
   gyro=value;base=null;clearTimeout(sensorTimer);motion.setAttribute('aria-pressed',String(value));
   motion.textContent=value?'Motion on':'Gyroscope';
 }
 motion.onclick=async()=>{
   if(gyro)return toggle(false);
   try{
     const sensor=window.DeviceOrientationEvent;
     if(!window.isSecureContext||!sensor||sensor.requestPermission && await sensor.requestPermission()!=='granted')throw Error();
     if(stopped)return;
     toggle(true);notice('Move your phone to look around');
     sensorTimer=setTimeout(()=>{toggle(false);notice('No motion detected. Drag to look around.');},3500);
   }catch{notice('Motion unavailable. Drag to look around.');}
 };
 on(window,'deviceorientation',e=>{
   if(!gyro||drag||crowd.editing||!$('section').hidden||[e.alpha,e.beta,e.gamma].some(v=>!Number.isFinite(v)))return;
   clearTimeout(sensorTimer);
   const rad=Math.PI/180;
   const q=new T.Quaternion().setFromEuler(new T.Euler(e.beta*rad,e.alpha*rad,-e.gamma*rad,'YXZ'));
   q.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-Math.PI/2));
   q.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),-(screen.orientation?.angle??window.orientation??0)*rad));
   const angles=new T.Euler().setFromQuaternion(q,'YXZ');
   base??={y:yaw-angles.y,x:pitch-angles.x};
   yaw=base.y+angles.y;pitch=clamp(base.x+angles.x,-1.4,1.4);dirty=true;
 });
 function frame(now){
   if(!host.isConnected||!dialog.open||!panel.closest('dialog').open)return dispose();
   raf=requestAnimationFrame(frame);
   const dt=Math.min(.05,(now-last)/1000);last=now;
   if(!$('section').hidden)return;
   if(crowd.editing){
     if(dirty){
       camera.rotation.set(pitch,yaw,0,'YXZ');
       renderer.render(scene,camera);
       dirty=false;
     }
     return;
   }
   const axis=(a,b)=>Number(keys.has(a))-Number(keys.has(b));
   const v=stick.clone().add(new T.Vector2(axis('KeyD','KeyA'),axis('KeyS','KeyW'))).clampLength(0,1);
   if(keys.size||v.lengthSq()){
     yaw+=axis('ArrowLeft','ArrowRight')*dt*1.8;
     pitch=clamp(pitch+axis('ArrowUp','ArrowDown')*dt*1.5,-1.4,1.4);
     v.rotateAround({x:0,y:0},-yaw).multiplyScalar(4.8*dt);
     const p=camera.position;
     p.x=clamp(p.x+v.x,-7,7);p.z=clamp(p.z+v.y,1,depth-1);dirty=true;
   }
   crowd.frame(dt);
   if(!dirty)return;
   camera.rotation.set(pitch,yaw,0,'YXZ');renderer.render(scene,camera);dirty=false;
   crowd.chat.project();
   if(firstFrame){
     firstFrame=false;
     notice('Joystick or WASD to walk · Drag to look · Tap a painting');
   }
   ray.setFromCamera({x:0,y:0},camera);
   const hit=ray.intersectObjects(pictures)[0];
   if(hit && hit.object.userData.index!==index)select(hit.object.userData.index);
 }
 function dispose(){
   if(stopped)return;stopped=true;events.abort();cancelAnimationFrame(raf);
   clearTimeout(timer);clearTimeout(sensorTimer);
   scene.clear();
   renderer.forceContextLoss();
   renderer.dispose();
   host.remove();
 }
 dialog.onclose=dispose;raf=requestAnimationFrame(frame);
}
