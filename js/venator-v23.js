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
  const index = document.getElementById('views');
  const fps = 24;
  const duration = [144, 720, 1128];
  const replay = 144;
  const hold = 192;
  const resume = [0, 624, 1032];
  const short = views.filter(link => link.hasAttribute('data-quick'));
  const inFrame = (link, i) => Number(i === 1 ? link.dataset.quick : link.dataset.tech);
  const tracks = [[], short, views].map((links, i) => links.map(link => ({
    link, start: inFrame(link, i),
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
      ['144 frames · 24 fps · 1920 × 810', 'Quick breakdown · 11 highlights', 'Technical breakdown · 23 views'][cut];
    if (label !== lastLabel) {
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
    toggle.textContent = video.ended ? 'Replay' : video.paused ? 'Play' : 'Pause';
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
    if (i !== cut) {
      cut = i;
      const choice = choices[i];
      video.src = choice.href;
      video.setAttribute('aria-label', choice.firstElementChild.textContent);
      direct.href = choice.href;
      choices.forEach(a => a.setAttribute('aria-current', String(a === choice)));
      seek.max = duration[cut] - 1;
      video.load();
    }
    const position = () => {
      if (current !== serial) return;
      // Both cuts finish a ten-frame wipe before pausing on the selected view.
      seekFrame(link ? inFrame(link, i) + 12 : 0);
    };
    if (video.readyState >= 1) position();
    else video.addEventListener('loadedmetadata', position, {once:true});
    if (link) {
      screen.scrollIntoView({block:'start', behavior:'instant'});
      toggle.focus({preventScroll:true});
    } else {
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
  views.forEach(a => click(a, () => activate(cut === 1 && a.dataset.quick ? 1 : 2, a)));
  document.querySelector('[data-index]').addEventListener('click', () => { index.open = true; });
  if (location.hash === '#breakdown-title' || location.hash === '#views') index.open = true;
  function playPause() {
    if (video.paused || video.ended) video.play().catch(() => display());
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
    const box = video.getBoundingClientRect();
    if (!document.fullscreenElement && (box.top < 0 || box.bottom > innerHeight + 1)) {
      screen.scrollIntoView({block:'start',behavior:'instant'});
    }
    display();
    follow();
  });
  video.addEventListener('error',() => {
    lastLabel = '';
    caption.textContent = 'Unable to load this video. Use the MP4 link to open it directly.';
  });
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

  // Only load the opposite exposure-matched frame when the section approaches the viewport.
  const dialog = document.getElementById('compare-dialog');
  const inspect = document.getElementById('inspect');
  const title = document.getElementById('inspect-title');
  const preload = el => el.querySelectorAll('img').forEach(image => { image.loading = 'eager'; });
  const watch = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        preload(entry.target);
        watch.unobserve(entry.target);
      }
    });
  }, {rootMargin:'400px 0px'}) : null;
  let returnTo;
  let originalScroll;
  function wire(el, large = false) {
    const label = el.querySelector('h3').textContent;
    const controls = [...el.querySelectorAll('[data-pick]')];
    const stage = el.querySelector('.pair-stage');
    const zoom = el.querySelector('[data-zoom]');
    const enlarge = el.querySelector('[data-enlarge]');
    const pics = [...stage.querySelectorAll('img')];
    let selected = pics[0].hidden ? 1 : 0;
    let pan;
    if (large) {
      pan = document.createElement('div');
      pan.className = 'inspect-pan';
      stage.before(pan);
      pan.append(stage);
    }
    function centerDetail() {
      if (pan) pan.scrollLeft = (pan.scrollWidth - pan.clientWidth) / 2;
    }
    const update = () => {
      const next = 1-selected;
      pics.forEach((img,i) => {
        img.hidden = i !== selected;
        controls[i].setAttribute('aria-pressed', String(i === selected));
      });
      stage.href = pics[selected].src;
      stage.setAttribute('aria-label', label + '. Showing ' + controls[selected].textContent + '. Switch to ' + controls[next].textContent + '.');
      const detail = el.classList.contains('full');
      zoom.textContent = detail ? 'Detail' : 'Full frame';
      zoom.setAttribute('aria-label', (detail ? 'Show detail of ' : 'Show full frame for ') + label);
    };
    let version = 0;
    function choose(i) {
      const ticket = ++version;
      preload(stage);
      const show = () => {
        if (ticket === version) { selected = i; update(); }
      };
      const img = pics[i];
      if (img.complete && img.naturalWidth) show();
      else img.addEventListener('load', show, {once:true});
    }
    function setupLink(element,fn) {
      element.setAttribute('role','button');
      click(element, fn);
      element.addEventListener('keydown',e => {
        if (e.key === ' ') { e.preventDefault(); fn(); }
      });
    }
    setupLink(stage, () => choose(1-selected));
    controls.forEach((c,i) => setupLink(c, () => choose(i)));
    el.addEventListener('keydown',e => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        choose(e.key === 'ArrowLeft' ? 0 : 1);
      }
    });
    zoom.hidden = false;
    zoom.addEventListener('click', () => { el.classList.toggle('full'); update(); centerDetail(); });
    if (!large && typeof dialog.showModal === 'function') {
      enlarge.hidden = false;
      enlarge.addEventListener('click',() => {
        video.pause();
        returnTo = enlarge;
        const clone = el.cloneNode(true);
        clone.removeAttribute('id');
        inspect.replaceChildren(clone);
        title.textContent = label;
        const center = wire(clone,true);
        originalScroll = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        dialog.showModal();
        center();
        clone.querySelector('.pair-stage').focus({preventScroll:true});
      });
    }
    if (large || !watch) preload(el);
    else watch.observe(el);
    update();
    return centerDetail;
  }
  document.querySelectorAll('.v-story .pair').forEach(el => wire(el));
  dialog.querySelector('[data-exit]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click',e => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('close',() => {
    inspect.replaceChildren();
    document.body.style.overflow = originalScroll;
    returnTo?.focus({preventScroll:true});
  });
})();
