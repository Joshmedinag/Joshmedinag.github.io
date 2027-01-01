(() => {
  'use strict';

  // Secondary clips keep a small preview even when scripts are unavailable.
  const clips = document.querySelectorAll('video[data-poster]');
  const load = clip => {
    if (clip.paused && !clip.currentTime) clip.poster = clip.dataset.poster;
  };
  if (!('IntersectionObserver' in window)) {
    clips.forEach(load);
    return;
  }

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      load(entry.target);
    }
  }, { rootMargin: '320px 0px' });
  clips.forEach(clip => observer.observe(clip));
})();
