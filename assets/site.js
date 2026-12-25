// Clock drift simulation. Illustrative only: these are generated curves, not measurements.
(function () {
  const plot = document.querySelector('.plot');
  if (!plot) return;
  const held = plot.querySelector('.held');
  const loose = plot.querySelector('.loose');
  const cutLine = plot.querySelector('.cut');
  const cutLabel = plot.querySelector('.l-cut');
  const btn = document.querySelector('.sim .btn');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const N = 500, MID = 70, RUN = 9000, AUTO_CUT = 0.2;
  let noise, wander, cut, start, frame, running = false;

  function reset() {
    let a = 0, b = 0;
    noise = []; wander = [];
    for (let i = 0; i <= N; i++) {
      a = a * 0.9 + (Math.random() - 0.5) * 1.7;
      b = b * 0.985 + (Math.random() - 0.5) * 1.1;
      noise.push(a); wander.push(b);
    }
    cut = null;
  }
  const x = i => (i / N * 1000).toFixed(1);
  function draw(p) {
    const end = Math.floor(p * N);
    if (cut === null && p >= AUTO_CUT) cut = Math.floor(AUTO_CUT * N);
    let h = '', l = '';
    for (let i = 0; i <= end; i++) {
      h += (i ? 'L' : 'M') + x(i) + ' ' + (MID + noise[i]).toFixed(2);
      if (cut !== null && i >= cut) {
        const t = (i - cut) / N;
        const y = MID + noise[cut] - 112 * Math.pow(t, 1.45) + (wander[i] - wander[cut]) * Math.min(1, t * 8);
        l += (l ? 'L' : 'M') + x(i) + ' ' + y.toFixed(2);
      }
    }
    held.setAttribute('d', h);
    loose.setAttribute('d', l);
    cutLine.setAttribute('d', cut === null ? '' : 'M' + x(cut) + ' 0V100');
    cutLabel.hidden = cut === null;
    if (cut !== null) cutLabel.style.left = (cut / N * 100) + '%';
  }
  function label() {
    btn.textContent = !running ? 'Run it again' : cut === null ? 'Cut the signal now' : 'Start over';
  }
  function tick(now) {
    const p = Math.min(1, (now - start) / RUN);
    draw(p);
    if (p === 1) running = false;
    label();
    if (running) frame = requestAnimationFrame(tick);
  }
  function run() {
    cancelAnimationFrame(frame);
    reset(); running = true; start = performance.now();
    frame = requestAnimationFrame(tick);
  }
  reset();
  if (still) { draw(1); btn.hidden = true; return; }
  btn.addEventListener('click', function () {
    if (running && cut === null) {
      cut = Math.max(1, Math.floor((performance.now() - start) / RUN * N));
      label();
    } else run();
  });
  const seen = new IntersectionObserver(function (e) {
    if (e[0].isIntersecting) { seen.disconnect(); run(); }
  }, { threshold: 0.4 });
  seen.observe(plot);
})();

// Inference time per run, counted in 2 ms bins from results/onnxruntime_profile_on_target.json.gz
// in github.com/faranrizvi/ptp-holdover-lstm (936 "model_run" events).
(function () {
  const bins = [[24, 213], [26, 555], [28, 60], [30, 39], [32, 21], [34, 17], [36, 6], [38, 13], [40, 8], [42, 1], [44, 1], [46, 1], [48, 1]];
  const LO = 20, HI = 66, TOP = 600;
  const pos = ms => (ms - LO) / (HI - LO) * 100;
  document.querySelectorAll('.hist').forEach(function (el) {
    const add = (cls, css, text, tag) => {
      const n = document.createElement(tag || 'div');
      n.className = cls; n.style.cssText = css; if (text) n.textContent = text;
      el.appendChild(n); return n;
    };
    const tip = add('tip', '');
    tip.hidden = true;
    bins.forEach(function (b) {
      const hit = add('hit', `left:${pos(b[0])}%;width:${2 / (HI - LO) * 100}%`);
      const bar = document.createElement('div');
      bar.className = 'bar';
      bar.style.cssText = `left:1px;right:1px;height:${b[1] / TOP * 100}%`;
      hit.appendChild(bar);
      hit.addEventListener('pointerenter', function () {
        tip.textContent = `${b[0]} to ${b[0] + 2} ms: ${b[1]} ${b[1] === 1 ? 'run' : 'runs'}`;
        tip.style.left = `calc(${pos(b[0] + 2)}% + 6px)`;
        tip.hidden = false;
      });
      hit.addEventListener('pointerleave', () => { tip.hidden = true; });
    });
    add('limit', `left:${pos(62.5)}%`);
    add('', `right:${100 - pos(62.5)}%;top:0;padding-right:.6rem;text-align:right`, 'Limit 62.5 ms', 'b');
    add('', `left:${pos(28)}%;top:16%;padding-left:.5rem`, 'Median 26.4 ms', 'b');
    [20, 30, 40, 50, 60].forEach(t => add('tick', `left:${Math.max(pos(t), 2)}%`, String(t), 'span'));
  });
})();
