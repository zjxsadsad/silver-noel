// A collection of three-dimensional ice needles, each with a fixed address on the tree.
// A single vertex animation carries them through the burst, whirlpool and light-up.
(() => {
'use strict';
const {min,max,sqrt,pow,sin,cos,PI,floor}=Math,TAU=2*PI;
const clamp=x=>min(1,max(0,x)),ease=x=>(x=clamp(x),x*x*(3-2*x));
function build(){
 let seed=271225;
 const rnd=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
 const fuzz=()=>rnd()+rnd()+rnd()-1.5;
 const items=[],sprigs=[];
 function add(r,a,y,kind,size,lum,tint,edge){
  const x=r*cos(a),z=r*sin(a);
  items.push(x,y,z,kind,size,lum,tint,edge,rnd(),rnd(),rnd(),rnd());
  if(!kind&&edge>.59&&rnd()<.012)sprigs.push([x,y,z,rnd(),rnd()])
 }
 // Arched boughs. Each has a central filament and two fans of tapering shoots.
 for(let j=1;j<=19;j++){
  const k=j/19,end=.019+.969*k**1.18,boughs=9+floor(k*32);
  for(let b=0;b<boughs;b++){
   const theta=(b/boughs+.008*fuzz()+j*.382)*TAU,twist=.145+fuzz()*.17;
   const reach=(.011+.426*end**.94)*(.915+.119*rnd());
   const low=end+(.006+.010*k)*fuzz(),slope=(.038+.124*k)*(.81+.27*rnd());
   const scatter=.003+.006*k;
   for(let i=0;i<196+floor(84*k);i++){
    const leaf=i%12,sgn=i%2?1:-1;
    const u=leaf<2?rnd():.124+(floor(i/12)+rnd()*.49)/24*.765;
    const n=leaf<2?0:rnd();
    const s=.15+(.848*u)+n*(.19-.11*u);
    const a=theta+twist*s+sgn*(.098-.049*u+.06*(1-k))*n+fuzz()*.014;
    const r=reach*s+fuzz()*scatter*(.26+n);
    const y=low-slope*(1-s**1.15)+.006*sin(a*5+u*4)-n*(.007+.011*k)+fuzz()*(.0018+.002*k);
    add(r,a,y,0,1.07+1.39*rnd()+rnd()**9*2.08,(.073+.395*s*s+.271*n*n)*(.55+.68*rnd()),.04+.8*rnd(),s)
   }
  }
 }
 for(let i=0;i<17000;i++){
   const f=sqrt(rnd()),r=(.016+.4*f)*sqrt(rnd()),a=rnd()*TAU;
   add(r,a,f*.97+.015,0,1.1+rnd()**4*3.5,.085+.16*rnd(),rnd(),rnd())
 }
 // Gold beads suspended between branch tips.
 for(let i=0;i<10650;i++){
   const f=(i+rnd())/10650,a=f*TAU*7.65+.55;
   const y=.015+.958*f+.012*sin(5*a)*(.2+f)+fuzz()*.004;
   add(.014+.431*f**.962+.004*fuzz(),a,y,1,i%19===0?5.6:1.7+rnd()*1.65,.42+.56*rnd(),rnd(),f)
 }
 for(let i=0;i<17500;i++){
   const a=rnd()*TAU,r=i%3===1?.473+fuzz()*.007:.64*rnd()**.8;
   add(r,a,1.017+fuzz()*.006,2,.91+1.51*rnd(),(.062+.24*rnd())*(i%3===1?1:.57),rnd(),r)
 }
 return {data:new Float32Array(items),sprigs}
}
const VS=`#version 300 es
precision highp float;
layout(location=0) in vec4 a;
layout(location=1) in vec4 b;
layout(location=2) in vec4 seed;
uniform vec2 resolution,origin;
uniform float H,T,rot,hot,scale;
out vec3 ink;
out float glitter;
const float TAU=6.2831853;
float sq(float v){return v*v;}
void main(){
 float x=a.x,y=a.y,z=a.z,k=b.x,power=b.y;
 float az=seed.x*TAU;
 float blink=pow(max(0.,sin((1.26+seed.z*1.32)*T+seed.w*432.)),19.);
 float twinkle=.67+.16*sin(T*3.02+seed.z*982.)+blink*1.26;
 float light=smoothstep(4.94,6.32,T+y*1.11);
 float ring=0.;
 float wake=0.;
 if(a.w<1.5){
   float gather=smoothstep(4.1+.4*seed.w,4.96+seed.y*.56+.24*(1.-y),T);
   if(T<5.82){
     float burst=smoothstep(2.88+.19*seed.z,3.77+seed.y*.26,T);
     float splash=smoothstep(3.30+seed.z*.42,4.18+.17*seed.w,T);
     float r=sqrt(seed.z);
     float a1=az+T*.58+gather*4.7;
     float d=burst*(.37+.96*seed.y);
     float v=seed.w*2.-1.;
     float r1=d*sqrt(max(0.,1.-v*v));
     vec3 spray=vec3(cos(a1)*r1,(.39+.63*v)*burst,sin(a1)*r1);
     float f=fract(seed.x*946.);
     ring=.5+.5*sin(51.*r+T*4.5+2.*a1);
     float radius=(.79*r+.039*ring)*(1.-.69*gather);
     vec3 whirl=vec3(cos(a1)*radius,.894-.26*gather+.043*(f-.5)+.027*ring,sin(a1)*radius);
     vec3 pos=mix(mix(spray,whirl,splash),a.xyz,gather);
     x=pos.x;y=pos.y;z=pos.z;
     power=mix((.087+.181*ring+.34*blink)*(.53+.47*splash),power,gather)
        *smoothstep(2.932+.10*seed.z,3.32,T);
     k*=1.+.57*burst*(1.-splash)+.53*(1.-gather)*ring;
     wake=(1.-gather)*splash;
   }
   float zz=x*sin(rot)+z*cos(rot);
   x=x*cos(rot)-z*sin(rot);z=zz;
   float front=clamp(.5+z/(.07+.81*abs(y)),0.,1.);
   float signal=smoothstep(5.18,6.41,T+a.y*1.22);
   if(a.w<.5){
     power*=mix(.34,1.33,front)*(.31+.69*light+.73*wake);
     power*=.9+.34*smoothstep(.6,.98,a.y)+.47*hot+.55*exp(-sq((a.y-1.+mod(.44*(T+1.),1.81))/.051));
     k*=.92+.22*front;
   }else{
     power*=signal*smoothstep(.19,.75,front)*(.85+hot*.44);
     k*=1.+.33*exp(-sq((b.w-fract(T*.28))/.061));
   }
 }else{
   float angle=rot*.62+.08*sin(seed.y);
   float zz=x*sin(angle)+z*cos(angle);x=x*cos(angle)-z*sin(angle);z=zz;
   power*=smoothstep(3.74,5.1+seed.z,T)*(1.-smoothstep(.42,.63,b.w));
 }
 vec2 p=vec2(x*(1.+z*.158),y+z*mix(.233,.047+.087*y,1.-wake));
 if(a.w>1.5)p.y=y+z*.091;
 gl_Position=vec4((origin+H*p)/resolution*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
 vec3 frost=mix(vec3(.4,.625,.95),vec3(.928,.985,1.),b.z);
 frost=mix(frost,vec3(1.,.86,.58),smoothstep(.46,1.0,1.-a.y)*.74);
 if(a.w>.5&&a.w<1.5)frost=mix(vec3(1.,.51,.13),vec3(1.,.915,.61),b.z);
 if(a.w>1.5)frost=mix(vec3(.47,.77,1.),vec3(.94,.95,.87),b.z);
 float size=k*scale;
 glitter=step(.989,seed.w)*blink;
 ink=frost*power*twinkle*min(1.,size*size);
 gl_PointSize=clamp(size*(1.+.48*blink)+glitter*5.6*scale,1.,28.);
 if(power<.004)gl_Position=vec4(-4.,-4.,0.,1.);
}`;
const FS=`#version 300 es
precision highp float;
in vec3 ink;
in float glitter;
out vec4 pixel;
void main(){
 vec2 p=abs(gl_PointCoord-.5)*2.;
 float a=dot(p,p);
 float core=exp(-a*4.55)+.12*max(0.,1.-a);
 float rays=glitter*max(0.,1.-length(p))*exp(-min(p.x,p.y)*26.);
 pixel=vec4(ink*(core+rays),1.);
}`;
const quad=`#version 300 es
out vec2 uv;
void main(){
 uv=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);
 gl_Position=vec4(uv*2.-1.,0.,1.);
}`;
const BLUR=`#version 300 es
precision highp float;
uniform sampler2D source;
uniform vec2 delta;
in vec2 uv;
out vec4 pixel;
void main(){
 vec3 c=texture(source,uv).rgb*.227027;
 c+=texture(source,uv+1.384615*delta).rgb*.316216;
 c+=texture(source,uv-1.384615*delta).rgb*.316216;
 c+=texture(source,uv+3.230769*delta).rgb*.070270;
 c+=texture(source,uv-3.230769*delta).rgb*.070270;
 pixel=vec4(c,1.);
}`;
const GLOW=`#version 300 es
precision highp float;
uniform sampler2D stars,haze,cloud;
in vec2 uv;
out vec4 pixel;
void main(){
 vec3 s=texture(stars,uv).rgb;
 vec3 b=texture(haze,uv).rgb;
 vec3 m=texture(cloud,uv).rgb;
 vec3 radiance=s*1.16+b*vec3(.66,.72,.83)+m*vec3(.56,.64,.79);
 vec3 c=vec3(1.)-exp(-radiance);
 pixel=vec4(c*1.23,1.);
}`;

function gpu(canvas,g,data){
 const shader=(type,src)=>{
   const sh=g.createShader(type);g.shaderSource(sh,src);g.compileShader(sh);
   if(!g.getShaderParameter(sh,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(sh));
   return sh;
 };
 function program(vertex,fragment){
   const target=g.createProgram();
   g.attachShader(target,shader(g.VERTEX_SHADER,vertex));g.attachShader(target,shader(g.FRAGMENT_SHADER,fragment));
   g.linkProgram(target);if(!g.getProgramParameter(target,g.LINK_STATUS))throw Error(g.getProgramInfoLog(target));
   const loc={};for(let i=0;i<g.getProgramParameter(target,g.ACTIVE_UNIFORMS);i++){
     const field=g.getActiveUniform(target,i);loc[field.name]=g.getUniformLocation(target,field.name)
   }
   return {target,loc};
 }
 const particle=program(VS,FS),blur=program(quad,BLUR),glow=program(quad,GLOW);
 const vao=g.createVertexArray();g.bindVertexArray(vao);
 const buffer=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,buffer);g.bufferData(g.ARRAY_BUFFER,data,g.STATIC_DRAW);
 for(let i=0;i<3;i++){g.enableVertexAttribArray(i);g.vertexAttribPointer(i,4,g.FLOAT,false,48,16*i)}
 g.bindVertexArray(null);
 function target(){
   const tex=g.createTexture(),fb=g.createFramebuffer();
   g.bindTexture(g.TEXTURE_2D,tex);
   for(const p of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,p,g.CLAMP_TO_EDGE);
   for(const p of [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,p,g.LINEAR);
   g.bindFramebuffer(g.FRAMEBUFFER,fb);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,tex,0);
   return {tex,fb,w:0,h:0}
 }
 const base=target(),a=target(),b=target(),u=target(),v=target();
 function size(o,w,h){
   o.w=max(1,floor(w));o.h=max(1,floor(h));g.bindTexture(g.TEXTURE_2D,o.tex);
   g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,o.w,o.h,0,g.RGBA,g.UNSIGNED_BYTE,null);
 }
 function dest(o){
   g.bindFramebuffer(g.FRAMEBUFFER,o?o.fb:null);g.viewport(0,0,o?o.w:canvas.width,o?o.h:canvas.height)
 }
 function sampler(o,i,name){
   g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,o.tex);g.uniform1i(name,i)
 }
 function soften(source,out,x,y){
   dest(out);sampler(source,0,blur.loc.source);g.uniform2f(blur.loc.delta,x/out.w,y/out.h);g.drawArrays(g.TRIANGLES,0,3);
 }
 return (ctx,{w,h,cx,top,height,t,rot,hot})=>{
   if(base.w!==w||base.h!==h){
     canvas.width=w;canvas.height=h;size(base,w,h);size(a,w*.5,h*.5);size(b,w*.5,h*.5);
     size(u,w*.145,h*.145);size(v,w*.145,h*.145);
   }
   dest(base);g.clearColor(0,0,0,1);g.clear(g.COLOR_BUFFER_BIT);
   g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE);g.useProgram(particle.target);
   const uni=particle.loc;
   g.uniform2f(uni.resolution,w,h);g.uniform2f(uni.origin,cx,top);
   g.uniform1f(uni.H,height);g.uniform1f(uni.T,t);g.uniform1f(uni.rot,rot);g.uniform1f(uni.hot,hot);
   g.uniform1f(uni.scale,max(.37,height/684));
   g.bindVertexArray(vao);g.drawArrays(g.POINTS,0,data.length/12);
   g.bindVertexArray(null);g.disable(g.BLEND);g.useProgram(blur.target);
   soften(base,a,1,0);soften(a,b,0,1);soften(b,u,1.24,0);soften(u,v,0,1.24);
   dest(null);g.useProgram(glow.target);sampler(base,0,glow.loc.stars);sampler(b,1,glow.loc.haze);sampler(v,2,glow.loc.cloud);
   g.drawArrays(g.TRIANGLES,0,3);
   ctx.save();ctx.globalCompositeOperation='lighter';ctx.drawImage(canvas,0,0);ctx.restore()
 }
}

