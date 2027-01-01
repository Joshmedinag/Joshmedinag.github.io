(() => {
  'use strict';

  const carousel = document.querySelector('[data-hero-carousel]');
  if (carousel) {
    const template = carousel.querySelector('[data-carousel-slides]');
    const slides = [carousel.querySelector('.hero-image'), ...template.content.querySelectorAll('.hero-image')];
    const controls = document.querySelector('.carousel-controls');
    const picks = Array.from(controls.querySelectorAll('[data-carousel-pick]'));
    const caption = document.querySelector('[data-carousel-project]');
    const title = caption.querySelector('[data-carousel-project-title]');
    const role = caption.querySelector('[data-carousel-project-role]');
    const status = document.querySelector('[data-carousel-status]');
    const counter = document.querySelector('[data-carousel-index]');
    let current = 0;
    let selection = 0;

    const showFrame = async (index) => {
      const request = ++selection;
      if (index === current) return;
      const next = slides[index];
      if (!next.isConnected) carousel.append(next);
      try {
        await next.decode();
      } catch {
        if (request === selection) status.textContent = 'This frame could not load. The full shot is available in Selected work.';
        return;
      }
      if (request !== selection) return;

      slides[current].classList.remove('is-active');
      slides[current].setAttribute('aria-hidden', 'true');
      next.classList.add('is-active');
      next.removeAttribute('aria-hidden');
      current = index;
      counter.textContent = String(index + 1).padStart(2, '0');
      counter.parentElement.style.setProperty('--frame-progress', String((index + 1) / slides.length));
      picks.forEach((button, i) => button.setAttribute('aria-pressed', String(i === current)));
      caption.href = next.dataset.projectHref;
      title.textContent = next.dataset.projectTitle;
      role.textContent = next.dataset.projectRole;
      status.textContent = `Showing ${next.dataset.projectTitle}`;
    };

    picks.forEach((button, index) => button.addEventListener('click', () => showFrame(index)));
    controls.addEventListener('keydown', event => {
      if (event.altKey || event.ctrlKey || event.metaKey || !picks.includes(event.target)) return;
      const index = picks.indexOf(event.target);
      const next = {
        ArrowLeft: (index - 1 + picks.length) % picks.length,
        ArrowRight: (index + 1) % picks.length,
        Home: 0,
        End: picks.length - 1
      }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      picks[next].focus();
      showFrame(next);
    });
    // Follow the current artwork on tap. Horizontal gestures only switch slides.
    let origin;
    let swiped = false;
    caption.addEventListener('pointerdown', event => {
      swiped = false;
      origin = event.isPrimary && event.pointerType !== 'mouse' ? event : null;
    });
    caption.addEventListener('pointercancel', () => { origin = null; });
    caption.addEventListener('pointerup', event => {
      if (event.pointerId !== origin?.pointerId) return;
      const x = event.clientX - origin.clientX;
      const y = event.clientY - origin.clientY;
      origin = null;
      if (Math.abs(x) < 42 || Math.abs(x) < Math.abs(y) * 1.3) return;
      swiped = true;
      showFrame((current + (x < 0 ? 1 : -1) + picks.length) % picks.length);
    });
    caption.addEventListener('click', event => {
      if (swiped && event.detail) event.preventDefault();
      swiped = false;
    });
    controls.hidden = false;
  }

  document.querySelectorAll('.project-grid').forEach(projectGrid => {
    const cards = Array.from(projectGrid.querySelectorAll('.project-card'));
    // Keep every visible link in the native Tab order. Arrow keys are optional.
    projectGrid.addEventListener('keydown',event => {
      if (event.altKey || event.ctrlKey || event.metaKey || !['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
      const available = cards.filter(card => !card.hidden);
      const index = available.indexOf(event.target);
      if (index < 0) return;
      event.preventDefault();
      let next = (index + (event.key === 'ArrowLeft' ? -1 : 1) + available.length) % available.length;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = available.length - 1;
      const selected = available[next];
      selected.focus({preventScroll:true});
      selected.scrollIntoView({block:'nearest',behavior:'instant'});
    });
  });
  const reelSection = document.querySelector('.reel-section');
  const reelStage = document.querySelector('#reel-stage');
  const video = reelStage?.querySelector('video');
  const poster = reelStage?.querySelector('.reel-poster');
  if (!video || !poster) return;
  const launch = poster.querySelector('button');
  const alert = reelSection.querySelector('.reel-alert');
  const toggle = reelSection.querySelector('[data-theater-toggle]');
  const chapters = Array.from(reelSection.querySelectorAll('.chapter-seek'));
  const credit = reelSection.querySelector('.reel-credit');
  toggle.hidden = poster.hidden = false;
  video.controls = false;
  function theater(active) {
    reelSection.classList.toggle('is-darkroom',active);
    toggle.setAttribute('aria-pressed',String(active));
    toggle.textContent = active ? 'Exit theater view' : 'Theater view';
  }
  toggle.addEventListener('click',()=>theater(!reelSection.classList.contains('is-darkroom')));
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry])=>{
      if (!entry.isIntersecting && reelSection.classList.contains('is-darkroom')) theater(false);
    }).observe(reelStage);
  }
  function failed() {
    video.controls = false;
    poster.hidden = true;
    credit.hidden = true;
    alert.hidden = false;
    theater(false);
    reelSection.classList.remove('is-playing');
  }
  function play(from) {
    if (video.error) video.load();
    if (Number.isFinite(from)) video.currentTime = from;
    video.play().catch(e=>{
      if (e.name === 'AbortError') return;
      if (e.name === 'NotAllowedError') { poster.hidden = true; video.controls = true; }
      else failed();
    });
  }
  function updateChapter() {
    const current = video.ended || video.error ? null :
      chapters.findLast(c => Number(c.dataset.seconds) <= video.currentTime);
    if (current?.hasAttribute('aria-current') && !credit.hidden) return;
    chapters.forEach(c=>{
      if (c === current) c.setAttribute('aria-current','time');
      else c.removeAttribute('aria-current');
    });
    credit.hidden = !current;
    if (current) {
      credit.querySelector('strong').textContent = current.querySelector('.chapter-name').textContent;
      credit.querySelector('span').textContent = current.dataset.credit;
    }
  }
  document.querySelector('[data-start-reel]')?.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    if (location.hash !== '#showreel') history.pushState(null, '', '#showreel');
    video.controls = true;
    video.focus({preventScroll:true});
    play();
    const offset = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    // Keep the heading and chapter list in view wherever the player fits below it.
    const playerBottom = reelStage.getBoundingClientRect().bottom - reelSection.getBoundingClientRect().top;
    const target = playerBottom + offset <= innerHeight ? reelSection : reelStage;
    target.scrollIntoView({block: target === reelStage ? 'center' : 'start', behavior: event.detail ? 'auto' : 'instant'});
  });
  launch.addEventListener('click',()=>play());
  alert.querySelector('button').addEventListener('click',()=>play());
  video.addEventListener('error',failed);
  video.addEventListener('play',()=>{
    video.controls = true;
    if (document.activeElement === launch || alert.contains(document.activeElement)) video.focus({preventScroll:true});
    poster.hidden = true;
    reelSection.classList.add('is-playing');
    updateChapter();
  });
  video.addEventListener('playing',()=>{alert.hidden=true;});
  video.addEventListener('pause',()=>reelSection.classList.remove('is-playing'));
  video.addEventListener('ended',()=>{
    theater(false);
    updateChapter();
  });
  video.addEventListener('timeupdate',updateChapter);
  chapters.forEach(c=>c.addEventListener('click',e=>{
    if (e.altKey || e.shiftKey || e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    video.controls = true;
    video.focus({preventScroll:true});
    play(Number(c.dataset.seconds));
    const box = reelStage.getBoundingClientRect();
    if (box.top < 70 || box.bottom > innerHeight) reelStage.scrollIntoView({block:'center'});
  }));
  document.addEventListener('keydown',e=>{
    if (e.key==='Escape') { theater(false); return; }
    const box=reelStage.getBoundingClientRect();
    if (box.bottom < innerHeight*.25 || box.top > innerHeight*.7 || e.defaultPrevented ||
        e.ctrlKey || e.altKey || e.metaKey || e.target.closest('input,textarea,select,button,a,[contenteditable],[role=slider]')) return;
    const key=e.key.toLowerCase();
    // The native player already consumes Space and the arrow keys when focused.
    if (e.target===video && video.controls && [' ','arrowleft','arrowright'].includes(key)) return;
    if (key===' ' || key==='k') { e.preventDefault(); video.paused ? play() : video.pause(); }
    else if (key==='f') {
      e.preventDefault();
      if (document.fullscreenElement) document.exitFullscreen().catch(()=>{});
      else if (video.requestFullscreen) video.requestFullscreen().catch(()=>{});
      else video.webkitEnterFullscreen?.();
    } else if (['j','l','arrowleft','arrowright'].includes(key) && video.readyState) {
      e.preventDefault();
      const delta=key==='j'||key==='arrowleft'?-5:5;
      video.currentTime=Math.min(video.duration,Math.max(0,video.currentTime+delta));
    }
  });
})();
