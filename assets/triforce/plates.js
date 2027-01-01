(() => {
  'use strict';
  const stills = document.querySelector('.tr-plates');
  if (!stills) return;
  const bar = document.querySelector('.tr-strips');
  const frames = Array.from(stills.querySelectorAll('figure'));
  const buttons = frames.map((frame, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    const thumb = frame.querySelector('img').cloneNode();
    thumb.alt = '';
    button.append(thumb, frame.querySelector('strong').textContent);
    button.addEventListener('click', () => select(i));
    button.addEventListener('keydown', event => {
      const keys = {ArrowLeft:i-1, ArrowRight:i+1, Home:0, End:frames.length-1};
      if (!Object.hasOwn(keys,event.key)) return;
      event.preventDefault();
      const at = (keys[event.key]+frames.length)%frames.length;
      select(at);
      buttons[at].focus();
    });
    bar.append(button);
    return button;
  });
  function select(i) {
    frames.forEach((frame, j) => {
      frame.hidden = j !== i;
      buttons[j].setAttribute('aria-pressed', String(i === j));
    });
  }
  select(frames.length-1);
  stills.classList.add('tr-active');
  bar.hidden = false;
})();
