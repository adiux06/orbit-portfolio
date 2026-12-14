(() => {
  const demo = (name, label, content) => {
    const panel = document.querySelector('.project-art-' + name);
    const title = panel.querySelector('.art-tag');
    panel.classList.add('md-demo');
    panel.removeAttribute('aria-hidden');
    panel.setAttribute('role', 'group');
    panel.setAttribute('aria-label', label + ' example');
    panel.innerHTML = content;
    panel.prepend(title);
    return panel;
  };

  // Task positions use lane and row coordinates, so a move never resizes the page.
  const board = demo('collab', 'CollabeSpace', `
    <div class="collab-orbit"></div>
    <div class="collab-window">
      <div class="md-bar"><b>Design sprint</b><span class="md-people" aria-hidden="true"><i>AR</i><i>MK</i><i>RK</i></span></div>
      <div class="md-board">
        <div>To do <span></span></div><div>Doing <span></span></div><div>Done <span></span></div>
        <button type="button">Map API</button>
        <button type="button">Fix nav</button>
        <button type="button">Ship v1</button>
      </div>
      <div class="md-hint"><i></i>Drag a task or tap to advance</div>
      <div class="md-reader" role="status"></div>
    </div>`);
  const lanes = ['To do', 'Doing', 'Done'];
  const grid = board.querySelector('.md-board');
  const tasks = [...grid.querySelectorAll('button')];
  const counts = [...grid.querySelectorAll('span')];
  const columns = [0, 0, 1];
  let drag;
  function arrange() {
    const rows = [0, 0, 0];
    tasks.forEach((button, index) => {
      const col = columns[index];
      button.style.setProperty('--lane', col);
      button.style.setProperty('--row', rows[col]++);
      button.setAttribute('aria-label', button.textContent + ', ' + lanes[col] + '. Move to ' + lanes[(col + 1) % 3]);
      button.classList.toggle('md-complete', col === 2);
    });
    counts.forEach((count, i) => { count.textContent = rows[i]; });
  }
  arrange();
  function move(index, col) {
    columns[index] = col;
    arrange();
    board.querySelector('.md-reader').textContent = tasks[index].textContent + ' moved to ' + lanes[col] + '.';
  }
  tasks.forEach((button, i) => {
    let skipClick = false;
    button.addEventListener('click', e => {
      if (!skipClick || !e.detail) move(i, (columns[i] + 1) % 3);
      skipClick = false;
    });
    button.addEventListener('pointerdown', e => {
      if (e.button !== 0 || !e.isPrimary || drag) return;
      skipClick = false;
      drag = { id: e.pointerId, start: e.clientX, box: grid.getBoundingClientRect(), lane: columns[i] };
      button.setPointerCapture(e.pointerId);
    });
    button.addEventListener('pointermove', e => {
      if (drag?.id !== e.pointerId) return;
      const dx = e.clientX - drag.start;
      if (Math.abs(dx) < 6 && !skipClick) return;
      skipClick = true;
      drag.lane = Math.min(2, Math.max(0, Math.floor(3 * (e.clientX - drag.box.left) / drag.box.width)));
      counts.forEach((count, n) => count.parentElement.classList.toggle('md-target', n === drag.lane));
      button.classList.add('md-dragging');
      const unit = drag.box.width / 3;
      button.style.setProperty('--dx', Math.max(-columns[i] * unit, Math.min((2-columns[i]) * unit, dx)) + 'px');
    });
    function end(e) {
      if (drag?.id !== e.pointerId) return;
      if (e.type === 'pointerup' && skipClick) move(i, drag.lane);
      button.classList.remove('md-dragging');
      button.style.removeProperty('--dx');
      counts.forEach(count => count.parentElement.classList.remove('md-target'));
      drag = null;
    }
    ['pointerup','pointercancel','lostpointercapture'].forEach(type => button.addEventListener(type,end));
  });

  const review = demo('codelens', 'CodeLens AI', `
    <div class="code-window">
      <div class="md-bar">
        <span class="code-dots" aria-hidden="true"><i></i><i></i><i></i></span>
        average.js
        <button type="button">Run review</button>
      </div>
      <div class="md-source">
        <code><i>function</i> <b>average</b>(sum, count) {</code>
        <code class="md-correction">  <i>if</i> (!count) <i>return</i> 0;</code>
        <code class="md-line">  <i>return</i> sum / count;</code>
        <code>}</code>
      </div>
      <div class="md-result" role="status">Try reviewing the empty set case.</div>
    </div>`);
  const reviewButton = review.querySelector('button');
  const result = review.querySelector('.md-result');
  let step = 0;
  reviewButton.addEventListener('click', () => {
    step = (step + 1) % 3;
    review.dataset.step = String(step);
    result.textContent = [
      'Try reviewing the empty set case.',
      'Line 2 divides by zero when count is 0.',
      'Fixed. An empty set now returns 0.'
    ][step];
    reviewButton.textContent = ['Run review', 'Apply fix', 'Reset'][step];
  });

  const search = demo('nexus', 'NexusAI Search', `
    <div class="nexus-stars"></div>
    <div class="nexus-console">
      <div class="md-query">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
        quiet study spaces
      </div>
      <div class="md-methods" role="group" aria-label="Rank example results by">
        <button type="button">Keyword</button>
        <button type="button">Semantic</button>
        <button type="button">Hybrid</button>
      </div>
      <div class="md-matches" aria-hidden="true">
        <div>Quiet study spaces survey</div>
        <div>Silent rooms at the library</div>
        <div>Where to study in peace</div>
      </div>
      <div class="md-reader" role="status"></div>
    </div>`);
  const methods = [...search.querySelectorAll('button')];
  const results = [...search.querySelectorAll('.md-matches div')];
  function rank(index) {
    const order = [[0,2,1],[1,2,0],[2,1,0]][index];
    methods.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    order.forEach((id, pos) => {
      results[id].style.setProperty('--rank',pos);
      results[id].dataset.rank = String(pos+1);
    });
    search.querySelector('.md-reader').textContent = methods[index].textContent + ' results. ' +
      order.map(id => results[id].textContent).join('. ');
  }
  methods.forEach((button, i) => button.addEventListener('click', () => rank(i)));
  rank(2);

  const windows = demo('window', 'WindowNest', `
    <div class="desktop-orbit"></div>
    <div class="md-workspace">
      <div class="md-scene" aria-hidden="true">
        <div class="md-desktop">
          <div class="float-title"><i></i><i></i><i></i></div>
          <div class="md-landscape"></div>
        </div>
        <div class="md-overlay">
          <div class="float-title"><i></i><i></i><i></i></div>
          <svg viewBox="0 0 168 60" fill="none" aria-hidden="true">
            <path d="M0 47L25 35L45 41L67 17L89 26L116 13L135 18L168 3V60H0Z" fill="currentColor" opacity=".13"/>
            <path d="M0 47L25 35L45 41L67 17L89 26L116 13L135 18L168 3" stroke="currentColor" stroke-width="2.5"/>
          </svg>
        </div>
      </div>
      <label class="md-slider">Opacity
        <input type="range" min="0" max="100" value="72" aria-label="Chart window opacity">
        <span aria-hidden="true">72%</span>
      </label>
    </div>`);
  const slider = windows.querySelector('input');
  function adjust() {
    const percent = slider.value + '%';
    windows.style.setProperty('--level',percent);
    windows.querySelector('.md-overlay').style.opacity = String(slider.valueAsNumber / 100);
    windows.querySelector('.md-slider span').textContent = percent;
    slider.setAttribute('aria-valuetext',percent);
  }
  slider.addEventListener('input',adjust);
  adjust();
})();
