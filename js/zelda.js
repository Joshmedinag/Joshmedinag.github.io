'use strict';
/* Timecodes are zero-based on the 528-frame edit. Source frame numbers are one-based. */
const FPS = 24;
const stills = '../assets/zelda/stills/';
const thumbDir = '../assets/zelda/thumbs/';
const stages = [
  [0, 0, '00_Final_Shot', 'Final Shot',
   'I let the gesture play through the blink. When the blade starts to fall, I hold the frame so the light can change around a fixed pose.',
   'Clean composite · The still is source frame 72.'],
  [74, 10, '01_Clay_Render', 'Clay Render',
   'I checked the angle of the wrists, the fingers under the blade and the shape of the shoulders with a neutral material and extra fill.',
   'Diagnostic render · Neutral material override.'],
  [106, 10, '02_Toon_Shading', 'Toon Shading',
   'I switched the shot lights off to see which graphic accents the shaders already carried. The shapes around the eyes and the breaks in the hair are still visible.',
   'Shader test · The illustrated shading is still active.'],
  [140, 10, '03_Key_Light', 'Key Light',
   'I placed the key high enough to put the chin shadow on the neck. I watched the shape of the shadow along the collar as I adjusted its direction.',
   'Lighting build · Key on the toon materials.'],
  [174, 11, '04_Key_Fill', 'Key + Fill',
   'I added a cool sky fill and a warmer area light. The shadow under the chin opens up while the collar still has a dark edge against the skin.',
   'Lighting build · Key and two fill sources.'],
  [211, 13, '05_Rim_Bounce', 'Rim & Bounce',
   'I picked out the hair and shoulders with a warm contour, then let the inside of each forearm catch a softer return of light.',
   'Lighting build · Contour, bounce and forearm sheen.'],
  [251, 12, '06_Blade_Detail', 'Blade Reflections',
   'I let the reflection travel along the steel first. In the close-up, the strip ends at the gold collar. The broad lavender plane of the guard catches a softer light.',
   'Material study · A closer view from the same camera and frame.'],
  [297, 6, '07_Beauty', 'Beauty',
   'I checked all four sword lights against the eyes and jewelry at the size of the full shot. I wanted the face to hold my attention first.',
   'Foreground render · All shot lights against black.'],
  [324, 10, '08_Color_Balance', 'Color Balance',
   'I worked on the skin, hair, metal and cloth separately. That let me warm the face without turning the clean steel yellow.',
   'Compositing · Selective color adjustments.'],
  [359, 10, '09_Light_Wrap', 'Light Wrap',
   'I brought in the light around the ears and shoulders first. Watch the shaded forearm on the right as the cyan reaches farther into the skin. I used the foreground alpha to control the width of that edge.',
   'Compositing · Eyes and edges.'],
  [398, 15, '10_Sky_Integration', 'Sky Integration',
   'As the sky comes in, I watch the rim above the shoulders and the thin line of sun along the ear. I slowed this transition to give those edges time to read.',
   'Compositing · Foreground and atmospheric sky plate.'],
  [435, 11, '11_Final_Grade', 'Final Grade',
   'I softened the brightest areas and protected the lashes and iris detail. The shot returns to this exact image before the animation continues.',
   'Final composite · The next moving frame is source frame 73.']
].map(([start, length, file, title, text, note], index) => ({
  index, start, length, file, title, text, note, labelAt: start + (index === 6 ? 3 : Math.ceil(length / 2))
}));

const $ = (selector, root = document) => root.querySelector(selector);
const pad = n => String(n).padStart(2, '0');
const code = n => pad(Math.floor(n / 1440)) + ':' + pad(Math.floor(n / 24) % 60) + ':' + pad(n % 24);
const clock = n => pad(Math.floor(n / 24)) + ':' + pad(n % 24);
const glyphs = {
  play: '<path d="M7 4l12 8-12 8z" fill="currentColor"/>',
  pause: '<path d="M8 5v14m8-14v14" stroke-width="3.4"/>',
  loop: '<path d="M5 10V8a3 3 0 0 1 3-3h11m-3-3 3 3-3 3M19 14v2a3 3 0 0 1-3 3H5m3 3-3-3 3-3"/>',
  expand: '<path d="M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6"/>',
  exit: '<path d="M4 10h6V4m4 0v6h6m0 4h-6v6m-4 0v-6H4"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
  left: '<path d="M20 12H4m7 7-7-7 7-7"/>',
  right: '<path d="M4 12h16m-7-7 7 7-7 7"/>'
};
const icon = name => '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + glyphs[name] + '</svg>';
function symbol(button, name, label) {
  if (button.title === label) return;
  button.innerHTML = icon(name);
  button.setAttribute('aria-label', label);
  button.title = label;
}
function button(className, onClick) {
  const b = document.createElement('button');
  b.className = className;
  b.type = 'button';
  b.addEventListener('click', onClick);
  return b;
}

