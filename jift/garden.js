import * as T from './three.module.js';
import {pi,tau,R,pearl,stone,mid,edge,sill,iron,gold,random,choose,section,group,bay,cached,add,box,ball,cyl,rod,tube,extrude,lettering,arc,ring} from './parts.js';
const green=0x8aa353,maroon=0x954548,concrete=0xd0c9bc,road=0x8b9290,bronze=0xae8040,C=83;
const lightleaf=[0x86a354,0x93a955,0xb1b95e,0xa8b854], darkleaf=[0x486d40,0x576f36,0x427054,0x718845];
function base(y,h,s,color){
 const sh=new T.Shape();
 sh.moveTo(-121,32);sh.lineTo(121,32);
 sh.bezierCurveTo(140,32,144,26,144,9);sh.lineTo(144,-46);
 sh.bezierCurveTo(144,-74,108,-74,79,-91);
 sh.bezierCurveTo(52,-108,49,-137,0,-137);
 sh.bezierCurveTo(-49,-137,-52,-108,-79,-91);
 sh.bezierCurveTo(-108,-74,-144,-74,-144,-46);
 sh.lineTo(-144,9);sh.bezierCurveTo(-144,26,-140,32,-121,32);sh.closePath();
 const g=new T.ExtrudeGeometry(sh,{depth:h,bevelEnabled:true,bevelThickness:.21,bevelSize:.25,bevelSegments:3,curveSegments:28});
 add(g,color,0,y-h-.21,(1-s)*45,s,s,1,'ground',-pi/2)
}
function crown(x,y,z,w,h,d,col,kind='leaf'){
 const g=cached('foliage',()=>{
    const g=new T.IcosahedronGeometry(.5,1),p=g.attributes.position;
    for(let i=0;i<p.count;i++){
     const a=p.getX(i),b=p.getY(i),c=p.getZ(i),s=1+.152*Math.sin(57.8*a+53.9*b+23.8*c);
     p.setXYZ(i,a*s,b*s,c*s)
    }
    g.computeVertexNormals();return g
 });
 add(g,col,x,y,z,w,h,d,kind,random()*.22,random()*tau,0)
}
function cluster(x,y,z,diameter,c){
 const g=cached('tinyLeaves',()=>new T.IcosahedronGeometry(.5,0));
 add(g,c,x,y,z,diameter,diameter*.789,diameter,'leaf',random(),random()*tau,random()*.5)
}
function tree(x,z,h=7,s=1){
 const top=h*.63,w=h*.322*s;
 cyl(x,top*.5,z,.173,top,0x6c5338,.082,8,'bark');
 cyl(x,.667,z,.182,1.334,0xddd8c8,.155,8,'bark');
 let tone=choose([lightleaf,darkleaf,darkleaf]),col=choose(tone);
 crown(x,top,z,1.69*w,h*.48,1.666*w,col);
 for(let j=0;j<8;j++){
   const a=tau*j/8,px=x+w*.62*Math.sin(a),pz=z+w*.62*Math.cos(a);
   if(j%2===0)rod([x,top*.493,z],[px,top*1.01,pz],.082,0x665539,'bark',6,.037);
   crown(px,top+h*(random()-.56)*.224,pz,w*(.77+random()*.43),h*.305,w*.98,j%2?col:choose(tone))
 }
 for(let i=0;i<5;i++)crown(x+w*(random()-.5),top+h*.187,z+w*(random()-.5),.86*w,h*(.229+.123*random()),w*.87,choose(tone));
 for(let j=0;j<66;j++){
   const a=tau*j/1.618034,d=random()*1.674-.644,r=Math.sqrt(1-Math.min(1,d*d));
   cluster(x+w*r*Math.cos(a),top+h*(.046+.252*d),z+w*r*Math.sin(a),w*(.17+.39*random()),choose(tone));
 }
}
function lamp(x,z,base=0){
 cyl(x,base+.242,z,.276,.48,iron,.245,12,'steel');
 cyl(x,base+2.77,z,.106,4.96,iron,.062,10,'steel');
 cyl(x,base+4.93,z,.15,.13,bronze,.14,10,'brass');
 for(let f of [-1,1]){
   rod([x,base+4.517,z],[x+f*.694,base+5.1,z],.052,iron,'steel');
   rod([x,base+5.096,z],[x+f*.714,base+5.096,z],.043,iron,'steel');
   cyl(x+f*.708,base+5.161,z,.172,.23,iron,.212,12,'steel');
   ball(x+f*.708,base+5.468,z,.536,.586,.536,0xffebba,'lamp')
 }
 ball(x,base+5.456,z,.2,.32,.2,bronze,'brass')
}
function garden(){
 section('07 · 环形花园');
 cyl(0,.042,C,51.98,.128,road,51.98,192,'ground');
 ring(C,51.45,.112,.41,.04,sill,'lines',192);
 ring(C,43.79,.165,.7,.342,stone,'ground',192);
 cyl(0,.237,C,43.454,.278,green,43.454,192,'ground');
 ring(C,42.866,.72,1.087,.744,0x597337,'leaf',192);
 ring(C,41.215,.859,2.213,.782,maroon,'leaf',192);
 ring(C,18.33,.426,3.27,.136,concrete,'tile');
 ring(C,9.63,.731,1.722,.749,0x547445,'leaf');
 ring(C,5.96,.523,4.631,.302,concrete,'tile');
 for(let i=0;i<36;i++){
   group(0,0,C,i*tau/36,()=>{
     for(let j=0;j<17;j++){
       const x=(random()-.5)*4.68,z=(random()-.5)*1.31;
       cluster(x,1.337,41.12+z,.32+random()*.413,choose([0xc66845,0xc74853,0xa3314c,0xd77b6d,0xcf533b]))
     }
     if(i%3!==0&&Math.abs(Math.cos(i*tau/36))>.15)box(0,.118,47.14,.137,.028,2.422,sill,'lines',0,pi/2);
   })
 }
 for(let j=0;j<1650;j++){
   const a=tau*random(),r=choose([42.6,42.62,41.39,38.12,36.57,32.71,26.64,14.02]);
   if(r<40&&Math.abs(Math.sin(2*a))<(r>35?.31:r>31?.59:r>20?.82:.55))continue;
   const radius=r+random()*.52;
   const y=r>40?1.243:r>31&&r<34?1.618:r>30?1.55:r<15?1.571:1.47;
   cluster(radius*Math.sin(a),y,C+radius*Math.cos(a),random()*.372+.29,
     r<42&&r>40||r>31&&r<34?choose([0xb44547,0xb74b60,0xad3f4e]):choose([0x708845,0x77944a,0x617f39,0x8a9a4d]));
 }
 for(let k=0;k<4;k++){
   group(0,0,C,k*pi/2,()=>{
     box(0,.447,23.55,3.98,.197,38.011,0xdecdb2,'tile');
     for(let sign of [1,-1]){
       box(2.393*sign,.842,28.314,.851,.927,14.701,0x4b6937,'leaf');
       for(let i=0;i<6;i++)crown(sign*(5.14+random()),1.068,23.89+2.44*i,3.511,1.871,3.278,choose(darkleaf));
     }
   });
   for(let [r,d,lo,hi,c,h] of [[14.1,4.75,.262,1.4,0x718a41,1.21],[21.2,1.32,.246,1.41,0x5c7638,1.169],[26.9,3.66,.41,1.17,0x718d44,1.078],[32.22,1.85,.265,1.28,maroon,1.236],[37,2.46,.124,1.495,0x516d38,1.233]]){
     arc(0,C,r,k*pi/2+lo,k*pi/2+hi,h*.5+.37,d,h,c,'leaf',28)
   }
   for(let j=0;j<16;j++){
    const a=k*pi/2+.406+.794*j/16,r=30.06+1.45*random();
    crown(r*Math.sin(a),1.069,C+r*Math.cos(a),2.64,1.112,2.503,choose([0xb55151,0x9c3d4b,0xd88165]))
   }
 }
 // Ribbon sculpture, with a broad face and a narrow edge along a twisting spine.
 section('08 · 广场雕塑');
 group(0,0,C,0,()=>{
   for(let [y,r,t,r2,col] of [[.69,3.432,.319,3.432,edge],[.951,3.017,.219,3.017,sill],[1.214,2.613,.337,2.613,mid],[3.437,1.479,4.125,1.964,stone],[5.634,2.141,.352,2.522,pearl],[5.943,2.532,.257,2.49,mid]]){
     cyl(0,y,0,r,t,col,r2,8)
   }
   function ribbon(points,width,sweep){
     const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
     const pos=[],idx=[];
     for(let i=0;i<=96;i++){
        const t=i/96,p=curve.getPoint(t),v=curve.getTangent(t);
        const a=v.clone().cross(new T.Vector3(0,0,1)).normalize().applyAxisAngle(v,Math.sin(t*pi*2)*sweep);
        const b=v.clone().cross(a).normalize();
        for(let j=0;j<12;j++){
          const q=p.clone().addScaledVector(a,width*Math.cos(j*tau/12)*(.76+.31*Math.sin(pi*t))).addScaledVector(b,.138*Math.sin(j*tau/12));
          pos.push(...q.toArray());
          if(i){let k=i*12+j,l=i*12+(j+1)%12;idx.push(k-12,l-12,k,l-12,l,k)}
        }
     }
     const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();add(g,0xc09959,0,0,0,1,1,1,'brass')
   }
   ribbon([[-.87,6,-.2],[-.23,8.21,.07],[-1.681,11.44,.23],[-.91,13.417,.363],[1.5,14.5,.2],[2.06,13.37,-.09],[1.285,12.237,-.571],[-.93,10.778,-.744],[-1.931,9.258,.211]],.433,.96);
   ribbon([[.668,6,.12],[1.136,8.313,.603],[.523,10,.33],[-.626,12.56,-.129],[-.213,14.166,-.171],[.727,15.19,.026]],.397,.93);
   ball(-.858,15.576,0,1.767,1.767,1.767,0xc59950,'brass');
 })
}
function flag(){
 section('09 · 旗台');
 for(let j=0;j<4;j++)box(0,.22+j*.216,35.39,8.34-.446*j,.268,4.238-.381*j,mid);
 cyl(0,9.598,35.39,.129,17.29,0x999c98,.075,20,'steel');
 ball(0,18.3,35.39,.279,.279,.279,gold,'brass');
 const g=new T.PlaneGeometry(4.14,2.76,38,18),p=g.attributes.position;
 function cloth(x,y){return .24*Math.sin(x*2.18+y*.24)*x/4.14}
 for(let j=0;j<p.count;j++){
  let x=p.getX(j)+2.07,y=p.getY(j);p.setXYZ(j,-x,y-x*.116,cloth(x,y))
 }
 g.computeVertexNormals();add(g,0xd52226,0,16.667,35.39,1,1,1,'silk');
 for(let [x,y,r] of [[.687,.69,.417],[1.381,1.102,.14],[1.673,.83,.14],[1.673,.416,.14],[1.381,.138,.14]]){
   const a=r>.3?0:Math.atan2(.687-x,.69-y);
   const pts=Array.from({length:10},(_,i)=>[x+Math.sin(a+i*pi/5)*r*(i%2?.382:1),y+Math.cos(a+i*pi/5)*r*(i%2?.382:1)]);
   for(let sign of [-1,1]){
     const vertices=[];
     for(let i=0;i<10;i++)for(let [u,v] of [[x,y],pts[i],pts[(i+1)%10]])vertices.push(-u,16.667+v-u*.116,35.39+cloth(u,v)+sign*.037);
     const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.computeVertexNormals();
     add(g,0xffce38,0,0,0,1,1,1,'silk')
   }
 }
}
function pillar(x){
 group(x,2.79,25.61,0,()=>{
  for(let i=0;i<3;i++)box(0,.271+i*.469,0,4.779-i*.541,.474,4.779-i*.541,stone);
  for(let [h,rb,rt,y] of [[.48,1.53,1.46,1.648],[.54,1.321,.931,2.11],[7.783,.718,.604,6.218],[.453,.972,1.092,10.312],[.227,1.241,1.241,10.616]]){
     cyl(0,y,0,rb,h,sill,rt,32)
  }
  const helical=Array.from({length:66},(_,i)=>[.689*Math.sin(i*.417),2.379+i*.113,.689*Math.cos(i*.417)]);
  tube(helical,.114,mid,'limestone',139,7);
  for(let s of [-1,1]){
    tube([[0,8.534,0],[1.199*s,8.889,0],[1.832*s,9.412,0],[1.674*s,9.877,0],[1.315*s,9.639,0]],.18,pearl,'limestone',20);
    ball(s*.442,11.025,0,.82,.985,.779,sill)
  }
  ball(0,11.693,0,1.02,1.062,1.047,pearl)
 })
}
export function landscape(){
 section('06 · 建筑底座');
 base(-2.583,1.11,.982,0x8c7960);
 base(-2.369,.181,.995,0xa98951);
 base(-.19,1.98,1,0xd3c9b4);
 base(-.027,.125,1,0xe2dcd0);
 // Parterre, roads through the bridge bays, and perimeter planting.
 for(let sign of [1,-1]){
   group(0,0,0,0,()=>{
    box(sign*42.76,.214,25.762,14.704,.461,8.97,mid);
    box(sign*42.76,.515,25.762,14.929,.194,9.095,pearl);
    box(sign*42.76,.714,25.762,14.218,.27,8.582,0x647b32,'leaf');
    for(let j=0;j<15;j++)for(let k=0;k<3;k++){
      crown(sign*(36.01+j*.947),.927,22.698+3.03*k,1.862,1.076,2.238,choose([0x6e8743,0x887847,0x8da74a]))
    }
    for(let j=0;j<8;j++)crown(sign*(36.53+j*1.803),1.17,29.68,1.97,.773,1.083,choose([0xb0494f,0xd06655]));
    group(sign*42.779,1.699,26.137,0,()=>{
     // Characters cut into the sloped garden beds.
     const text=sign<0?'求实':'开拓';
     lettering(text,0,0,0,3.153,6.062,0xb2b84a,'hedgeText',.531)
    });
    pillar(sign*31.733);
    for(let j=0;j<8;j++){
      const z=-20.48+10.39*j;
      box(sign*72.25,.015,z,16.88,.043,10.39,road,'ground');
      box(sign*72.25,.046,z,.173,.021,4.9,pearl,'lines')
    }
    for(let x of [63.78,80.76])box(x*sign,.121,15.893,.391,.268,83.27,stone);
    box(72.25*sign,.015,-28.71,16.88,.043,5.8,road,'ground');
    const right=sign>0;
    const bend=(r,y,w,d,c,k)=>arc(sign*50.25,57.53,r,right?0:-pi/2,right?pi/2:0,y,w,d,c,k,38);
    bend(22,.018,16.88,.065,road,'ground');
    bend(30.41,.121,.37,.265,stone,'lines');
    bend(13.59,.121,.37,.265,stone,'lines');
    for(let j=1;j<4;j++){
      const a=j*.366;
      box(sign*(50.25+22*Math.sin(a)),.057,57.53+22*Math.cos(a),3.483,.02,.169,pearl,'lines',0,a*sign)
    }
    for(let j=-6;j<=6;j++)box(sign*(72.25+j*1.142),.056,43.8,.57,.028,3.63,sill,'lines');
    for(let [x,z,w,d] of [[101,53,34,24],[125,50,9,15],[42,-23.88,35,6],[103,-7,34,10],[48,49,13,12]]){
     box(x*sign,.119,z,w+.648,.263,d+.648,mid);
     box(x*sign,.283,z,w,.314,d,0x8fa952,'ground');
     for(let k=0;k<Math.round(w/2.4);k++){
       for(let f of [-1,1])crown((x-w/2+1.18+k*2.37)*sign,.737,z+f*(d/2-.76),2.814,1.42,1.82,choose(darkleaf))
     }
    }
    for(let i=0;i<5;i++){
      tree(sign*(87.11+i*7.39),46.831+random()*1.54,7.1+random()*3);
      tree(sign*(87.55+i*6.674),59.449+random()*2.13,7.7+random()*2.31);
      tree(sign*(86.82+i*7.81),-6.96,6.9+random()*2.7);
      tree(sign*(27.52+i*7.702),-24.07,6.6+random()*2.156)
    }
    for(let k=0;k<3;k++){
      tree(sign*124.968,44.26+6.019*k,7.327+2.184*random());
      tree(sign*(44.31+3.951*k),49.81,6.744+2.43*random());
    }
    for(let i=0;i<8;i++){
     let a=.46+.197*i;if(a>1.3&&a<1.85)continue;
     const x=56.12*Math.sin(a)*sign,z=C+54.18*Math.cos(a);
     cyl(x,.155,z,2.78,.369,concrete,2.78,28);
     cyl(x,.371,z,2.46,.26,0x718747,2.46,28,'ground');
     tree(x,z,6.371+random()*1.699);
    }
    for(let i=0;i<8;i++){
      const s=sign*(87.241+i*5.254);
      bay(s,3.282,()=>{
       box(0,.426,0,5.352,.891,2.641,edge);
       box(0,.941,0,5.345,.176,2.802,stone);
       for(let j=-1;j<=1;j++)crown(j*1.69,1.478,0,2.612,1.958,2.114,choose(darkleaf))
      })
    }
    for(let [x,z] of [[54.97,26.45],[25.88,32.779],[83,39.69],[83,60.723],[102,38.419],[41.137,118.481],[22.447,131.863],[54.548,98.695],[55.453,47.479]])lamp(sign*x,z);
    for(let x of [19.04,26.794]){
      for(let j=0;j<9;j++)cyl(x*sign,3.29-j*.33,21.603+j*.751,.05,1.033,iron,.05,8,'steel');
      for(let h of [3.317,3.79])rod([x*sign,h,21.603],[x*sign,h-2.639,27.611],.052,iron,'steel')
    }
   })
 }
 garden();flag()
}
