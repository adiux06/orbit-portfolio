(() => {
  const $=selector=>document.querySelector(selector);
  const layer=$('#flight'), avatar=layer.querySelector('img'), canvas=layer.querySelector('canvas');
  const ctx=canvas.getContext('2d'), hero=$('#sculpture'), landing=$('.contact-orb');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const {min,max,abs,cos,sin}=Math;
  const clamp=(v,low=0,high=1)=>min(high,max(low,v));
  const smooth=v=>{v=clamp(v); return v*v*(3-2*v)};
  const mix=(a,b,t)=>a+(b-a)*t;
  const on=()=>!document.body.classList.contains('paused')&&!reduced.matches;
  let width,height,limit,launch,dockStart,dockEnd,route=[],request=0,dirty=true;
  let pos=scrollY,lastTime=0,bank=0,drift=0,flying=false,previous=null,alive=false;
  let glow=0,arrived=false;
  const trail=[];
  const lamp=layer.querySelector('.pilot-light');
  const rings=$('.orbit-lines');
  // A single pilot owns both scroll flight and edge grips. Transfer control
  // on intentional pointer motion, so scrolling past a card never grabs it.
  const peek=layer.querySelector('.pilot-peek');
  const gaze=peek.querySelector('.peek-gaze');
  const dock=$('#showcase'), pad=$('#sketch');
  const home=document.createComment('pilot home');
  layer.before(home);
  const suitable='button:not(:disabled),a.button,a.header-cta,a.text-link,.project-links a,.desktop-nav a,.contact-secondary,.reach-row a,.project-card';
  const edgeMarks=new WeakMap();
  document.querySelectorAll('.project-card').forEach(card=>{
    const pin=document.createElement('span');
    pin.className='pilot-pin';pin.setAttribute('aria-hidden','true');
    card.append(pin);edgeMarks.set(card,pin);
  });
  let perch=null,phaseStart=0,startPoint=null,initialMix=0,initialGrip=0;
  let strength=0,grip=0,changing=false,trackingUntil=0,grace=0,queuedTarget=null;
  let mx=0,my=0,look=0,lookDown=0,ignoreUntil=0;
  const overlay=()=>dock.open||pad.open;
  function changeTarget(el){
    if(el===perch)return;
    const now=performance.now();
    if(el&&(!el.isConnected||!on()||now<ignoreUntil))return;
    if(perch)perch.classList.remove('pilot-host');
    perch=el;
    if(el)el.classList.add('pilot-host');
    phaseStart=now;initialMix=strength;initialGrip=grip;
    startPoint=previous?{...previous}:null;
    changing=true;trackingUntil=now+920;
    layer.classList.add('visiting');
    wake();
  }
  function forget(){
    clearTimeout(grace);queuedTarget=null;
    changeTarget(null);
  }
  function consider(el){
    if(el===queuedTarget)return;
    clearTimeout(grace);queuedTarget=el;
    if(el!==perch)grace=setTimeout(()=>changeTarget(el),el?55:95);
  }
  document.addEventListener('pointermove',e=>{
    if(e.pointerType==='touch'||!on()||e.buttons||performance.now()<ignoreUntil)return;
    mx=e.clientX;my=e.clientY;
    const next=e.target.closest(suitable);
    consider(next);
    if(perch){
      trackingUntil=performance.now()+540;
      wake();
    }
  },{passive:true});
  document.addEventListener('pointerout',e=>{
    if(!e.relatedTarget)forget();
    else if(perch&&!perch.contains(e.relatedTarget))consider(e.relatedTarget.closest?.(suitable)||null);
  });
  document.addEventListener('pointerdown',e=>{
    if(e.pointerType==='touch'||e.target.closest('.md-board,input,.ft-transport,.sketch-pad'))forget();
  },{passive:true});
  document.addEventListener('scroll',()=>{
    ignoreUntil=performance.now()+110;
    forget();
  },{passive:true,capture:true});
  window.addEventListener('blur',forget);
  document.addEventListener('motionchange',forget);
  function syncLayer(){
    const parent=dock.open?dock:pad.open?pad:null;
    if(parent===layer.parentElement||(!parent&&home.nextSibling===layer))return;
    forget();stop();dirty=true;
    if(parent)parent.append(layer);else home.after(layer);
    wake();
  }
  document.addEventListener('showcasechange',syncLayer);
  new MutationObserver(syncLayer).observe(pad,{attributes:true,attributeFilter:['open']});
  function gripPoint(){
    const card=edgeMarks.has(perch);
    const rect=perch.getBoundingClientRect();
    if(!rect.width||!rect.height||rect.bottom<=0||rect.top>=height)return null;
    let edge=rect.top, x=rect.left+rect.width*.5;
    if(card){
      const mark=edgeMarks.get(perch).getBoundingClientRect();
      x=mark.left;edge=mark.top;
      // A tall project may already be partly above the screen. In that case
      // rest on the visible divider between the demo and the project notes.
      if(edge<65){
        const seam=perch.querySelector('.project-content').getBoundingClientRect().top;
        if(seam>125&&seam<height-18)edge=seam;
      }
    }
    const inHeader=!!perch.closest('.site-header');
    const d=card?clamp(rect.width*.205,83,118):clamp(rect.width*.64,43,73);
    const available=inHeader||overlay()?edge-2:edge-6;
    const size=min(d,max(32,available*1.48));
    edge=max(edge,size*.66+2);
    x=clamp(x,size*.48+2,width-size*.48-2);
    return {x,y:edge-size*26/160,d:size};
  }
  function visit(now,dt,routePoint){
    if(!perch&&!changing)return null;
    let dest=perch?gripPoint():null;
    if(perch&&!dest)forget();
    const end=dest||routePoint;
    const start=startPoint||routePoint;
    const travel=Math.hypot(end.x-start.x,end.y-start.y);
    const duration=perch?clamp(310+travel*.23,335,585):440;
    const f=clamp((now-phaseStart)/duration);
    const t=smooth(f);
    strength=mix(initialMix,perch?1:0,t);
    grip=initialGrip*(1-smooth(f/.31))+(perch?smooth((f-.59)/.37):0);
    const arc=min(72,travel*.17)*sin(Math.PI*f)**2;
    const x=mix(start.x,end.x,t);
    const d=mix(start.d,end.d,smooth(f));
    const y=max(d*.46,mix(start.y,end.y,t)-arc);
    const follow=1-Math.exp(-dt/82);
    look+=(clamp((mx-x)*.085,-7,7)-look)*follow;
    lookDown+=(clamp((my-y)*.025,0,4)-lookDown)*follow;
    gaze.style.transform='translate('+look+'px,'+lookDown+'px)';
    if(f===1){
      changing=false;
      if(!perch){
        layer.classList.remove('visiting');
        startPoint=null;
      }
    }
    return {x,y,d};
  }
  function lightPilot(x,y,d,power){
    lamp.style.transform='translate3d('+(x-160)+'px,'+(y-160)+'px,0) scale('+(d/80+.19*glow)+')';
    lamp.style.opacity=String(.48+glow*.47);
    document.dispatchEvent(new CustomEvent('pilotmove',{detail:{x,y,power}}));
  }
  let palette={violet:'#bda6ff',lime:'#d7ff74',aura:'#653bf0'};
  document.addEventListener('palettechange',({detail})=>{palette=detail;wake()});
  // A reversible swirl bridges the particles and the smaller flying robot.
  const flecks=Array.from({length:126},(_,i)=>({
    phase:i*2.399963,
    radius:.56+.44*Math.sin(i*33.37),
    size:1.2+(i%5)*.33
  }));
  function transfer(x,y,progress){
    if(progress<=0||progress>=1)return;
    const reach=min(width*.21,height*.24)*(1-progress);
    ctx.save();
    ctx.globalAlpha=Math.sin(progress*Math.PI)*.82;
    for(const p of flecks){
      const a=p.phase+progress*3.6;
      const r=reach*(.42+.58*p.radius)+16;
      ctx.fillStyle=p.size>2.4?palette.lime:palette.violet;
      ctx.fillRect(x+r*cos(a),y+r*sin(a)*.87,p.size,p.size);
    }
    ctx.restore();
  }

  // Offset coordinates ignore the tilt and parallax transforms applied by the page.
  function bounds(el){
    let x=0,y=0;
    for(let p=el;p;p=p.offsetParent){ x+=p.offsetLeft;y+=p.offsetTop }
    return {x,y,w:el.offsetWidth,h:el.offsetHeight,bottom:y+el.offsetHeight};
  }
  function measure(){
    const oldWidth=width,oldHeight=height;
    width=layer.clientWidth;
    height=layer.clientHeight;
    if(!width||!height)return;
    const ratio=min(devicePixelRatio||1,1.3,1700/max(width,height));
    canvas.width=Math.round(width*ratio);
    canvas.height=Math.round(height*ratio);
    ctx.setTransform(ratio,0,0,ratio,0,0);
    limit=max(1,document.documentElement.scrollHeight-innerHeight);
    const small=matchMedia('(max-width:760px)').matches, middle=min(height*.49,620);
    const size=small?clamp(width*.146,46,68):clamp(width*.067,68,101);
    const rail=small?min(36,size*.62):min(size*.68, max(45,width*.045));
    const stage=bounds($('.stage'));
    const work=bounds($('.work-section'));
    const grid=bounds($('.project-grid'));
    const left=max(rail*.532+2,grid.x*.52), right=width-left;
    const center=width*.5;
    const stack=bounds($('.stack-section'));
    const contact=bounds($('.contact-section'));
    const orb=bounds(landing);
    const heading=bounds($('.section-heading'));
    const rows=Array.from(document.querySelectorAll('.project-card'),bounds)
      .filter((card,i,all)=>!i||Math.abs(card.y-all[i-1].y)>5);
    const footer=bounds($('.work-footer'));
    route=[];
    // A knot on the route stores the scrollbar location and the position in the viewport.
    function knot(s,x,y,d=size){
      const time=max(route.length?route[route.length-1].s+1:0,s);
      route.push({s:time,x:clamp(x,d*.51+3,width-d*.51-3),y,d});
    }
    const air=min(height*.155,132);
    const entry=max(320,(work.y+heading.y)*.5-middle);
    const ox=stage.x+stage.w*.5,oy=stage.y+stage.h*.465;
    launch=clamp(entry*.48,145,260);
    knot(0,ox,oy,size*1.8);
    knot(launch*.69,ox,oy-launch*.69,size*1.41);
    knot(launch,ox+stage.w*.05,oy-launch*.87,size*1.12);
    knot(entry*.68,ox+stage.w*.27,middle-air*.15,size);
    knot(entry*.83,ox+stage.w*.045,middle+air*.58,size*1.04);
    knot(entry,ox-stage.w*.17,middle,size*.93);
    knot(entry+.56*(grid.y-middle-entry),right,middle-air*.24,rail);
    // Sweep from one margin to the other precisely between consecutive project rows.
    let edge=right;
    rows.forEach((row,i)=>{
      const next=rows[i+1]||footer;
      const gap=(next.y+row.bottom)*.5;
      const cross=gap-middle;
      const other=edge===right?left:right;
      const inward=edge===right?-1:1;
      const rise=min(air*1.58,row.h*.30);
      knot(row.y+row.h*.32-middle,edge,middle-air*.53,rail);
      knot(row.y+row.h*.48-middle,edge+inward*(small?3:10),middle+air*.56,rail*.94);
      knot(cross-rise,edge,middle+rise,rail);
      knot(cross-rise*.51,mix(edge,other,.18),middle+rise*.51-10,size*.85);
      knot(cross,center,middle+6,min(size,next.y-row.bottom+9));
      knot(cross+rise*.51,mix(edge,other,.82),middle-rise*.51-10,size*.85);
      knot(cross+rise,other,middle-rise,rail);
      edge=other;
    });
    // One wide, unhurried turn between the last project and the bio.
    const start=route.at(-1).s;
    const aboutTop=bounds($('.about-copy')).y;
    const end=max(start+280,aboutTop-middle);
    const span=end-start;
    const near=edge===right?1:-1;
    const gutter=small?right:width*.415;
    knot(start+span*.24,edge,middle-air*.57,rail);
    knot(start+span*.48,center+near*width*.14,middle+air*.15,size);
    knot(start+span*.70,center-near*width*.09,middle+air*.53,size*.96);
    knot(end,gutter,middle-air*.3,rail);
    const stackEntry=stack.y-middle;
    knot(end+(stackEntry-end)*.55,gutter,middle+air*.34,rail);
    knot(stackEntry-air*.45,gutter,middle+air*.45,rail);
    knot(stackEntry,width*.64,middle,size*.91);
    knot(stackEntry+air*.6,right,middle-air*.6,rail);
    knot(stackEntry+stack.h*.36,right,middle-air*.18,rail);
    knot(stackEntry+stack.h*.65,right,middle+air*.3,rail);
    // Finish inside the back-to-top halo, accounting for its desktop translateY(-50%).
    const padX=orb.x+orb.w*.5;
    const padY=orb.y+orb.h*(small?.43:-.07);
    dockEnd=min(limit,max(0,padY-height*.46));
    // Extra-tall screens can show the stack and the landing site simultaneously.
    // Reserve the last stretch for the landing even with very little scroll travel.
    while(route.length>2 && route.at(-1).s>dockEnd-air*1.45)route.pop();
    dockStart=max(route.at(-1).s+2,min(contact.y-middle,dockEnd-air));
    const runway=dockEnd-dockStart;
    knot(dockStart,right,middle-air*.34,rail);
    knot(dockStart+runway*.58,padX+orb.w*.16,mix(middle,padY-dockEnd,.48)-air*.48,orb.w*.39);
    knot(dockEnd,padX,padY-dockEnd,orb.w*.55);
    if(dockEnd<limit)knot(limit,padX,padY-limit,orb.w*.55);
    if(!previous||abs(oldWidth-width)>70||abs(oldHeight-height)>180){
      trail.length=0;previous=null;
      pos=clamp(scrollY,0,limit);drift=0;
    }
    dirty=false;
  }

  // Shape-preserving cubic interpolation keeps the pilot inside the viewport on tight turns.
  function sample(s){
    let i=0;
    while(i<route.length-2 && s>route[i+1].s)i++;
    const a=route[i], b=route[i+1], pre=route[i-1]||a, post=route[i+2]||b;
    const span=b.s-a.s, f=clamp((s-a.s)/span);
    function coordinate(key){
      const slope=(l,r)=>(r[key]-l[key])/max(1,r.s-l.s);
      const tangent=(v,w)=>v*w>0?2*v*w/(v+w):0;
      const v=slope(a,b);
      const m0=tangent(slope(pre,a),v);
      const m1=tangent(v,slope(b,post));
      return mix(a[key],b[key],smooth(f))+f*(1-f)*span*((1-f)*m0-f*m1);
    }
    return {x:coordinate('x'),y:coordinate('y'),d:coordinate('d')};
  }

  function vapor(now,engine,thrust,docked){
    ctx.clearRect(0,0,width,height);
    while(trail.length&&now-trail[0].at>450)trail.shift();
    if(!trail.length||Math.hypot(engine.x-trail.at(-1).x,engine.y-trail.at(-1).y)>1.5){
      trail.push({...engine,at:now});
    }
    const end=trail.length-1;
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    ctx.lineJoin=ctx.lineCap='round';
    // Nested tapered strokes with a broken phosphor core.
    for(let i=1;i<=end;i++){
      const a=trail[i-1], b=trail[i];
      const life=clamp(1-(now-a.at)/450);
      const length=Math.hypot(a.x-b.x,a.y-b.y);
      if(length<.15)continue;
      ctx.beginPath();
      ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);
      ctx.globalAlpha=life*life*.17;
      ctx.lineWidth=life*7;ctx.strokeStyle=palette.aura;ctx.stroke();
      ctx.globalAlpha=life*.59;
      ctx.lineWidth=life*1.85;ctx.strokeStyle=palette.violet;ctx.stroke();
      if(life>.68){
        ctx.globalAlpha=(life-.68)*2;
        ctx.lineWidth=1.6;ctx.strokeStyle=palette.lime;ctx.stroke();
      }
      const age=1-life;
      const phi=a.at*.095;
      ctx.globalAlpha=life*.45;
      ctx.fillStyle=i%3?palette.violet:palette.lime;
      const dust=life*2.6;
      ctx.fillRect(a.x+cos(phi)*age*42,a.y+sin(phi)*age*36,dust,dust);
    }
    const light=ctx.createRadialGradient(engine.x,engine.y,0,engine.x,engine.y,engine.d*.28);
    light.addColorStop(0,palette.lime);light.addColorStop(.25,palette.lime+'88');light.addColorStop(1,palette.lime+'00');
    ctx.fillStyle=light;
    ctx.globalAlpha=(.28+thrust*.58)*(1-docked);
    ctx.fillRect(engine.x-engine.d*.3,engine.y-engine.d*.3,engine.d*.6,engine.d*.6);
    ctx.restore();
  }
  function landingPulse(){
    const wave=document.createElement('i');
    wave.className='arrival';
    landing.append(wave);
    wave.addEventListener('animationend',()=>wave.remove(),{once:true});
  }
  function stop(){
    if(perch)perch.classList.remove('pilot-host');
    clearTimeout(grace);perch=queuedTarget=startPoint=null;
    strength=initialMix=initialGrip=grip=0;changing=false;trackingUntil=0;
    layer.classList.remove('visiting','gripping');
    peek.style.opacity='0';avatar.style.opacity='1';
    layer.style.visibility='hidden';
    layer.style.opacity='0';
    lightPilot(-500,-500,0,0);
    rings.style.removeProperty('opacity');
    hero.style.removeProperty('--source-opacity');
    hero.style.removeProperty('--source-scale');
    hero.style.removeProperty('--source-y');
    flying=false;drift=0;
    landing.style.removeProperty('--landing');
    trail.length=0;previous=null;bank=glow=0;
    alive=false;
    hero.dispatchEvent(new Event("flightrest"));
  }
  function frame(now){
    request=0;
    if(!on()||document.hidden){stop();dirty=true;return}
    if(overlay()&&!perch&&!changing){if(alive)stop();return}
    if(dirty)measure();
    if(!route.length)return;
    const dt=clamp(now-lastTime,1,40);lastTime=now;
    const target=clamp(scrollY,0,limit);
    // Analytic critically damped response. Wheel notches don't reset the pilot's velocity.
    const delta=pos-target;
    const omega=.018 + .012*smooth(abs(delta)/height);
    const fall=Math.exp(-omega*dt);
    const temp=(drift+omega*delta)*dt;
    pos=clamp(target+(delta+temp)*fall,0,limit);
    drift=(drift-omega*temp)*fall;
    if(abs(target-pos)<.16 && abs(drift)<.004){pos=target;drift=0}
    if(pos<2&&target<2&&!perch&&!changing){if(alive)stop();return}
    alive=true;
    const point=sample(pos);
    const launched=smooth((pos/launch-.49)/.48);
    const docked=smooth((pos-dockStart)/max(1,dockEnd-dockStart));
    // Blend onto the actual landing pad as it moves with the page.
    if(docked>0){
      const rect=landing.getBoundingClientRect();
      const blend=smooth((docked-.48)/.52);
      point.x=mix(point.x,rect.left+rect.width*.5,blend);
      point.y=mix(point.y,rect.top+rect.height*.43,blend);
      point.d=mix(point.d,rect.width*.55,blend);
    }
    // Follow the curve in screen space as well, so a fast swipe cannot teleport the image.
    const visitPoint=visit(now,dt,point);
    const blend=launched+(1-launched)*strength;
    const visibility=overlay()?strength:blend;
    let {x,y,d}=visitPoint||point;
    if(previous&&!visitPoint){
      const follow=1-Math.exp(-dt/(47-33*docked));
      x=mix(previous.x,x,follow);y=mix(previous.y,y,follow);
      d=mix(previous.d,d,follow);
    }
    const dx=previous?(x-previous.x)*16/dt:0;
    const dy=previous?(y-previous.y)*16/dt:0;
    const speed=Math.hypot(dx,dy);
    const targetBank=.46*Math.tanh(dx*.048)+.075*Math.tanh(dy*.062);
    bank+=(targetBank-bank)*(1-Math.exp(-dt/108));
    glow+=(min(1,speed*.09)-glow)*(1-Math.exp(-dt/100));
    const angle=bank*(1-docked*(1-strength))*(1-grip);
    const lean=(1-docked)*Math.tanh(dy*.044)*.055;
    const engine={x:x-sin(angle)*d*.37,y:y+cos(angle)*d*.37,d};
    vapor(now,engine,glow,docked);
    if(!visitPoint)transfer(x,y,launched);
    previous={x,y,d};
    avatar.style.transform='translate3d('+(x-80)+'px,'+(y-80)+'px,0) rotate('+angle+'rad) scale('+(d/160*(1-lean))+','+(d/160*(1+lean))+')';
    peek.style.transform='translate3d('+(x-80)+'px,'+(y-80+d*(1-grip)*.1)+'px,0) scale('+(d/160)+')';
    peek.style.opacity=String(grip);
    avatar.style.opacity=String(1-grip);
    canvas.style.opacity=String(1-grip);
    layer.classList.toggle('gripping',grip>.65);
    lightPilot(x,y,d,visibility*(.48+.52*glow));
    lamp.style.opacity=String((.48+glow*.47)*(1-grip*.69));
    layer.style.opacity=String(visibility);
    layer.style.visibility='visible';
    if(pos<launch*1.1 || !flying){
      const shrink=smooth((pos/launch-.07)/.93);
      // Keep the particle center attached to the pilot even during a quick reversal.
      hero.style.setProperty('--source-y',(pos>=launch?0:(visitPoint?point.y:y)-route[0].y+target)+'px');
      hero.style.setProperty('--source-opacity',String(1-blend));
      rings.style.opacity=String((1-shrink)*(1-strength));
      hero.style.setProperty('--source-scale',String((1-.77*shrink)*(1-.76*strength)));
    }
    flying=pos>=launch;
    landing.style.setProperty('--landing',String(smooth((docked-.17)/.56)*(1-strength)));
    if(docked>.99 && !arrived){landingPulse();arrived=true}
    if(docked<.4)arrived=false;
    if(changing || (perch&&now<trackingUntil) || pos!==target ||
       (!visitPoint&&Math.hypot(point.x-x,point.y-y,point.d-d)>.15) ||
       abs(bank)>.002 || glow>.005 || trail.length>1)wake();
    else {
      ctx.clearRect(0,0,width,height);
      if(!visitPoint)transfer(x,y,launched);
      trail.length=0;
      if(!flying)hero.dispatchEvent(new Event("flightrest"));
    }
  }
  function wake(){
    if(!request && !document.hidden){
      request=requestAnimationFrame(frame);
    }
  }
  function recalculate(){dirty=true;wake()}
  const layout=new ResizeObserver(recalculate);
  for(const el of [document.body,$('.stage'),$('.project-grid'),$('.stack-section'),$('.contact-section')])layout.observe(el);
  addEventListener('scroll',wake,{passive:true});
  addEventListener('resize',recalculate);
  document.addEventListener('visibilitychange',recalculate);
  document.addEventListener('motionchange',recalculate);
  document.addEventListener('showcasechange',recalculate);
  // Selecting a new sculpture brings its full-size controls back into view.
  $('.transport').addEventListener('click',event=>{
    if(event.target.closest('.scene') && scrollY>40 && on())scrollTo({top:0,behavior:'smooth'});
  });
  document.addEventListener('sculpt',()=>{if(scrollY>40 && on())scrollTo({top:0,behavior:'smooth'})});
  avatar.addEventListener('load',recalculate);
  avatar.addEventListener('error',()=>{stop();document.body.classList.remove('flight-ready')});
  document.body.classList.add('flight-ready');
  recalculate();
})();
