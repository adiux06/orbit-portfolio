(() => {
  const menuButton = document.querySelector(".menu-toggle");
  const mobileNav = document.querySelector("#mobile-nav");

  if (menuButton && mobileNav) {
    menuButton.addEventListener("click", () => {
      const isOpen = menuButton.getAttribute("aria-expanded") === "true";
      menuButton.setAttribute("aria-expanded", String(!isOpen));
      menuButton.setAttribute("aria-label", isOpen ? "Open navigation" : "Close navigation");
      mobileNav.hidden = isOpen;
    });

    mobileNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        menuButton.setAttribute("aria-expanded", "false");
        menuButton.setAttribute("aria-label", "Open navigation");
        mobileNav.hidden = true;
      });
    });
  }

  const year = document.querySelector("#year");
  if (year) year.textContent = String(new Date().getFullYear());

  document.body.classList.add('has-js');
  const stories=[
    ['What changes when a factory aisle closes?',
     'I replayed the same trip with an aisle open and then blocked. The robot finished in 18 ticks on the open route and 20 on the detour.',
     'A* finds a path, a central scheduler coordinates robots, and a WebSocket stream keeps the dashboard in sync.'],
    ['One board, many cursors',
     'When someone moves a task, everyone in the workspace needs to see the change.',
     'I paired drag-and-drop boards with Socket.IO updates and protected the workspace APIs with JWT authentication.'],
    ['From warning to fix',
     'A long review is hard to act on. CodeLens ranks findings by severity and streams suggested fixes as they arrive.',
     'I built both a web interface and a CLI so the same workflow fits two ways of writing code.'],
    ['Search beyond keywords',
     'An exact phrase is useful for names, but two people can describe the same idea with completely different words.',
     'Nexus combines keyword and semantic scores, then uses the best matches to generate an answer with sources.'],
    ['A second layer on the desktop',
     'I wanted a way to keep one window visible while working in another.',
     'I used C++ and the Win32 API to embed windows and control their opacity and position with keyboard shortcuts.']
  ];
  const all=selector=>[...document.querySelectorAll(selector)];
  const element=(tag,cls,parent)=>{
    const el=document.createElement(tag);el.className=cls;parent.append(el);return el;
  };
  all('.project-art').forEach((art,i)=>{
    const card=art.parentElement;
    const shell=element('div','flip-shell',card);
    card.prepend(shell);
    const inner=element('div','flip',shell);
    inner.append(art);
    const story=element('div','story',inner);
    story.id='story-'+i;
    story.setAttribute('aria-hidden','true');
    stories[i].forEach((line,n)=>element(n?'p':'small','',story).textContent=n?line:line);
    const trigger=element('button','flip-trigger',shell);
    trigger.setAttribute('aria-controls',story.id);
    trigger.setAttribute('aria-expanded','false');
    trigger.textContent='Build notes';
    trigger.type='button';
    story.inert=true;
    trigger.addEventListener('click',()=>{
      const open=inner.classList.toggle('reversed');
      art.inert=open;
      story.inert=!open;
      story.setAttribute('aria-hidden',String(!open));
      trigger.setAttribute('aria-expanded',String(open));
      trigger.textContent=open?'Back to preview':'Build notes';
    });
  });
  const links=all('.desktop-nav a');
  const sections=links.map(link=>document.querySelector(link.hash));
  let queued=false;
  function updateHeader(){
    queued=false;
    const y=innerHeight*.37;
    const active=sections.findIndex(section=>{
      const r=section.getBoundingClientRect();
      return r.top<=y && r.bottom>y;
    });
    links.forEach((link,i)=>{
      if(link.hasAttribute('aria-current')===(i===active))return;
      if(i===active)link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    });
    document.body.classList.toggle('scrolled',scrollY>65);
  }
  const queue=()=>{if(!queued){queued=true;requestAnimationFrame(updateHeader)}};
  addEventListener('scroll',queue,{passive:true});
  addEventListener('resize',queue);
  updateHeader();
})();
