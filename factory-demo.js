(() => {
  const panel = document.querySelector('.project-art-factory');
  if (!panel) return;
  panel.classList.add('ft-demo');
  panel.removeAttribute('aria-hidden');
  panel.setAttribute('role','group');
  panel.setAttribute('aria-label','Illustrative FactoryTwin route replay');

  // One orthogonal grid move per simulation tick, drawn in isometric projection.
  const project = ([u,v]) => [358 + 44*(u-v), 65 + 18*(u+v)];
  const at = cell => `translate(${project(cell).join(' ')})`;
  const routes = [
    [[0,6],[3,6],[3,4],[7,4],[7,2],[10,2],[10,0],[12,0]],
    [[0,6],[3,6],[3,4],[4,4],[4,5],[6,5],[6,4],[7,4],[7,2],[10,2],[10,0],[12,0]]
  ].map(corners => {
    const steps = [corners[0]];
    for (const [u,v] of corners.slice(1)) {
      let [x,y] = steps[steps.length-1];
      while (x!==u || y!==v) {
        x += Math.sign(u-x);
        y += Math.sign(v-y);
        steps.push([x,y]);
      }
    }
    return steps.map(project);
  });
  const crates = [
    [0,1],[0,2],[0,3],[1,1],[1,2],[1,3],[2,1],[3,1],[3,2],[4,1],[4,2],
    [5,0],[5,1],[6,0],[6,1],[7,0],[8,0],[8,1],[11,2],[12,2],
    [8,5],[8,6],[9,4],[9,5],[9,6],[10,4],[10,5],[11,5],[12,4],[12,5],[12,6]
  ].sort(([a,b],[c,d]) => a+b-c-d);
  const lines = [];
  for (let u=-.5;u<=12.5;u++) lines.push(`M${project([u,-.5])} L${project([u,6.5])}`);
  for (let v=-.5;v<=6.5;v++) lines.push(`M${project([-.5,v])} L${project([12.5,v])}`);

  panel.innerHTML = `
    <div class="ft-header">
      <div class="ft-meta">
        <span class="ft-title">Route replay</span>
        <strong class="ft-duration" role="status">18 ticks</strong>
      </div>
      <div class="ft-choices" role="group" aria-label="Aisle condition">
        <button type="button" aria-pressed="true">Open aisle</button>
        <button type="button" aria-pressed="false">Blocked aisle</button>
      </div>
    </div>
    <svg class="ft-floor" viewBox="0 0 980 450" aria-hidden="true" fill="none" stroke-linejoin="round" stroke-linecap="round">
      <defs>
        <linearGradient id="ft-deck" x2="1" y2="1">
          <stop stop-color="#41306a"/><stop offset=".47" stop-color="#241f44"/><stop offset="1" stop-color="#111024"/>
        </linearGradient>
        <linearGradient id="ft-lid" x2=".7" y2="1">
          <stop stop-color="#927fe0"/><stop offset="1" stop-color="#493b79"/>
        </linearGradient>
        <radialGradient id="ft-light">
          <stop stop-color="currentColor" stop-opacity=".74"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/>
        </radialGradient>
        <g id="ft-crate">
          <path d="M-39 2 0 19 42 3 7-13Z" fill="#100c24" stroke-width="5" stroke="#120e27"/>
          <path d="M-37-27 0-12V17L-37 2Z" fill="#40336c" stroke="#917dc1"/>
          <path d="M37-27 0-12V17L37 2Z" fill="#201a40" stroke="#7a65ae"/>
          <path d="M-37-27 0-42 37-27 0-12Z" fill="url(#ft-lid)" stroke="#b9abf6" stroke-width="1.5"/>
          <path d="M-26-27 0-37 26-27 0-17Z" stroke="#a899e6" opacity=".68"/>
          <path d="M-30-16-8-7M-30-10-8-1M-30-4-8 5" stroke="#261d4b" stroke-width="3"/>
          <path d="M8-7 20-12" stroke="#bfacff" stroke-width="4"/>
        </g>
        <g id="ft-dock">
          <path d="M-43 0 0-18 43 0 0 18Z" fill="#130e25" stroke="currentColor" stroke-width="3"/>
          <path d="M-23 0 0-10 23 0 0 10Z" fill="currentColor"/>
        </g>
      </defs>
      <path d="M50 173 622 407 930 281V298L622 424 50 190Z" fill="#1f1a34" stroke="#7963b9" stroke-width="2"/>
      <path d="M50 173 358 47 930 281 622 407Z" fill="url(#ft-deck)" stroke="#b69cff" stroke-width="2"/>
      <path d="${lines.join(' ')}" stroke="#9c8cdb" opacity=".38" stroke-width="1.5"/>
      <path d="M74 190 143 218 M155 223 182 234 M532 377 603 406 M641 405 717 374 M814 334 904 297" stroke="#b9a1ff" stroke-width="4"/>
      ${crates.map(cell=>`<use href="#ft-crate" transform="${at(cell)}"/>`).join('')}
      <polyline class="ft-guide" fill="none" stroke="currentColor" stroke-width="5" stroke-dasharray="5 11" opacity=".78"/>
      <polyline class="ft-trace" fill="none" stroke="currentColor" stroke-width="6"/>
      <g class="ft-obstacle" transform="${at([5,4])}">
        <path d="M-35 0 0 14 35 0 0-14Z" fill="#76264d" stroke="#ff8eaf" stroke-width="3"/>
        <path d="M0-47 24-37V-13L0-3-24-13V-37Z" fill="#461c39" stroke="#ff85a5" stroke-width="3"/>
        <path d="M-8-33 8-17M-8-17 8-33" stroke="#ffa9c4" stroke-width="5"/>
      </g>
      <use href="#ft-dock" transform="${at([0,6])}"/>
      <use href="#ft-dock" transform="${at([12,0])}"/>
      <g class="ft-vehicle">
        <ellipse rx="91" ry="52" fill="url(#ft-light)"/>
        <path d="M-31-4 0 9 31-4V2L0 15-31 2Z" fill="#100c23" stroke="currentColor" stroke-width="2"/>
        <path d="M-31-23 0-10 31-23V-5L0 8-31-5Z" fill="#222039" stroke="currentColor" stroke-width="3"/>
        <path d="M-31-23 0-36 31-23 0-10Z" fill="currentColor" stroke="#fff" stroke-width="2"/>
        <path d="M-15-23 0-29 15-23 0-17Z" fill="#27203e"/>
        <path d="M-23-13-10-8 M10-8 23-13" stroke="currentColor" stroke-width="4"/>
      </g>
    </svg>
    <div class="ft-transport">
      <button class="ft-toggle" type="button" aria-label="Pause replay">
        <svg viewBox="0 0 20 20" width="17" height="17" fill="currentColor" aria-hidden="true"><path/></svg>
      </button>
      <input type="range" min="0" max="18" value="0" step="1" aria-label="Replay tick">
      <span class="ft-clock" aria-hidden="true"></span>
    </div>`;

  const el = selector => panel.querySelector(selector);
  const choices = [...panel.querySelectorAll('.ft-choices button')];
  const vehicle = el('.ft-vehicle'), guide = el('.ft-guide'), trace = el('.ft-trace');
  const slider = el('input'), clock = el('.ft-clock'), toggle = el('.ft-toggle');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const flip = panel.closest('.flip');
  let route, total, tick=0, displayed=-1, active=false, playing=true, frame, last;

  function position(t) {
    tick=t;
    const whole = Math.min(total,Math.floor(t));
    const [x,y]=route[whole], [nx,ny]=route[Math.min(total,whole+1)];
    const phase=t-whole;
    vehicle.setAttribute('transform',`translate(${x+(nx-x)*phase} ${y+(ny-y)*phase})`);
    trace.style.strokeDasharray = `${Math.min(t,total)} ${total+1}`;
    if (whole===displayed) return;
    displayed=whole;
    slider.value=whole;
    slider.style.setProperty('--ft-value',`${whole/total*100}%`);
    slider.setAttribute('aria-valuetext',`Tick ${whole} of ${total}`);
    clock.textContent=`${String(whole).padStart(2,'0')} / ${total}`;
  }
  function replay(now) {
    const next=tick+Math.min(100,now-last)/285;
    last=now;
    position(next>=total+3.5 ? 0 : next);
    frame=requestAnimationFrame(replay);
  }
  const manual=()=>reduced.matches || document.body.classList.contains('paused');
  function sync() {
    cancelAnimationFrame(frame);
    const step=manual();
    const label=step?'Next tick':playing?'Pause replay':'Play replay';
    toggle.setAttribute('aria-label',label);
    toggle.title=label;
    el('.ft-toggle path').setAttribute('d',step?'M4 3 14 10 4 17Z M14 3H17V17H14Z':playing?'M4 3H8V17H4Z M12 3H16V17H12Z':'M5 3 17 10 5 17Z');
    const modal=document.querySelector('#showcase');
    if(!step && playing && active && (!modal.open || modal.contains(panel)) && !document.hidden && !flip?.classList.contains('reversed')) {
      last=performance.now();
      frame=requestAnimationFrame(replay);
    }
  }
  function select(index) {
    route=routes[index];
    total=route.length-1;
    panel.classList.toggle('ft-blocked',index===1);
    choices.forEach((button,i)=>button.setAttribute('aria-pressed', String(i===index)));
    el('.ft-duration').textContent=`${total} ticks`;
    guide.setAttribute('points',route.join(' '));
    trace.setAttribute('points',route.join(' '));
    trace.setAttribute('pathLength',total);
    slider.max=total;
    displayed=-1;
    position(0);
    sync();
  }
  choices.forEach((button,index)=>button.addEventListener('click',()=>select(index)));
  slider.addEventListener('input',()=>{
    playing=false;
    position(Number(slider.value));
    sync();
  });
  toggle.addEventListener('click',()=>{
    if (manual()) position(tick>=total?0:Math.floor(tick)+1);
    else {
      playing=!playing;
      if (playing && tick>=total) position(0);
    }
    sync();
  });
  document.addEventListener('motionchange',sync);
  document.addEventListener('showcasechange',sync);
  document.addEventListener('visibilitychange',sync);
  reduced.addEventListener('change',sync);
  if (flip) new MutationObserver(sync).observe(flip,{attributes:true,attributeFilter:['class']});
  select(0);
  new IntersectionObserver(([entry])=>{
    active=entry.isIntersecting;
    sync();
  }).observe(panel);
})();
