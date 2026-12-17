(() => {
'use strict';
const {sin,max,min,abs,floor,pow,PI}=Math;
const clamp=v=>max(0,min(1,v)),smooth=x=>(x=clamp(x),x*x*(3-2*x));
const mix=(a,b,k)=>a+(b-a)*k;
const sheet=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
window.snowShore=(w,h)=>{
  const canvas=sheet(w,h),g=canvas.getContext('2d');
  const aspect=w/h, compact=clamp((1.2-aspect)*1.5);
  let seed=600853;
  const rand=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  const hash=Float32Array.from({length:4096},()=>rand()*2-1);
  function n(x){
    const i=floor(x);
    return mix(hash[i&4095],hash[(i+1)&4095],x-i)
  }
  function grain(x,y){
    const i=floor(x)+floor(y)*71,k=x-floor(x),q=y-floor(y);
    return mix(mix(hash[i&4095],hash[(i+1)&4095],k),
               mix(hash[(i+71)&4095],hash[(i+72)&4095],k),q)
  }
  const edge=u=>abs(u*2-1);
  const bottom=u=>.625+.010*pow(edge(u),1.8);
  function paint(col,points){
    g.fillStyle=col;g.beginPath();
    for(let i=0;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
    g.closePath();g.fill()
  }
  function ribbon(col,y1,y2) {
    const p=[],q=[];
    for(let i=0;i<=w;i+=2){
      const u=i/w;p.push(u*aspect,y1(u));q.push(y2(u),u*aspect)
    }
    p.push(aspect,y1(1),aspect,y2(1));paint(col,p.concat(q.reverse()))
  }
  function grad(a,b,...vals) {
    const k=g.createLinearGradient(0,a,0,b);
    vals.forEach((v,i)=>k.addColorStop(i/(vals.length-1),v));return k
  }
  function halo(x,y,rx,ry,str) {
    g.save();g.translate(x,y);g.scale(rx,ry);
    const k=g.createRadialGradient(0,0,0,0,0,1);
    k.addColorStop(0,str);k.addColorStop(1,str.slice(0,7)+'00');g.fillStyle=k;
    g.fillRect(-1,-1,2,2);g.restore()
  }

  // March over a folded height field from the far crest toward the lake.
  // Its surface normal controls the rim of windblown snow on each rock face.
  const y0=floor(.34*h),rows=Math.ceil(.626*h)-y0;
  const image=g.createImageData(w,rows),pixels=image.data;
  function mountains(near){
    const sk=near?70:0,base=new Float32Array(w+2);
    for(let i=0;i<base.length;i++){
      const u=i/w,d=edge(u),x=i/h;
      const ridge=.544+near*.038-(.099-.012*near)*smooth((d-.1)/.76);
      const freq=x*(1+.5*compact)+sk;
      base[i]=ridge+(.39+.73*d)*(.034*n(freq*9.7+5.18)+.019*n(freq*21.5+6)
            +.009*n(freq*48)+.0042*n(freq*105)+.0017*n(freq*180)+.00088*n(freq*370));
    }
    const prior=new Float32Array(w);prior.fill(-1);
    const scan=new Float32Array(w);
    for(let z=0;z<.26*h;z+=1.15){
      let done=true;
      const v=z/h,amp=.004+.007*smooth(v*22);
      for(let i=0;i<w;i++){
        const x=i/h+sk+v*(1.26-1.47*near)*(2*i/w-1)+.033*n(i/h*7.1+sk)*smooth(v*15);
        const b=x+.039*grain(x*6,v*6+32)+.012*grain(x*27,v*18+46)+.003*grain(x*97,v*55);
        const p=min(w,max(0,i+((b-sk)*h-i)*.85)),j=floor(p);
        const fold=grain(b*42+52,v*21)+.47*grain(b*80,v*42)+.18*grain(b*208,v*103)+.085*grain(b*449,v*270);
        scan[i]=mix(base[j],base[j+1],p-j)+v+amp*fold;
      }
      for(let i=0;i<w;i++){
        const y=scan[i]*h-y0,last=prior[i];prior[i]=y;
        if(y>rows&&last>=rows)continue;
        done=false;if(y<=last||y<0)continue;
        const dx=.5*(scan[min(i+1,w-1)]-scan[max(0,i-1)])*h;
        const dz=last<0?1:min(4,(y-last)/1.15);
        const normal=(.38*dz+.87*dx*(1-2*i/w))/Math.sqrt(1+dx*dx+dz*dz);
        const light=clamp(.19+normal),snow=smooth((.039-v)*35+.09*dz-.16*abs(dx)+.135*hash[(i+floor(z)*5)&4095]);
        const tone=.24*light+.76*light*snow, haze=smooth((scan[i]-.485-.031*near)*7.6);
        for(let j=max(0,last<0?floor(y):floor(last));j<=min(rows-1,floor(y));j++){
          const ptr=(i+j*w)*4,d=hash[(i+199*j)&4095]*1.8;
          pixels[ptr]=mix(25-11*near+tone*81,67-13*near,haze)+d;
          pixels[ptr+1]=mix(44-13*near+tone*84,92-16*near,haze)+d;
          pixels[ptr+2]=mix(68-17*near+tone*82,112-13*near,haze)+d;
          pixels[ptr+3]=255;
        }
      }
      if(done&&z>h*.1)break;
    }
  }
  mountains(0);mountains(1);
  g.putImageData(image,0,y0);g.scale(h,h);
  // The snowfield follows the shallow curve of the waterline.
  const cabin=.77+compact*.088,unit=min(1,aspect/.95);
  const bank=u=>bottom(u)-.004-.031*pow(edge(u),1.7)
    +(.24+edge(u))*(.0028*n(12*u)+.0014*n(u*27+17)+.00047*n(104*u));
  // Spruce sprites, built once per vista at the resolution of the tallest trees.
  // Each branch carries smaller drooping fingers and broken shelves of blue frost.
  function spruce(id) {
    const res=max(85,min(390,Math.ceil(.235*h))),s=sheet(Math.ceil(res*.58),res+3),c=s.getContext('2d');
    const span=.123+.073*rand(),lean=.043*(rand()-.5),frost=.36+rand()*.61;
    const side=id%2?1:-1;
    c.translate(s.width/2,1);c.scale(res,res);
    function poly(style,v){
      c.beginPath();c.fillStyle=style;
      for(let i=0;i<v.length;i+=2)c.lineTo(v[i],v[i+1]);c.closePath();c.fill()
    }
    poly('#0a1526',[0,1,lean,0,.004+lean,0,.018,1]);
    for(let layer=35;layer>=0;layer--){
      const v=(layer+.11)/40;
      for(let dir of [-1,1]){
        const x=lean*(1-v),y=v+rand()*.025,str=span*(.085+v**.78)*(.61+.52*rand());
        const arch=.012+.043*rand()+v*.04,sag=rand()*.021, branch=[];
        const along=t=>x+dir*str*t;
        const down=t=>y+arch*t**.81+.013*sin(t*PI)-sag*t**5;
        const spanCount=4+floor(8*v);
        for(let j=0;j<=spanCount;j++){
          const t=j/spanCount;
          branch.push(along(t),down(t)-rand()*.011)
        }
        for(let j=spanCount;j>=0;j--){
          const t=j/spanCount,Y=down(t)+.01;
          branch.push(along(t+.085),Y+(.016+.026*rand())*(1-.41*t),along(t),Y)
        }
        poly(rand()>.6?'#0d2035':'#081729',branch);
        const bright=dir===side?.73:1;
        for(let j=0;j<spanCount;j++){
          const t=(j+.06)/spanCount;
          if(rand()>frost*(.56+.44*t))continue;
          const X=along(t),Y=down(t)-rand()*.008,dx=dir*(.009+.013*rand()),dy=.006+.013*rand();
          poly('rgba(72,105,135,'+bright+')',[X-dir*.008,Y,X+.59*dx,Y+.001,X+dx,Y+dy,X+dx*.5,Y+.01,X,Y+.021]);
          if(rand()<.76)poly('rgba(154,184,203,'+(.49*bright)+')',
            [X-dir*.006,Y,X+.6*dx,Y-.002,X+dx,Y+.008,X,Y+.004])
        }
      }
    }
    return s
  }
  const trees=Array.from({length:9},(_,i)=>spruce(i));
  function fir(x,y,size,idx){
    const f=trees[idx%trees.length],width=size*f.width/f.height;
    g.drawImage(f,x-width/2,y-size,width,size)
  }
  function grove(row){
    const far=row<3,avg=[.026,.032,.038,.05,.075][row],count=Math.ceil(aspect*10/avg);
    const line=u=>bank(u)-[.036,.029,.018,.009,-.001][row]*(.79+.32*edge(u))-.003*n(u*19+row*12);
    const list=[];
    for(let j=-2;j<=count+2;j++){
      const u=(j+rand())/count, d=edge(u);
      const opening=smooth((abs(u-cabin)*aspect-.038*unit)/(.035*unit));
      let size=avg*(.33+(far?.57:1.4)*d**1.62)*(.45+.85*rand())*(1+.23*n(18*u+row*13));
      if(!far)size*=.48+.52*opening;
      if(row===4&&opening<.12)continue;
      list.push([u*aspect,line(u)+size*(.09+.1*rand()),size,floor(rand()*9)]);
    }
    ribbon('#0c1d30',u=>line(u)+.001,bottom);
    list.sort((a,b)=>a[1]-b[1]);list.forEach(p=>fir(...p));
    if(row<4){
      g.globalCompositeOperation='source-atop';
      ribbon(grad(.485,.62,'#719ab000',['#698aa8b0','#7598b37c','#7498b452','#769db437'][row]),u=>.485,bottom);
      g.globalCompositeOperation='source-over'
    }
  }
  for(let i=0;i<5;i++)grove(i);
  ribbon(grad(.59,.637,'#7497b6','#597799','#355270'),bank,bottom);
  for(let i=0;i<aspect*760;i++){
    const u=rand(),x=aspect*u,r=.0005+.013*rand(),a=rand(),y=mix(bank(u),bottom(u),a);
    paint(a<.6?'#c4dfed27':'#132b482f',[x-r,y,x+r,y-min(.0017,a*(y-bank(u))),x+r*.1,y+.00027]);
  }
  ribbon('#8faac3a6',u=>bank(u)-.00065,u=>bank(u)+.0012+.0016*n(71*u));
  for(const [u,height] of [[.011,.218],[.051,.16],[.123,.126],[.184,.102],[.894,.12],[.949,.208],[.988,.176]]){
    const x=u*aspect,y=bank(u)+.008;
    halo(x,y,height*.19,.004,'#07172bc9');
    fir(x,y,height*(1-.13*compact),floor(rand()*9))
  }
  ribbon('#0b1e34',u=>bottom(u)-.0012-.002*edge(u)-.00063*n(u*66),bottom);
  ribbon('#93b4cdad',u=>bottom(u)-.0019-.002*edge(u)-.00063*n(u*66),u=>bottom(u)-.0012-.002*edge(u)-.00063*n(u*66));
  function chalet(x,y,size,smoke){
    g.save();g.translate(x,y);g.scale(size,size);
    halo(.04,-.03,1,.2,'#ffc27e60');
    paint('#281e29',[-.46,0,-.46,-.36,-.19,-.62,.13,-.34,.13,.01]);
    paint('#141a27',[.13,.01,.13,-.35,.43,-.38,.43,-.04]);
    paint('#5a3f39',[-.4,-.05,-.4,-.31,.07,-.31,.07,-.05]);
    paint('#342537',[.29,-.49,.29,-.77,.38,-.77,.38,-.49]);
    paint('#b8ccde',[.27,-.76,.27,-.8,.4,-.8,.4,-.76]);
    if(smoke)for(let i=0;i<19;i++){
      const t=i/19;
      halo(.334+.62*t*t-.11*sin(5*t),-.77-t,.056+.15*t,.105+.06*t,'#c8d6e914')
    }
    paint('#141c2e',[-.55,-.31,-.19,-.685,.18,-.32,.49,-.4,.49,-.33,.15,-.27,-.19,-.59,-.51,-.26]);
    paint('#8cabc9',[-.2,-.681,.19,-.717,.513,-.388,.15,-.34]);
    paint('#d2e1ed',[-.554,-.327,-.206,-.71,.19,-.717,-.18,-.656,-.5,-.291]);
    paint('#a3c3d8',[.14,-.335,.515,-.388,.485,-.345,.17,-.283]);
    function light(x,y,w,h){
      halo(x,y,.29,.255,'#ff9224c4');
      g.fillStyle='#ffb84d';g.fillRect(x-w*.61,y-h*.56,w*1.22,h*1.12);
      g.fillStyle='#ffefad';g.fillRect(x-w/2,y-h/2,w,h);
      g.fillStyle='#793f27';g.fillRect(x-.0075,y-h/2,.015,h)
    }
    light(-.32,-.175,.091,.147);light(-.066,-.175,.091,.147);
    light(.31,-.184,.081,.124);light(-.19,-.44,.061,.07);
    paint('#7998b4',[-.54,.012,-.33,-.041,.018,-.018,.38,-.052,.53,-.029,.32,.006,-.3,.02]);
    halo(-.17,.013,.46,.11,'#ffd094ad');
    g.restore()
  }
  for(const [d,r] of [[.024,.021],[-.011,.035]]){
    const x=cabin*aspect+d*unit;
    chalet(x,bank(x/aspect)+.004,r*unit,r>.03)
  }
  g.globalCompositeOperation='destination-in';
  ribbon('#fff',u=>0,bottom);
  return canvas
};
})();
