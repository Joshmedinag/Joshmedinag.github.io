(() => {
  'use strict';
  if (!window.CSS?.supports('clip-path', 'inset(0 0 0 50%)')) return;

  document.querySelectorAll('.shot-comparison-figure').forEach(figure => {
    const stage = figure.querySelector('[data-shot-stage]');
    const fallback = figure.querySelector('[data-shot-fallback]');
    const controls = figure.querySelector('[data-shot-controls]');
    const slider = controls?.querySelector('input[type="range"]');
    const references = [...figure.querySelectorAll('[data-shot-reference]')];
    const presets = [...figure.querySelectorAll('[data-shot-preset]')];
    const finalButton = presets.find(button => button.dataset.shotPreset === '100');
    const passes = new Map(presets.filter(button => button !== finalButton).map((button,i) => [button,references[i]]));
    if (!stage || !fallback || !slider || !references.length || !finalButton) return;

    // Each pass can be inspected alone or wiped against the same final image.
    let reference = references[0];
    const finalLabel = finalButton.textContent.trim();
    const status = controls.querySelector('[data-shot-status]');
    function paint(value) {
      const label = reference.dataset.shotReference;
      const split = value > 0 && value < 100;
      slider.value = String(value);
      stage.style.setProperty('--final-share', value + '%');
      stage.classList.toggle('has-split', split);
      const description = split ? value + '% ' + finalLabel + ', ' + (100 - value) + '% ' + label
        : value === 0 ? label : finalLabel;
      slider.setAttribute('aria-valuetext', description);
      status.textContent = split ? finalLabel + ' / ' + label : 'Drag to compare';
      presets.forEach(button => {
        const active = !split && (value === 100 ? button === finalButton : passes.get(button) === reference);
        button.setAttribute('aria-pressed',String(active));
      });
    }

    function selectPass(pass) {
      reference = pass;
      references.forEach(img => { img.hidden = img !== pass; });
      slider.setAttribute('aria-label', 'Compare ' + pass.dataset.shotReference + ' with ' + finalLabel);
    }

    slider.addEventListener('input', () => paint(slider.valueAsNumber));
    presets.forEach(button => button.addEventListener('click', () => {
      if (button !== finalButton) selectPass(passes.get(button));
      paint(Number(button.dataset.shotPreset));
    }));

    references.forEach(img => {
      img.setAttribute('aria-hidden','true');
      stage.append(img);
    });
    const images = [...stage.querySelectorAll('img')];
    images.forEach(img => { img.draggable = false; });
    const zoom = controls.querySelector('[data-shot-detail]');
    if (zoom) {
      const sizes = images.map(img => img.sizes);
      zoom.addEventListener('click', () => {
        const enlarged = stage.classList.toggle('is-detail');
        zoom.setAttribute('aria-pressed', String(enlarged));
        images.forEach((img, i) => { img.sizes = enlarged ? img.getAttribute('width') + 'px' : sizes[i]; });
        if (enlarged) {
          selectPass(references[references.length - 1]);
          paint(50);
        }
      });
    }

    let pointer = null;
    let bounds;
    let startX;
    let pending;
    const move = x => paint(Math.max(0,Math.min(100,Math.round(100 * (x - bounds.left) / bounds.width))));
    stage.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0 || pointer !== null) return;
      pointer = event.pointerId;
      bounds = stage.getBoundingClientRect();
      startX = event.clientX;
      stage.setPointerCapture(pointer);
      if (event.pointerType === 'mouse') move(event.clientX);
    });
    stage.addEventListener('pointermove', event => {
      if (pointer !== event.pointerId || (event.pointerType === 'touch' && Math.abs(event.clientX - startX) < 6)) return;
      cancelAnimationFrame(pending);
      pending = requestAnimationFrame(() => move(event.clientX));
    });
    stage.addEventListener('pointerup', event => {
      if (pointer === event.pointerId) move(event.clientX);
    });
    stage.addEventListener('lostpointercapture', () => {
      cancelAnimationFrame(pending);
      pointer = null;
    });

    selectPass(reference);
    paint(slider.valueAsNumber);
    stage.classList.add('is-interactive');
    controls.hidden = false;
    fallback.hidden = true;
  });
})();