const strip = $('#strip'), still = $('#still');
const cut = $('#cut'), hero = $('#hero');
let active = -1, inspecting = false;
let mainPlayer, edit;
const playPass = $('#play-pass');
const jump = index => showStage(Math.max(0, Math.min(stages.length - 1, index)));
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

function player(key, maxFrames) {
  const box = $('[data-player="' + key + '"]');
  const video = $('video', box);
  const review = video === cut;
  const row = document.createElement('div');
  row.className = 'controls';
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', (review ? 'Breakdown' : 'Final shot') + ' controls');
  const play = button('play', toggle);
  const cue = button('play-cue', toggle);
  cue.innerHTML = icon('play') + (review ? 'Play breakdown' : 'Play shot');
  $('.canvas', box).append(cue);
  function dismissCue() {
    if (document.activeElement === cue) play.focus({preventScroll:true});
    cue.remove();
  }
  video.addEventListener('play', dismissCue, {once:true});
  video.addEventListener('seeking', dismissCue, {once:true});
  const loop = button('loop', () => {
    video.loop = !video.loop;
    loop.setAttribute('aria-pressed', String(video.loop));
  });
  symbol(loop, 'loop', 'Loop video');
  loop.setAttribute('aria-pressed', 'false');
  const large = button('large', fullscreen);
  const timer = document.createElement('span');
  timer.className = 'timer';
  timer.title = 'Seconds and frames at 24 fps';
  timer.innerHTML = '<span class="position">00:00</span><span class="sep">/</span>' + clock(maxFrames);
  const position = $('.position', timer);
  const track = document.createElement('div');
  track.className = 'track';
  const range = document.createElement('input');
  range.type = 'range';
  range.min = 0;
  range.max = maxFrames - 1;
  range.value = 0;
  range.step = 1;
  range.setAttribute('aria-label', (review ? 'Breakdown' : 'Shot') + ' frame');
  track.append(range);
  const mode = document.createElement('span');
  mode.className = 'mode';
  mode.textContent = '24 fps';
  const message = document.createElement('p');
  message.className = 'problem';
  message.hidden = true;
  message.setAttribute('role', 'status');
  row.append(play, timer, track, mode, loop, large);
  box.append(row, message);
  let movingSlider = false, resumeOnRelease = false;
  let pending = null;
  const atEnd = () => video.ended || video.currentTime >= maxFrames / FPS - .00001;
  const inStill = () => review && inspecting;
  const isFull = () => document.fullscreenElement === box || box.classList.contains('view-large');
  function refresh() {
    if (inStill()) symbol(play,'play','Play from this pass');
    else if (video.paused || atEnd()) symbol(play, 'play', atEnd() ? 'Replay video' : 'Play video');
    else symbol(play, 'pause', 'Pause video');
    symbol(large, isFull() ? 'exit' : 'expand', isFull() ? 'Exit full screen' : 'Full screen');
    mode.textContent = inStill() ? 'Frame 72' : '24 fps';
  }
  function fallback() {
    box.classList.toggle('view-large');
    refresh();
    large.focus({preventScroll: true});
  }
  async function fullscreen() {
    if (box.classList.contains('view-large')) { fallback(); return; }
    if (document.fullscreenElement) { await document.exitFullscreen(); return; }
    if (box.requestFullscreen && document.fullscreenEnabled) {
      try { await box.requestFullscreen(); return; } catch (_) {}
    }
    fallback();
  }
  document.addEventListener('fullscreenchange', refresh);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && box.classList.contains('view-large')) fallback();
  });
  function progress(frame) {
    const n = Math.min(maxFrames - 1, Math.max(0, frame));
    range.value = n;
    range.setAttribute('aria-valuetext', code(n) + ' at 24 fps');
    track.style.setProperty('--at', n / (maxFrames - 1) * 100 + '%');
    position.textContent = clock(frame >= maxFrames ? maxFrames : n);
  }
  function update(time) {
    if (inStill() || movingSlider || pending !== null) return;
    const frame = video.ended ? maxFrames : Math.floor(time * FPS + .0001);
    progress(frame);
    if (!review) return;
    let index = 0;
    if (frame < 456) {
      for (const s of stages) if (frame >= s.labelAt) index = s.index;
    }
    selectStage(index);
  }
  function switchToVideo() {
    if (!inStill()) return;
    inspecting = false;
    video.hidden = false;
    still.hidden = true;
    $('#now-state').textContent = 'On screen';
    refresh();
  }
  function error() {
    if (inStill()) return;
    message.textContent = 'This video could not load. Open the MP4 directly or check the media folder. ';
    const a = document.createElement('a');
    a.href = video.src;
    a.textContent = 'Open MP4';
    message.append(a);
    message.hidden = false;
  }
  function seek(frame) {
    switchToVideo();
    if (video.readyState < 1) {
      if (pending === null) video.load();
      pending = frame;
    } else {
      pending = null;
      video.currentTime = frame / FPS;
    }
    progress(frame);
  }
  function start(frame) {
    switchToVideo();
    if (Number.isFinite(frame)) seek(frame);
    else if (atEnd()) seek(0);
    if (video.error) { error(); return; }
    message.hidden = true;
    video.play().catch(err => {
      if (err.name !== 'AbortError') error();
    });
  }
  function toggle() {
    if (inStill()) { start(stages[active].start); return; }
    if (!video.paused) video.pause();
    else start();
  }
  range.addEventListener('pointerdown', () => {
    movingSlider = true;
    resumeOnRelease = !video.paused;
    video.pause();
  });
  function release() {
    if (!movingSlider) return;
    movingSlider = false;
    if (resumeOnRelease) start();
    resumeOnRelease = false;
  }
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  range.addEventListener('input', () => {
    const frame = Number(range.value);
    seek(frame);
    if (review) selectStage(frame < 456 ? stages.filter(s => frame >= s.labelAt).pop().index : 0);
  });
  video.addEventListener('loadedmetadata', () => {
    if (pending !== null) seek(pending);
  });
  video.addEventListener('play', () => {
    (review ? hero : cut).pause();
    refresh();
  });
  video.addEventListener('error', error);
  video.addEventListener('click', toggle);
  video.addEventListener('dblclick', fullscreen);
  video.addEventListener('pause', refresh);
  video.addEventListener('ended', () => { refresh(); update(maxFrames / FPS); });
  video.addEventListener('seeked', () => update(video.currentTime));
  if ('requestVideoFrameCallback' in video) {
    video.requestVideoFrameCallback(function tick(_, frame) {
      update(frame.mediaTime);
      video.requestVideoFrameCallback(tick);
    });
  } else video.addEventListener('timeupdate', () => update(video.currentTime));
  box.addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      const sign = e.key === 'ArrowLeft' ? -1 : 1;
      if (inStill()) jump(active + sign);
      else {
        video.pause();
        seek(Math.min(maxFrames - 1, Math.max(0, Number(range.value) + sign)));
      }
    }
  });
  video.controls = false;
  refresh();
  progress(0);
  return {box, start, fullscreen, progress, refresh, isFull, message};
}

