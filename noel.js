(() => {
'use strict';
const $=s=>document.getElementById(s);
const {sin,cos,min,max,sqrt,abs,pow,PI,exp,floor}=Math, TAU=2*PI;
const sat=x=>min(1,max(0,x)),smooth=x=>(x=sat(x),x*x*(3-2*x));
const fade=(start,end,t)=>smooth((t-start)/(end-start));
const film=$('film'),ctx=film.getContext('2d',{alpha:false}),audio=$('score');
const stars=document.createElement('canvas'),fx=stars.getContext('2d',{alpha:false});
const renderMode=new URLSearchParams(location.search).get('render')==='1';
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
let W=0,H=0,dpi=1,compact=false,theta=0,velocity=0,touch=null,flash=-10,shore,stamp;
let active=!reduce,time=reduce?12.5:0,playing=false,muted=true,previous=0,raf=0,ready=false;
let seed=8886;
const rand=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
const flakes=Array.from({length:1840},()=>[rand(),rand(),rand()**2,rand(),rand()*TAU]);
const motes=Array.from({length:1580},()=>[rand()**1.3,rand(),rand(),rand()*TAU]);
const manual=[];
function lamp(rgb,star=false){
 const f=document.createElement('canvas');f.width=f.height=128;
 const g=f.getContext('2d'),r=g.createRadialGradient(64,64,0,64,64,64);
 for(const [p,a] of [[0,1],[.055,.86],[.143,.55],[.31,.28],[.57,.09],[.79,.026],[1,0]])r.addColorStop(p,'rgba('+rgb+','+a+')');
 g.fillStyle=r;g.fillRect(0,0,128,128);
 if(star){
   g.translate(64,64);g.fillStyle='#fffdf5';
   for(let i=0;i<8;i++){
     g.rotate(PI/4);g.beginPath();g.moveTo(-2,0);
     g.quadraticCurveTo(-.5,-5,0,i%2?-61:-23);g.quadraticCurveTo(.5,-5,2,0);g.fill()
   }
   g.beginPath();g.arc(0,0,4,0,TAU);g.fill()
 }
 return f
}
const ice=lamp('148,202,255'),pearl=lamp('231,245,255'),gold=lamp('255,193,110'),aqua=lamp('100,242,226'),glint=lamp('177,218,255',true),sun=lamp('255,221,159',true);
function glow(g,c,x,y,r,a,ry=r){
 if(a<=.002||r<.01||ry<.01)return;
 g.globalAlpha=sat(a);g.drawImage(c,x-r,y-ry,r*2,ry*2)
}
function fit(){
 const rect=film.getBoundingClientRect();
 dpi=renderMode?1:min(2,devicePixelRatio||1,sqrt(3200000/(rect.width*rect.height)));
 W=film.width=stars.width=max(1,Math.round(rect.width*dpi));
 H=film.height=stars.height=max(1,Math.round(rect.height*dpi));
 compact=W/H<=.97;
 shore=window.snowShore(W,H);
 if(ready)render(time)
}
function skyDome(g,{w,h,t,tall,height:L}){
 g.save();g.globalCompositeOperation='lighter';
 const n=tall?526:932;
 for(let i=0;i<n;i++){
   const [u,v,d,s,ph]=flakes[i],x=u*w,y=v*h*.56;
   const a=(.11+.52*s)*(.66+.34*sin(ph+t*(.6+d)))*(1-fade(.34,.57,v*.56));
   const r=max(.55,L*(.001+.0019*d));
   if(i%23)glow(g,i%7?pearl:gold,x,y,r*1.84,a);
   else{glow(g,glint,x,y,r*6,a*.89);glow(g,pearl,x,y,r*1.18,a)}
 }
 for(let j=0;j<3;j++){
   const k=(t+19-[1.4,5.3,10.45][j])%19;
   if(k>1.52)continue;
   const u=k/1.52,x=([.8,.43,1.01][j]-u*.31)*w,y=([.017,.045,-.052][j]+u*.191)*h;
   const a=.72*sin(u*PI)**1.7;
   const gradient=g.createLinearGradient(x,y,x+.127*w,y-.078*h);
   gradient.addColorStop(0,'#e6f6ff');gradient.addColorStop(1,'#94eeff00');
   g.globalAlpha=a;g.strokeStyle=gradient;g.lineWidth=max(.64,.0014*L);
   g.beginPath();g.moveTo(x,y);g.lineTo(x+.127*w,y-.078*h);g.stroke();
   glow(g,pearl,x,y,L*.019,a);glow(g,glint,x,y,L*.028,a*.97)
 }
 g.restore()
}
const cues=[
 [7.05,.767,.271,.132,0],[8.6,.243,.323,.106,1],
 [10.15,.806,.246,.129,2],[10.68,.321,.212,.063,3],
 [11.80,.218,.276,.139,0],[12.17,.705,.18,.064,3],
 [13.35,.766,.285,.155,1],[13.73,.286,.228,.09,2]
];
function fireworks(g,{t,w,h,tall}){
 if(t<6.14)return;
 const tick=(t-6.14)%11.5+6.14;
 for(const [start,px,py,size,color] of cues){
   const age=tick-start;if(age<-.9||age>2.61)continue;
   const x=w*(tall?.5+(px-.5)*1.20:px),y=h*(tall?py*.78:py);
   const radius=min(h*size,w*(tall?size*1.17:.127));
   g.save();g.globalAlpha=(size<.1?.61:.88)*(.19+.81*fade(0,.29,age));if(age<0)g.globalAlpha=.66;window.skyBloom(g,x,y,radius,age,color,floor(start*1613));g.restore()
 }
}
function snow(g,{t,w,h,tall,height:L}){
 const n=tall?770:1420;
 const now=.36+.71*fade(3.03,7.05,t);
 g.save();g.globalCompositeOperation='lighter';
 for(let i=0;i<n;i++){
  const [p,v,d,s,ph]=flakes[flakes.length-i-1];
  const y=((v*1.1+t*(.028+.054*d)+.012*sin(t*.67+ph))%1.1-.05);
  const x=((p*1.14+t*.0022*(1+s)+.027*sin(t*(.38+s*.64)+ph))%1.14-.07);
  const mask=(1-.62*fade(.79,.87,y))*(1-.31*(1-fade(.15,.3,x)));
  const a=(.25+.59*s)*(.74+.26*sin(t*1.3+ph))*now*mask;
  const r=max(.54,L*(.00096+d*.0027));
  if(i%21===1){
    glow(g,pearl,x*w,y*h,r*(3.2+2.7*s),a*.92);
  }else if(i%9===0){
    glow(g,ice,x*w,y*h,r*3,a*.64);glow(g,pearl,x*w,y*h,r*1.23,a)
  }else{
    g.globalAlpha=a;g.fillStyle=i%5?'#e1ecff':'#fff9dd';
    g.beginPath();g.ellipse(x*w,y*h,r*.71,r*(.68+.5*d),.13*sin(ph+t),0,TAU);g.fill()
  }
 }
 g.restore()
}
function comet(u){
 const r=(1-u)**.88*.809*fade(0,.144,u),a=u*TAU*3.21-PI*.66;
 return [cos(a)*r,1.-u+sin(a)*r*.169,sin(a)]
}
function ignition(g,{t,cx,top,height:L,tall}){
 if(t>4.48)return;
 const u=fade(.58,3.12,t),a=1-fade(3.09,3.97,t),scale=tall?.71:1;

 g.save();g.translate(cx,top);g.globalCompositeOperation='lighter';
 function tip(p){const [v,j]=comet(p);return [L*v*scale,L*j]}
 const [px,py]=tip(u);
 for(let i=0;i<3;i++){
   const tail=.409+i*.032;
   g.strokeStyle=['#fffee8','#8dd8ff','#f4b968'][i];g.lineCap='round';
   g.lineWidth=L*[.00253,.00132,.00088][i];
   let [ax,ay]=[px,py];
   for(let k=1;k<=182;k++){
     const p=k/182,j=u-p*tail;if(j<0)break;
     let [xx,yy]=tip(j);
     xx+=L*.007*i*p*sin(j*44+t);yy+=L*.006*i*p*cos(j*35);
     g.globalAlpha=(1-p)**1.22*a*(i===0?1:.65);
     g.beginPath();g.moveTo(ax,ay);g.lineTo(xx,yy);g.stroke();
     ax=xx;ay=yy
   }
 }
 for(let i=0;i<motes.length;i++){
   const [f,q,r,ph]=motes[i],j=u-f*.416;
   if(j<0)continue;
   const [xx,yy]=tip(j),rr=L*(.003+f*r*.035);
   glow(g,i%27===0?glint:i%7?pearl:gold,xx+rr*cos(ph+t),yy+rr*sin(ph+t)+f*f*.081*L,
     L*(.0016+.0038*q)*(i%27?1:3),a*(1-f)*(.81+.5*r))
 }
 const flash=exp(-((t-3.11)**2)/.031);
 const m=a*(.78+.22*cos(t*7.5))+.93*flash;
 glow(g,ice,px,py,L*(.31+.42*flash),.66*m);
 glow(g,pearl,px,py,L*(.088+.14*flash),m);
 glow(g,sun,px,py,L*.117,m);
 glow(g,pearl,px,py,L*.049,1.5*m);
 glow(g,ice,px,py,L*.52,.61*m,L*.011);glow(g,pearl,px,py,L*.28,m,L*.00185);
 if(flash>.008)glow(g,pearl,px,py,L*.034,flash*.78,L*.64);
 g.restore()
}
function waterHalo(g,{cx,base,height:L,t,rot,hot}){
 g.save();g.globalCompositeOperation='lighter';
 const first=1-fade(.6,1.96,t),returning=fade(3.2,4.53,t);
 const shine=exp(-((t-4.25)**2)/.34);
 glow(g,ice,cx,base,L*.89,.26+.38*shine,L*.084);
 glow(g,pearl,cx,base,L*.39,.24+.46*shine,L*.022);
 for(let i=0;i<4;i++){
   const f=(i/4+t*.31)%1,rad=L*(.12+.54*f);
   g.globalAlpha=(1-f)*(.41*first+.13*returning+.16*hot);
   g.strokeStyle='#a0defa';g.lineWidth=max(.57,.00162*L);
   g.beginPath();g.ellipse(cx,base,rad,rad*.105,0,0,TAU);g.stroke()
 }
 for(let i=0;i<192;i++){
   const [p,s,v,ph]=motes[i],r=L*(.13+.52*s),a=ph+t*(.23+.15*p);
   glow(g,i%11?pearl:sun,cx+cos(a)*r,base+sin(a)*.116*r,L*(i%11?.0032:.011),(.32+.46*cos(t+ph)**2)*(.42*first+.69*returning))
 }
 g.restore()
}
function crystalStar(g,{t,cx,top,height:L,hot}){
 const k=fade(6.02,6.49,t);if(!k)return;
 const pulse=exp(-((t-6.47)**2)/.063)+.65*hot;
 const alpha=k*(.87+.13*sin(t*2.73));
 g.save();g.translate(cx,top);g.globalCompositeOperation='lighter';
 glow(g,ice,0,0,L*(.202+.24*pulse),alpha*(.35+.38*pulse));
 glow(g,gold,0,0,L*.078,alpha*.54);
 glow(g,pearl,0,0,L*.034,alpha*.57);
 glow(g,ice,0,0,L*(.28+.68*pulse),.24*alpha+.58*pulse,L*.0066);
 glow(g,pearl,0,0,L*.235,alpha*.49,L*.00178);
 g.rotate(.14*sin(t*.69)+.58*(1-k)-PI/4);
 for(let i=0;i<8;i++){
   const r=(i%2?.046:i%4?.093:.118)*L*k*(1+.41*pulse);
   const step=.0137*L*k;
   g.rotate(PI/4);
   const p=g.createLinearGradient(0,0,0,-r);
   p.addColorStop(0,'#fffdf1');p.addColorStop(.45,i%2?'#ffde9d':'#fffde4');p.addColorStop(1,'#bef7ff10');
   g.globalAlpha=alpha;g.fillStyle=p;g.beginPath();g.moveTo(-step,0);g.quadraticCurveTo(-.0012*L,-.14*r,0,-r);
   g.quadraticCurveTo(.0015*L,-.14*r,step,0);g.fill()
 }
 glow(g,sun,0,0,L*.035,k*.82);
 for(let i=0;i<120;i++){
   const [p,s,q,ph]=motes[i],a=ph+t*.52;
   const r=(.045+.36*s)*L*fade(6.37,7.81,t);
   glow(g,i%7?pearl:sun,r*cos(a),r*sin(a)+r*.4,L*(i%7?.004:.019),k*(1-fade(6.7,7.88+p,t))*.82);
 }
 g.restore()
}
function garlands(g,{t,cx,top,height:L,rot,hot}){
 g.save();g.globalCompositeOperation='lighter';
 for(const [index,turns,tint] of [[0,5.46,'#f5faff'],[1,7.65,'#ffe4a6']]){
   const stop=fade(4.75+.32*index,6.67+.19*index,t);
   let last=null;
   for(let i=0;i<=610*stop;i++){
     const u=i/610,f=1-u;
     const a=rot+f*turns*TAU+(index?.55:-.28+.24*t);
     const z=sin(a),r=index?.014+.431*f**.962:.015+.487*f**.946;
     const y=index?.015+.958*f+.012*sin(5*a)*(.2+f):.007+.981*f+.013*sin(3*a+t)*f;
     const x=cx+L*r*cos(a)*(1+.158*r*z),py=top+L*(y+r*z*(.047+.087*y));
     const strength=.073+.927*fade(-.36,.21,z);
     const a1=fade(0,.014,stop-u)*strength;
     if(last){
       g.strokeStyle=tint;g.globalAlpha=a1*(index?.55:.85);g.lineWidth=max(.65,L*(index?.00121:.00165));
       g.beginPath();g.moveTo(last[0],last[1]);g.lineTo(x,py);g.stroke();
     }
     if(i%(index?7:27)===0){
       const lum=.54+.48*cos(i*2.41+t*2);
       glow(g,index?gold:ice,x,py,L*(index?.012:.008),a1*lum);
       glow(g,index?sun:glint,x,py,L*(index?.0067:.012),a1*lum);
     }
     if(stop<1&&i===floor(610*stop))glow(g,sun,x,py,L*.049,.82);
     last=[x,py]
   }
 }
 const c=cos(rot),s=sin(rot);
 for(const [x,y,z,p,l] of tree.sprigs){
   const depth=x*s+z*c,f=sin(t*(.79+p)+l*188);
   if(depth<0||f<.72)continue;
   const strength=f**21*fade(5.11,6.51,t+y*1.2)*(.82+hot*.6);
   glow(g,l>.7?sun:glint,cx+L*(x*c-z*s)*(1+.158*depth),top+L*(y+depth*(.047+.087*y)),L*(.005+.025*p**3),strength)
 }
 g.restore()
}

// A quiet margin of syntax behind the snow. No editor UI is captured.
const lines=[
 '// December, above the Arctic Circle',
 'const sky = new WinterNight()',
 'const lake = sky.reflect()',
 '',
 'const star = new Light({',
 '  color: "moonlight",',
 '  trail: "stardust"',
 '})',
 '',
 'await star.rise(lake)',
 'const snow = star.scatter()',
 'const pine = snow.gather()',
 '',
 'await pine.wrap("silver")',
 'pine.lightUp(star)',
 'sky.aurora("borealis")',
 '',
 'for (const wish of wishes) {',
 '  sky.bloom(wish)',
 '}',
 '',
 'write("Merry Christmas")'
];
function listing(g,{t,tall,w,h}){
 const air=tall?1-fade(1.2,2.5,t):1;if(!air)return;
 const size=tall?min(.024*w,h*.013):min(.00798*w,.0147*h);
 const y=tall?h*.058:h*.107,left=tall?.066*w:.039*w;
 const lineH=size*1.885;
 const edge=tall?3:lines.length;
 g.save();g.font=size+'px Menlo, Consolas, monospace';g.textBaseline='middle';
 const cw=g.measureText('x').width;
 for(let i=0;i<edge;i++){
   const row=lines[i],k=fade(i*.328,.47+i*.328,t+.43);
   if(!k)break;
   let x=left;
   const a=air*(tall?.65:.53-.139*fade(5,9,t))*(i===edge-1?1.38:1);
   g.globalAlpha=a*.51;g.fillStyle='#beddeb';
   g.fillText(String(i+1).padStart(2,'0'),x,y+i*lineH);
   g.globalAlpha=a;x+=cw*3.41;
   for(const token of row.slice(0,Math.ceil(row.length*k)).split(/(\/\/.*|".*"|\b(?:const|new|await|for|of|write|WinterNight|Light)\b|[.=(){}])/g)){
     g.fillStyle=token.startsWith('//')?'#89c6bb':/^(const|new|await|for|of)$/.test(token)?'#ccadfa':token.startsWith('"')?'#f3cb94':/^(Light|WinterNight|write)$/.test(token)?'#9df9df':'#cee6ff';
     g.fillText(token,x,y+i*lineH);x+=token.length*cw
   }
   if(k<.99||(!tall&&i===edge-1&&sin(t*5)>.27)){g.fillStyle='#cef6fc';g.fillRect(x+cw*.4,y+(i-.27)*lineH,max(1,size*.12),size)}
 }
 g.restore()
}
function greeting(g,{cx,t,w,h,tall}){
 if(t<=7.27)return;
 const str='Merry Christmas',k=fade(7.27,9.84,t);
 const width=tall?min(.813*w,.53*h):min(.557*h,.457*w);
 const y=h*(tall?.816:.899);
 g.save();g.font='100px Noel,cursive';
 const sz=100*width/g.measureText(str).width;
 g.font=sz+'px Noel,cursive';g.textAlign='center';g.textBaseline='middle';
 const x=cx-width/2+width*k;
 const grad=g.createLinearGradient(0,y-sz*.72,0,y+sz*.53);
 grad.addColorStop(0,'#fff3cf');grad.addColorStop(.39,'#fffffa');grad.addColorStop(1,'#bbdfff');
 g.save();g.globalAlpha=fade(7.27,7.65,t);
 if(k<1){g.beginPath();g.rect(cx-width*.65,y-sz*1.2,width*.159+width*k,sz*2.32);g.clip()}
 g.fillStyle=grad;g.shadowBlur=sz*.27;g.shadowColor='#a2ccffcb';g.fillText(str,cx,y);g.restore();
 g.globalCompositeOperation='lighter';
 if(k<1){
   const a=sin(k*PI)**.57,py=y-sz*(.08+.26*sin(k*41));
   glow(g,sun,x,py,sz*.26,a);glow(g,pearl,x,py,sz*.048,a)
 }else{
   const a=max(0,sin(1.67*t+1.5))**14;
   glow(g,glint,cx+width*.172,y-sz*.395,sz*.157,a*.86)
 }
 g.restore()
}
const tree=window.starPine();
stamp=window.makeAtmosphere();
function render(t){
 const scale=compact?min(H*.518,W*.959):min(H*.638,W*.573);
 const base=H*(compact?.705:.783),top=base-scale;
 const o={w:W,h:H,cx:W/2,t,top,base,tall:compact,height:scale,rot:theta+.232*t+.15,hot:1-fade(flash,flash+1.8,t)};
 ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
 ctx.fillStyle='#020d1c';ctx.fillRect(0,0,W,H);
 stamp(ctx,o);
 skyDome(ctx,o);fireworks(ctx,o);
 ctx.drawImage(shore,0,0);
 fx.globalCompositeOperation='source-over';fx.globalAlpha=1;fx.fillStyle='#000';fx.fillRect(0,0,W,H);
 waterHalo(fx,o);
 if(t>2.91)tree.draw(fx,o);
 ignition(fx,o);
 if(t>4.76){garlands(fx,o);crystalStar(fx,o)}
 stamp(ctx,o,stars);
 const ledge=floor(H*.625);
 ctx.drawImage(shore,0,ledge,W,Math.ceil(H*.018),0,ledge,W,Math.ceil(H*.018));
 // A soft veil subdues the bright snow behind transparent branches.
 ctx.save();
 const shade=ctx.createLinearGradient(0,0,0,H);
 for(const [v,c] of [[0,'#02082000'],[.31,'#030b1914'],[.58,'#02091c67'],[.72,'#01091b4c'],[1,'#00061462']])shade.addColorStop(v,c);
 ctx.fillStyle=shade;ctx.fillRect(0,0,W,H);
 ctx.translate(W*.5,top+scale*.562);ctx.scale(scale*.493,scale*.716);
 const shadow=ctx.createRadialGradient(0,0,.13,0,0,1);
 shadow.addColorStop(0,'#020b22cc');shadow.addColorStop(.57,'#010c2288');shadow.addColorStop(1,'#03091400');
 ctx.globalAlpha=fade(4.01,5.67,t);
 ctx.fillStyle=shadow;ctx.fillRect(-1,-1,2,2);ctx.restore();
 listing(ctx,o);
 ctx.save();ctx.globalCompositeOperation='lighter';ctx.drawImage(stars,0,0);ctx.restore();
 window.adornTree(ctx,o);
 snow(ctx,o);
 for(const b of manual){
   const age=t-b.time;
   if(age>=0&&age<2.6){ctx.save();window.skyBloom(ctx,b.x*W,b.y*H,min(W,H)*.136,age,b.style,b.id);ctx.restore()}
 }
 greeting(ctx,o)
}
function tick(now){
 raf=0;
 if(!active||document.hidden||renderMode||!ready)return;
 const dt=previous?max(0,(now-previous)/1000):0;previous=now;
 if(playing&&!audio.paused&&!audio.ended&&audio.readyState>=2&&audio.currentTime>.001)time=audio.currentTime;
 else time+=dt;
 if(!touch){theta+=velocity*dt;velocity*=exp(-dt*3.26)}
 render(time);raf=requestAnimationFrame(tick)
}
function schedule(){
 if(!active||!ready||renderMode||document.hidden||raf)return;
 previous=0;raf=requestAnimationFrame(tick)
}
function soundUI(){
 $('sound').setAttribute('aria-pressed',String(!muted));
 $('sound').title=muted?'播放配乐':'静音';
 $('sound').setAttribute('aria-label',$('sound').title);
 $('sound').querySelector('span').textContent=muted?'聆听':'静音'
}
function music(){
 if(muted||!active||time>=15||document.hidden){audio.pause();playing=false;return}
 try{audio.currentTime=Math.max(0,time);audio.play().then(()=>{playing=true}).catch(()=>{muted=true;playing=false;soundUI()})}
 catch{muted=true;soundUI()}
}
function player(){
 $('pause').title=active?'暂停':'播放';$('pause').setAttribute('aria-label',$('pause').title);
 $('stateIcon').setAttribute('d',active?'M8 5v14M16 5v14':'M7 5l11 7-11 7z');
 if(!active){cancelAnimationFrame(raf);raf=0}
 music();schedule()
}
function replay(){
 manual.length=0;time=theta=velocity=0;previous=0;flash=-10;active=true;player();render(0)
}
$('sound').onclick=()=>{muted=!muted;soundUI();if(!muted&&(time>=14.7||!active))replay();else music()};
$('pause').onclick=()=>{active=!active;player()};
$('again').onclick=replay;
audio.onended=()=>{playing=false;muted=true;soundUI()};
document.addEventListener('visibilitychange',()=>{previous=0;if(document.hidden){audio.pause();playing=false}else {music();schedule()}});
film.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0)return;film.setPointerCapture(e.pointerId);velocity=0;
 touch={x:e.clientX,start:e.clientX,y:e.clientY,id:e.pointerId,last:e.timeStamp,moved:false}
};
film.onpointermove=e=>{
 if(!touch||touch.id!==e.pointerId)return;
 const delta=(e.clientX-touch.x)*dpi/min(W,H)*2.95;
 if(abs(touch.start-e.clientX)+abs(touch.y-e.clientY)>5)touch.moved=true;
 if(touch.moved){theta+=delta;velocity=max(-3,min(3,.62*velocity+.38*delta*1000/max(12,e.timeStamp-touch.last)));if(!active)render(time)}
 touch.x=e.clientX;touch.last=e.timeStamp
};
film.onpointerup=e=>{
 if(!touch||touch.id!==e.pointerId)return;
 if(!touch.moved){
   if(time<.58){time=.58;music()}
   else if(time>=6.37){
     flash=time;
     const box=film.getBoundingClientRect();
     const id=Math.floor(e.timeStamp);
     if(manual.length>4)manual.shift();
     manual.push({time:time-.076,x:(e.clientX-box.left)/box.width,y:(e.clientY-box.top)/box.height,style:id%5,id});
     if(!active)render(time)
   }
 }
 touch=null
};
film.onlostpointercapture=film.onpointercancel=()=>{touch=null};
window.addEventListener('keydown',e=>{
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
   theta+=e.key==='ArrowRight'?.25:-.25;e.preventDefault();render(time)
 }else if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();$('pause').click()}
 else if(e.key.toLowerCase()==='r')replay()
});
window.addEventListener('resize',fit);
if(renderMode)document.documentElement.classList.add('render');
fit();

const firstFont=document.fonts.load('66px Noel','Merry Christmas');
window.renderNoel=render;window.noelStats={particles:tree.count,renderer:tree.mode};
Promise.allSettled([firstFont,document.fonts.ready]).then(()=>{
 ready=true;render(time);window.noelReady=true;if(!renderMode)player()
});
})();