// Lightweight projection for devices with WebGL disabled.
function software(data){
 const colors=['#8ec6ff','#bedfff','#f3fbff','#ffdd90'];
 return(g,{cx,top,height,t,rot,hot})=>{
  const s=sin(rot),c=cos(rot),f=ease((t-4.23)/1.34),out=ease((t-2.96)/.96);
  g.save();g.translate(cx,top);g.scale(height,height);g.globalCompositeOperation='lighter';
  for(let i=0;i<data.length;i+=36){
    let x=data[i],y=data[i+1],z=data[i+2],k=data[i+3],alpha=data[i+5],color=data[i+6];
    const phase=data[i+8]*TAU,v=data[i+10];
    if(k===0){
      if(f<1){
        const radius=(.16+.63*v)*out,fall=ease((t-3.4)/.92);
        x=x*f+cos(phase+t*1.84)*radius*(1-f);z=z*f+sin(phase+t*1.84)*radius*(1-f);
        y=y*f+(1-f)*((.52+(data[i+11]-.5)*.92)*(1-fall)+.88*fall)*out;alpha*=out
      }
    }else if(k===1){alpha*=ease((t+y-5.3)/1.05)}
    else{alpha*=ease((t-3.82)/1.08)}
    const zz=x*s+z*c;x=x*c-z*s;z=zz;
    if(k===2){y+=z*.091;z=0}else alpha*=clamp(.54+z/(.05+.66*y));
    if(alpha<.008)continue;
    const r=data[i+4]/650;
    g.globalAlpha=clamp((.56+.25*sin(phase*133+t*2.33))*alpha*(1+hot*.33));
    g.fillStyle=colors[k===1?3:floor(color*3)];
    g.fillRect(x*(1+z*.158)-r*.5,y+z*(.047+.087*y)-r*.5,r,r)
  }
  g.restore()
 }
}
window.starPine=()=>{
 const b=build(),layer=document.createElement('canvas');
 let engine=software(b.data),mode='canvas';
 try{
   const gl=layer.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:false});
   if(gl){
     engine=gpu(layer,gl,b.data);mode='webgl2';
     layer.addEventListener('webglcontextlost',e=>{e.preventDefault();engine=software(b.data)});
     layer.addEventListener('webglcontextrestored',()=>{engine=gpu(layer,gl,b.data)});
   }
 }catch(e){console.warn('Canvas fallback:',e.message)}
 return {draw:(g,opt)=>engine(g,opt),sprigs:b.sprigs,count:b.data.length/12,mode}
}
})();
