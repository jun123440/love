import * as T from './three.module.js';
import {pi,tau,R,pearl,stone,mid,edge,sill,iron,gold,random,choose,section,group,bay,cached,add,box,ball,cyl,rod,tube,extrude,lettering,band,ring} from './parts.js';
const glass=[0x456a80,0x264b63,0x3e6279,0x32546b,0x547689,0x315367,0x29495f];
const slate=0x839192, mullion=0x9ca7a3;
function halfArch(x,y,z,r,t,d,c,kind='limestone'){
  const g=cached('arch'+t/r,()=>{
    const path=new T.Shape();
    path.absarc(0,0,1,0,pi,false);
    if(t<r)path.absarc(0,0,1-t/r,pi,0,true);
    path.closePath();
    return new T.ExtrudeGeometry(path,{depth:1,bevelEnabled:false,curveSegments:16})
  });
  add(g,c,x,y,z,r,r,d,kind);
}
function windowPanel(x,b,z,w,h,arch=false,rows=4,bars=2,trim=true){
 const r=w/2,l=h-(arch?r:0),a=b+l,shade=choose(glass);
 box(x,b+l/2,z,w+.12,l+.1,.11,0x293c45,'lines');
 box(x,b+l/2,z+.078,w,l,.065,shade,'glass');
 if(arch){
   halfArch(x,a,z+.035,r,r,.075,shade,'glass');
   halfArch(x,a,z+.045,r+.22,.21,.24,pearl);
   halfArch(x,a,z+.245,r+.24,.05,.064,mid,'lines');
   halfArch(x,a,z+.09,r+.04,.085,.07,mullion,'lines');
   for(let i=1;i<=5;i++){
     const t=pi*i/6;
     rod([x,a,z+.14],[x+Math.cos(t)*r,a+r*Math.sin(t),z+.14],.033,mullion,'lines',5)
   }
   box(x,a+r+.115,z+.22,.31,.39,.27,pearl);
   box(x,a+r+.295,z+.23,.37,.08,.28,stone);
 }
 for(let s of [-1,1]){
   if(trim)box(x+s*(r+.134),b+l/2,z+.137,.185,l+.05,.29,sill);
   box(x+s*(r-.018),b+l/2,z+.121,.067,l+.05,.086,mullion,'lines');
 }
 for(let j=1;j<bars;j++)box(x-r+j*w/bars,b+l/2,z+.141,.065,l,.07,mullion,'lines');
 for(let j=0;j<=rows;j++){
   let y=b+l*j/rows;
   box(x,y,z+.155,w+.045,j===rows||j===0||j===rows/2?.101:.047,.072,j===rows/2?iron:mullion,'lines')
 }
 if(trim){
   box(x,b-.097,z+.16,w+.56,.165,.42,mid);
   box(x,b+.004,z+.2,w+.63,.082,.48,sill);
   if(!arch)box(x,a+.095,z+.105,w+.48,.145,.265,stone)
 }
}
function column(x,z,b,h,r,flutes=12){
 const shaft=h-2.46*r;
 cyl(x,b+1.12*r+shaft*.5,z,r,shaft,pearl,.865*r,32,'column');
 for(let i=0;i<flutes;i++){
  const a=tau*i/flutes,dx=r*Math.cos(a),dz=r*Math.sin(a);
  rod([x+dx*.986,b+1.1*r,z+dz*.986],[x+dx*.849,b+h-1.32*r,z+dz*.849],r*.049,stone,'column',6)
 }
 box(x,b+.179*r,z,2.9*r,.36*r,2.9*r,mid);
 box(x,b+.412*r,z,2.62*r,.126*r,2.62*r,sill);
 for(const [dy,rr,r2,t] of [[.64,1.26,1.16,.34],[.89,1.195,1.05,.16],[1.06,1.09,1.09,.15]]){
   cyl(x,b+dy*r,z,rr*r,t*r,pearl,r2*r,32)
 }
 for(const [dy,rr,r2,t,col] of [[-1.4,1.04,1.03,.15,mid],[-1.19,1.01,1.18,.28,pearl],[-.84,1.15,1.42,.52,stone],[-.51,1.48,1.52,.19,pearl]]){
   cyl(x,b+h+dy*r,z,r*rr,t*r,col,r*r2,32)
 }
 for(let j=0;j<10;j++){
   const a=tau*j/10;
   ball(x+r*1.19*Math.cos(a),b+h-.9*r,z+r*1.19*Math.sin(a),r*.5,r*.82,r*.5,pearl)
 }
 box(x,b+h-.2*r,z,3.22*r,.4*r,3.22*r,sill);
}
function shell(a,b,h,pass=false){
 const bot=pass?6.3:0;
 band(a,b,-9.06,(h+bot)/2,18.12,h-bot,stone);
 if(!pass){
   band(a,b,-9.06,.56,18.72,1.12,edge);
   band(a,b,-9.06,1.19,18.86,.16,pearl);
   band(a,b,-9.06,4.79,18.61,.25,pearl);
   band(a,b,-9.06,4.53,18.42,.21,mid)
 }else band(a,b,-9.06,6.37,18.44,.33,mid);
 for(let sign of [1,-1]){
  const z=sign>0?0:-18.12;
  for(let [y,d,t,c] of [[-1.27,.56,.18,mid],[-1.06,.68,.19,pearl],[-.77,.88,.36,stone],[-.46,1.25,.21,mid],[-.24,1.75,.28,pearl],[0,1.96,.165,edge],[.12,2.02,.1,pearl]]){
   band(a,b,z,h+y,d,t,c)
  }
 }
 band(a,b,-9.06,h+.018,17.7,.078,slate);
 for(let z of [-17.85,-.29])band(a,b,z,h+.34,.34,.47,mid);
 for(let z of [-14.63,-3.45])band(a,b,z,h+.075,.158,.087,0xb3bcb5,'lines');
 for(let i=0;i<(b-a)/3.65;i++)bay(a+.56+i*3.65,-9.06,()=>box(0,h+.073,0,.056,.045,17.278,0xbcc7bd,'lines'));
 for(let s of [a+.19,b-.19])bay(s,-9.06,()=>box(0,h+.31,0,.36,.51,18.2,mid));
 for(let i=0;i<(b-a)/1.15;i++)bay(a+.39+i*1.15,.44,()=>box(0,h-.769,0,.35,.36,.31,pearl))
}
function wingBay(s,outer){
 let shift=outer?-1.99:0;
 bay(s,0,()=>{
   windowPanel(0,19.66+shift,.024,3.06,5.57,true);
   for(let j=0;j<2;j++)for(let f of [-1,1])
     windowPanel(f*.886,5.45+j*7.04+shift,.024,1.32,5.6,false,4,2);
   if(!outer)for(let f of [-1,1])windowPanel(f*.886,1.62,.03,1.32,2.19,false,2,2);
   else for(let f of [-1,1])windowPanel(f*.886,1.43,.03,1.32,1.18,false,1,2);
   for(let y of [11.65,18.7])box(0,y+shift,.105,4.414,.076,.175,mid,'lines')
 });
 bay(s,-18.12,()=>group(0,0,0,pi,()=>{
   for(let k=0;k<6;k++)windowPanel(0,5.6+shift+3.47*k,.04,3.18,2.34,k===5,2,4);
   if(!outer)windowPanel(0,1.74,.037,3.18,2.16,false,2,4)
 }))
}
function sideEnd(sign){
 bay(sign*127.6,-9.06,()=>group(0,0,0,sign*pi/2,()=>{
   for(let k=-1;k<=1;k++){
     for(let j=0;j<3;j++)windowPanel(k*4.2,3.39+7.04*j,.04,2.7,5.62,j===2,4,3);
   }
   for(let x of [-7.9,7.9])box(x,12.59,.14,.87,25.18,.46,sill);
   for(let [h,d,t] of [[1.15,.33,.26],[24.8,.43,.29],[25.66,.8,.38]])box(0,h,.28,18.7,t,d,pearl)
 }))
}
function corridor(s){
 bay(s,0,()=>{
   for(let j=0;j<4;j++){
    windowPanel(0,7.13+4.37*j,.061,3.79,2.36,false,2,5,false);
    box(0,6.94+4.37*j,.133,4.38,.165,.4,mid)
   }
   for(let f of [1,-1])box(f*2.18,15.83,.19,.37,18.94,.48,pearl);
 });
 bay(s,-18.12,()=>group(0,0,0,pi,()=>{
   for(let j=0;j<4;j++)windowPanel(0,7.13+4.37*j,.06,3.93,2.36,false,2,5)
 }))
}
function bridge(sign){
 for(let i=0;i<=4;i+=2){
  bay(sign*(66+4.4*i),-9.06,()=>{
    for(let j=0;j<=3;j++){
      const z=-9.06+j*6.04;
      box(0,3.24,z,.97,6.48,1.18,stone);
      box(0,.46,z,1.13,.92,1.34,edge);
      box(0,6.06,z,1.29,.66,1.54,mid)
    }
    box(0,5.97,0,1.18,.64,18.55,mid)
  })
 }
}
function roof(s,h){
 bay(s,-9.06,()=>{
   box(0,h+.39,0,6.4,.66,5.33,mid);
   box(0,h+.76,0,6.53,.12,5.44,pearl);
   for(let k of [-1,1]){
     box(0,h+1.49,1.35*k,6.51,.17,3.12,0x9db4bb,'steel',k*.459);
     for(let i=-3;i<=3;i++)box(i,h+1.59,1.35*k,.086,.12,3.13,sill,'lines',k*.459)
   }
   box(0,h+2.195,0,6.72,.17,.34,stone);
   for(let sign of [-1,1]){
     box(3.191*sign,h+1.149,0,.139,.766,2.641,mid);
     box(3.191*sign,h+1.672,0,.139,.32,1.267,mid);
     for(let z of [-2.375,2.375])box(0,h+.859,z,6.768,.122,.098,pearl)
   }
 })
}
function central(){
 section('01 · 中央立面');
 shell(-22,22,28.97);
 for(let j=-10;j<=10;j++){
   const s=j*2.04;bay(s,0,()=>{
    const low=Math.abs(j)<5?11.21:2.87;
    windowPanel(0,low,.05,j===0?1.9:1.21,24.9-low,false,Math.abs(j)<5?8:13,2);
    if(Math.abs(j)>1)box(0,25.37,.061,1.17,.145,.26,mid)
   });
   bay(s,-18.12,()=>group(0,0,0,pi,()=>windowPanel(0,1.72,.05,1.35,23.69,false,14,2)))
 }
 for(let x of [-20.8,-12.65,-5.07,5.07,12.65,20.8]){
   bay(x,1.9,()=>{
    column(0,0,2.8,24.65,.824,18);
    box(0,27.63,-.68,2.82,.44,4.37,mid)
   })
 }
 for(let [y,h,w,d,col] of [[27.56,.21,45.5,4.84,edge],[27.83,.41,46.06,4.86,sill],[28.25,.54,46.3,4.9,stone],[28.65,.3,46.71,5.34,mid],[28.96,.4,47.34,5.81,pearl],[29.25,.17,47.57,5.97,mid]]){
    band(-w/2,w/2,1.48,y,d,h,col)
 }
 for(let i=-26;i<=26;i++)bay(.865*i,3.97,()=>box(0,28.4,0,.28,.33,.37,pearl))
}
function cupola(){
 section('02 · 鼓座与穹顶');
 group(0,29,-8.67,0,()=>{
   cyl(0,2.95,0,8.13,5.91,stone,8.13,96);
   for(let i=0;i<72;i++){
    group(0,0,0,tau*i/72,()=>{
      box(0,6.011,8.772,.224,.219,.32,pearl);
      if(i%6===3){
       box(0,3.096,8.05,.648,4.427,.273,sill);
       box(0,5.191,8.18,.861,.24,.392,mid);
       box(0,1.071,8.18,.795,.295,.387,stone)
      }
    })
   }
   for(let [y,r,h,c] of [[.21,8.85,.46,mid],[.52,8.63,.26,pearl],[.75,8.37,.21,mid],[5.48,8.28,.15,mid],[5.65,8.47,.21,pearl],[5.88,8.69,.29,stone],[6.1,8.92,.17,mid],[6.28,9.03,.22,sill],[6.49,8.61,.25,edge],[6.74,7.42,.32,stone]]){
      cyl(0,y,0,r,h,c,r,96)
   }
   for(let j=0;j<12;j++){
     group(0,0,0,tau*j/12,()=>{
       windowPanel(0,.97,8.161,1.84,3.5,true,2,3);
       for(let s of [-1,1]){
         box(s*1.39,2.72,8.023,.22,3.94,.35,pearl);
         box(s*1.42,4.71,8.084,.46,.2,.39,sill)
       }
       box(0,4.669,8.352,.38,.48,.34,pearl);
       for(let i of [-1,0,1])box(i*1.32,5.749,8.422,.25,.29,.32,pearl)
     })
   }
   const dome=new T.SphereGeometry(1,96,42,0,tau,0,pi/2);
   add(dome,0xf0eadb,0,6.82,0,6.95,7.84,6.95,'dome');
   for(let j=0;j<16;j++){
     group(0,0,0,tau*j/16,()=>{
       const path=Array.from({length:17},(_,i)=>{
          let a=1.482*i/16;return [0,6.84+7.9*Math.sin(a),7.02*Math.cos(a)]
       });
       const g=cached('rib',()=>new T.TubeGeometry(new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p))),36,.109,8));
       add(g,pearl,0,0,0,1,1,1,'rib');
       box(0,6.978,7.137,.26,.394,.36,mid);
     })
   }
   for(let i of [1,2,3,4,5]){
    const a=i*pi/12;
    add(cached('seam',()=>new T.TorusGeometry(1,.0028,4,96)),0xd7cbb9,0,6.82+7.84*Math.sin(a),0,6.96*Math.cos(a),6.96*Math.cos(a),6.96*Math.cos(a),'rib',pi/2)
   }
   for(let [y,r,h] of [[14.51,1.33,.22],[14.72,1.095,.2],[14.86,.99,.12],[16.96,1.04,.17],[17.16,1.14,.19]]){
     cyl(0,y,0,r,h,pearl,r,40)
   }
   for(let j=0;j<8;j++)group(0,0,0,tau*j/8,()=>cyl(0,15.92,.819,.091,2.13,pearl,.086,10));
   cyl(0,15.91,0,.42,2.07,0x738385,.4,16,'steel');
   add(dome,stone,0,17.232,0,1.05,1.01,1.05,'rib');
   ball(0,18.33,0,.33,.4,.33,gold,'brass');
   cyl(0,20.04,0,.073,3.47,iron,.034,12,'steel')
 })
}
function entrance(){
 section('03 · 门廊与台阶');
 box(0,7.14,2,17.62,8.6,4.03,stone);
 windowPanel(0,3.44,4.02,7.74,7.52,true,3,8);
 for(let i=-1;i<=1;i++){
   const x=i*2.44;
   box(x,5.595,4.31,2.42,4.14,.19,iron,'steel');
   for(let s of [-1,1]){
    box(x+s*.604,5.562,4.442,1.082,3.87,.073,0x1e3948,'glass');
    rod([x+s*.189,5.03,4.543],[x+s*.189,6.04,4.543],.044,gold,'brass');
   }
 }
 for(let x of [-6.47,6.47])windowPanel(x,3.53,4.07,1.63,4.92,false,3,2);
 for(let f of [-1,1]){
   for(let z of [5.19,8.51,11.79])column(f*8.9,z,3.53,7.84,.476,12);
   box(f*8.89,11.61,7.5,1.75,.5,10.52,mid);
 }
 box(0,11.825,6.94,20.37,.56,12.514,pearl);
 for(let i=-14;i<=14;i++)box(i*.695,11.53,13.168,.223,.313,.343,stone);
 extrude([[-10.21,12.076],[10.21,12.076],[0,15.185]],1.36,11.85,stone,'limestone',.035);
 extrude([[-8.794,12.32],[8.794,12.32],[0,14.91]],13.163,.15,mid,'limestone',.036);
 for(let s of [-1,1]){
   for(let [dy,w,d,col] of [[-.092,.79,12.61,edge],[.155,.379,12.92,sill],[.377,.114,13.08,pearl]]){
     box(5.139*s,13.73+dy,7.14,10.97,w,d,col,'limestone',0,0,-s*.289)
   }
   for(let k=0;k<21;k++)box(5.139*s,14.17,1.174+k*.606,10.87,.086,.053,mid,'lines',0,0,-s*.289)
 }
 box(0,12.087,13.337,20.84,.246,.563,sill);
 lettering('教学楼',0,13.211,13.464,1.087,2.36,0x9c651e,'brass',.185);
 for(let j=0;j<5;j++){
   box(0,2.81+(j+.5)*.144,8.73-j*.215,20.36-j*.199,.144,11.84-j*.421,0xe4dccb);
   box(0,2.929+j*.144,14.652-j*.425,20.49-j*.199,.055,.133,sill)
 }
 // Platform, drain channel, steps and the sloping side paths.
 box(0,1.38,10.37,80.8,2.76,22.27,mid);
 box(0,2.788,10.37,80.95,.061,22.284,0xe5dfd1,'tile');
 for(let j=0;j<17;j++){
   const w=57.95-j*.04, z=27.883-.377*j,y=(j+1)*.165;
   box(0,y*.5,z-.214,w,y,.477,0xd7cdbc);
   box(0,y-.025,z,w+.089,.057,.114,sill);
 }
 for(let f of [-1,1]){
   box(f*31.69,1.369,24.581,5.332,2.706,6.332,mid);
   box(f*31.69,2.761,24.581,5.4,.152,6.395,sill);
   for(let x of [16.4,28.9]){
     box(x*f,1.881,24.788,1.302,.784,7.232,pearl,'limestone',.412);
     for(let z of [21.339,28.06]){
       const y=z>25?.01:2.795;
       box(x*f,y+.452,z,1.56,.889,1.692,mid);
       box(x*f,y+.952,z,1.729,.205,1.813,sill);
       cyl(x*f,y+1.187,z,.546,.37,stone,.44);
       ball(x*f,y+1.75,z,.98,1.08,.98,sill)
     }
   }
   // Ramps at both ends, with twin handrails and vertical balusters.
   box(f*49.78,1.192,16.34,19.25,.39,9.08,0xcabda7,'limestone',0,0,-f*.1465);
   for(let zz of [11.94,20.74]){
     for(let j=0;j<=23;j++){
       const x=40.35+.808*j,y=2.831-j*.12;
       cyl(f*x,y+.513,zz,.041,1.035,iron,.041,6,'steel')
     }
     for(let dy of [.396,1.02])rod([f*40.35,2.83+dy,zz],[f*58.934,.069+dy,zz],.063,iron,'steel')
   }
   for(let z of [12.03,20.68]){
     extrude([[40.29*f,.018],[59.16*f,.018],[40.29*f,2.762]],z-.084,.23,mid)
   }
   for(let j=0;j<7;j++){
      const x=f*(12.13+4.27*j);
      box(x,3.22,6.35,3.961,.81,2.36,mid);
      box(x,3.653,6.35,4.038,.124,2.46,sill);
      for(let k=-1;k<=1;k++)ball(x+k*1.12,4.074,6.35,1.573,1.52,1.61,choose([0x5f803e,0x3c6747,0x647f48]),'leaf')
   }
 }
}
export function architecture(){
 for(let f of [-1,1]){
   section(f<0?'04 · 左翼':'05 · 右翼');
   function span(a,b,h,p){if(f===1)shell(a,b,h,p);else shell(-b,-a,h,p)}
   span(22,66,27.686);
   span(66,83.6,25.62,true);
   span(83.6,127.6,25.696);
   for(let j=0;j<10;j++){
     wingBay(f*(24.2+j*4.4),false);
     wingBay(f*(85.8+j*4.4),true);
     if(j%2===0){
       const s=f*(26.4+4.4*j);
       bay(s,.327,()=>{
          box(0,14.031,0,.298,25.832,.57,pearl);
          box(0,26.21,0,.667,.435,.73,stone)
       });
       roof(s,27.69);roof(f*(88+4.4*j),25.696)
     }
   }
   for(let j=0;j<4;j++)corridor(f*(68.2+4.4*j));
   bridge(f);sideEnd(f)
 }
 central();cupola();entrance()
}
