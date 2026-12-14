(() => {
  const $=selector=>document.querySelector(selector);
  const list=selector=>Array.from(document.querySelectorAll(selector));
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const animate=()=>!document.body.classList.contains('paused')&&!reduced.matches;
  const toggle=$('.motion-switch');
  function setLabel(){
    toggle.title=$('.playback').title;
    toggle.setAttribute('aria-label',toggle.title);
    if(!animate())document.getAnimations().forEach(anim=>{
      if(anim.id==='rearrange'||anim.id==='pulse-tool')anim.finish();
    });
  }
  toggle.addEventListener('click',()=>$('.playback').click());
  document.addEventListener('motionchange',setLabel);
  setLabel();
  const menu=$('.menu-toggle');
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&menu.getAttribute('aria-expanded')==='true'){menu.click();menu.focus()}
  });
  document.addEventListener('click',e=>{
    if(!e.target.closest('.site-header')&&menu.getAttribute('aria-expanded')==='true')menu.click();
  });
  // Retain direct links to the demos.
  const cards=list('.project-card');
  const projects=cards.map(card=>card.querySelector('h3').textContent);
  cards.forEach((card,i)=>{
    card.id='project-'+projects[i].toLowerCase().replaceAll(' ','-');
    card.setAttribute('tabindex','-1');
  });
  // Each filter pulls from the visible project tags plus tools used in the build.
  const extras=[['Docker'],['MongoDB','Express.js','REST APIs'],['Express.js'],['Tailwind'],[]];
  const matrix=cards.map((card,i)=>[...card.querySelectorAll('.tag-list span')].map(el=>el.textContent).concat(extras[i]));
  const groups=list('.stack-group div');
  const additions=[['C++'],['OpenCV','Tailwind','Win32 API','GDI','Claude API','LLMs'],[],[]];
  const tools=[];
  groups.forEach((group,i)=>{
    const names=group.textContent.split('·').map(x=>x.trim()).concat(additions[i]);
    group.replaceChildren();
    names.forEach(name=>{
      const chip=document.createElement('span');
      chip.textContent=name;
      group.append(chip);tools.push(chip);
    });
  });
  const selector=document.createElement('div');
  selector.className='project-picker';
  selector.setAttribute('role','group');
  selector.setAttribute('aria-label','Highlight technologies by project');
  $('.stack-heading').append(selector);
  const choices=['All',...projects].map((name,i)=>{
    const choice=document.createElement('button');
    choice.type='button';choice.textContent=name;
    choice.setAttribute('aria-pressed',String(i===0));
    selector.append(choice);
    choice.addEventListener('click',()=>{
      const matches=matrix[i-1];
      choices.forEach(item=>item.setAttribute('aria-pressed',String(item===choice)));
      const start=tools.map(item=>item.getBoundingClientRect());
      tools.forEach(chip=>{
        const hit=!!matches?.includes(chip.textContent);
        chip.classList.toggle('lit',hit);
        chip.classList.toggle('dim',!hit && !!matches);
        chip.style.order=hit?'-1':'0';
      });
      const finish=tools.map(item=>item.getBoundingClientRect());
      if(animate())tools.forEach((chip,n)=>{
        const x=start[n].left-finish[n].left,y=start[n].top-finish[n].top;
        chip.getAnimations().filter(a=>a.id==='rearrange').forEach(a=>a.cancel());
        chip.animate([{transform:'translate('+x+'px,'+y+'px)'},{transform:'translate(0,0)'}],
          {id:'rearrange',duration:480,easing:'cubic-bezier(.2,.8,.2,1)'});
        if(chip.classList.contains('lit'))chip.animate([{scale:1},{scale:1.09},{scale:1}],{id:'pulse-tool',duration:480,delay:14*n});
      });
    });
    return choice;
  });
  // Reveal numerals once as the proof section crosses into view.
  const numbers=list('.proof-stat strong').map(node=>({node:node.firstChild,value:parseInt(node.textContent,10)}));
  let frame;
  function showNumbers(start){
    cancelAnimationFrame(frame);
    const tick=now=>{
      const progress=animate()?Math.min(1,(now-start)/920):1;
      numbers.forEach(({node,value})=>node.nodeValue=String(Math.round(value*(1-(1-progress)**3))));
      if(progress<1)frame=requestAnimationFrame(tick);
    };
    frame=requestAnimationFrame(tick);
  }
  const observer=new IntersectionObserver(([entry])=>{
    if(!entry.isIntersecting)return;
    observer.disconnect();
    if(animate())showNumbers(performance.now());
  },{threshold:.22});
  observer.observe($('.numbers'));

  // Each row of letters moves back to its baseline when scrolling in reverse.
  const lines=list('main h2 > em').filter(node=>!node.closest('dialog'));
  lines.forEach(line=>{
    const text=line.textContent;
    line.textContent='';
    const word=document.createElement('span');
    word.className='kinetic-line';
    word.setAttribute('aria-hidden','true');
    for(const char of text){
      const letter=document.createElement('span');
      letter.textContent=char===' '?'\u00a0':char;
      word.append(letter);
    }
    const alt=document.createElement('span');
    alt.className='sr-only';alt.textContent=text;
    line.append(word,alt);
  });
  const clamp=x=>Math.min(1,Math.max(0,x));
  let pending;
  function onScroll(){
    pending=0;
    const positions=lines.map(el=>el.getBoundingClientRect());
    lines.forEach((el,i)=>{
      const {top,bottom}=positions[i],height=innerHeight;
      const state=animate()?clamp(Math.max((top/height-.65)*3.25,(.23-bottom/height)*5)):0;
      const word=el.querySelector('.kinetic-line');
      const side=top>height/2?1:-1;
      if(positions[i].width===0)return;
      const key=side*state;
      if(word.progress===key)return;
      word.progress=key;
      const length=word.children.length;
      Array.from(word.children).forEach((letter,k)=>{
        const pct=k/length;
        const f=clamp(state*1.55-(side>0?1-pct:pct)*.55);
        letter.style.transform=f?'translateY('+(side*f*37)+'%) rotate('+(side*f*10)+'deg)':'';
        letter.style.opacity=1-.12*f;
      });
    });
  }
  const schedule=()=>{if(!pending)pending=requestAnimationFrame(onScroll)};
  addEventListener('resize',schedule);
  addEventListener('scroll',schedule,{passive:true});
  document.addEventListener('motionchange',schedule);
  schedule();
})();
