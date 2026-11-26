(() => {
  'use strict';

  // Windows use story seconds; the player uses real seconds at playbackRate.
  const TIMING = {
    duration: 75,
    playbackRate: 1.25,
    spread: [2, 5],
    auxiliaryIn: [4.5, 6],
    parity4: [6, 7],
    parity1: [8, 9],
    error: [15.8, 17.5],
    lift: [20, 22],
    unfold: [32, 36],
    lightsIn: [39, 40.5],
    scan: [[40, 41.5], [42, 43.5], [44, 45.5]],
    match: [47, 48.5],
    locate: [49, 50],
    repair: [53, 58.5],
    quiet: [59, 60.2],
    checksOut: [61, 63],
    auxiliaryOut: [63, 66],
    extract: [66, 69],
    arrowsOut: [69, 71],
    gather: [71, 73.5],
    phases: [
      [0, 'Encode the message'],
      [11, 'The complete codeword'],
      [15, 'One bit changes'],
      [20, 'Position signatures'],
      [32, 'Check rows'],
      [39, 'Read the checks'],
      [47, 'Locate the change'],
      [53, 'Restore the bit'],
      [61, 'Recover the message']
    ]
  };
  const MESSAGE_POSITIONS = [2, 4, 5, 6];
  const PARITY_POSITIONS = [0, 1, 3];
  const CHECKS = [[0, 0, 0, 1, 1, 1, 1], [0, 1, 1, 0, 0, 1, 1], [1, 0, 1, 0, 1, 0, 1]];
  const X = [100, 156, 212, 268, 324, 380, 436];
  const Y = [160, 215, 270];
  const C = {black: '#141414', white: '#ffffff', line: '#d6ddda', outline: '#68706e', mark: '#545e60', wash: '#ecefed', amber: '#a56324', glow: '#fbf0dc'};
  const clamp = x => Math.max(0, Math.min(1, x));
  const linear = (t, a, b) => clamp((t - a) / (b - a));
  const ease = (t, a, b) => { const p = linear(t, a, b); return p * p * (3 - 2 * p); };
  const ramp = (t, window) => ease(t, ...window);
  const mix = (a, b, p) => a + (b - a) * p;

  function stateAt(seconds) {
    const t = Math.max(0, Math.min(TIMING.duration, seconds));
    const unfold = ramp(t, TIMING.unfold);
    const repair = ramp(t, TIMING.repair);
    const quiet = ramp(t, TIMING.quiet);
    const extract = ramp(t, TIMING.extract);
    const word = [ramp(t, TIMING.parity1), 0, 1, ramp(t, TIMING.parity4), ramp(t, TIMING.error) * (1 - repair), 1, 0];
    const checksOpacity = 1 - ramp(t, TIMING.checksOut);
    // The same received word persists from the initial flip until the correction.
    const errorSignals = [ease(t, 41.5, 42.2), 0, ease(t, 45.5, 46.2)].map(v => v * (1 - quiet));
    let phaseIndex = 0;
    TIMING.phases.forEach(([start], i) => { if (t >= start) phaseIndex = i; });
    const [phaseStart, title] = TIMING.phases[phaseIndex];
    const nextPhase = TIMING.phases[phaseIndex + 1];
    const titleOpacity = (phaseIndex ? ease(t, phaseStart, phaseStart + .35) : 1) *
      (nextPhase ? 1 - ease(t, nextPhase[0] - .25, nextPhase[0]) : 1);
    return {
      t, word, unfold, repair, extract,
      gather: ramp(t, TIMING.gather),
      title, titleOpacity,
      spread: ramp(t, TIMING.spread),
      shiftX: 32 * (1 - unfold),
      wordY: mix(180, 80, ramp(t, TIMING.lift)),
      checksOpacity,
      lights: ramp(t, TIMING.lightsIn) * checksOpacity,
      signals: errorSignals,
      matching: ramp(t, TIMING.match) * (1 - ease(t, 60, 61)),
      located: ramp(t, TIMING.locate) * (1 - ease(t, 60, 61)),
      auxiliary: 1 - ramp(t, TIMING.auxiliaryOut),
      arrows: ease(t, 64, 66) * (1 - ramp(t, TIMING.arrowsOut))
    };
  }

  function create(svg) {
    const heading = document.getElementById('phase-title');
    const ns = 'http://www.w3.org/2000/svg';
    const el = (tag, attrs = {}, parent = svg) => {
      const node = document.createElementNS(ns, tag);
      for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
      parent.appendChild(node);
      return node;
    };
    const set = (node, attrs) => {
      for (const [key, value] of Object.entries(attrs)) {
        const string = typeof value === 'number' ? String(Math.round(value * 10000) / 10000) : String(value);
        if (node.getAttribute(key) !== string) node.setAttribute(key, string);
      }
    };
    const group = parent => el('g', {}, parent);
    const path = (d, color, parent) => el('path', {d, fill: 'none', stroke: color, 'stroke-width': 1.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round'}, parent);
    const makeBall = parent => {
      const g = group(parent);
      el('circle', {r: 17, fill: C.white, stroke: C.outline, 'stroke-width': 1.5}, g);
      const black = el('circle', {r: 17, fill: C.black}, g);
      return {g, black};
    };
    const paintBall = (ball, x, y, black, opacity = 1) => {
      set(ball.g, {transform: `translate(${x} ${y})`, opacity});
      set(ball.black, {opacity: black});
    };
    const arrow = (x, top, bottom, parent) => {
      const g = group(parent);
      const shaft = path(`M${x},${top}V${bottom}`, C.line, g);
      const head = path(`M${x - 4},${bottom - 5}l4,5 4,-5`, C.line, g);
      return {g, shaft, head, length: bottom - top};
    };

    // One continuous row: message -> encoded word -> received word -> corrected message.
    const main = group(svg);
    const highlight = el('rect', {x: X[4] - 19, y: 124, width: 38, height: 164, rx: 9, fill: C.glow}, main);
    const columnPads = X.map(x => el('rect', {x: x - 17, y: 147, width: 34, height: 114, rx: 8, fill: C.wash}, main));
    const stems = X.map(x => path(`M${x},111V130`, C.line, main));
    const rowTracks = Y.map(y => path(`M78,${y}H464`, '#e3e8e4', main));
    const markers = CHECKS.map((row, i) => row.map((on, j) => {
      const g = group(main);
      const mark = on
        ? el('rect', {x: -6, y: -6, width: 12, height: 12, rx: 2, fill: C.mark}, g)
        : path('M-4,0H4', '#c3cecd', g);
      const active = on ? el('rect', {x: -6, y: -6, width: 12, height: 12, rx: 2, fill: C.amber}, g) : null;
      return {g, mark, active, i, j};
    }));
    const scans = Y.map(y => el('rect', {x: 78, y: y - 12, width: 30, height: 24, rx: 6, fill: C.wash}, main));
    const lamps = Y.map(y => {
      const g = group(main);
      path(`M478,${y}H495`, C.line, g);
      el('rect', {x: 510, y: y - 10, width: 20, height: 20, rx: 4, fill: C.white, stroke: '#aebbb6', 'stroke-width': 1.5}, g);
      const active = el('rect', {x: 510, y: y - 10, width: 20, height: 20, rx: 4}, g);
      return {g, active};
    });
    const extractArrows = MESSAGE_POSITIONS.map(j => arrow(X[j], 112, 155, main));
    const balls = X.map(() => makeBall(main));
    const underlines = X.map(x => path(`M${x - 9},110H${x + 9}`, C.mark, main));
    const selected = el('circle', {cx: X[4], cy: 100, r: 25, fill: 'none', stroke: C.amber, 'stroke-width': 1.7}, main);

    function render(time) {
      const s = stateAt(time * TIMING.playbackRate), t = s.t;
      if (heading) {
        if (heading.textContent !== s.title) heading.textContent = s.title;
        heading.style.opacity = s.titleOpacity;
      }
      set(main, {transform: `translate(${s.shiftX} 0)`});
      X.forEach((x, j) => {
        const auxiliary = PARITY_POSITIONS.includes(j);
        const messageIndex = MESSAGE_POSITIONS.indexOf(j);
        const appear = auxiliary ? ramp(t, TIMING.auxiliaryIn) : 1;
        const positionX = auxiliary ? x : mix(
          mix(184 + messageIndex * 56, x, s.spread),
          216 + messageIndex * 56,
          s.gather
        );
        const y = auxiliary ? s.wordY : mix(s.wordY, 180, s.extract);
        paintBall(balls[j], positionX, y, s.word[j], appear * (auxiliary ? s.auxiliary : 1));
        set(underlines[j], {opacity: auxiliary ? appear * s.auxiliary : 0, transform: `translate(0 ${s.wordY - 80})`});
        const reveal = ease(t, 22 + j * .8, 23 + j * .8);
        set(columnPads[j], {opacity: reveal * (1 - s.unfold)});
        set(stems[j], {opacity: reveal * (1 - s.unfold)});
      });
      CHECKS.forEach((row, i) => {
        set(rowTracks[i], {opacity: s.unfold * s.checksOpacity, 'stroke-dasharray': 386, 'stroke-dashoffset': 386 * (1 - s.unfold)});
        row.forEach((on, j) => {
          const node = markers[i][j];
          set(node.g, {transform: `translate(${X[j]} ${mix(168 + i * 36, Y[i], s.unfold)})`, opacity: ease(t, 22 + j * .8, 23 + j * .8) * s.checksOpacity});
          if (node.active) set(node.active, {opacity: j === 4 ? s.matching : 0});
        });
        const [start, end] = TIMING.scan[i];
        const progress = linear(t, start, end);
        set(scans[i], {x: mix(65, 464, progress), opacity: Math.sin(Math.PI * progress) * .85});
        set(lamps[i].g, {opacity: s.lights});
        set(lamps[i].active, {opacity: s.signals[i], fill: C.amber});
      });
      set(highlight, {opacity: s.matching});
      set(selected, {cy: s.wordY, opacity: s.located});
      extractArrows.forEach(a => {
        set(a.g, {opacity: s.arrows});
        set(a.shaft, {'stroke-dasharray': a.length, 'stroke-dashoffset': a.length * (1 - ease(t, 64, 66))});
        set(a.head, {opacity: ease(t, 65, 66)});
      });
    }
    render(0);
    return {duration: TIMING.duration / TIMING.playbackRate, render};
  }
  window.HammingAnimation = {create, stateAt, timing: TIMING};
})();
