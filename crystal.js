(() => {
  'use strict';
  const {sin, cos, sqrt, min, max, PI} = Math, tau=2*PI;
  const ease=u=>(u=max(0,min(1,u)),u*u*(3-2*u));
  const colours=[
    ['#fffdf5','#fff1bb','#eabe70','#987048','#553933','#ffe895'],
    ['#f9ffff','#e8fbff','#9cdfff','#5187b1','#213d7a','#a4ecff'],
    ['#fffce8','#ffe7a8','#c5933f','#916436','#513817','#ffcf6e'],
    ['#ffffff','#f8fdff','#bdd4e6','#788aa9','#394470','#f1faff']
  ];
  function gradient(p,c){c.forEach((s,i)=>p.addColorStop(i/(c.length-1),s));return p}
  function glass(index){
    // Cache the silvering, translucent colour, engraved band and fluted gold mount.
    const img=document.createElement('canvas');img.width=img.height=160;
    const g=img.getContext('2d'),c=colours[index];
    g.translate(80,80);g.scale(45,45);g.lineCap=g.lineJoin='round';
    const fill=(p,f,s,w=.03)=>{
      const d=new Path2D(p);
      if(f){g.fillStyle=f;g.fill(d)}
      if(s){g.lineWidth=w;g.strokeStyle=s;g.stroke(d)}
    };
    const oval=(x,y,rx,ry,a,f)=>{
      g.beginPath();g.ellipse(x,y,rx,ry,a,0,tau);g.fillStyle=f;g.fill()
    };
    const gold=gradient(g.createLinearGradient(-.29,0,.29,0),
      ['#a75e30','#ffefb9','#e3a563','#fff9ce','#a65426','#ffe9a9']);
    fill('M-.11-1.15C-.25-1.59.25-1.59.11-1.15',null,gold,.063);
    oval(0,.06,1.04,1.04,0,'#45123265');
    const colour=gradient(g.createRadialGradient(-.34,-.45,.03,-.06,-.09,1.11),c);
    oval(0,0,1,1,0,colour);
    g.save();g.clip();
    const caustic=gradient(g.createRadialGradient(.18,.74,.02,.1,.64,.79),
      [c[5]+'fb',c[5]+'94',c[4]+'00']);
    oval(0,0,1,1,0,caustic);
    fill('M-.98-.13Q-.23-.49.94-.32Q.92-.54.44-.91Q-.72-1.24-.98-.13','#fff8f430');
    fill('M-.87-.35Q-.76-.72-.34-.83M.47.74Q.79.64.83.2',null,'#fff6dcab',.045);
    fill('M-.73.46Q-.45.82.14.81',null,c[5]+'e7',.072);
    if(index===0||index===2){
      g.save();g.translate(.12,.13);g.rotate(index===0?-.18:.28);
      for(let j=0;j<6;j++){
        fill('M0 0V-.43M-.1-.31L0-.21.1-.31',null,'#ffe7abc9',.037);
        g.rotate(PI/3);
      }
      oval(0,0,.07,.07,0,'#fffbd9');g.restore();
    }else{
      fill('M-1-.17Q-.13.43 1-.13M-1-.02Q-.13.58 1 .02',null,'#fff1b6c9',.032);
      for(let j=-3;j<=3;j++)oval(.24*j,.2-.015*j*j,.041,.041,0,'#fff6da');
    }
    oval(-.38,-.51,.254,.133,-.58,'#fffaffef');
    oval(-.08,-.62,.063,.044,-.55,'#fff');
    oval(.54,.49,.112,.049,-.59,'#fff8d7cd');
    oval(.67,.3,.043,.043,0,'#fffef9');
    g.restore();
    g.beginPath();g.arc(0,0,.971,0,tau);
    g.strokeStyle=gradient(g.createLinearGradient(-.3,-1,.4,1),['#fffada',c[5],'#fff3e1']);
    g.lineWidth=.052;g.stroke();
    fill('M-.24-1.19H.24L.31-.91 .18-.86 0-.92-.17-.86-.31-.91Z',gold,'#63321e',.017);
    fill('M-.22-1.16H.22M-.23-1H.23',null,'#ffedbf',.046);
    return img;
  }
  const gems=colours.map((_,i)=>glass(i));
  const jewels=Array.from({length:44},(_,i)=>{
    const y=.115+.819*((i+.42)/44)**.74;
    const a=2.39996*i+.22*sin(i*2.42);
    const r=(.009+.405*y**.95)*(.956+.047*cos(i*1.76));
    const radius=(.0071+.0072*y)*(.887+.161*sin(i*1.72));
    return {y,a,r,radius,id:[2,1,0,3,2,0,1,2,3,0,1][i%11],p:i*2.399,start:6.24-1.26*y};
  });
  const glint=new Path2D('M0-1Q.045-.06.83 0Q.045.06 0 1Q-.045.06-.83 0Q-.045-.06 0-1Z');
  window.adornTree=(g,{t,rot=0,hot=0,cx,top,height:H})=>{
    if(t<=4.99||!(H>0))return;
    const visible=[];
    for(const b of jewels){
      const a=b.a+rot,front=sin(a),birth=ease((t-b.start)/.42);
      if(front<-.11||!birth)continue;
      const z=b.r*front, k=1+z*.158;
      const sway=.00136*sin(1.7*t+3*b.r*cos(b.a)+8*b.y);
      const x=b.r*cos(a)*k+.0014*sin(t*1.47+b.p);
      const y=b.y+sway+z*(.047+.087*(b.y+sway));
      const r=b.radius*k*(.86+.14*max(0,front));
      const alpha=birth*ease((front+.11)/.51);
      if(alpha>.012)visible.push({b,x,y,r,z,alpha,birth,a,front});
    }
    g.save();g.globalCompositeOperation='source-over';g.imageSmoothingEnabled=true;
    const opacity=g.globalAlpha;
    visible.sort((a,b)=>a.z-b.z);
    for(let i=0;i<visible.length;i++){
      const q=visible[i],{b,x,y,r,z,alpha,birth,a,front}=q;
      let fade=alpha;
      for(let j=i+1;j<visible.length;j++){
        const f=visible[j],d=Math.hypot(x-f.x,y-f.y)/(r+f.r);
        if(d<1.45)fade*=ease((d-1.06)/.39);
      }
      if(fade<.012)continue;
      const X=cx+x*H,Y=top+y*H,R=r*H*(.43+.57*birth);
      const spark=max(0,sin(2.1*t+b.p+1.1*cos(a)))**17;
      const fire=min(1,spark*.88+hot*.68+(1-birth)*.72);
      g.globalAlpha=opacity*fade;
      g.lineWidth=max(.55,H*.00097);g.strokeStyle='#ffe5adb3';
      g.beginPath();g.moveTo(X,Y-R*1.24);
      g.lineTo(X+R*.17*sin(t*1.47+b.p),Y-R*(2.24+.55*sin(b.p)));g.stroke();
      const s=R*80/45;
      g.drawImage(gems[b.id],X-s,Y-s,2*s,2*s);
      const xh=X+R*(-.41+.25*cos(a)),yh=Y-R*(.46+.1*front);
      g.fillStyle='#fffaf2';g.beginPath();g.arc(xh,yh,R*(.115+.08*fire),0,tau);g.fill();
      if(fire>.05){
        const len=R*(.49+fire*.99);
        g.save();g.translate(xh,yh);g.rotate(.17*sin(b.p+t*.75));g.scale(len,len);
        g.globalAlpha*=fire;g.fill(glint);g.restore();
      }
    }
    g.restore();
  };
})();
