/* Show the full poster until playback, then use the browser's media controls. */
document.querySelectorAll('.orbit-film video').forEach(video => {
  const player = document.createElement('div');
  player.className = 'orbit-player';
  const play = document.createElement('button');
  play.type = 'button';
  play.setAttribute('aria-label', 'Play ' + video.getAttribute('aria-label'));
  video.before(player);
  player.append(video, play);
  video.controls = false;
  video.addEventListener('play', () => {
    video.controls = true;
    if (document.activeElement === play) video.focus({ preventScroll: true });
    play.remove();
  }, { once: true });
  play.addEventListener('click', () => {
    video.play().catch(() => {
      video.controls = true;
      play.remove();
    });
  });
});

/* Keep every pass available as a linked full-size still without scripting. */
(() => {
  const stages = document.querySelector('.orbit-stages');
  if (!stages) return;
  const frames = stages.querySelector('.orbit-frames');
  const stills = Array.from(frames.querySelectorAll('figure'));
  const picker = document.createElement('div');
  picker.className = 'orbit-picker';
  const list = document.createElement('div');
  list.className = 'orbit-list';
  list.setAttribute('role', 'group');
  list.setAttribute('aria-label', 'Frame 634 lighting stages');
  const mobile = document.createElement('div');
  mobile.className = 'orbit-mobile';
  const select = document.createElement('select');
  select.setAttribute('aria-label', 'Choose lighting stage');
  let index = 0;

  function show(i) {
    index = (i + stills.length) % stills.length;
    select.selectedIndex = index;
    stills.forEach((still, j) => {
      still.hidden = j !== index;
      buttons[j].setAttribute('aria-pressed', String(index === j));
    });
  }

  const buttons = stills.map((still, i) => {
    const title = still.querySelector('h3').textContent;
    select.add(new Option(title, i));
    const button = document.createElement('button');
    button.type = 'button';
    button.append(title, still.querySelector('figcaption span').cloneNode(true));
    button.addEventListener('click', () => show(i));
    list.append(button);
    return button;
  });
  function stepButton(label, arrow, step) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = arrow;
    button.setAttribute('aria-label', label);
    button.addEventListener('click', () => show(index + step));
    return button;
  }
  select.addEventListener('change', () => show(select.selectedIndex));
  mobile.append(stepButton('Previous stage', '←', -1), select, stepButton('Next stage', '→', 1));
  picker.append(list, mobile);
  stages.prepend(picker);
  show(0);
  frames.setAttribute('aria-live', 'polite');
})();