function selectStage(index) {
  if (active === index) return;
  active = index;
  const s = stages[index];
  $('#prev').disabled = index === 0;
  $('#next').disabled = index === stages.length - 1;
  $('#count').textContent = 'Stage ' + pad(index);
  $('#now-pass').textContent = s.title;
  $('#pass-title').textContent = s.title;
  $('#pass-copy').textContent = s.text;
  $('#pass-note').textContent = s.note;
  $('#pass-time').textContent = 'Edit ' + code(s.start);
  const fileName = s.file + '.png';
  $('#save-pass').href = stills + fileName;
  $('#save-pass').download = fileName;
  playPass.setAttribute('aria-label', 'Play from here, ' + s.title + ' at ' + code(s.start));
  [...strip.children].forEach((b, i) => {
    b.setAttribute('aria-pressed', String(i === index));
    b.tabIndex = i === index ? 0 : -1;
  });
}

function revealPlayer() {
  if (edit.isFull()) return;
  const r = edit.box.getBoundingClientRect();
  if (r.top < -4 || r.bottom > window.innerHeight) {
    edit.box.scrollIntoView({block:'start',behavior:reduced.matches ? 'instant' : 'smooth'});
  }
}
function showStage(index) {
  selectStage(index);
  cut.pause();
  hero.pause();
  inspecting = true;
  $('.play-cue', edit.box)?.remove();
  $('#now-state').textContent = 'Clean still';
  edit.message.hidden = true;
  const s = stages[index];
  still.alt = 'Frame 72, ' + s.title;
  still.src = stills + s.file + '.png';
  still.hidden = false;
  cut.hidden = true;
  edit.progress(s.start);
  edit.refresh();
  revealPlayer();
}
// One wipe position for the registered crops. The first view is on the left.
function initWrap() {
  const study = $('#light-wrap');
  const sliders = [...study.querySelectorAll('.wipe')];
  const controls = [...study.querySelectorAll('[data-split]')];
  const zoom = $('#wrap-zoom');
  function setPosition(n) {
    const value = Math.max(0, Math.min(100, Math.round(n)));
    study.style.setProperty('--split', value + '%');
    study.classList.toggle('single', value === 0 || value === 100);
    const state = value === 100 ? 'Light wrap off' : value === 0 ? 'Light wrap on'
        : value + '% off, ' + (100 - value) + '% on';
    for (const slider of sliders) {
      slider.value = value;
      slider.setAttribute('aria-valuetext', state);
    }
    for (const btn of controls) {
      const selected = btn.id === 'wrap-split' ? value > 0 && value < 100 : value === Number(btn.dataset.split);
      btn.setAttribute('aria-pressed', String(selected));
    }
  }
  for (const btn of controls) btn.addEventListener('click', () => setPosition(Number(btn.dataset.split)));
  for (const slider of sliders) slider.addEventListener('input', () => setPosition(slider.valueAsNumber));
  zoom.addEventListener('click', () => {
    const magnified = study.classList.toggle('magnified');
    zoom.setAttribute('aria-pressed', String(magnified));
  });
  $('.wrap-jump').addEventListener('click', () => {
    cut.pause();
    hero.pause();
  });
  setPosition(50);
}

