(() => {
  'use strict';
  const cue = document.querySelector('.film-cue');
  const film = cue && document.getElementById(cue.getAttribute('aria-controls'));
  if (!film?.canPlayType('video/mp4')) return;

  // The media fragment also works as a direct link without JavaScript.
  cue.addEventListener('click', event => {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || film.error) return;
    event.preventDefault();
    film.currentTime = Number(cue.hash.slice(3));
    film.focus({ preventScroll: true });
    film.scrollIntoView({ block: 'center' });
    film.play().catch(() => {
      // Native controls remain available if the browser requires a second gesture.
    });
  });
})();
