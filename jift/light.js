import * as T from './three.module.js';
export const twilight={value:0};
function lightMaterial(mat){
 const k=mat.name;
 if(k==='silk'||k==='brass')mat.side=T.DoubleSide;
 const stone=['limestone','column','dome','rib','brass','steel','tile','lines','glass'].includes(k);
 mat.customProgramCacheKey=()=>k;
 mat.onBeforeCompile=shader=>{
   shader.uniforms.dusk=twilight;
   shader.vertexShader='varying vec3 wp;\n'+shader.vertexShader.replace('#include <project_vertex>',`
     vec4 pm = vec4(transformed,1.);
     #ifdef USE_INSTANCING
       pm=instanceMatrix*pm;
     #endif
     wp = (modelMatrix*pm).xyz;
     #include <project_vertex>`);
   let detail='';
   if(k==='glass')detail=`
     vec3 n=normalize(inverseTransformDirection(normal,viewMatrix));
     float reflected = reflect(normalize(wp-cameraPosition),n).y;
     float f=clamp(.24+.55*reflected+.23*sin(wp.y*.41+wp.x*.025),.04,.82);
     float horizon=smoothstep(11.,25.,wp.y+.85*sin(.3*wp.x)+2.2*cos(.44*wp.x));
     float blind=abs(sin(29.*wp.y));
     vec3 tint=mix(diffuseColor.rgb*.35,vec3(.245,.465,.599),f*f*.79+.19*horizon);
     tint+=vec3(.046,.054,.06)*smoothstep(.94,1.,sin(wp.x*.65+.98*wp.y))*.36;
     tint*=.953+.047*blind;
     float lights=step(.255,fract(sin(floor(wp.y/3.52)*71.12+floor((wp.x+152.)/6.1)*42.33)*123.123));
     vec3 room=mix(vec3(.129,.437,.708),vec3(.89,.674,.365),step(.786,fract(diffuseColor.g*9.483)));
     outgoingLight=mix(.19*outgoingLight+tint*(.74+.011*wp.y),room*(lights*.49+.065)*(.84+.16*cos(wp.y*2.7)),dusk);
   `;
   if(['limestone','rib','column','lines','dome','steel'].includes(k))detail=`
     float arcX=244.*atan(wp.x,244.-wp.z);
     float floorY=max(0.,wp.y-2.7);
     float spot=pow(abs(cos(arcX*0.714)),6.);
     float cone=pow(max(.0,1.-floorY/32.),1.6)*(.16+spot*.96);
     float edge=smoothstep(22.,27.5,wp.y)*.26;
     float lit=mix(cone+edge,.85,step(30.,wp.y));
     if(wp.z>13.5&&abs(wp.x)<60.)lit=.056+exp(-pow(abs(abs(wp.x)-31.72)*.54,2.))*.74;
     ${k==='column'?'lit=.13+.86*pow(max(0.,1.-floorY/24.),2.)+.42*smoothstep(23.,27.,wp.y);':''}
     ${k==='dome'?'lit=clamp((44.-wp.y)*.214,.04,1.35);':''}
     outgoingLight+=dusk*diffuseColor.rgb*vec3(1.22,.556,.147)*max(0.,lit);
     if(abs(wp.x)<22.&&wp.y<29.&&wp.z>-2.)outgoingLight*=.73+.27*smoothstep(0.,1.52,abs(wp.y-27.47));
   `;
   if(k==='lamp')detail='outgoingLight+=vec3(1.,.73,.29)*dusk*1.4;';
   if(k==='brass')detail='outgoingLight+=diffuseColor.rgb*vec3(1.21,.851,.31)*(.24+1.56*dusk);';
   if(k==='tile'||k==='ground')detail=`
     if(wp.y>-.1&&diffuseColor.r>.39){
      vec2 p=wp.xz/vec2(1.73,1.14);
      vec2 d=abs(fract(p-.5)-.5)/max(fwidth(p),vec2(.0001));
      float lines=clamp(min(d.x,d.y),0.,1.);
      outgoingLight*=.915+.085*lines;
      float contact=abs(length(vec2(wp.x,244.-wp.z))-253.);
      outgoingLight*=.77+.23*smoothstep(8.88,14.97,contact);
      float wash=exp(-abs(wp.z-26.)*.069)*exp(-abs(wp.x)*.034);
      vec2 u=vec2(abs(wp.x),wp.z);
      float ao1=length(max(abs(u-vec2(101.,53.))-vec2(17.,12.),0.));
      float ao2=length(max(abs(u-vec2(42.76,25.76))-vec2(7.41,4.6),0.));
      float ao3=length(max(abs(u-vec2(0.,14.32))-vec2(29.,13.55),0.));
      float ao4=length(max(abs(u-vec2(48.,49.))-vec2(6.5,6.),0.));
      float ao5=abs(length(u-vec2(0.,83.))-44.);
      float ao=min(min(ao1,ao2),min(min(ao3,ao4),ao5));
      if(wp.y<.15)outgoingLight*=.6+.4*smoothstep(-.39,2.,ao);
      if(wp.y>2.7)outgoingLight*=.61+.39*smoothstep(-.1,1.45,length(max(abs(u-vec2(0.,7.2))-vec2(9.91,7.48),0.)));
      outgoingLight+=vec3(.29,.19,.086)*wash*dusk;
     }
   `;
   shader.fragmentShader='uniform float dusk; varying vec3 wp;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
     ${detail}
     ${stone?'outgoingLight*=.81+.19*smoothstep(.0,3.9,wp.y);':''}
     float grain=fract(52.982*.999*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
     outgoingLight*=.982+.036*grain;
     #include <opaque_fragment>`);
 }
}
export function lighting(scene,mats,renderer){
 for(let m of Object.values(mats))lightMaterial(m);
 renderer.shadowMap.enabled=true;
 renderer.shadowMap.type=T.PCFSoftShadowMap;
 renderer.shadowMap.autoUpdate=false;
 renderer.shadowMap.needsUpdate=true;
 const sun=new T.DirectionalLight(0xffebcc,2.69),sky=new T.HemisphereLight(0xecf5ff,0xe3d3b8,1.92);
 const fill=new T.DirectionalLight(0xe2efff,.51);
 fill.position.set(26,46,-67);
 sun.position.set(-94,147,136);sun.target.position.set(0,0,32);
 sun.castShadow=true;
 const high=innerWidth>770;
 sun.shadow.mapSize.setScalar(Math.min(renderer.capabilities.maxTextureSize,high?4096:2048));
 Object.assign(sun.shadow.camera,{left:-156,right:156,top:130,bottom:-105,near:30,far:414});
 sun.shadow.camera.updateProjectionMatrix();
 sun.shadow.bias=-.000083;sun.shadow.normalBias=.076;
 scene.add(sun,sun.target,sky,fill);
 // Soft contact under the cut edge of the architectural maquette.
 const sheet=document.createElement('canvas');sheet.width=1536;sheet.height=1024;
 const ctx=sheet.getContext('2d');
 ctx.setTransform(4,0,0,4,768,512-4*52);
 ctx.beginPath();ctx.moveTo(-121,-32);ctx.lineTo(121,-32);ctx.bezierCurveTo(140,-32,144,-26,144,-9);ctx.lineTo(144,46);
 ctx.bezierCurveTo(144,74,108,74,79,91);ctx.bezierCurveTo(52,108,49,137,0,137);
 ctx.bezierCurveTo(-49,137,-52,108,-79,91);ctx.bezierCurveTo(-108,74,-144,74,-144,46);
 ctx.lineTo(-144,-9);ctx.bezierCurveTo(-144,-26,-140,-32,-121,-32);ctx.closePath();
 for(let blur of [2,8,18,36,68]){
   ctx.filter='blur('+blur+'px)';ctx.fillStyle='rgba(0,0,0,'+(blur>8?.135:.19)+')';ctx.fill()
 }
 const contact=new T.Mesh(new T.PlaneGeometry(384,256),new T.MeshBasicMaterial({transparent:true,map:new T.CanvasTexture(sheet),depthWrite:false,color:0x4a4334}));
 contact.rotation.x=-Math.PI/2;contact.position.set(1.27,-4.31,51.63);scene.add(contact);
 const nightColor=new T.Color(0xaec5ff),sunColor=sun.color.clone(),skyColor=sky.color.clone();
 return t=>{
   twilight.value=t;sun.color.lerpColors(sunColor,nightColor,t);sky.color.lerpColors(skyColor,nightColor,t);
   sun.intensity=2.48-2.21*t;sky.intensity=1.929-1.585*t;fill.intensity=.467-.29*t;
   contact.material.opacity=.72+.28*t
 }
}
