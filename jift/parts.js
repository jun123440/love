import * as T from './three.module.js';
import {glyphs} from './glyphs.js';
export const pi=Math.PI, tau=2*pi, R=244;
export const pearl=0xfff8e6, stone=0xeee4ce, mid=0xd6c8b3, edge=0xb6a893, sill=0xfbf6e8, iron=0x485a61, gold=0xb88840;
const m4=()=>new T.Matrix4(), v3=(x,y,z)=>new T.Vector3(x,y,z);
let seed=13579;
export function random(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
export function choose(xs){return xs[Math.floor(random()*xs.length)]}
const parts=new Map(), geometries=new Map();
const unit=m4(), baseBox=new T.BoxGeometry(), globe=new T.SphereGeometry(.5,16,12);
let frame=m4(),part='Court';
export function section(name){part=name;}
export function group(x,y,z,rot,cb){
  const old=frame;
  frame=old.clone().multiply(m4().makeRotationY(rot).setPosition(x,y,z));cb();frame=old;
}
export function bay(s,offset,cb){
  const a=s/R;group((R-offset)*Math.sin(a),0,R-(R-offset)*Math.cos(a),-a,cb);
}
export function cached(key,newGeom){
  if(!geometries.has(key))geometries.set(key,newGeom());return geometries.get(key)
}
export function add(g,c,x,y,z,w=1,h=1,d=1,kind='limestone',rx=0,ry=0,rz=0){
  const local=m4();
  if(ry?.isQuaternion)local.makeRotationFromQuaternion(ry);
  else if(rx||ry||rz)local.makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ'));
  local.scale(v3(w,h,d)).setPosition(x,y,z).premultiply(frame);
  const id=part+'|'+kind+'|'+g.id;
  let b=parts.get(id); if(!b){b={g,part,kind,ms:[],cs:[]};parts.set(id,b)}
  b.ms.push(local);b.cs.push(c);
}
export function box(x,y,z,w,h,d,c,kind,rx,ry,rz){add(baseBox,c,x,y,z,w,h,d,kind,rx,ry,rz)}
export function ball(x,y,z,w,h,d,c,kind){add(globe,c,x,y,z,w,h,d,kind)}
export function cyl(x,y,z,r,h,c,top=r,n=24,kind){
  let q=Math.round(1000*top/r)/1000;
  add(cached('c'+q+':'+n,()=>new T.CylinderGeometry(q,1,1,n)),c,x,y,z,r,h,r,kind)
}
const up=v3(0,1,0);
export function rod(a,b,r,c,kind,n=8,r2=r){
  const p=v3(...a),q=v3(...b),mid=p.clone().lerp(q,.5),vec=q.sub(p),h=vec.length();
  const rot=new T.Quaternion().setFromUnitVectors(up,vec.normalize());
  add(cached('c'+r2/r+':'+n,()=>new T.CylinderGeometry(r2/r,1,1,n)),c,mid.x,mid.y,mid.z,r,h,r,kind,0,rot)
}
export function tube(pts,r,c,kind,n=32,sides=8){
  const path=new T.CatmullRomCurve3(pts.map(p=>v3(...p)));
  add(new T.TubeGeometry(path,n,r,sides,false),c,0,0,0,1,1,1,kind)
}
export function extrude(pts,z,d,c,kind,bevel=0){
  const sh=new T.Shape(pts.map(([a,b])=>new T.Vector2(a,b)));
  const g=new T.ExtrudeGeometry(sh,{steps:1,depth:d,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2});
  add(g,c,0,0,z,1,1,1,kind)
}
export function lettering(str,x,y,z,h,step,c,kind='brass',depth=.09){
  [...str].forEach((ch,i)=>{
    const g=cached('symbol'+ch,()=>{
      const p=new T.ShapePath();
      for(const [op,...args] of glyphs[ch])p[op](...args);
      const mesh=new T.ExtrudeGeometry(p.toShapes(),{depth:1,curveSegments:5,bevelEnabled:false});
      mesh.computeBoundingBox();return mesh.center()
    });
    add(g,c,x+(i-(str.length-1)*.5)*step,y,z,h,h,depth,kind,kind==='hedgeText'?-1.185:0)
  })
}
// Swept strips follow the actual curvature of each wing. The underside and ends are closed.
export function arc(x,z,r,start,end,y,width,h,c,kind,steps,sign=1){
  const pos=[],ind=[],n=steps||Math.max(4,Math.ceil((end-start)*r/2.8));
  for(let i=0;i<=n;i++){
    const a=start+(end-start)*i/n;
    for(let [dr,dy] of [[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]]){
      pos.push(x+(r+width*dr)*Math.sin(a),y+dy*h,z+sign*(r+width*dr)*Math.cos(a));
    }
    if(i)for(let j=0;j<4;j++){
      const a=i*4+j,b=i*4+(j+1)%4;ind.push(a-4,b-4,a,b-4,b,a);
    }
  }
  const k=n*4;ind.push(0,3,1,1,3,2,k,k+1,k+3,k+1,k+2,k+3);
  if(sign===1)ind.reverse();
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ind);
  const flat=g.toNonIndexed();flat.computeVertexNormals();add(flat,c,0,0,0,1,1,1,kind)
}
export function band(a,b,z,y,width,h,c,kind){
  arc(0,R,R-z,a/R,b/R,y,width,h,c,kind,Math.ceil((b-a)/2.0),-1)
}
export function ring(z,r,y,w,h,c,kind,n=128){arc(0,z,r,0,tau,y,w,h,c,kind,n)}
export function assemble(){
 const model=new T.Group(), mats={}, groups={};model.name='JIFT | Main Teaching Building';
 for(const {g,part,kind,ms,cs} of parts.values()){
   if(!groups[part]){groups[part]=new T.Group();groups[part].name=part;model.add(groups[part])}
   if(!mats[kind]){
     const metal=kind==='brass'||kind==='steel',glass=kind==='glass';
     const mat=new T.MeshStandardMaterial({roughness:glass?.18:metal?.36:.84,metalness:metal?.38:glass?.1:0});
     mat.name=kind;mats[kind]=mat;
   }
   const m=new T.InstancedMesh(g,mats[kind],ms.length);
   m.name=part+' • '+kind;
   for(let i=0;i<ms.length;i++){m.setMatrixAt(i,ms[i]);m.setColorAt(i,new T.Color(cs[i]))}
   m.castShadow=!['lines','pane','lamp','ground','tile','glass'].includes(kind);m.receiveShadow=kind!=='lamp';
   groups[part].add(m);
 }
 parts.clear();geometries.clear();return {model,mats}
}
