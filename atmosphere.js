// High-altitude light and its reflection are driven by the same clock.
// Only the distant image is rendered at reduced resolution. The tree is full size.
(() => {
'use strict';
const vertex=`#version 300 es
out vec2 uv;
void main(){
 vec2 v=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);
 uv=vec2(v.x,1.-v.y);
 gl_Position=vec4(v*2.-1.,0.,1.);
}`;
const frag=`#version 300 es
precision highp float;
in vec2 uv;
out vec4 col;
uniform float T,aspect,base;
uniform int mode;
uniform sampler2D coast,lights,field;
float n(vec2 q){return texture(field,q/256.).r;}
float sq(float x){return x*x;}
float saturate(float a){return clamp(a,0.,1.);}
float ridge(float x,float time){
 return .205+.051*sin(x*7.8+.55*time)+.043*cos(x*14.-.23*time+.4)
       +.022*sin(x*22.+.42*time)+.021*(n(vec2(x*18.1+.19*time,16.))-.5);
}
vec3 sky(vec2 p){
 float x=(p.x-.5)*clamp(.65*aspect,.75,1.23)+.53;
 float t=T*.72;
 float skyNoise=.57*n(vec2(x*6.+t*.04,p.y*7.))+.26*n(vec2(x*13.-t*.07,p.y*15.))+.17*n(vec2(x*29.,p.y*39.));
 vec3 night=mix(vec3(.007,.022,.071),vec3(.087,.162,.31),smoothstep(.02,.60,p.y));
 night+=vec3(.048,.118,.135)*exp(-sq((p.y-.485)/.125))*(.48+skyNoise*.8);
 night+=vec3(.014,.025,.051)*skyNoise;
 vec3 a=vec3(0.);
 float arch=ridge(x,t);
 float thickness=.94+.20*cos(x*9.+.23*t);
 float amount=(.397+.603*smoothstep(.3,6.63,T))*(.70+.24*cos(x*11.-t*.27));
 for(int j=0;j<14;j++){
   float f=float(j)/13.;
   float s=x+.11*f+.055*f*sin(t*.44+6.*x)+.068*(arch-p.y)*sin(x*12.+t*.4);
   float low=ridge(s,t)+.081*f;
   float height=low-p.y;
   float sheet=smoothstep(-.008,.024,height)*exp(-max(0.,height)*(10.+f*3.));
   float stripe=n(vec2(s*89.-t*1.38,2.3+t*.39));
   float stripe2=n(vec2(s*384.+.8*t,t*.18));
   float curtain=(.26+.68*stripe+.34*stripe2)*(.49+.72*n(vec2(s*24.-.5*t,3.)));
   vec3 color=mix(vec3(.045,.87,.51),vec3(.07,.46,.94),smoothstep(.02,.19,height+.08*sin(7.*s+t*.4)));
   color=mix(color,vec3(.52,.27,.83),smoothstep(.10,.24,height)*.68);
   a+=sheet*curtain*color*(.117-.059*f);
 }
 float crease=ridge(x*.81+.25,-t*.65)-.092-p.y;
 a+=vec3(.055,.32,.35)*(.21+n(vec2(68.*x+.6*t,t*.14)))*smoothstep(-.02,.03,crease)*exp(-abs(crease)*11.);
 a+=vec3(.022,.099,.071)*exp(-sq((arch-p.y-.041)/.157));
 return night+a*amount*thickness+vec3(.045,.019,.072)*exp(-sq((p.y-.415)/.16))*(.4+skyNoise);
}
vec3 reflection(vec2 p){
 float depth=uv.y;
 float x=(p.x-.5)*aspect;
 float v=pow(depth,.78);
 vec2 st=vec2(x*26.,v*95.);
 float swell=n(st*.31+vec2(.22,-.72)*T)-.5;
 float chop=n(st+vec2(-.8,-1.3)*T+swell)-.5;
 float flick=n(st*vec2(1.86,3.07)+T*vec2(1.22,-1.6))-.5;
 float wave=(swell*.78+chop*.62+flick*.48);
 float radial=length(vec2(x,(p.y-base)*5.2));
 float rings=sin(70.*radial-T*6.2)*exp(-radial*2.55);
 float dy=(.005+.091*v)*wave+.012*rings;
 float dx=(.002+.022*depth)*(chop+.38*swell)/aspect;
 float horizon=.625;
 float y=max(0.,horizon-(p.y-horizon)*1.57+dy);
 vec3 a=texture(coast,vec2(p.x+dx,y)).rgb;
 a+=texture(coast,vec2(p.x+dx*.8,y+depth*.012)).rgb;
 a+=texture(coast,vec2(p.x-dx*.37,y-depth*.008)).rgb;
 a*=vec3(.17,.204,.22)*(1.-.42*depth);
 a+=vec3(.006,.021,.042)*(.97+wave);
 float distanceFromTree=p.y-base;
 float mirror=base-(distanceFromTree*1.96)+dy*1.63;
 vec3 b=texture(lights,vec2(p.x-dx,mirror)).rgb*.56;
 b+=texture(lights,vec2(p.x+dx*.36,mirror-.03*flick)).rgb*.32;
 b+=texture(lights,vec2(p.x+dx,mirror+.04*chop)).rgb*.23;
 a+=b*smoothstep(-.014,.064,distanceFromTree)*(.48+.72*wave);
 float dust=smoothstep(.37,.75,chop+.61*flick)*(.23+.38*v);
 a+=vec3(.11,.25,.32)*dust*(.43+.76*max(b.r,a.g));
 a+=vec3(.035,.075,.129)*exp(-sq(x/.27)-sq(distanceFromTree/.093))*(.66+rings*.24);
 return a;
}
void main(){
 vec3 light=mode==0?sky(vec2(uv.x,.652*uv.y)):reflection(vec2(uv.x,.625+.375*uv.y));
 col=vec4(light,1.);
}`;
function paintAtmosphere(){
 const c=document.createElement('canvas');
 const gl=c.getContext('webgl2',{antialias:false,alpha:false,depth:false,stencil:false});
 if(!gl)return null;
 const program=gl.createProgram();
 function attach(src,type){
  const shader=gl.createShader(type);gl.shaderSource(shader,src);gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
  gl.attachShader(program,shader)
 }
 attach(vertex,gl.VERTEX_SHADER);attach(frag,gl.FRAGMENT_SHADER);
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);
 const loc=name=>gl.getUniformLocation(program,name);
 const slots=['coast','lights','field'].map((name,i)=>{
    const tex=gl.createTexture();gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.uniform1i(loc(name),i);
    for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,i===2?gl.REPEAT:gl.CLAMP_TO_EDGE);
    for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    return tex
 });
 let d=3271;
 const field=Uint8Array.from({length:65536},()=>((d=Math.imul(1664525,d)+1013904223)>>>24));
 gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,256,256,0,gl.RED,gl.UNSIGNED_BYTE,field);
 const time=loc('T'),aspect=loc('aspect'),level=loc('base'),layer=loc('mode');
 function stamp(g,{w,h,t,base},light){
   const mul=Math.min(1,1280/w,1050/h);
   const W=Math.round(w*mul),H=Math.round(h*mul*.652);
   if(W!==c.width||H!==c.height){c.width=W;c.height=H}
   const view=light?Math.ceil(H*.375/.652):H;
   gl.viewport(0,0,W,view);
   gl.uniform1i(layer,light?1:0);gl.uniform1f(aspect,w/h);gl.uniform1f(time,t);gl.uniform1f(level,base/h);
   if(light){
     const layers=[g.canvas,light];
     for(let i=0;i<2;i++){
       gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,slots[i]);
       gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,layers[i]);
     }
   }
   gl.drawArrays(gl.TRIANGLES,0,3);
   const y=light?Math.floor(h*.625):0;
   g.drawImage(c,0,H-view,W,view,0,y,w,light?h-y:Math.ceil(h*.652))
 }
 return stamp
}
let mirrorPlate;
function flat(g,{t,w,h,base},light){
 if(light){
   const img=mirrorPlate||(mirrorPlate=document.createElement('canvas'));
   if(img.width!==w||img.height!==Math.ceil(h*.63)){img.width=w;img.height=Math.ceil(h*.63)}
   img.getContext('2d').drawImage(g.canvas,0,0);
   g.fillStyle='#061126';g.fillRect(0,h*.625,w,h*.375);g.save();
   for(let i=0;i<86;i++){
     const v=i/86,q=.625+v*.375;
     const s=w*.008*Math.sin(1.91*i-t)*v;
     g.globalAlpha=.48-v*.27;
     g.drawImage(img,0,(.625-.59*v)*h,w,h/86,s,q*h,w,.375*h/86+1);
     if(q*h>base){g.globalAlpha=.19;g.drawImage(light,0,2*base-q*h,w,h/86,s,q*h,w,.375*h/86+1)}
   }
   g.restore();return
 }
 const a=g.createLinearGradient(0,0,0,h*.64);
 for(const [p,k] of [[0,'#051127'],[.23,'#0c4a55'],[.42,'#0a2744'],[.84,'#2c4661'],[1,'#081931']])a.addColorStop(p,k);
 g.fillStyle=a;g.fillRect(0,0,w,h)
}
window.makeAtmosphere=()=>{try{return paintAtmosphere()||flat}catch(e){console.warn(e.message);return flat}};
})();
