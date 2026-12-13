import * as T from './three.module.js';
import {OrbitControls} from './OrbitControls.js';
import {architecture} from './architecture.js';
import {landscape} from './garden.js';
import {assemble} from './parts.js';
import {lighting,twilight} from './light.js';

const $=id=>document.getElementById(id);
const canvas=$('view'),nav=[...document.querySelectorAll('[data-shot]')];
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const pressed=(el,val)=>el.setAttribute('aria-pressed',String(val));
const vec=(...xyz)=>new T.Vector3(...xyz);
const ease=t=>t*t*(3-2*t);
function start(){
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(30,1,.33,2450);
 architecture();landscape();
 const {model,mats}=assemble();scene.add(model);
 const setSun=lighting(scene,mats,renderer);setSun(0);
 const orbit=new OrbitControls(camera,canvas);
 orbit.minDistance=2.8;orbit.maxDistance=1380;orbit.minPolarAngle=.032;orbit.maxPolarAngle=Math.PI*.493;
 orbit.zoomToCursor=true;orbit.rotateSpeed=.61;orbit.zoomSpeed=1.42;orbit.panSpeed=.8;
 orbit.enableDamping=false;orbit.autoRotateSpeed=.746;
 const ray=new T.Raycaster();
 let frame=0,prev=performance.now(),shot=0,flight=null,transition=null,spinning=false;
 function schedule(){if(!frame)frame=requestAnimationFrame(draw)}
 function render(){
   document.body.classList.toggle('near',camera.position.distanceTo(orbit.target)<preset(0).r*.805||Math.abs(orbit.target.x)>18||orbit.target.y>20||orbit.target.z>68);
   const dist=camera.position.distanceTo(orbit.target);camera.near=Math.max(.19,dist*.004,dist-292);camera.far=dist+386;camera.updateProjectionMatrix();renderer.render(scene,camera)
 }
 function draw(now){
   frame=0;
   const dt=Math.min(56,now-prev);prev=now;
   if(transition){
     const {from,to,t0}=transition,t=motion.matches?1:Math.min(1,(now-t0)/690);
     setSun(T.MathUtils.lerp(from,to,ease(Math.max(0,t))));
     if(t>=1)transition=null
   }
   if(flight){
     const {from,to,t0,duration}=flight,t=Math.max(0,Math.min(1,(now-t0)/duration)),k=ease(t);
     const radius=Math.exp(T.MathUtils.lerp(Math.log(from.r),Math.log(to.r),k));
     const pitch=T.MathUtils.lerp(from.p,to.p,k);
     const yaw=from.a+Math.atan2(Math.sin(to.a-from.a),Math.cos(to.a-from.a))*k;
     orbit.target.lerpVectors(from.target,to.target,k);
     camera.position.setFromSphericalCoords(radius,pitch,yaw).add(orbit.target);
     orbit.update();if(t>=1)flight=null
   }else if(spinning)orbit.update(dt/1000);
   render();if(flight||transition||spinning)schedule()
 }
 function state(){
   const s=new T.Spherical().setFromVector3(camera.position.clone().sub(orbit.target));
   return {r:s.radius,p:s.phi,a:s.theta,target:orbit.target.clone()}
 }
 function preset(i){
   const aspect=camera.aspect, half=Math.tan(T.MathUtils.degToRad(camera.fov/2));
   const narrow=aspect<.86;
   const all=[
    [[narrow?-16:0,narrow?6:4.6,narrow?27.5:39],narrow?-46:-13.5,narrow?42:26,narrow?298:327,innerHeight<540?187:170],
    [[0,13.6,3],0,12,326,107],
    [[0,36.64,-8.67],26,11,43,35],
    [[0,10.13,8.41],-29,7,44,28],
    [[0,5.79,81],31,34,107,75]
   ];
   let [t,a,h,w,minH]=all[i];
   if(i===1&&narrow){w=113;t[1]=17.4}
   if(i===3&&narrow){w=32;t[1]=13.4;a=-35}
   if(i===4&&narrow)w=71;
   if(i===2&&narrow)w=25;
   const distance=Math.max(w/aspect,minH)/(2*half);
   return {r:distance,p:(90-h)*Math.PI/180,a:a*Math.PI/180,target:vec(...t)}
 }
 function setSpin(v){
   spinning=v;orbit.autoRotate=v;pressed($('spin'),v);$('spin').querySelector('span').textContent=v?'暂停环绕':'自动环绕';
   $('spin').title=v?'暂停环绕':'自动环绕';if(v){flight=null;schedule()}
 }
 function active(i){shot=i;nav.forEach((el,j)=>pressed(el,j===shot))}
 function go(to,duration=960){
   setSpin(false);
   to.r=T.MathUtils.clamp(to.r,orbit.minDistance,orbit.maxDistance);
   if(!duration||motion.matches){
     flight=null;orbit.target.copy(to.target);camera.position.setFromSphericalCoords(to.r,to.p,to.a).add(to.target);
     orbit.update()
   }else flight={from:state(),to,t0:performance.now(),duration};
   schedule()
 }
 function select(i,duration){active(i);go(preset(i),duration)}
 function resize(){
   const w=innerWidth,h=innerHeight;
   renderer.setPixelRatio(Math.min(devicePixelRatio,2,Math.sqrt(3800000/(w*h))));
   renderer.setSize(w,h,false);
   camera.aspect=w/h;
   camera.fov=camera.aspect<.98?37:30;camera.updateProjectionMatrix();
   orbit.maxDistance=Math.max(850,preset(0).r*1.42);
   if(shot>=0&&!spinning)select(shot,0);
   schedule()
 }
 function dayNight(night){
   document.body.classList.toggle('night',night);pressed($('day'),!night);pressed($('night'),night);
   transition={from:twilight.value,to:night?1:0,t0:performance.now()};schedule()
 }
 function zoom(dir){const s=state();s.r=(flight?.to.r||s.r)*dir;go(s,257)}
 function focus(evt){
   const pointer=new T.Vector2(evt.clientX/innerWidth*2-1,1-evt.clientY/innerHeight*2);
   ray.setFromCamera(pointer,camera);
   const hit=ray.intersectObject(model,true)[0];if(!hit)return;
   const s=state();s.r=Math.max(3.5,Math.min(90,s.r*.4));s.target.copy(hit.point);active(-1);go(s,685)
 }
 orbit.addEventListener('start',()=>{flight=null;setSpin(false)});
 orbit.addEventListener('change',()=>{
  if(orbit.target.y<-2||orbit.target.y>58||Math.abs(orbit.target.x)>147||orbit.target.z>139||orbit.target.z< -34){
    const old=orbit.target.clone();
    orbit.target.clamp(vec(-147,-2,-34),vec(147,58,139));camera.position.add(orbit.target.clone().sub(old))
  }
  schedule()
 });
 canvas.addEventListener('dblclick',focus);
 let touch=null,lastTap=null;
 canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')touch=e.isPrimary?[e.clientX,e.clientY]:null});
 canvas.addEventListener('pointerup',e=>{
  if(!touch||e.pointerType!=='touch'||Math.hypot(touch[0]-e.clientX,touch[1]-e.clientY)>7)return;
  if(lastTap&&performance.now()-lastTap.t<295&&Math.hypot(e.clientX-lastTap.x,e.clientY-lastTap.y)<22){focus(e);lastTap=null}
  else lastTap={t:performance.now(),x:e.clientX,y:e.clientY}
 });
 if(matchMedia('(pointer:coarse)').matches){$('pinch').textContent='双指缩放';$('focus').textContent='双击聚焦'}
 nav.forEach((el,i)=>el.onclick=()=>select(i));
 $('day').onclick=()=>dayNight(false);$('night').onclick=()=>dayNight(true);
 $('plus').onclick=()=>zoom(.745);$('minus').onclick=()=>zoom(1.342);
 $('reset').onclick=()=>select(0);$('spin').onclick=()=>setSpin(!spinning);
 $('info').onclick=()=>{setSpin(false);$('about').showModal()};
 $('close').onclick=()=>$('about').close();
 $('about').onclick=e=>{const rect=$('about').getBoundingClientRect();if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)$('about').close()};
 if(!document.fullscreenEnabled)$('full').hidden=true;
 $('full').onclick=async()=>{if(document.fullscreenElement)await document.exitFullscreen();else await $('stage').requestFullscreen()};
 document.addEventListener('fullscreenchange',()=>{const t=document.fullscreenElement?'退出全屏':'全屏';$('full').title=t;$('full').setAttribute('aria-label',t)});
 window.addEventListener('keydown',e=>{
   if($('about').open||e.ctrlKey||e.metaKey||e.altKey)return;
   if(/^[1-5]$/.test(e.key))select(+e.key-1);
   if(e.key==='r'||e.key==='R')select(0);
   if(e.key==='+'||e.key==='=')zoom(.745);if(e.key==='-')zoom(1.342)
 });
 window.addEventListener('resize',resize);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule()});
 resize();render();
 $('status').classList.add('done');
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback()});
 canvas.addEventListener('webglcontextrestored',()=>location.reload())
}
function fallback(){
 const msg=$('status');msg.className='failed';
 msg.innerHTML='<img src="../previews/jift.webp" alt="主教学楼预览">当前设备无法显示实时三维场景。请启用浏览器硬件加速后重试。<a href="../">返回作品集</a>';
 document.querySelectorAll('header,footer,.zoom').forEach(el=>el.hidden=true)
}
try{start()}catch(error){console.error(error);fallback()}
