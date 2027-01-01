(() => {
  'use strict';
  const screen = document.getElementById('screen');
  const video = screen.querySelector('video');
  const seek = screen.querySelector('input');
  const elapsed = document.getElementById('elapsed');
  const frameText = document.getElementById('source-frame');
  const toggle = document.getElementById('toggle');
  const expand = document.getElementById('big');
  const caption = document.getElementById('active');
  const direct = document.getElementById('direct-film');
  const choices = [...screen.querySelectorAll('[data-film]')];
  const views = [...document.querySelectorAll('[data-pass]')];
  const indexes = [null, document.getElementById('build'), document.getElementById('views')];
  const controls = screen.querySelector('.pass-nav');
  const previous = document.getElementById('prev-pass');
  const next = document.getElementById('next-pass');
  const count = document.getElementById('position');
  const compare = document.getElementById('to-detail');
  const list = document.getElementById('to-list');
  const loadState = document.getElementById('load-state');
  const retry = document.getElementById('try-film');
  const detailFor = {3:'wing', 4:'wing', 6:'engine', 7:'sun', 8:'fill', 9:'side', 10:'bay',
    12:'bridge', 13:'bridge', 15:'side', 16:'city', 17:'city', 18:'city',
    19:'atmosphere', 20:'atmosphere', 21:'comp', 22:'bridge', 23:'comp'};
  let loadingTimer;
  let pending;
  let lastItem;
  let retryPlaying = false;
  function status(text = '', failed = false) {
    clearTimeout(loadingTimer);
    loadState.hidden = !text;
    loadState.querySelector('span').textContent = text;
    retry.hidden = !failed;
    screen.setAttribute('aria-busy', String(!!text && !failed));
  }
  function waiting() {
    clearTimeout(loadingTimer);
    loadingTimer = setTimeout(() => {
      if (!video.error && (video.seeking || video.readyState < 2 || (!video.paused && video.readyState < 3))) {
        status('Loading video…');
        loadingTimer = setTimeout(() => status('Still loading. Try again or open the MP4.', true), 9000);
      }
    }, 450);
  }
  const fps = 24;
  const duration = [144, 720, 1128];
  const replay = 144;
  const hold = 192;
  const resume = [0, 624, 1032];
  const short = [...document.querySelectorAll('[data-build]')];
  const inFrame = (link, i) => Number(i === 1 ? link.dataset.quick : link.dataset.tech);
  const tracks = [[], short, views].map((links, i) => links.map(link => ({
    link, start: inFrame(link, i), key: Number(link.dataset.pass || link.dataset.build),
    name: link.querySelector('.pass-name').textContent,
    software: link.querySelector('.pass-tool').textContent
  })));
  let cut = 0;
  let serial = 0;
  let lastLabel = '';
  let activeLink;
  let frameRequest;
  const roundTime = t => Math.max(0, Math.min(duration[cut] - 1, Math.floor(t * fps + .0001)));
  function source(n) {
    if (cut === 0 || n < replay) return 1065 + n;
    if (n < hold) return 1065 + n - replay;
    return 1113 + Math.max(0, n - resume[cut]);
  }
  function display(t = video.currentTime) {
    const n = roundTime(t || 0);
    const f = source(n);
    const track = tracks[cut];
    let view;
    if (cut && n < resume[cut]) {
      for (const item of track) {
        if (n < item.start) break;
        view = item;
      }
    }
    const label = view ? view.name + ' · ' + view.software :
      ['144 frames · 24 fps · 1920 × 810', 'Quick breakdown · 11 stages', 'Technical breakdown · 23 views'][cut];
    if (label !== lastLabel || activeLink !== view?.link) {
      if (view) lastItem = view;
      controls.hidden = !cut;
      if (cut) {
        const pos = track.indexOf(view);
        previous.disabled = pos === 0 || (pos < 0 && n < hold);
        next.disabled = pos === track.length - 1 || n >= resume[cut];
        const total = track.length;
        count.textContent = view ? (pos + 1) + ' / ' + total : '';
        list.textContent = lastItem ? 'Back to list ↓' : 'Pass list ↓';
        compare.hidden = !detailFor[view?.key];
      }
      caption.textContent = lastLabel = label;
      activeLink?.removeAttribute('aria-current');
      activeLink = view?.link;
      activeLink?.setAttribute('aria-current','true');
    }
    seek.value = n;
    seek.style.setProperty('--progress', (100 * n / (duration[cut] - 1)) + '%');
    seek.setAttribute('aria-valuetext', 'Video frame ' + (n + 1) + ' of ' + duration[cut] + ', shot frame ' + f + (view ? ', ' + view.name : ''));
    frameText.textContent = 'Frame ' + f;
    elapsed.textContent = '0:' + String(Math.floor(t || 0)).padStart(2,'0');
    toggle.textContent = video.ended ? 'Replay' : video.paused ? (cut ? 'Play' : 'Play shot') : 'Pause';
    toggle.dataset.state = video.paused ? 'play' : 'pause';
  }
  function follow() {
    if (!video.requestVideoFrameCallback || video.paused) return;
    frameRequest = video.requestVideoFrameCallback((_, info) => {
      if (video.paused) return;
      display(info.mediaTime);
      follow();
    });
  }
  function seekFrame(frame) {
    const n = Math.max(0, Math.min(duration[cut] - 1, frame));
    // Seek just inside the frame to avoid rounding the timestamp back to the previous sample.
    video.currentTime = (n + .1) / fps;
    display(n / fps);
  }
  function activate(i, link) {
    const current = ++serial;
    video.pause();
    status();
    pending = link;
    retryPlaying = !link;
    if (i !== cut) {
      lastItem = null;
      cut = i;
      const choice = choices[i];
      video.src = choice.href;
      video.setAttribute('aria-label', choice.firstElementChild.textContent);
      direct.href = choice.href;
      choices.forEach(a => a.setAttribute('aria-current', String(a === choice)));
      seek.max = duration[cut] - 1;
      video.load();
      display(0);
    }
    waiting();
    const position = () => {
      if (current !== serial) return;
      // Both cuts finish a ten-frame wipe before pausing on the selected view.
      seekFrame(link ? (i ? inFrame(link, i) + 12 : 1113 - 1065) : 0);
    };
    if (video.readyState >= 1) position();
    else video.addEventListener('loadedmetadata', position, {once:true});
    if (link && !controls.contains(document.activeElement)) {
      if (innerHeight >= 600 && window.matchMedia('(max-width:920px)').matches) window.scrollTo({top:0,behavior:'instant'});
      else screen.scrollIntoView({block:'start', behavior:'instant'});
      toggle.focus({preventScroll:true});
    } else if (!link) {
      video.play().catch(() => display());
    }
  }
  function ordinary(event) {
    return !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey && event.button === 0;
  }
  function click(link, fn) {
    link.addEventListener('click', e => {
      if (!ordinary(e)) return;
      e.preventDefault();
      fn();
    });
  }
  choices.forEach((a,i) => click(a, () => activate(i)));
  tracks.forEach((track, i) => track.forEach(item => click(item.link, () => activate(i, item.link))));
  function movePass(direction) {
    const track = tracks[cut];
    const pos = track.findIndex(item => item.link === activeLink);
    const i = pos < 0 ? (direction > 0 ? 0 : track.length - 1) : pos + direction;
    if (track[i]) activate(cut, track[i].link);
  }
  previous.addEventListener('click', () => movePass(-1));
  next.addEventListener('click', () => movePass(1));
  list.addEventListener('click', () => {
    video.pause();
    indexes[cut].open = true;
    const row = lastItem?.link || indexes[cut].querySelector('summary');
    row.scrollIntoView({block:'center', behavior:'instant'});
    row.focus({preventScroll:true});
  });
  compare.addEventListener('click', () => {
    const key = activeLink?.dataset.pass || activeLink?.dataset.build;
    const el = document.getElementById(detailFor[key]);
    if (!el) return;
    video.pause();
    if (dialog.showModal) inspectPair(el, compare);
    else el.scrollIntoView({block:'center'});
  });
  document.querySelector('[data-index]').addEventListener('click', () => {
    indexes[cut || 2].open = true;
  });
  if (location.hash === '#breakdown-title' || location.hash === '#views') indexes[2].open = true;
  if (location.hash === '#build') indexes[1].open = true;
  click(document.querySelector('[data-keyframe]'), () => {
    activate(0, true);
  });
  function playPause() {
    if (video.paused || video.ended) { waiting(); video.play().catch(() => display()); }
    else video.pause();
  }
  toggle.addEventListener('click', playPause);
  video.addEventListener('click', () => { if (!video.controls) playPause(); });
  function step(event) {
    if (video.controls || !video.readyState) return;
    if (['ArrowLeft','ArrowRight'].includes(event.key)) {
      event.preventDefault();
      video.pause();
      seekFrame(roundTime(video.currentTime) + (event.key === 'ArrowLeft' ? -1 : 1));
    } else if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      playPause();
    }
  }
  video.addEventListener('keydown',step);
  seek.addEventListener('keydown',step);
  seek.addEventListener('input',() => {
    const value = Number(seek.value);
    video.pause();
    seekFrame(value);
  });
  for (const e of ['loadedmetadata','seeked','timeupdate','ended']) video.addEventListener(e, () => display());
  video.addEventListener('pause',() => {
    if (frameRequest != null) video.cancelVideoFrameCallback?.(frameRequest);
    display();
  });
  video.addEventListener('play',() => {
    retryPlaying = true;
    const box = video.getBoundingClientRect();
    if (!document.fullscreenElement && (box.top < 0 || box.bottom > innerHeight + 1)) {
      screen.scrollIntoView({block:'start',behavior:'instant'});
    }
    display();
    follow();
  });
  retry.addEventListener('click', () => {
    const i = cut;
    const entry = retryPlaying ? null : pending;
    video.load();
    activate(i, entry);
  });
  for (const event of ['waiting','seeking','stalled']) video.addEventListener(event, () => {
    if (video.seeking || !video.paused || pending) waiting();
  });
  for (const event of ['playing','canplay','seeked','loadeddata']) video.addEventListener(event, () => {
    if (!video.error && !video.seeking && video.readyState >= 2) status();
  });
  video.addEventListener('error',() => {
    status('Video unavailable. Try again or open the MP4.', true);
  });
  if (video.error) status('Video unavailable. Try again or open the MP4.', true);
  expand.hidden = !(video.requestFullscreen || video.webkitEnterFullscreen);
  expand.addEventListener('click',async () => {
    try {
      if (video.requestFullscreen) await video.requestFullscreen();
      else video.webkitEnterFullscreen();
    } catch { window.open(choices[cut].href,'_blank','noopener'); }
  });
  document.addEventListener('fullscreenchange',() => { video.controls = document.fullscreenElement === video; });
  screen.querySelector('.timeline').hidden = false;
  screen.querySelector('.film-controls').hidden = false;
  video.controls = false;
  display();

  // Keep one figure and one selection, including when it moves into the inspector.
  const dialog = document.getElementById('compare-dialog');
  const inspect = document.getElementById('inspect');
  const title = document.getElementById('inspect-title');
  const pairs = new WeakMap();
  let inspecting;
  function inspectPair(el, trigger) {
    video.pause();
    const placeholder = document.createElement('div');
    placeholder.style.height = el.offsetHeight + 'px';
    placeholder.style.gridColumn = getComputedStyle(el).gridColumn;
    el.before(placeholder);
    inspecting = {el, placeholder, trigger, scroll: scrollY, overflow: document.body.style.overflow};
    title.textContent = el.querySelector('h3').textContent;
    inspect.append(el);
    document.body.style.overflow = 'hidden';
    dialog.showModal();
    pairs.get(el).resize(true);
    el.querySelector('.pair-stage').focus({preventScroll:true});
  }
  dialog.querySelector('[data-exit]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => {
    const {el, placeholder, trigger, scroll, overflow} = inspecting;
    placeholder.replaceWith(el);
    inspecting = null;
    pairs.get(el).resize(false);
    document.body.style.overflow = overflow;
    window.scrollTo({top:scroll, behavior:'instant'});
    trigger.focus({preventScroll:true});
  });
  const watch = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      pairs.get(entry.target).warm();
      watch.unobserve(entry.target);
    });
  }, {rootMargin:'200px 0px'}) : null;

  function wire(el) {
    const label = el.querySelector('h3').textContent;
    const picks = [...el.querySelectorAll('[data-pick]')];
    const stage = el.querySelector('.pair-stage');
    const zoom = el.querySelector('[data-zoom]');
    const enlarge = el.querySelector('[data-enlarge]');
    const pics = [...stage.querySelectorAll('img')];
    const state = el.querySelector('.pair-status');
    const retryImage = state.querySelector('button');
    const pan = document.createElement('div');
    pan.className = 'inspect-pan';
    stage.before(pan);
    pan.append(stage);
    let large = false;
    let selected = pics.findIndex(pic => !pic.hidden);
    let requested = selected;
    let timer;
    const full = () => el.classList.contains('full');
    const warm = () => pics.forEach(pic => { pic.loading = 'eager'; });
    function report(text = '', failed = false) {
      clearTimeout(timer);
      state.hidden = !text;
      state.querySelector('span').textContent = text;
      retryImage.hidden = !failed;
      stage.setAttribute('aria-busy', String(!!text && !failed));
    }
    function show(i) {
      if (i !== requested) return;
      selected = i;
      pics.forEach((pic, j) => {
        pic.hidden = j !== i;
        picks[j].setAttribute('aria-pressed', String(i === j));
      });
      const next = (i + 1) % pics.length;
      stage.href = picks[i].href;
      stage.setAttribute('aria-label', label + '. Showing ' + picks[i].textContent + '. Switch to ' + picks[next].textContent + '.');
      report();
    }
    function fail(i) {
      if (requested === i) report('Could not load ' + picks[i].textContent + '.', true);
    }
    function choose(i, force = false) {
      requested = (i + pics.length) % pics.length;
      const image = pics[requested];
      report();
      warm();
      if (force) {
        const source = image.currentSrc || image.src;
        image.removeAttribute('srcset');
        image.src = source.split('?')[0] + '?retry=' + Date.now();
      }
      if (image.complete && image.naturalWidth) show(requested);
      else if (image.complete && !force) fail(requested);
      else timer = setTimeout(() => report('Loading ' + picks[requested].textContent + '…'), 400);
    }
    function framing() {
      zoom.textContent = full() ? 'Detail' : 'Full frame';
      zoom.setAttribute('aria-label', (full() ? 'Show detail of ' : 'Show full frame for ') + label);
    }
    function resize(open) {
      large = open;
      const wide = el.classList.contains('wide');
      pics.forEach(pic => {
        const d = pic.dataset;
        const source = full() ? d.full : d.detail;
        const preview = full() ? d.thumb : d.preview;
        const size = full() ? 1920 : d.size;
        pic.sizes = large ? '1920px' : '(max-width: 760px) 92vw, ' + (wide ? '1144px' : '560px');
        if (large || source === preview) pic.removeAttribute('srcset');
        else pic.srcset = preview + (full() ? ' 768w, ' : ' 560w, ') + source + ' ' + size + 'w';
        pic.src = large ? source : preview;
      });
      framing();
      pan.scrollLeft = (pan.scrollWidth - pan.clientWidth) / 2;
      choose(requested);
    }
    pics.forEach((pic, i) => {
      pic.addEventListener('load', () => show(i));
      pic.addEventListener('error', () => fail(i));
    });
    function button(link, fn) {
      link.setAttribute('role','button');
      click(link, fn);
      link.addEventListener('keydown',e => {
        if (e.key === ' ') { e.preventDefault(); fn(); }
      });
    }
    button(stage, () => choose(requested + 1));
    picks.forEach((link, i) => button(link, () => choose(i)));
    el.addEventListener('keydown', e => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      choose(requested + (e.key === 'ArrowLeft' ? -1 : 1));
    });
    retryImage.addEventListener('click', () => choose(requested, true));
    zoom.hidden = false;
    zoom.addEventListener('click', () => {
      el.classList.toggle('full');
      resize(large);
    });
    if (typeof dialog.showModal === 'function') {
      enlarge.hidden = false;
      enlarge.addEventListener('click', () => inspectPair(el, enlarge));
    }
    pairs.set(el, {resize, warm});
    show(selected);
    framing();
    if (pics[selected].complete && !pics[selected].naturalWidth) fail(selected);
    if (watch) watch.observe(el);
    else warm();
  }
  document.querySelectorAll('.v-story .pair').forEach(wire);
})();
