(() => {
  'use strict';
  const screen = document.getElementById('screen');
  const video = screen.querySelector('video');
  const seek = screen.querySelector('input');
  const elapsed = screen.querySelector('#elapsed');
  const play = screen.querySelector('#toggle');
  const expand = screen.querySelector('#big');
  const info = screen.querySelector('#cut-info');
  const direct = screen.querySelector('#direct-film');
  const caption = screen.querySelector('#active');
  const cuts = [...screen.querySelectorAll('[data-film]')];
  const passes = [...document.querySelectorAll('#breakdown-title [data-pass]')];
  const seconds = [6, 30, 47];
  const notes = [
    'Final shot · 144 frames',
    'Short breakdown · 0.75 s per pass',
    'Full breakdown · 1.5 s per pass'
  ];
  let current = 0;
  let revision = 0;
  function update() {
    const t = video.currentTime || 0;
    seek.value = t;
    seek.style.setProperty('--progress', Math.min(100, t * 100 / seconds[current]) + '%');
    seek.setAttribute('aria-valuetext', Math.floor(t) + ' of ' + seconds[current] + ' seconds');
    elapsed.textContent = '0:' + String(Math.floor(t)).padStart(2, '0');
    play.textContent = video.ended ? 'Replay' : video.paused ? 'Play' : 'Pause';
    play.dataset.state = video.paused ? 'play' : 'pause';
  }
  function clearPass() {
    caption.hidden = true;
    caption.textContent = '';
  }
  function showMovie() {
    const rect = screen.getBoundingClientRect();
    if (rect.top < 0 || video.getBoundingClientRect().bottom > window.innerHeight) {
      screen.scrollIntoView({block:'start', behavior:'instant'});
    }
  }
  function toggle() {
    if (!video.paused && !video.ended) video.pause();
    else video.play().catch(update);
  }
  function choose(i, pass) {
    const id = ++revision;
    video.pause();
    clearPass();
    if (current !== i) {
      current = i;
      const cut = cuts[i];
      video.src = cut.href;
      video.setAttribute('aria-label', cut.firstElementChild.textContent);
      direct.href = cut.href;
      info.textContent = notes[i];
      cuts.forEach(a => a.setAttribute('aria-current', String(a === cut)));
      seek.max = seconds[i];
      video.load();
    }
    const at = pass ? Number(i === 1 ? pass.dataset.short : pass.dataset.full) + 0.08 : 0;
    function position() {
      if (id !== revision) return;
      video.currentTime = at;
      update();
    }
    if (video.readyState >= 1) position();
    else video.addEventListener('loadedmetadata', position, {once:true});
    if (pass) {
      caption.textContent = pass.textContent + ' · ' + pass.nextElementSibling.textContent;
      caption.hidden = false;
      screen.scrollIntoView({block:'start', behavior:'instant'});
      play.focus({preventScroll:true});
    } else {
      video.play().catch(update);
    }
  }
  function onClick(a, fn) {
    a.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
      event.preventDefault();
      fn();
    });
  }
  cuts.forEach((a,i) => onClick(a, () => choose(i)));
  passes.forEach(a => onClick(a, () => choose(current === 1 ? 1 : 2, a)));
  seek.addEventListener('input', () => {
    clearPass();
    video.currentTime = Number(seek.value);
    update();
  });
  play.addEventListener('click', toggle);
  video.addEventListener('click', () => { if (!video.controls) toggle(); });
  video.addEventListener('keydown', e => {
    if (video.controls) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      toggle();
    }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      video.pause();
      clearPass();
      video.currentTime = Math.max(0, Math.min(seconds[current], video.currentTime + (e.key === 'ArrowLeft' ? -1 : 1) / 24));
    }
  });
  expand.hidden = !(video.requestFullscreen || video.webkitEnterFullscreen);
  expand.addEventListener('click', async () => {
    try {
      if (video.requestFullscreen) await video.requestFullscreen();
      else video.webkitEnterFullscreen();
    } catch { window.open(cuts[current].href, '_blank', 'noopener'); }
  });
  document.addEventListener('fullscreenchange', () => { video.controls = document.fullscreenElement === video; });
  for (const action of ['pause','play','ended','timeupdate','loadedmetadata','seeked']) video.addEventListener(action, update);
  video.addEventListener('play', () => {
    clearPass();
    if (!document.fullscreenElement) showMovie();
  });
  video.addEventListener('error', () => {
    caption.textContent = 'Playback failed. Use the MP4 link to open this video directly.';
    caption.hidden = false;
  });
  screen.querySelector('.v23-scrub').hidden = false;
  screen.querySelector('.v23-player').hidden = false;
  video.controls = false;
  video.muted = true;
  update();
})();
