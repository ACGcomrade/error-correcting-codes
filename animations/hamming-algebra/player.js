(() => {
  'use strict';

  const players = [];
  const formatTime = seconds => {
    const whole = Math.floor(seconds);
    return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
  };
  const nativeControl = target => target instanceof Element &&
    target.closest('button, input, select, textarea, a, [contenteditable], [role="dialog"]');

  function mount({rootId, prefix, name, create}) {
    const root = document.getElementById(rootId);
    if (!root) return;
    const get = id => root.querySelector(`#${prefix}${id}`);
    const animation = create(get('scene'), get('phase-title'));
    const play = get('play');
    const restart = get('restart');
    const timeline = get('timeline');
    const elapsed = get('elapsed');
    const total = get('duration');
    const status = get('playback-status');
    const duration = animation.duration;
    let time = 0;
    let playing = false;
    let frame = 0;
    let anchorTime = 0;
    let anchorStamp = 0;

    function render(nextTime) {
      time = Math.max(0, Math.min(duration, nextTime));
      animation.render(time);
      timeline.value = String(time);
      timeline.setAttribute('aria-valuetext', `${formatTime(time)} of ${formatTime(duration)}`);
      elapsed.textContent = formatTime(time);
    }

    function updateControls() {
      const label = playing ? 'Pause' : time >= duration ? 'Replay' : 'Play';
      play.textContent = label;
      play.setAttribute('aria-label', `${label} ${name} animation`);
      root.dataset.playing = String(playing);
    }

    function stopFrame() {
      playing = false;
      cancelAnimationFrame(frame);
      frame = 0;
    }

    function tick(now) {
      if (!playing) return;
      render(anchorTime + (now - anchorStamp) / 1000);
      if (time >= duration) {
        stopFrame();
        updateControls();
        status.textContent = 'Animation finished.';
        return;
      }
      frame = requestAnimationFrame(tick);
    }

    function start(fromBeginning = false) {
      // Only the requested player advances; the other keeps its current frame.
      players.forEach(player => { if (player.root !== root) player.pause(); });
      cancelAnimationFrame(frame);
      if (fromBeginning || time >= duration) render(0);
      anchorTime = time;
      anchorStamp = performance.now();
      playing = true;
      updateControls();
      status.textContent = 'Playing.';
      frame = requestAnimationFrame(tick);
    }

    function pause() {
      if (!playing) return;
      render(anchorTime + (performance.now() - anchorStamp) / 1000);
      stopFrame();
      updateControls();
      status.textContent = time >= duration ? 'Animation finished.' : 'Paused.';
    }

    function togglePlayback() {
      if (playing) pause();
      else start();
    }

    play.addEventListener('click', togglePlayback);
    restart.addEventListener('click', () => start(true));

    timeline.addEventListener('input', () => {
      const nextTime = Number(timeline.value);
      if (!Number.isFinite(nextTime)) return;
      render(nextTime);
      if (playing) {
        // Rebase this player's clock for exact backwards and forwards seeks.
        anchorTime = time;
        anchorStamp = performance.now();
        if (time >= duration) stopFrame();
      }
      updateControls();
      if (!playing) status.textContent = time >= duration ? 'Animation finished.' : `Paused at ${formatTime(time)}.`;
    });

    // Space belongs to the focused player. Buttons and sliders retain native keys.
    root.addEventListener('keydown', event => {
      if ((event.code !== 'Space' && event.key !== ' ') || event.repeat ||
          event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey ||
          nativeControl(event.target)) return;
      event.preventDefault();
      togglePlayback();
    });
    root.addEventListener('pointerdown', event => {
      if (!nativeControl(event.target)) root.focus({preventScroll: true});
    });

    timeline.min = '0';
    timeline.max = String(duration);
    timeline.step = '0.05';
    timeline.setAttribute('aria-label', `${name} animation timeline`);
    restart.setAttribute('aria-label', `Replay ${name} animation from the beginning`);
    total.textContent = formatTime(duration);
    render(0);
    updateControls();
    players.push({root, pause});
  }

  mount({
    rootId: 'hamming-player', prefix: '', name: 'Hamming',
    create: (svg, heading) => window.HammingAnimation.create(svg, heading)
  });
  mount({
    rootId: 'extension-player', prefix: 'extension-', name: 'extension',
    create: (svg, heading) => window.CorrectionRegionsAnimation.create(svg, heading)
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) players.forEach(player => player.pause());
  });
  window.addEventListener('pagehide', () => players.forEach(player => player.pause()));
})();
