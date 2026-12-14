(() => {
  const one=(q,el=document)=>el.querySelector(q);
  const all=(q,el=document)=>Array.from(el.querySelectorAll(q));
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const moving=()=>!reduced.matches&&!document.body.classList.contains('paused');
  const message=one('.copy-status');
  let statusTimer;
  all('.copy-contact').forEach(button=>{
    const link=one('a',button.parentElement);
    button.addEventListener('click',async()=>{
      const phone=link.protocol==='tel:';
      const value=link.getAttribute('href').slice(link.protocol.length);
      clearTimeout(statusTimer);
      all('.copy-contact').forEach(b=>b.classList.remove('copied'));
      try{
        await navigator.clipboard.writeText(value);
        button.classList.add('copied');
        message.textContent=phone?'Phone number copied':'Email address copied';
      }catch{
        const range=document.createRange();
        range.selectNodeContents(one('span',link));
        const selection=getSelection();
        selection.removeAllRanges();selection.addRange(range);
        message.textContent='Selected for copying';
      }
      statusTimer=setTimeout(()=>{message.textContent='';button.classList.remove('copied')},2200);
    });
  });
  const modal=one('#showcase'),screen=one('.show-demo'),sheet=one('.show-body');
  const prompts=[
    "Switch to Blocked aisle, then scrub the replay to find the two extra ticks.",
    "Move Fix nav into Done. Watch the lane counts update as you drag or tap.",
    "Run the review on average.js, then apply the fix for an empty set.",
    "Switch between Keyword and Semantic. Which result best fits “quiet study spaces”?",
    "Drag the opacity slider until you can read the chart and the window behind it."
  ];
  const cards=all('.project-card').map((el,i)=>{
    const shell=one('.flip-shell',el),title=one('h3',el).textContent;
    const expand=document.createElement('button');
    expand.className='expand-project';expand.type='button';
    expand.setAttribute('aria-haspopup','dialog');
    expand.setAttribute('aria-controls','showcase');
    expand.setAttribute('aria-label','Expand '+title);
    expand.innerHTML='<svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M2 7V2h5m6 0h5v5M2 13v5h5m6 0h5v-5"/></svg><span>Expand</span>';
    shell.append(expand);
    expand.addEventListener('click',()=>open(i));
    return {el,shell,title,expand,toggle:one('.flip-trigger',shell)};
  });
  let current=-1,source,placeholder,wasReversed=false;
  const ease='cubic-bezier(.2,.82,.24,1)';
  const reset=()=>{
    if(current<0)return;
    const card=cards[current];
    placeholder.replaceWith(card.shell);
    if(wasReversed)card.toggle.click();
    current=-1;
  };
  function mount(index){
    reset();
    current=(index+cards.length)%cards.length;
    const card=cards[current];
    // Move the live preview without cloning input values, timers or drag listeners.
    placeholder=document.createElement('div');
    placeholder.style.height=card.shell.offsetHeight+'px';
    placeholder.setAttribute('aria-hidden','true');
    wasReversed=card.toggle.getAttribute('aria-expanded')==='true';
    card.shell.replaceWith(placeholder);
    screen.replaceChildren(card.shell);
    if(wasReversed)card.toggle.click();
    one('#show-title').textContent=card.title;
    one('.show-tip').textContent=prompts[current];
    one('.show-notes').textContent=all('.story p',card.shell).map(p=>p.textContent).join(' ');
    one('.show-tags').replaceChildren(one('.tag-list',card.el).cloneNode(true));
    one('.show-links').replaceChildren(one('.project-links',card.el).cloneNode(true));
    modal.scrollTop=0;
    document.dispatchEvent(new Event('showcasechange'));
  }
  function open(index){
    if(modal.open)return;
    source=cards[index].expand;
    const origin=source.getBoundingClientRect();
    modal.showModal();
    mount(index);
    if(!moving())return;
    const box=modal.getBoundingClientRect();
    const x=(origin.left+origin.width/2-box.left-box.width/2)*.32;
    const y=(origin.top-box.top-box.height/2)*.32;
    modal.animate([{transform:'translate('+x+'px,'+y+'px) scale(.84)',opacity:.15},{transform:'none',opacity:1}],{duration:490,easing:ease});
  }
  function advance(dir){
    if(!modal.open)return;
    const active=document.activeElement;
    const isDemo=screen.contains(active);
    mount(current+dir);
    if(isDemo)one('.show-close').focus({preventScroll:true});
    if(!moving())return;
    sheet.getAnimations().forEach(a=>a.cancel());
    sheet.animate([{opacity:.18,transform:'translateX('+dir*40+'px)'},{opacity:1,transform:'none'}],{duration:395,easing:ease});
  }
  one('.show-next').addEventListener('click',()=>advance(1));
  one('.show-prev').addEventListener('click',()=>advance(-1));
  one('.show-close').addEventListener('click',()=>modal.close());
  modal.addEventListener('close',()=>{
    reset();
    document.dispatchEvent(new Event('showcasechange'));
    source?.focus({preventScroll:true});
  });
  modal.addEventListener('keydown',e=>{
    if(e.target.closest('input,textarea,select,[contenteditable]')||e.altKey||e.metaKey||e.ctrlKey)return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();advance(e.key==='ArrowRight'?1:-1);
    }
  });
  let swipe;
  modal.addEventListener('pointerdown',e=>{
    swipe=null;
    if(e.target===modal){
      const r=modal.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close();
      return;
    }
    if(!e.isPrimary||e.pointerType==='mouse'||e.target.closest('input,button,a,label,.md-board,.ft-transport'))return;
    swipe={x:e.clientX,y:e.clientY,t:performance.now(),id:e.pointerId};
  });
  modal.addEventListener('pointercancel',()=>swipe=null);
  modal.addEventListener('pointerup',e=>{
    if(!swipe||swipe.id!==e.pointerId)return;
    const dx=e.clientX-swipe.x,dy=e.clientY-swipe.y,dt=performance.now()-swipe.t;
    swipe=null;
    if(dt<700&&Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*1.7)advance(dx<0?1:-1);
  });

  // Let the section boundary catch the light from the pilot in either direction.
  const sections=all('.work-section,.about-section,.stack-section,.contact-section');
  let boundaries=[],queued=0,remeasure=true;
  const stage=one('.stage'),signed=one('.signoff');
  function mark(el){
    let y=0;
    for(let p=el;p;p=p.offsetParent)y+=p.offsetTop;
    return y;
  }
  const glows=sections.map(el=>{
    const ray=document.createElement('div');
    ray.className='section-light';ray.setAttribute('aria-hidden','true');
    el.append(ray);return ray;
  });
  let pilotX=innerWidth*.67, goal=pilotX, last=0;
  function update(now){
    queued=0;
    if(!moving()||modal.open||document.hidden)return;
    if(remeasure){
      boundaries=sections.map(mark);
      remeasure=false;
    }
    const h=innerHeight,w=innerWidth;
    const smooth=t=>t*t*(3-2*t);
    pilotX+=(goal-pilotX)*(1-Math.exp(-Math.min(45,now-last)/130));
    last=now;
    glows.forEach((ray,i)=>{
      const progress=1-Math.min(1,Math.abs((boundaries[i]-scrollY-h*.46)/(h*.54)));
      if(!progress&&ray.dark)return;
      ray.dark=progress===0;
      ray.style.opacity=String(smooth(progress)*.85);
      ray.style.transform='translate3d('+(pilotX-w*.5)+'px,0,0)';
    });
    if(Math.abs(goal-pilotX)>.5)schedule();
  }
  function schedule(){if(!queued)queued=requestAnimationFrame(update)}
  function resize(){remeasure=true;schedule()}
  new ResizeObserver(resize).observe(document.body);
  document.addEventListener('pilotmove',({detail})=>{
    if(detail.power>.08)goal=detail.x;
    schedule();
  });
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',resize);
  document.addEventListener('visibilitychange',schedule);
  document.addEventListener('motionchange',resize);
  document.addEventListener('showcasechange',resize);
  schedule();
  const visible=new IntersectionObserver(entries=>{
    entries.forEach(entry=>{
      const el=entry.target;
      if(el===stage){
        el.classList.toggle('offstage',!entry.isIntersecting);
      }else if(entry.isIntersecting){
        el.classList.add('in-frame');
        visible.unobserve(el);
      }
    });
  },{threshold:.12});
  [stage,signed,...all('main section h2')].forEach(el=>visible.observe(el));

  // Small touch highlights use the same coordinates as desktop reflections.
  for(const el of all('.project-card,.stack-groups,.contact-section')){
    let timeout;
    el.addEventListener('pointerdown',e=>{
      if(e.pointerType==='mouse'||!moving())return;
      const rect=el.getBoundingClientRect();
      el.style.setProperty('--mx',(e.clientX-rect.left)+'px');
      el.style.setProperty('--my',(e.clientY-rect.top)+'px');
      el.classList.add('touch-glint');
      clearTimeout(timeout);timeout=setTimeout(()=>el.classList.remove('touch-glint'),480);
    },{passive:true});
  }
})();
