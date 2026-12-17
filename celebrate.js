// Each shell is a deterministic function of seed and local time. Distances
// below are fractions of a shell radius, times are in seconds.
(() => {
  'use strict';
  const {sin, cos, sqrt, exp, floor, min, max, PI, imul} = Math;
  const tau = PI * 2;
  const ease = a => (a=max(0,min(1,a)),a*a*(3-2*a));
  function stream(seed) {
    return () => {
      seed = (seed+0x6d2b79f5)|0;
      let v = imul(seed ^ seed>>>15, 1 | seed);
      v ^= v + imul(v ^ v>>>7, v|61);
      return ((v ^ v>>>14)>>>0)/4294967296;
    };
  }
  function bitmap(w, paint) {
    const c=document.createElement('canvas');
    c.width=c.height=w;
    paint(c.getContext('2d'),w/2);
    return c;
  }
  function halo(col, core) {
    return bitmap(core?48:96,(g,r)=>{
      const gr=g.createRadialGradient(r,r,0,r,r,r);
      for(const [k,v] of core?
        [[0,'#ffffff'],[.115,'#fffdf6'],[.21,core],[.34,col+'87'],[.55,col+'27'],[1,col+'00']]:
        [[0,col],[.12,col+'c1'],[.28,col+'70'],[.51,col+'2e'],[.8,col+'06'],[1,col+'00']])
        gr.addColorStop(k,v);
      g.fillStyle=gr;g.fillRect(0,0,2*r,2*r);
    });
  }
  let opacity=1;
  function dab(g,img,x,y,r,a,h=r) {
    if(a<.006)return;
    g.globalAlpha=opacity*min(1,a);g.drawImage(img,x-r,y-h,r*2,h*2);
  }
  // Build softly lit pockets of dust at two different scales.
  function cloud(fog) {
    return bitmap(150,(g,r)=>{
      const rand=stream(9199);
      for(let k=0;k<12;k++) {
        const angle=rand()*tau,d=r*rand()*.46;
        const x=r+d*cos(angle),y=r+d*sin(angle);
        for(let j=0;j<15;j++){
          const a=rand()*tau,b=rand()*14;
          dab(g,fog,x+b*cos(a),y+b*sin(a),8+24*rand(),.075+.18*rand());
        }
      }
    });
  }
  const colors=[
    ['#ffac52','#ffe8a7'], ['#49f0cc','#cbffec'], ['#919cff','#e2dcff'],
    ['#a5ceff','#fafbff'], ['#ff7d98','#ffe0d3'], ['#ffc785','#fff6d9']
  ].map(([tint,light])=>{
    const glow=halo(tint);
    return {tint,light,glow,smoke:cloud(glow),spark:halo(tint,light)};
  });

  const stash=new Map();
  function shell(seed,style) {
    const key=seed+':'+style;
    if(stash.has(key))return stash.get(key);
    const rnd=stream(seed^0xe03891bd), arms=[], mist=[];
    const willow=style===0 || rnd()<.23;
    const wind=(rnd()-.35)*.044, lean=(rnd()-.5)*.5;
    const fall=willow?.32:.235;
    const outer=178+floor(39*rnd()),base=randAngle();
    function randAngle(){return tau*rnd()}
    for(let i=0;i<outer+78;i++){
      const inner=i>=outer;
      // Equal area on a sphere, projected towards the viewer. Some stars
      // break into close siblings to interrupt the regularity of the shell.
      const z=2*(inner?(i-outer+.5)/78:(i+.5)/outer)-1;
      const theta=base+i*2.399963+.17*rnd();
      const speed=sqrt(1-z*z)*(inner?.34+.36*rnd():.86+.155*rnd());
      const duo=!inner&&rnd()<.58;
      const kind=inner?rnd()<.68?1:0:rnd()<.8?0:1;
      for(let j=0;j<=+duo;j++){
        const a=theta+(j?(.5-rnd())*.047:0);
        const v=speed*(j?.8+.24*rnd():1);
        const d=1.78+.44*rnd();
        const twinkle=rnd(),shine=(.47+.57*rnd())*(1+.23*z)*(j?.7:1);
        arms.push({
          x:cos(a)*v,y:sin(a)*v-.092,z:z*.079,d,
          bend:(rnd()-.5)*.056, gravity:fall*(.82+.38*rnd()),
          end:(inner?1.27:willow?2.15:1.82)*(.72+.46*rnd()),
          phase:randAngle(),lapse:rnd()*.074,tail:(willow?.85:.61)*(.49+.71*rnd()),
          shine,kind,twinkle,rate:14+randAngle()*3
        });
      }
    }
    for(let i=0;i<23;i++){
      const a=randAngle(),v=.07+sqrt(rnd())*.51;
      mist.push({x:v*cos(a),y:v*sin(a),r:.17+.46*rnd(),power:.27+.71*rnd()});
    }
    const result={arms,mist,wind,lean,inks:[colors[style],colors[style===0?5:style===2?3:5]]};
    if(stash.size>=28)stash.delete(stash.keys().next().value);
    stash.set(key,result);return result;
  }

  function rise(g,r,t,s) {
    const u=1+t/.85, fire=colors[5], haze=s.inks[0].smoke;
    const px=a=>r*(s.lean*(1-a)+.006*sin(a*16)*(1-a));
    const py=a=>r*(1-a)*(2.4-1.54*a);
    g.fillStyle=fire.light;
    let bx=0,by=0;
    for(let i=0;i<=62;i++){
      const q=i/62,v=min(1,u)-q*.52;
      if(v<0)break;
      const x=px(v),y=py(v),fade=ease(1-q-max(0,t)*1.5);
      if(i%6===0)dab(g,haze,x+s.wind*r*q,y,(.054+.11*q)*r,.095*fade);
      if(t>0)continue;
      if(i>0&&i<13){
        g.beginPath();g.moveTo(bx,by);g.lineTo(x,y);
        g.lineWidth=max(.57,r*.004);g.strokeStyle=fire.light;
        g.globalAlpha=opacity*fade*.56*(1-i/13);g.stroke();
      }
      bx=x;by=y;
      const trail=sin(i*43+u*17),glint=.55+.42*sin(i*33+u*31);
      dab(g,fire.spark,x+trail*q*r*.039,y+q*q*.09*r,max(1.5,r*.013)*glint,fade*.84);
    }
    if(t<0){
      dab(g,fire.glow,px(u),py(u),.069*r,.58);
      dab(g,fire.spark,px(u),py(u),max(3,.023*r),1);
    }
  }

  function bloom(g,r,t,s) {
    const {arms,mist,inks,wind}=s,primary=inks[0];
    const flash=exp(-9*t),lift=1-exp(-1.94*t),soft=ease((2.5-t)*.85);
    dab(g,primary.glow,0,0,r*(.68+lift),.56*flash+.15*soft);
    dab(g,colors[5].glow,0,0,r*.58,.87*flash);
    dab(g,colors[5].spark,0,0,r*.176,flash);
    for (const cl of mist) {
      const x=r*(cl.x*lift+wind*t),y=r*(cl.y*lift-t*.054);
      const radius=r*cl.r*(.55+.54*t);
      dab(g,primary.smoke,x,y,radius,cl.power*(.24*flash+.075*soft)*ease(lift*2),radius*.86);
    }
    // Stroke groups share width, tint and intensity. Sampling the trajectory
    // at earlier instants leaves a taper while the ember slows and falls.
    const paths=Array.from({length:20},()=>new Path2D());
    const width=max(.73,r*.0043),glintSize=max(2.1,r*.014);
    const headFade=ease((2.5-t)*4)*(.24+.76*ease(t*4.3));
    for(const a of arms){
      const now=t-a.lapse;
      if(now<0 || now>=a.end+.27)continue;
      const pulse=sin(a.phase+a.rate*now);
      const blink=.64+.36*pulse;
      const heat=headFade*ease((a.end+.27-now)*1.52)*a.shine;
      const f=min(1,heat*(.77+.23*blink));
      if(f<.015)continue;
      const hue=inks[a.kind],speed=a.d;
      const gap=max(0,now-a.tail),span=now-gap;
      let ox,oy;
      for(let j=0;j<=7;j++){
        const ratio=j*.142857143;
        const u=now-span*ratio;
        const travel=1-exp(-speed*u),distance=travel/(1-a.z*travel);
        // Linear air resistance: displacement due to gravity is
        // terminal velocity times the difference between time and travel / drag.
        const drift=u-travel/speed;
        const x=r*(distance*a.x+wind*drift+a.bend*u*travel);
        const y=r*(distance*a.y+a.gravity*drift);
        if(j===0){
          const lum=heat*(.48+.67*blink);
          if(a.twinkle>.69)dab(g,hue.glow,x,y,r*(.044+.039*blink),.32*lum);
          dab(g,hue.spark,x,y,glintSize*(.54+.91*lum),lum*1.2);
        }else{
          const level=f*(1-.135*(j-1))*(.75+.25*sin(a.phase+7*u));
          const idx=min(9,floor(level*11+.34));
          if(idx>0) {
            const p=paths[a.kind*10+idx];
            p.moveTo(ox,oy);p.lineTo(x,y);
          }
          if(a.twinkle>.25 && j<6){
            const fleck=sin(a.phase*47+u*61);
            if(fleck>.29) {
              const size=glintSize*level*(.66+.74*fleck);
              dab(g,hue.spark,x+j*.23*fleck*width,y+j*.21*width,size,level*fleck);
            }
          }
        }
        ox=x;oy=y;
      }
    }
    for(let k=0;k<2;k++){
      const hue=inks[k];
      for(let i=1;i<10;i++) {
        const p=paths[10*k+i],u=i/9;
        g.lineWidth=width*(.38+.63*u);
        g.strokeStyle=i<4?hue.tint:hue.light;g.globalAlpha=opacity*.83*u;
        g.stroke(p);
        if(i>=4) {
          g.strokeStyle=hue.tint;g.globalAlpha=opacity*.148*u;g.lineWidth=width*(2.2+1.7*u);g.stroke(p);
        }
      }
    }
  }

  window.skyBloom=(g,x,y,r,age,style=0,seed=0)=>{
    if(!(r>0 && age>=-.85 && age<2.5))return;
    const s=shell(seed,style);
    const prev=opacity;opacity=g.globalAlpha;
    g.save();
    try {
      g.translate(x,y);
      g.globalCompositeOperation='lighter';
      g.lineCap='round';g.lineJoin='round';
      if(age<.68)rise(g,r,age,s);
      if(age>=0)bloom(g,r,age,s);
    } finally {g.restore();opacity=prev}
  };
})();
