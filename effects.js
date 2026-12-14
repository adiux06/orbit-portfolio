(() => {
  function makeSurface(surf){
    const gl=surf.getContext('webgl2',{alpha:true,antialias:false,depth:false,stencil:false,failIfMajorPerformanceCaveat:true});
    if(!gl)return null;
    const program=gl.createProgram();
    function attach(kind,source){
      const shader=gl.createShader(kind);
      gl.shaderSource(shader,source);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){
        gl.deleteShader(shader);return false;
      }
      gl.attachShader(program,shader);gl.deleteShader(shader);return true;
    }
    const vertex=`#version 300 es
    precision highp float;
    uniform vec2 viewport, grid, cursor;
    uniform vec3 pilot, ring, tint, glint;
    uniform float time, phase, ratio;
    out vec4 ink;
    void main(){
      float k=float(gl_VertexID);
      float u=mod(k,grid.x)/(grid.x-1.);
      float row=floor(k/grid.x);
      float f=row/grid.y;
      float a=5.*u+phase+time*.55+f*.9;
      float b=8.*u-time+f*2.8-phase;
      float depth=.5+.5*sin(b+f);
      vec2 p=vec2(u,.68+.17*sin(a)+.10*cos(b)+.16*f)*viewport;
      vec2 offset=p-cursor;
      float push=max(0.,1.-dot(offset,offset)/25000.);
      p+=offset*push*.60;
      vec2 d=p-pilot.xy;
      float nearShip=pilot.z*(1.-smoothstep(0.,170.,length(d)));
      p+=vec2(d.y,-d.x)*nearShip*.55;
      if(ring.z<1.){
        vec2 ripple=p-ring.xy;
        float dist=length(ripple);
        float strength=max(0.,1.-abs(dist-ring.z*760.)/95.);
        p+=ripple*strength*strength*48.*(1.-ring.z)/(dist+1.);
      }
      float alpha=(.12+.28*sin(f*3.14159))*(.64+.36*depth);
      float shine=mod(row,8.)< .01 ? .76 : 0.;
      ink=vec4(mix(tint,glint,max(shine,nearShip)),alpha+.38*nearShip+.18*push);
      gl_Position=vec4((p/viewport-.5)*vec2(2.,-2.),0.,1.);
      gl_PointSize=ratio*(1.72+.88*depth+2.3*nearShip+.7*push);
    }`;
    const fragment=`#version 300 es
    precision mediump float;
    in vec4 ink;
    out vec4 pixel;
    void main(){
      float opacity=ink.a*(1.-smoothstep(.16,.51,length(gl_PointCoord-.5)));
      pixel=vec4(ink.rgb*opacity,opacity);
    }`;
    if(!attach(gl.VERTEX_SHADER,vertex)||!attach(gl.FRAGMENT_SHADER,fragment))return null;
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null;
    gl.useProgram(program);
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    const loc={};
    for(const key of 'viewport grid cursor pilot ring tint glint time phase ratio'.split(' '))loc[key]=gl.getUniformLocation(program,key);
    let theme;
    const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
    return ({w,h,t,phase,wave,low,devicePixelRatio,colors,cursorX,cursorY,pilot,impulse})=>{
      const ratio=Math.min(devicePixelRatio||1,low?1:1.5,2048/Math.max(w,h));
      const W=Math.round(w*ratio),H=Math.round(h*ratio);
      if(surf.width!==W||surf.height!==H){
        surf.width=W;surf.height=H;
        gl.viewport(0,0,W,H);
      }
      gl.clear(gl.COLOR_BUFFER_BIT);
      if(theme!==colors.violet){
        theme=colors.violet;
        gl.uniform3fv(loc.tint,rgb(colors.violet));
        gl.uniform3fv(loc.glint,rgb(colors.lime));
      }
      const cols=Math.ceil(w/(low?9:7))+1, rows=low?16:24;
      gl.uniform2f(loc.viewport,w,h);gl.uniform2f(loc.grid,cols,rows);
      gl.uniform2f(loc.cursor,cursorX,cursorY);
      gl.uniform3f(loc.pilot,pilot.x,pilot.y,pilot.power);
      gl.uniform3f(loc.ring,impulse?.x||0,impulse?.y||0,wave);
      gl.uniform1f(loc.phase,phase);gl.uniform1f(loc.time,t);gl.uniform1f(loc.ratio,ratio);
      gl.drawArrays(gl.POINTS,0,cols*rows);
    };
  }
  if(typeof document==='undefined'){
    let draw;
    self.onmessage=({data})=>{
      if(data.canvas){
        const surface=data.canvas;
        draw=makeSurface(surface);
        if(!draw){postMessage('fallback');return}
        surface.addEventListener('webglcontextlost',()=>postMessage('fallback'));
        postMessage('ready');
      }else{
        draw(data);postMessage('done');
      }
    };
    return;
  }
  const body=document.body,root=document.documentElement;
  const $=selector=>document.querySelector(selector);
  const all=selector=>Array.from(document.querySelectorAll(selector));
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const moving=()=>!body.classList.contains('paused')&&!reduced.matches;
  const themeButton=$('.theme-button'), options=$('#themes'), menu=$('.menu-toggle');
  const colors={};
  function applyTheme(name){
    root.dataset.theme=name;
    all('[data-choice]').forEach(b=>{
      const active=b.dataset.choice===name;
      b.setAttribute('aria-pressed',String(active));
      if(active)themeButton.setAttribute('aria-label','Change theme, currently '+b.textContent.trim());
    });
    const style=getComputedStyle(root);
    for(const key of ['ink','violet','lime','horizon','aura'])colors[key]=style.getPropertyValue('--'+key).trim();
    $('meta[name="theme-color"]').content=colors.ink;
    document.dispatchEvent(new CustomEvent('palettechange',{detail:{...colors,name}}));
    try{localStorage.setItem('aditya.theme',name)}catch{}
  }
  applyTheme(root.dataset.theme);
  function showOptions(open){
    options.hidden=!open;
    themeButton.setAttribute('aria-expanded',String(open));
    if(open && menu.getAttribute('aria-expanded')==='true')menu.click();
  }
  themeButton.addEventListener('click',()=>showOptions(options.hidden));
  options.addEventListener('click',e=>{
    const button=e.target.closest('[data-choice]');
    if(!button)return;
    const next=button.dataset.choice;
    showOptions(false);
    themeButton.focus({preventScroll:true});
    if(next===root.dataset.theme)return;
    const swap=()=>{applyTheme(next);refreshField()};
    if(!moving()){swap();return}
    if(!document.startViewTransition){
      swap();
      $('.sky').animate([{opacity:.38},{opacity:1}],{duration:530,easing:'ease-out'});
      return;
    }
    const rect=themeButton.getBoundingClientRect();
    const x=rect.left+rect.width*.5,y=rect.top+rect.height*.5;
    const radius=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));
    const trans=document.startViewTransition(swap);
    trans.ready.then(()=>{
      const origin=' at '+x+'px '+y+'px)';
      root.animate({clipPath:['circle(0px'+origin,'circle('+Math.ceil(radius)+'px'+origin]},
        {duration:640,easing:'cubic-bezier(.18,.75,.28,1)',pseudoElement:'::view-transition-new(root)'});
    }).catch(()=>{});
  });
  function outside(e){
    if(!options.hidden&&!e.target.closest('.theme-button,#themes'))showOptions(false);
  }
  document.addEventListener('pointerdown',outside,{passive:true});
  document.addEventListener('focusin',outside);
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!options.hidden){showOptions(false);themeButton.focus()}
    if(e.key==='ArrowDown'&&e.target===themeButton){
      e.preventDefault();showOptions(true);options.querySelector('[aria-pressed=true]').focus();return;
    }
    if(!options.contains(e.target)||!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;
    e.preventDefault();
    const items=all('[data-choice]'),i=items.indexOf(e.target);
    const next=e.key==='Home'?0:e.key==='End'?items.length-1:(i+items.length+(e.key==='ArrowUp'?-1:1))%items.length;
    items[next].focus();
  });

  const progress=$('#progress'),layer=$('#current'),context=layer.getContext('2d');
  const ticker=$('.ticker-track'),hero=$('.hero h1'),seal=$('.about-seal');
  const projectTitles=all('.project-card h3').map(el=>el.textContent);
  // Match the two identical halves of the scrolling band on wide displays.
  for(let n=0;n<8;n++)for(const title of projectTitles){
    const word=document.createElement('span'),star=document.createElement('i');
    word.textContent=title;star.textContent='✳';ticker.append(word,star);
  }
  const layers=all('.project-card,.about-copy,.stack-group,.section-heading,.stack-heading,.work-footer,.contact-section');
  const clamp=x=>Math.max(0,Math.min(1,x));
  let scrollFrame=0,geometry=[],dirty=true,sealY=0;
  function offset(el){
    let top=0;
    for(let p=el;p;p=p.offsetParent)top+=p.offsetTop;
    return top;
  }
  function scrollEffects(){
    scrollFrame=0;
    const H=innerHeight,Y=scrollY,W=innerWidth;
    if(dirty){
      geometry=layers.map(el=>({el,top:offset(el),h:el.offsetHeight}));
      sealY=offset(seal);dirty=false;
    }
    progress.style.setProperty('--read',clamp(Y/Math.max(1,document.documentElement.scrollHeight-H)));
    if(!moving())return;
    geometry.forEach(({el,top,h},i)=>{
      const a=top-Y,b=a+h;
      const sign=a>H*.5?1:-1,side=i%2?1:-1;
      const t=clamp(Math.max(a-H*.76,H*.18-b,0)/(H*.26));
      const fall=t*t*(3-2*t);
      if(el.lastEdge===sign*fall)return;
      el.lastEdge=sign*fall;
      el.style.setProperty('--offset',sign*fall*30+'px');
      el.style.setProperty('--side',side*sign*fall*Math.min(32,W*.04)+'px');
      el.style.setProperty('--zoom',1-fall*.042);
      el.style.setProperty('--alpha',1-fall*.18);
      el.style.setProperty('--angle',side*sign*fall*1.35+'deg');
    });
    hero.style.setProperty('--name-shift',-Math.min(Y,W*.62)*.055+'px');
    ticker.style.setProperty('--drift',-Math.min(Y,2200)*.24+'px');
    seal.style.setProperty('--turn',(Y-sealY+H*.46)*.2+'deg');
  }
  function queueScroll(){if(!scrollFrame)scrollFrame=requestAnimationFrame(scrollEffects)}
  function invalidate(){dirty=true;queueScroll()}
  const resize=new ResizeObserver(invalidate);
  [body,...layers].forEach(el=>resize.observe(el));
  window.addEventListener('scroll',queueScroll,{passive:true});
  window.addEventListener('resize',invalidate);
  document.addEventListener('motionchange',invalidate);
  queueScroll();
  // Read the latest pointer position at most once per frame, then update together.
  const panels=all('.project-card,.stack-groups,.contact-section');
  const magnetic=all('.button,.header-cta,.project-links a,.desktop-nav a,.text-link,.theme-button,.motion-switch');
  const active=new Map();
  let pointerFrame=0;
  function reflect(now){
    pointerFrame=0;
    const batch=[];
    active.forEach((s,el)=>{
      const rect=el.getBoundingClientRect();
      const gain=1-Math.exp(-Math.max(1,Math.min(45,now-s.time))/(s.panel?73:53));
      const tx=s.inside?s.clientX-rect.left:rect.width*.5;
      const ty=s.inside?s.clientY-rect.top:rect.height*.5;
      s.time=now;
      s.x+=gain*(tx-s.x);s.y+=gain*(ty-s.y);
      const settled=Math.abs(s.x-tx)+Math.abs(s.y-ty)<.35;
      if(!s.inside && (settled||!moving())){
        active.delete(el);
        batch.push(()=>{for(const prop of ['rx','ry','mx','my','pull-x','pull-y','sweep'])el.style.removeProperty('--'+prop)});
        return;
      }
      const x=s.x,y=s.y,u=x/Math.max(1,rect.width)-.5,v=y/Math.max(1,rect.height)-.5;
      batch.push(()=>{
        if(s.panel){
          el.style.setProperty('--mx',x+'px');el.style.setProperty('--my',y+'px');
          el.style.setProperty('--rx',-v*3.4+'deg');el.style.setProperty('--ry',u*3.6+'deg');
          el.style.setProperty('--sweep',(116-u*24+v*8)+'deg');
        }else{
          el.style.setProperty('--pull-x',Math.max(-8,Math.min(8,u*rect.width*.115))+'px');
          el.style.setProperty('--pull-y',v*6+'px');
        }
      });
      if(!settled&&moving()&&!pointerFrame)pointerFrame=requestAnimationFrame(reflect);
    });
    batch.forEach(write=>write());
  }
  function track(el,panel){
    el.addEventListener('pointermove',event=>{
      if(!moving()||event.pointerType!=='mouse')return;
      let s=active.get(el);
      if(!s){
        s={x:el.offsetWidth*.5,y:el.offsetHeight*.5,time:performance.now()-15,panel};
        active.set(el,s);
      }
      s.clientX=event.clientX;s.clientY=event.clientY;s.inside=true;
      if(!pointerFrame)pointerFrame=requestAnimationFrame(reflect);
    });
    el.addEventListener('pointerleave',()=>{
      const s=active.get(el);if(!s)return;
      s.inside=false;
      if(!pointerFrame)pointerFrame=requestAnimationFrame(reflect);
    });
  }
  panels.forEach(el=>track(el,true));magnetic.forEach(el=>track(el,false));
  document.addEventListener('motionchange',()=>{
    active.forEach(s=>s.inside=false);
    if(!pointerFrame)pointerFrame=requestAnimationFrame(reflect);
  });
  let cursorX=-600,cursorY=-600,impulse;
  const tail=[];
  document.addEventListener('pointerdown',event=>{
    if(moving()&&!event.target.closest('dialog'))impulse={x:event.clientX,y:event.clientY,at:performance.now()};
  },{passive:true});
  window.addEventListener('pointermove',event=>{
    if(event.target.closest('dialog'))return;
    if(event.pointerType==='mouse' && moving() && !event.target.closest('dialog,#themes')){
      const end=tail[tail.length-1];
      if(!end||Math.abs(event.clientX-end.x)+Math.abs(event.clientY-end.y)>9){
        tail.push({x:event.clientX,y:event.clientY,stamp:performance.now()});
        if(tail.length>36)tail.shift();
      }
    }
    cursorX=event.clientX;cursorY=event.clientY;
  },{passive:true});
  document.addEventListener('pointerleave',()=>{cursorX=cursorY=-600});
  document.addEventListener('click',event=>{
    if(!moving()||!event.detail||event.target.closest('input, #themes, .sketch-pad, dialog, .project-art, #sculpture'))return;
    for(let i=0;i<11;i++){
      const spark=document.createElement('i');
      spark.className='spark';spark.setAttribute('aria-hidden','true');body.append(spark);
      spark.style.left=event.clientX+'px';spark.style.top=event.clientY+'px';
      const angle=Math.PI*2*i/11, r=22+Math.random()*39;
      spark.style.background=spark.style.color=[colors.lime,colors.violet,colors.horizon][i%3];
      const motion=spark.animate([{transform:'scale(.55)'},{opacity:1,offset:.17},
        {transform:'translate('+Math.cos(angle)*r+'px,'+Math.sin(angle)*r+'px) rotate(190deg) scale(.1)',opacity:0}],
        {duration:480+Math.random()*310,easing:'cubic-bezier(.08,.65,.32,1)'});
      motion.onfinish=()=>spark.remove();
    }
  });
  // This field is anchored to the document so reversing scroll reverses the wave.
  // A single draw call renders the field. The original 2D path stays available
  // when acceleration is unavailable, the shader fails or the GPU context is lost.
  const surf=$('#surface'),detailView=$('#showcase'),pad=$('#sketch');
  const pilot={x:-500,y:-500,power:0};
  document.addEventListener('pilotmove',({detail})=>Object.assign(pilot,detail));
  let renderSurface,renderer,pendingFrame,rendering=false;
  function fallback(){
    renderer?.terminate();renderer=null;surf.hidden=true;
    renderSurface=null;refreshField();
  }
  if(surf.transferControlToOffscreen && typeof Worker==='function' && location.protocol!=='file:'){
    try{
      renderer=new Worker(document.currentScript.src);
      const offscreen=surf.transferControlToOffscreen();
      renderer.postMessage({canvas:offscreen},[offscreen]);
      renderer.onerror=fallback;
      renderer.onmessage=({data})=>{
        if(data==='fallback'){fallback();return}
        if(data==='ready'){
          renderSurface=(w,h,t,phase,wave,low)=>{
            const frame={w,h,t,phase,wave,low,devicePixelRatio,colors,cursorX,cursorY,pilot,impulse};
            if(rendering){pendingFrame=frame;return}
            rendering=true;
            renderer.postMessage(frame);
          };
          context.clearRect(0,0,layer.width,layer.height);refreshField();
        }else if(pendingFrame){
          renderer.postMessage(pendingFrame);pendingFrame=null;
        }else rendering=false;
      };
    }catch{renderer?.terminate();renderer=null}
  }
  let lastFrame=0,frameCost=17,flowY=scrollY,lowPower=innerWidth<680;
  let clearRegion=null;
  let waveFrame,painted=0;
  function field(now){
    waveFrame=0;
    if(document.hidden||detailView.open||pad.open)return;
    const animate=moving();
    if(animate)waveFrame=requestAnimationFrame(field);
    else {now=0;lastFrame=0;pilot.power=0;impulse=null;tail.length=0;cursorX=cursorY=-600}
    const elapsed=now-lastFrame;lastFrame=now;
    if(animate&&elapsed>0&&elapsed<100){
      frameCost+=(elapsed-frameCost)*.044;
      if(frameCost>24||innerWidth<680)lowPower=true;
      else if(frameCost<18.5)lowPower=false;
    }
    const interval=frameCost>24||(!renderSurface&&lowPower)?31:14;
    if(animate&&now-painted<interval)return;
    flowY=animate?flowY+(scrollY-flowY)*(1-Math.exp(-Math.max(1,now-painted)/92)):scrollY;
    painted=now;
    const w=innerWidth,h=innerHeight;
    if(layer.width!==w||layer.height!==h){layer.width=w;layer.height=h}
    if(clearRegion)context.clearRect(...clearRegion);
    clearRegion=renderSurface?null:[0,0,w,h];
    const t=now*.00053, phase=flowY*.0032;
    while(tail.length && now-tail[0].stamp>470)tail.shift();
    if(renderSurface && (cursorX>=0||tail.length)){
      const xs=tail.map(p=>p.x),ys=tail.map(p=>p.y);
      const left=Math.min(cursorX-247,...xs)-22,top=Math.min(cursorY-247,...ys)-22;
      clearRegion=[left,top,Math.max(cursorX+247,...xs)-left+22,Math.max(cursorY+247,...ys)-top+30];
    }
    tail.forEach(({x,y,stamp},i)=>{
      const age=Math.max(0,(now-stamp)/470);
      context.fillStyle=i%4===0?colors.lime:colors.violet;
      context.globalAlpha=.8*(1-age);
      const size=3*(1-age);
      context.fillRect(x+Math.sin(12*age+i)*age*10,y+age*19,size,size);
    });
    context.globalAlpha=1;
    const wave=impulse?(now-impulse.at)/1000:2;
    if(wave>=1)impulse=null;
    if(cursorX>=0){
      const glow=context.createRadialGradient(cursorX,cursorY,0,cursorX,cursorY,245);
      glow.addColorStop(0,colors.aura+'30');glow.addColorStop(1,colors.aura+'00');
      context.fillStyle=glow;context.fillRect(cursorX-245,cursorY-245,490,490);
    }
    if(renderSurface){renderSurface(w,h,t,phase,wave,lowPower);return}
    const rows=w<680?15:20;
    for(let i=0;i<rows;i++){
      const f=i/rows;
      context.fillStyle=i%8===0?colors.lime:colors.violet;
      context.globalAlpha=(.08+.26*Math.sin(f*Math.PI))*(.74+Math.min(1,scrollY/700)*.26);
      for(let x=0;x<w;x+=(w<640?7:9)){
        const u=x/w;
        let y=h*(.69+.17*Math.sin(u*5+phase+t*.55+f*.9)+.10*Math.cos(u*8-t+f*2.8-phase)+.16*f);
        const dx=x-cursorX,dy=y-cursorY;
        const push=Math.max(0,1-(dx*dx+dy*dy)/25000);
        let px=x+dx*push*.63,py=y+dy*push*.63;
        if(pilot.power>0){
          const ax=px-pilot.x,ay=py-pilot.y;
          const tug=Math.max(0,1-(ax*ax+ay*ay)/27500)*pilot.power*.49;
          px+=ay*tug;py-=ax*tug;
        }
        if(impulse){
          const fx=x-impulse.x,fy=y-impulse.y,dist=Math.sqrt(fx*fx+fy*fy);
          const peak=Math.max(0,1-Math.abs(dist-wave*760)/95);
          const force=peak*peak*48*(1-wave)/(dist+1);
          px+=force*fx;py+=force*fy;
        }
        context.fillRect(px,py,1.6,1.6);
      }
    }
    context.globalAlpha=1;
  }
  function refreshField(){cancelAnimationFrame(waveFrame);painted=-100;field(performance.now())}
  document.addEventListener('motionchange',refreshField);
  document.addEventListener('showcasechange',refreshField);
  pad.addEventListener('close',refreshField);
  document.addEventListener('visibilitychange',refreshField);
  window.addEventListener('resize',refreshField);
  refreshField();
})();
