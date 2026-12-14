(() => {
  function createPainter(canvas,compact){
  const ctx=canvas.getContext('2d');
  const makeCanvas=()=>typeof OffscreenCanvas==='function'?new OffscreenCanvas(1,1):document.createElement('canvas');
  const points = [], tau = Math.PI*2;
  const {sin,cos,pow,random,abs,max,min,sqrt} = Math;
  const clamp = x=>max(0,min(1,x));
  const smooth = x=>clamp(x)**2*(3-2*clamp(x));
  const sp = (x,n)=>Math.sign(x)*pow(abs(x),n);
  const violet=0, lime=1, glass=2, pink=3;
  // Each point has three destinations. Surface normals control visibility and rim lighting.
  function point(x,y,z,nx,ny,nz,material=violet,light=1,part=0) {
    const phase=tau*random();
    points.push({x,y,z,nx,ny,nz,material,light,part,seed:random(),
      key:.34+max(0,-.36*nx-.72*ny+.43*nz)*.55,hx:0,hy:0,knot:null,norm:null,t:0,strand:0,ax:0,ay:0,az:0,
      gustX:sin(phase),gustY:cos(phase),gustZ:sin(phase*4)});
  }
  function shell(cx,cy,cz,rx,ry,rz,power,rows,columns,shade,part=0) {
    if(compact){rows=Math.ceil(rows*.76);columns=Math.ceil(columns*.81)}
    for(let i=0;i<=rows;i++){
      const lat=(i/rows-.5)*Math.PI;
      const y=sp(sin(lat),power), r=sp(cos(lat),power);
      const count=Math.ceil(columns*r);
      for(let j=0;j<count;j++){
        const a=(j+(i%2)*.5)/count*tau;
        const x=r*sp(sin(a),power), z=r*sp(cos(a),power);
        const n=2/power-1;
        let nx=sp(x,n)/rx,ny=sp(y,n)/ry,nz=sp(z,n)/rz;
        const l=sqrt(nx*nx+ny*ny+nz*nz);
        const style=shade(x,y,z,i,j);
        if(style)point(cx+x*rx,cy+y*ry,cz+z*rz,nx/l,ny/l,nz/l,style[0],style[1],part);
      }
    }
  }
  // Rounded helmet with a recessed glass face and a double illuminated bevel.
  shell(0,-.325,0,.76,.586,.595,.69,123,365,(x,y,z,i)=>{
    const edge=pow(abs(x/.878),3.3)+pow(abs((y-.07)/.698),3.3);
    if(z>0 && edge<1) {
      if(edge>.9) return [violet,1.52];
      if(edge>.74) return [glass,.75];
      if(i%2 || random()<.56)return null;
      return [glass,.4+edge*.48+max(0,-x-y-.5)*.6];
    }
    if(abs(z+.22)<.03) return [glass,.9];
    return [violet,i%6===0?1.15:.85];
  });
  for(const side of [-1,1]){
    // The eye coordinates are projected onto the curvature of the visor.
    for(let i=-21;i<=21;i++)for(let j=-10;j<=10;j++){
      if(j*j+max(abs(i)-11,0)**2>100)continue;
      const x=side*.259+j*.007, y=.002+i*.0075;
      const z=.595*pow(1-pow(abs(x/.76),2/.69)-pow(abs(y/.586),2/.69),.69/2);
      point(x,y-.325,z+.013,side*.25,0,.97,lime,1.1,1);
    }
    shell(side*.726,-.29,-.045,.141,.258,.247,.77,44,88,(x,y,z,i)=>{
      if(side*x<0)return null;
      return abs(x)>.92?[lime,.92]:abs(x)>.69?[glass,.95]:[violet,i%4?1:1.5];
    });
    shell(side*.55,.56,.012,.154,.278,.212,.9,45,80,(x,y,z)=>
      abs(y+.37)<.07?[lime,.82]:[violet,.9],side<0?2:3);
  }
  shell(0,.535,0,.418,.368,.335,.78,64,143,(x,y,z,i)=>{
    if(y<-.73 || abs(y-.65)<.044)return [glass,1];
    if(z>0 && abs(y+.08)<.109 && abs(x)<.295)return [lime,1];
    return [violet,i%5===0?1.3:.79];
  });
  for(let i=0;i<30;i++)for(let j=0;j<12;j++)point(.018*cos(j*tau/12),-.9-i*.006,.018*sin(j*tau/12),0,0,1,violet,1.35);
  shell(0,-1.1,0,.069,.069,.069,1,16,32,()=>[lime,1.3]);
  const count = points.length;
  // Parallel tube rings follow the tangent of a trefoil.
  const curve = t=>[.279*(sin(t)+2*sin(2*t)),.279*(cos(t)-2*cos(2*t)),-.332*sin(3*t)];
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const unit=a=>{const d=Math.hypot(...a);return a.map(x=>x/d)};
  let readyForLetters=false,readyForKnot=false;
  function formLetters(){
  const type=makeCanvas();
  type.width=480;type.height=270;
  const ink=type.getContext('2d');
  ink.fillStyle='#fff';ink.font='900 267px Arial, sans-serif';ink.textAlign='center';
  ink.fillText('AR',240,233);
  const pixels=ink.getImageData(0,0,480,270).data, letter=[];
  for(let i=0;i<pixels.length;i+=4)if(pixels[i+3]>120)letter.push(i/4);
  for(const p of points){
    const idx=letter[Math.floor(random()*letter.length)];
    const depth=random();
    p.ax=(idx%480-240)*.0051;p.ay=(Math.floor(idx/480)-138)*.0051;
    p.az=depth<.42?.157:depth*.54-.383;
  }
  readyForLetters=true;
  }
  function formKnot(){
  const rings=Math.ceil(count/94);
  for(let i=0;i<rings;i++){
    const t=tau*i/rings,a=curve(t), tangent=unit(curve(t+.001).map((v,k)=>v-a[k]));
    const u=unit(cross(tangent,[0,0,1])),v=cross(tangent,u);
    for(let j=0;j<94;j++){
      const p=points[i*94+j];
      if(!p)break;
      const r=tau*j/94+t*3;
      const normal=u.map((x,k)=>x*cos(r)+v[k]*sin(r));
      p.knot=a;p.norm=normal;p.t=t;p.strand=j;
    }
  }
  readyForKnot=true;
  }
  const haze=Array.from({length:580},()=>({angle:tau*random(),radius:.68+random()*1.34,speed:random(),phase:random()*tau}));
  const base=[[ [53,19,153],[139,80,255],[184,154,255],[248,235,255] ],
    [[72,110,40],[154,232,42],[215,255,81],[248,255,207]],
    [[21,13,49],[49,27,102],[79,53,151],[124,88,193]],
    [[116,24,144],[221,46,164],[255,107,187],[255,225,253]]];
  const finishes={
    ultraviolet:base,
    lagoon:[
      [[5,54,126],[12,158,213],[116,231,255],[234,254,255]],
      [[8,105,94],[36,226,176],[128,255,190],[230,255,246]],
      [[2,17,42],[6,51,81],[19,89,123],[36,141,168]],
      [[7,93,96],[12,196,149],[118,255,228],[209,255,250]]
    ],
    sunset:[
      [[126,16,65],[231,66,103],[255,148,155],[255,237,225]],
      [[164,72,27],[255,157,56],[255,217,123],[255,251,210]],
      [[40,9,35],[75,16,56],[135,34,57],[188,53,79]],
      [[160,43,26],[244,107,38],[255,163,125],[255,245,220]]
    ],
    daylight:[
      [[32,15,90],[70,42,173],[110,76,228],[245,237,255]],
      [[0,95,136],[10,201,222],[87,248,250],[232,255,255]],
      [[14,6,46],[22,13,68],[38,28,104],[84,50,179]],base[3]
    ]
  };
  function compile(materials){
    return materials.map(stops=>{
      return Uint32Array.from({length:256},(_,i)=>{
        const k=i/255*2.9999,n=k|0,f=k-n;
        const [r,g,b]=stops[n].map((c,j)=>c+(stops[n+1][j]-c)*f);
        return (255<<24)|((b|0)<<16)|((g|0)<<8)|(r|0);
      });
    });
  }
  const pigments=compile(base);
  let paints=pigments,orbitLight='#bda6ff',eyeLight='#d7ff74';
  // Each eye particle has a second destination sampled inside a heart.
  for(const p of points){
    if(p.part!==1)continue;
    const a=p.seed*tau, r=Math.sqrt(random());
    p.hx=.132*r*sin(a)**3;
    p.hy=-.0085*r*(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a));
  }

  let w,h,scale,buffer,data,theme;
  const glow=makeCanvas(),g=glow.getContext('2d'),bloom=makeCanvas(),b=bloom.getContext('2d');
  const custom=new Float32Array(count*3);
  function buildCustom(sample){
    for(let i=0;i<count;i++){
      const offset=Math.floor(random()*sample.length/2)*2;
      custom[i*3]=sample[offset]+(random()-.5)*.013;
      custom[i*3+1]=sample[offset+1]+(random()-.5)*.013;
      custom[i*3+2]=(random()-.5)*.142;
    }

  }
  // Orbits are drawn in two passes so the foreground arc crosses the figure.
  function orbit(t,front,level,pressure) {
    const a=.48*sin(t*.53)-.27;
    const rx=scale*(1.04+pressure*.18), ry=scale*(.235+sin(t*.7)*.085);
    ctx.save();
    ctx.translate(w*.5,h*.5+scale*.012);
    ctx.rotate(a);
    ctx.globalCompositeOperation=front?'lighter':'destination-over';
    ctx.lineWidth=1.3;
    ctx.beginPath();
    ctx.ellipse(0,0,rx,ry,0,front?0:Math.PI,front?Math.PI:tau);
    ctx.strokeStyle=orbitLight;ctx.globalAlpha=.22*level;
    ctx.stroke();
    for(let j=0;j<2;j++) {
      const theta=(t*1.34+j*Math.PI)%tau;
      ctx.fillStyle=j?orbitLight:eyeLight;
      for(let k=0;k<60;k++) {
        const u=theta-k*.008;
        if((sin(u)>0)!==front)continue;
        const r=k===0?4.8:2.5*(1-k/60);
        ctx.globalAlpha=(1-k/60)*level;
        ctx.beginPath();
        ctx.arc(rx*cos(u),ry*sin(u),r,0,tau);
        ctx.fill();
      }
    }
    ctx.restore();
  }
  function draw(frame){
    const {time,elapsed,from,to,paused,pressure,hello,magnet,release,px,py,spin,knotAge,heartTime,handX,handY,holdPointX,holdPointY,burst,customColor}=frame;
    if(w!==frame.w||h!==frame.h){
      w=canvas.width=frame.w;h=canvas.height=frame.h;
      bloom.width=glow.width=w/4;bloom.height=glow.height=h/4;
      scale=min(h*.336,w*.385);
      buffer=ctx.createImageData(w,h);data=new Uint32Array(buffer.data.buffer);
    }
    const detail=frame.theme;
    if(detail && detail.name!==theme){
      theme=detail.name;
      paints=theme==='ultraviolet'?pigments:compile(finishes[theme]||base);
      orbitLight=detail.violet;
      eyeLight=theme==='daylight'?'#25e6ff':detail.lime;
    }
    if(frame.sketchPoints)buildCustom(frame.sketchPoints);
    if(!data)return;
    data.fill(0);
    const t=time;
    const amount=smooth((elapsed-.07)/1.28);
    const robot=(from===0?1-amount:0)+(to===0?amount:0);
    const knot=(from===1?1-amount:0)+(to===1?amount:0);
    const letters=(from===2?1-amount:0)+(to===2?amount:0);
    const freehand=(from===3?1-amount:0)+(to===3?amount:0);
    if(knot>.0001&&!readyForKnot)formKnot();
    if(letters>.0001&&!readyForLetters)formLetters();
    const palettes=freehand>.5?pigments:paints;
    const wave=sin(amount*Math.PI), launch=1-smooth(t/1.25);
    const split=wave*.56+(paused?0:launch*.47)+pressure*.59;
    const windX=sin(t*2),windY=cos(t*2);
    const waveHand=sin(Math.PI*clamp(hello/1.56))**2*robot;
    const activeOrbit=(.62+.34*magnet)*(1-wave*.5);
    const ripple=release<.92?release*2.65:0;
    const curious=robot*(.5+.5*cos(t*.92))**9*(1-magnet);
    const yaw=(sin(t*.86)*.285-.14+px*.49)*(1-.66*freehand)+spin+knot*knotAge*.72+wave*.75;
    const pitch=.11*sin(t*1.8)-py*.28+knot*.58-curious*.11;
    const roll=curious*.15+(-.115+.105*sin(t*1.4))*(1-.8*freehand)+knot*knotAge*.4+wave*.45;
    const cy=cos(yaw),sy=sin(yaw),cx=cos(pitch),sx=sin(pitch),cz=cos(roll),sz=sin(roll);
    const hover=sin(t*1.65)*.045+.027;
    const happy=robot*smooth(heartTime/.22)*smooth((2.45-heartTime)/.48);
    const wink=1-.94*pow(max(0,cos(t*2.16+2)),110);
    const look=sin(t*1.2)*.027*curious;
    const leftArm=sin(t*2.1+4)*.36+.32,rightArm=sin(t*2.1+6)*.36+.32;
    const lift=waveHand*(2.28+.28*sin(hello*15)),handCos=cos(lift),handSin=sin(lift);
    const pulse=sin(t*3.1);
    const radius=.215+.032*pulse;
    const sweep=(t*.33%1)*3.1-1.55;
    for(let i=0;i<count;i++){
      const p=points[i];
      const f=p.nx*(-sy*cx)+p.ny*sx+p.nz*cy*cx;
      if(robot>.995 && f<-.065)continue;
      let x=p.x,y=p.y,z=p.z,light=p.light,paint=p.material;
      if(p.part===1){
        const center=x>0?.259:-.259;
        const bend=((x-center)/.07)**2;
        y=((y+.325)*wink*(1-.68*waveHand)+waveHand*(.11*bend-.06))-.325+py*.034;
        x+=px*.043+look;
        if(happy>.001){
          x+=(center+p.hx+px*.043-x)*happy;
          y+=(-.34+p.hy+py*.034-y)*happy;
          if(happy>.34)paint=pink;
        }
      }
      if(p.part>1){
        const arm=p.part===2?leftArm:rightArm;
        const side=p.part===2?-1:1;
        x+=side*(p.y-.32)*arm;
        y-=arm**2*.22;
        if(p.part===3 && waveHand>0){
          const dx=x-.495,dy=y-.365;
          x=.495+handCos*dx+handSin*dy;
          y=.365+handCos*dy-handSin*dx;
        }
      }
      const edge=1-abs(f);
      let lit=(p.key+.38*edge*edge*edge)*light;
      if(paint===lime)lit=.64;
      if(p.part===1&&happy>.34)lit=.7+p.seed*.2;
      if(paint===glass)lit*=.65;
      if(knot>.0001){
        const n=p.norm, a=p.knot;
        const rad=radius+.026*sin(8*p.t-t*3.8+p.strand*.2);
        x=x*robot+(a[0]+n[0]*rad)*knot;
        y=y*robot+(a[1]+n[1]*rad)*knot;
        z=z*robot+(a[2]+n[2]*rad)*knot;
        const facing=n[0]*(-sy*cx)+n[1]*sx+n[2]*cy*cx;
        if(knot>.995 && facing<-.18)continue;
        if(knot>.5){
          paint=sin(p.t*3-t*1.8)>.05?pink:violet;
          lit=.29+.39*max(0,n[1]*-.7+n[2]*.55)+.27*(1-abs(facing))+.13*sin(p.strand*.6+t*3);
          if(p.strand%23===0)lit+=.4;
        }
      }else{x*=robot;y*=robot;z*=robot}
      if(letters>.0001){
        x+=p.ax*letters;y+=p.ay*letters;z+=p.az*letters;
        if(letters>.5){
          paint=p.ax>0?lime:violet;
          lit=.32+(p.az+.22)*.97+.18*cos(t*4+p.ay*6+p.ax*4);
        }
      }
      if(freehand>.0001){
        x+=custom[i*3]*freehand;
        y+=custom[i*3+1]*freehand;
        z+=(custom[i*3+2]+.055*sin(t*2+4*x+4*y))*freehand;
        if(freehand>.5){
          paint=customColor;
          lit=.28+p.seed*.41+.24*max(0,cos(t*3-x*4-y*2));
        }
      }
      if(split>.0001){
        const scatter=split*(.14+p.seed);
        x+=scatter*(p.gustX*windY+p.gustY*windX);
        y+=scatter*(p.gustY*windY-p.gustX*windX);
        z+=scatter*p.gustZ;
      }
      const X=x*cy+z*sy,Z=z*cy-x*sy,Y=y*cx-Z*sx,depth=Z*cx+y*sx;
      const magnify=scale*(1+.1*depth);
      let screenX=w*.5+(X*cz-Y*sz)*magnify;
      let screenY=h*.5+(X*sz+Y*cz+hover)*magnify;
      if(magnet>.02){
        const dx=(screenX-handX)/scale,dy=(screenY-handY)/scale;
        const force=max(0,1-(dx*dx+dy*dy)*12)*magnet;
        screenX+=force*(dx*.33-dy*.34)*scale;
        screenY+=force*(dy*.33+dx*.34)*scale;
        lit+=force*.34;
      }
      if(ripple>0){
        const dx=(screenX-holdPointX)/scale,dy=(screenY-holdPointY)/scale;
        const band=max(0,1-abs(sqrt(dx*dx+dy*dy)-ripple)*4)*(1-release);
        screenX+=band*dx*.24*scale;screenY+=band*dy*.24*scale;
        lit+=band*.65;
      }
      const ix=screenX|0, iy=screenY|0;
      if(ix<1||iy<1||ix>w-4||iy>h-4)continue;
      const idx=iy*w+ix;
      const beam=max(0,1-abs(y-sweep)*12);
      const color=(p.part===1&&happy>.34?pigments:palettes)[paint][clamp(lit+.12*depth+.3*beam+.21*(p.seed-.5))*255|0];
      data[idx]=color;
      if(p.seed>.18||paint===lime){
        data[idx+w]=data[idx+1]=data[idx+w+1]=color;
        if(p.seed>.91||paint===lime) data[idx+2+w]=data[idx+1+w+w]=color;
      }
    }
    ctx.putImageData(buffer,0,0);
    orbit(t,false,activeOrbit,pressure);
    g.clearRect(0,0,glow.width,glow.height);
    g.drawImage(canvas,0,0,glow.width,glow.height);
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    ctx.globalAlpha=.39;
    ctx.drawImage(glow,0,0,w,h);
    // Diffuse light at quarter resolution, then composite it over the sharp particles.
    b.clearRect(0,0,bloom.width,bloom.height);
    b.filter='blur(3.25px)';
    b.drawImage(glow,0,0);
    ctx.globalAlpha=.37;
    ctx.drawImage(bloom,0,0,w,h);
    for(const p of haze){
      const a=p.angle+t*(.13+.39*p.speed);
      const r=p.radius+.11*sin(t*1.9+p.phase)+max(0,1-burst)*burst*2;
      const x=w*.5+scale*(r*cos(a)+px*.12*p.speed), y=h*.5+scale*(r*sin(a)*.75-.22*r*cos(a)+py*.15);
      ctx.globalAlpha=(.34+.26*sin(t*2.4+p.phase))*p.speed;
      ctx.fillStyle=p.speed>.92?eyeLight:orbitLight;
      const size=p.speed>.96?4:2;
      ctx.fillRect(x,y,size,size);
    }
    ctx.restore();
    orbit(t,true,activeOrbit,pressure);
  }

  return draw;
  }

  if(typeof document==='undefined'){
    let output,render;
    self.onmessage=({data:frame})=>{
      if(!render){
        output=new OffscreenCanvas(frame.w,frame.h);
        render=createPainter(output,frame.compact);
      }
      render(frame);
      const bitmap=output.transferToImageBitmap();
      self.postMessage(bitmap,[bitmap]);
    };
    return;
  }
  const canvas=document.querySelector('#sculpture'),ctx=canvas.getContext('2d');
  const {sin,cos,pow,random,abs,max,min}=Math;
  const clamp=x=>max(0,min(1,x)), smooth=x=>clamp(x)**2*(3-2*clamp(x)),violet=0;
  let theme,worker,paint,busy=false,queued=false,sketchPoints,lastShape;
  // Send only one frame at a time. If the user scrolls away we stop requesting frames.
  function fallback(){
    worker?.terminate();worker=null;
    busy=false;rendered=false;sketchPoints=lastShape;
    redraw();
  }
  if(typeof Worker==='function' && typeof OffscreenCanvas==='function' && location.protocol!=='file:'){
    try{
      worker=new Worker(document.currentScript.src);
      worker.onerror=fallback;
      worker.onmessage=({data:bitmap})=>{
        if(bitmap.width===w&&bitmap.height===h){
          ctx.clearRect(0,0,w,h);
          ctx.drawImage(bitmap,0,0);rendered=true;
        }
        bitmap.close();busy=false;
        if(queued||!paused||!rendered){queued=false;redraw()}
      };
    }catch{worker=null}
  }
  document.addEventListener('palettechange',({detail})=>{theme=detail;rendered=false;redraw()});
  const playback=document.querySelector('.playback'), buttons=[...document.querySelectorAll('.scene')];
  const preference=matchMedia('(prefers-reduced-motion: reduce)');
  let paused=preference.matches, visible=true, raf, last=0, time=0, from=0, to=0, elapsed=2, burst=10;
  let knotAge=0,aimX=0,aimY=0,px=0,py=0,drag=null,spin=0,inertia=0;
  let w,h,rendered=false;
  function resize(){
    const box={width:canvas.clientWidth,height:canvas.clientHeight};
    const dpr=min(devicePixelRatio>1?2:1.5,innerWidth<=680?1.48:2,1000/box.width,880/box.height);
    w=canvas.width=Math.round(box.width*dpr);h=canvas.height=Math.round(box.height*dpr);
    rendered=false;
    redraw();
  }
  function select(next, instant=false){
    if(elapsed>.63)from=to;
    if(next===1 && from!==1)knotAge=0;
    to=next; elapsed=instant?2:0;
    burst=instant?10:0;
    canvas.setAttribute('aria-label',['A waving particle robot','A swirling particle knot','The initials AR in particles','Your custom particle sculpture'][to]);
    buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===to)));
    redraw();
  }
  function setMotion(){
    if(paused){magnet=pressure=0;hello=4;release=3;if(elapsed<1.35)elapsed=1.35}
    playback.title=paused?'Play motion':'Pause motion';
    playback.setAttribute('aria-label',playback.title);
    document.body.classList.toggle('paused',paused);
    document.dispatchEvent(new Event('motionchange'));
    redraw();
  }
  playback.addEventListener('click',()=>{paused=!paused;setMotion()});
  preference.addEventListener('change',e=>{paused=e.matches;setMotion()});
  buttons.slice(0,3).forEach((button,i)=>button.addEventListener('click',()=>select(i,paused)));
  const sketch=document.querySelector('#sketch');
  const stage=canvas.closest('.stage');
  const showcase=document.querySelector('#showcase');
  let customColor=violet,heartTime=12,lastTap=-1000,tapX=0,tapY=0,heartTimer;
  function delight(){
    if(paused||preference.matches)return;
    select(0,true);from=0;
    hello=0;heartTime=0;lastTap=-1000;
    spin=0;inertia=0;
    stage.classList.add('is-happy');
    clearTimeout(heartTimer);
    heartTimer=setTimeout(()=>stage.classList.remove('is-happy'),2480);
    for(let i=0;i<7;i++){
      const mote=document.createElementNS('http://www.w3.org/2000/svg','svg');
      mote.setAttribute('class','heart-dust');mote.setAttribute('aria-hidden','true');
      mote.setAttribute('viewBox','0 0 24 24');
      mote.innerHTML='<path fill="currentColor" d="M12 21C8 17 1 13 1 7a6 6 0 0 1 11-3A6 6 0 0 1 23 7c0 6-7 10-11 14Z"/>';
      stage.append(mote);
      const side=i%2?1:-1,r=stage.clientWidth;
      const end=side*(.2+random()*.23)*r;
      const rise=-stage.clientHeight*(.22+random()*.22);
      const anim=mote.animate([
        {transform:'translate('+side*r*.095+'px,0) scale(.15)',opacity:0},
        {opacity:.94,offset:.25},
        {transform:'translate('+end+'px,'+rise+'px) scale('+(random()+.68)+') rotate('+side*26+'deg)',opacity:0}
      ],{delay:i*86,duration:1150+random()*450,easing:'cubic-bezier(.18,.62,.44,1)',fill:'both'});
      anim.onfinish=()=>mote.remove();
    }
  }
  let lastButton=-1000;
  buttons[0].addEventListener('click',()=>{
    const now=performance.now();
    if(now-lastButton<430){delight();lastButton=-1000}else lastButton=now;
  });
  let handX=0,handY=0,near=false,magnet=0,pressure=0,release=3,hello=4;
  let holdPointX=0,holdPointY=0,still=0;

  document.addEventListener('sculpt',({detail:{points:sample,color}})=>{
    customColor=color;
    sketchPoints=lastShape=sample;
    spin=inertia=0;
    select(3,paused);
  });
  sketch.addEventListener('close',redraw);
  function pointer(e){
    if(!visible || paused || sketch.open || showcase.open)return;
    const r=canvas.getBoundingClientRect();
    const u=(e.clientX-r.left)/r.width,v=(e.clientY-r.top)/r.height;
    aimX=clamp(u)*2-1;
    aimY=clamp(v)*2-1;
    handX=u*w; handY=v*h;
    near=!!drag||e.target===canvas;
    if(drag&&drag.id===e.pointerId){
      const delta=e.clientX-drag.x;
      drag.travel+=abs(delta);
      drag.x=e.clientX;
      spin+=delta*.013;
      inertia=min(.12,max(-.12,delta*.008));
    }
  }
  window.addEventListener('pointermove',pointer,{passive:true});
  canvas.addEventListener('pointerenter',()=>{
    if(!paused && hello>2.2)hello=0;
  });
  canvas.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    drag={x:e.clientX,travel:0,id:e.pointerId,start:performance.now()};
    canvas.setPointerCapture(e.pointerId);
    stage.classList.add('holding');
    pointer(e);
    still=0;
  });
  function stop(e){
    if(!drag||drag.id!==e.pointerId)return;
    const held=performance.now()-drag.start;
    if(e.type==='pointerup'&&drag.travel<7){
      if(held<310 || paused){
        const now=performance.now();
        if(!paused&&!preference.matches&&now-lastTap<385&&Math.hypot(tapX-e.clientX,tapY-e.clientY)<42){
          delight();
        }else{
          lastTap=now;tapX=e.clientX;tapY=e.clientY;
          select((to+1)%3,paused);
        }
      }else{
        release=0;holdPointX=handX;holdPointY=handY;
        burst=0;
      }
    }
    drag=null;still=0;stage.classList.remove('holding');
    if(e.pointerType!=='mouse')near=false;
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,stop);
  canvas.addEventListener('pointerleave',()=>{near=false;aimX=aimY=0});
  let settleTimer,moving=false,average=8;
  function loop(now){
    raf=0;
    if(!visible||document.hidden||sketch.open||showcase.open||(!paused&&rendered&&(moving||Number(canvas.style.getPropertyValue("--source-opacity")||1)<.1)))return;
    if(busy){queued=true;return}
    const interval=average>18?31:average>13?20:13;
    if(!paused && now-last<interval){redraw();return}
    const dt=min(.1,(now-last)/1000||0);
    last=now;
    if(!paused){
      time+=dt;heartTime+=dt;elapsed+=dt;burst+=dt;hello+=dt;release+=dt;
      magnet+=((near?1:0)-magnet)*dt*8;
      if(drag && drag.travel<7)still+=dt;
      pressure+=(smooth((still-.2)*2)-pressure)*dt*9;
      if(to===1)knotAge+=dt;
      px+=(aimX-px)*dt*6;py+=(aimY-py)*dt*6;
      if(!drag){spin+=inertia*(1-pow(.9,dt*60))/.1;inertia*=pow(.9,dt*60);spin*=pow(.967,dt*60)}
      if(!drag&&!near&&to!==3&&elapsed>(to===0?15:7.5))select((to+1)%3);
    }
    const started=performance.now();
    const frame={time,elapsed,from,to,paused,pressure,hello,magnet,release,px,py,spin,knotAge,heartTime,handX,handY,holdPointX,holdPointY,burst,customColor,theme,w,h,sketchPoints,compact:innerWidth<=700};
    sketchPoints=null;
    if(worker){
      busy=true;
      worker.postMessage(frame);
      return;
    }
    if(!paint)paint=createPainter(canvas,true);
    paint(frame);rendered=true;
    average+=(min(60,performance.now()-started)-average)*.08;
    if(!paused&&!raf)raf=requestAnimationFrame(loop);
  }
  function redraw(){
    if(!raf && visible && !document.hidden)raf=requestAnimationFrame(loop);
  }
  // Let the compositor handle the takeoff while the page is scrolling.
  window.addEventListener('scroll',()=>{
    if(!visible)return;
    moving=scrollY>12;
    clearTimeout(settleTimer);
    if(!moving){redraw();return}
    settleTimer=setTimeout(()=>{moving=false;redraw()},175);
  },{passive:true});
  canvas.addEventListener('flightrest',redraw);
  document.addEventListener('showcasechange',redraw);
  document.addEventListener('motionchange',()=>{
    if(!paused)return;
    heartTime=12;stage.classList.remove('is-happy');
    stage.querySelectorAll('.heart-dust').forEach(mote=>mote.remove());
  });
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;redraw()}).observe(canvas);
  document.addEventListener('visibilitychange',redraw);
  setMotion();
  resize();
})();
