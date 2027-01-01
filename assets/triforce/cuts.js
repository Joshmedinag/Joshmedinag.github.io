(() => {
  'use strict';
  const block = document.querySelector('[data-triforce]');
  if (!block) return;
  const player = block.querySelector('video');
  const cuts = Array.from(block.querySelectorAll('[data-cut]'));
  const timeline = block.querySelector('.tr-steps');
  const steps = Array.from(timeline.querySelectorAll('button'));
  const description = block.querySelector('.tr-note');
  const direct = block.querySelector('.tr-source');
  const other = document.querySelector('header a.lang');
  let active = null;
  let seekTo = null;
  function byHash() {
    return cuts.find(a => '#' + a.dataset.cut === location.hash);
  }
  function update() {
    const index = active.dataset.cut === 'giro' ? Math.floor((player.currentTime - 2.5 - 11/30) / 3) : -1;
    const chapter = steps[index];
    const line = chapter ? chapter.textContent + ' · ' + chapter.dataset.note : active.dataset.note;
    if (description.textContent !== line) description.textContent = line;
    steps.forEach(btn => {
      if (chapter === btn) btn.setAttribute('aria-current','step');
      else btn.removeAttribute('aria-current');
    });
  }
  function choose(cut, play = false) {
    const id = cut.dataset.cut;
    seekTo = null;
    if (cut !== active) {
      active = cut;
      player.pause();
      player.loop = id === 'limpio';
      player.poster = cut.dataset.poster;
      if (player.getAttribute('src') !== cut.getAttribute('href')) {
        player.src = cut.getAttribute('href');
        player.load();
      }
      player.setAttribute('aria-label', cut.getAttribute('aria-label'));
      cuts.forEach(a => {
        if (a === cut) a.setAttribute('aria-current','true');
        else a.removeAttribute('aria-current');
      });
      direct.href = cut.href;
      timeline.hidden = id !== 'giro';
      if (other) other.hash = id;
    }
    if (play) {
      player.currentTime = 0;
      const playing = player.play();
      if (playing) playing.catch(() => { player.controls = true; });
    }
    update();
  }
  function activate(event, cut, scroll) {
    if (event.altKey || event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    const dest = '#' + cut.dataset.cut;
    if (location.hash !== dest) {
      try { history.pushState(null, '', dest); } catch { location.hash = dest; }
    }
    choose(cut, true);
    if (scroll) {
      block.scrollIntoView({block:'start'});
      player.focus({preventScroll:true});
    }
  }
  cuts.forEach(cut => cut.addEventListener('click', event => activate(event, cut, false)));
  document.querySelectorAll('[data-play-cut]').forEach(link => {
    const cut = cuts.find(el => el.dataset.cut === link.dataset.playCut);
    link.addEventListener('click', event => activate(event,cut,true));
  });
  player.addEventListener('loadedmetadata', () => {
    if (seekTo !== null && active.dataset.cut === 'giro') player.currentTime = seekTo;
    seekTo = null;
  });
  steps.forEach(el => el.addEventListener('click', () => {
    const time = Number(el.dataset.t);
    if (player.readyState < 1) {
      seekTo = time;
      player.preload = 'auto';
      player.load();
    } else {
      player.currentTime = time;
    }
    update();
  }));
  ['timeupdate','seeked','ended'].forEach(type => player.addEventListener(type, update));
  window.addEventListener('hashchange', () => {
    const selected = byHash();
    if (selected && selected !== active) choose(selected);
    if (!location.hash) choose(cuts[0]);
  });
  choose(byHash() || cuts[0]);
  block.classList.add('tr-ready');
})();