function init() {
  document.querySelectorAll('.download').forEach(el => {
    el.insertAdjacentHTML('afterbegin', icon('download'));
    // Some browsers ignore download on file://. Keep the study open while previewing a local file.
    if (location.protocol === 'file:') {
      el.target = '_blank';
      el.rel = 'noopener';
      el.title = 'Open the file in a new tab and use Save As';
    }
  });
  $('#prev').innerHTML = icon('left');
  $('#next').innerHTML = icon('right');
  $('#prev').onclick = () => jump(active - 1);
  $('#next').onclick = () => jump(active + 1);
  playPass.innerHTML = icon('play') + 'Play from here';
  playPass.onclick = () => {
    edit.start(stages[active].start);
    revealPlayer();
  };
  $('#expand').onclick = () => {
    if (!inspecting) showStage(active);
    edit.fullscreen();
  };
  still.onclick = () => edit.fullscreen();
  still.onerror = () => {
    if (!inspecting) return;
    edit.message.textContent = 'The still could not load. Choose another pass or play the video.';
    edit.message.hidden = false;
  };
  for (const s of stages) {
    const buttonEl = button('thumbnail', () => showStage(s.index));
    buttonEl.setAttribute('aria-label','Stage ' + pad(s.index) + ', ' + s.title);
    buttonEl.title = s.title;
    const img = document.createElement('img');
    img.src = thumbDir + pad(s.index) + '.webp';
    img.loading = 'lazy';
    img.alt = '';
    const num = document.createElement('span');
    num.textContent = pad(s.index);
    buttonEl.append(img, num);
    strip.append(buttonEl);
  }
  strip.addEventListener('keydown', e => {
    if (!['ArrowLeft','ArrowRight','Home','End'].includes(e.key)) return;
    e.preventDefault();
    jump(e.key === 'Home' ? 0 : e.key === 'End' ? stages.length - 1 : active + (e.key === 'ArrowLeft' ? -1 : 1));
    strip.children[active].focus({preventScroll:true});
  });
  selectStage(0);
  $('#now-state').textContent = 'On screen';
  mainPlayer = player('hero', 144);
  edit = player('breakdown', 528);
  initWrap();
  document.documentElement.classList.add('js');

  const sectionLinks = [...document.querySelectorAll('.mast nav a')];
  function locate() {
    const threshold = Math.min(220, window.innerHeight * .33);
    const nearEnd = window.scrollY + window.innerHeight > document.documentElement.scrollHeight - 40;
    const current = nearEnd ? sectionLinks.at(-1) : sectionLinks.filter(a => $(a.hash).getBoundingClientRect().top < threshold).pop() || sectionLinks[0];
    for (const a of sectionLinks) {
      if (a === current) a.setAttribute('aria-current','location');
      else a.removeAttribute('aria-current');
    }
  }
  window.addEventListener('scroll', locate, {passive:true});
  locate();
}
init();
