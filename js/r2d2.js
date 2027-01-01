'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const mediaRoot = '../assets/r2d2/media/';
  const film = $('film'), play = $('play'), status = $('status');
  const cuts = [...document.querySelectorAll('[data-cut]')];
  const passes = [...document.querySelectorAll('[data-pass]')];
  const stages = passes.map(a => a.textContent.trim().replace(/^\d+\s*/,''));
  const captions = [
    $('description').textContent,
    'I isolated the sun to check the angle of the cast shadow and the shape of the bright side of the body.',
    'I added the sky to bring out detail in the shaded paint. The cooler reflection across the top of the dome helps describe its curve.',
    'I added a warm fill to suggest light bouncing off the sand. Compare the underside of the body and the feet with the previous pass.',
    'I added the rim to separate the shoulders and dome from the rock. All four lighting views share one exposure. The red indicator returns in the production beauty.',
    'I isolated the specular response to check the reflections on the dome against the softer highlights on the paint. This is a separate diagnostic view.',
    'This is the RenderMan image before the Nuke finish. I used it as a reference for the metal highlights and the shadow beneath each foot.',
    'In Nuke I eased the colour of the canyon and ground, softened the brightest highlights and checked that the red lens retained a saturated centre.'
  ];
  let selected = 0, cut = 'final', seekToken = 0;
  const mobile = matchMedia('(max-width: 600px)');
  const path = name => mediaRoot + name + (mobile.matches && name !== 'final' ? '-mobile' : '') + '.mp4';
  const url = (n, ext='webp') => mediaRoot + String(n+1).padStart(2,'0') + '.' + ext;
  const current = (links, active) => links.forEach(link => {
    if (link === active) link.setAttribute('aria-current','true');
    else link.removeAttribute('aria-current');
  });
  const error = () => {
    status.hidden = false;
    status.textContent = 'The selected movie could not play. Download the MP4 to open it in your video player.';
    play.hidden = true;
    film.controls = true;
  };
  const controls = () => {
    film.controls = true;
    play.hidden = true;
  };
  const updateLinks = () => cuts.forEach(a => a.href = path(a.dataset.cut));
  updateLinks();
  mobile.addEventListener('change', updateLinks);
  function selectCut(name) {
    seekToken++;
    status.hidden = true;
    const link = cuts.find(a => a.dataset.cut === name);
    current(cuts, link);
    $('download').href = link.href;
    $('download').setAttribute('aria-label', 'Download MP4 of the ' + (name === 'final' ? 'final shot' : name + ' breakdown'));
    if (film.src !== link.href) {
      film.pause();
      film.src = link.href;
      film.load();
    }
    cut = name;
    film.setAttribute('aria-label', name === 'final' ? 'Final shot. R2-D2 turns his dome in a still canyon.' : name + ' breakdown. Eight stages from clay to the final Nuke composite.');
    controls();
  }
  function start() {
    controls();
    film.play().catch(e => { if (e.name !== 'AbortError') error(); });
  }
  if (film.error) error();
  else { film.controls = false; play.hidden = false; }
  $('download').setAttribute('aria-label','Download MP4 of the final shot');
  play.addEventListener('click', start);
  film.addEventListener('play', controls);
  film.addEventListener('error', error);
  film.addEventListener('click', () => { if (!play.hidden) start(); });
  cuts.forEach(link => link.addEventListener('click',e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    selectCut(link.dataset.cut);
    film.currentTime = 0;
    start();
  }));
  document.addEventListener('keydown',e => {
    if (document.activeElement !== film || e.ctrlKey || e.altKey || e.metaKey) return;
    if ((e.code === 'Space' || e.key === 'Enter') && !play.hidden) {
      e.preventDefault();
      start();
    }
    if (!['ArrowLeft','ArrowRight'].includes(e.key) || !film.readyState) return;
    e.preventDefault();
    controls();
    film.pause();
    const next = Math.round(film.currentTime * 24) + (e.key === 'ArrowLeft' ? -1 : 1);
    film.currentTime = Math.max(0, Math.min(next, Math.round(film.duration * 24)-1))/24;
  },true);
  function choose(i) {
    selected = i;
    current(passes, passes[i]);
    $('plate').src = url(i);
    $('plate').alt = 'R2-D2 in the canyon, ' + stages[i];
    $('image').href = $('save').href = url(i,'png');
    $('pass-title').textContent = stages[i];
    $('description').textContent = captions[i];
    $('find').setAttribute('aria-label','Find in video, ' + stages[i]);
  }
  passes.forEach((a,i) => {
    a.addEventListener('click', e => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      choose(i);
    });
    a.addEventListener('keydown',e => {
      const next = ({ArrowUp:i-1, ArrowLeft:i-1, ArrowDown:i+1, ArrowRight:i+1, Home:0, End:7})[e.key];
      if (next === undefined) return;
      e.preventDefault();
      const n = (next+8)%8;
      passes[n].focus();
      choose(n);
    });
  });
  $('find').hidden = false;
  $('find').addEventListener('click', () => {
    selectCut(cut === 'final' ? 'extended' : cut);
    film.pause();
    const index = cut === 'quick' ? 54 + selected*21 + 12 : 54 + selected*39 + 21;
    const token = seekToken;
    const jump = () => {
      if (token !== seekToken) return;
      film.currentTime = index/24;
      film.pause();
    };
    if (film.readyState >= 1) jump();
    else film.addEventListener('loadedmetadata',jump,{once:true});
    film.focus({preventScroll:true});
    $('shot').scrollIntoView({block:'center'});
  });
  const cmp = $('comparison'), slider = $('slider'), zoom = $('zoom');
  const left = $('left'), right = $('right');
  const pairs = [...document.querySelectorAll('[data-pair]')];
  [left,right].forEach(s => {
    stages.forEach((name,i) => s.add(new Option(name,String(i))));
    s.addEventListener('change',()=>sync(true));
  });
  function split() {
    cmp.style.setProperty('--pct',slider.value+'%');
    slider.setAttribute('aria-valuetext', slider.value + '% ' + stages[left.value] + ' and ' + (100-slider.value) + '% ' + stages[right.value]);
  }
  function sync(centre) {
    if (centre) slider.value = 50;
    [$('a'),$('b')].forEach((img,i) => {
      const n = Number(i ? right.value : left.value);
      const src = url(n,zoom.value === 'fit' ? 'webp' : 'png');
      if(img.getAttribute('src') !== src) img.src = src;
      img.alt = stages[n];
    });
    pairs.forEach(p => p.setAttribute('aria-pressed', String(p.dataset.pair === left.value+','+right.value)));
    split();
  }
  function place() {
    const y = {dome:223,body:392,feet:567}[zoom.value];
    cmp.classList.toggle('detail-mode', Boolean(y));
    if (!y) return;
    const shift = (size, max, subject) => Math.min(0, Math.max(size-max,Math.round(size/2-subject)))+'px';
    cmp.style.setProperty('--ox',shift(cmp.clientWidth,1920,1057));
    cmp.style.setProperty('--oy',shift(cmp.clientHeight,816,y));
  }
  pairs.forEach(p => p.addEventListener('click',()=>{
    [left.value,right.value] = p.dataset.pair.split(',');
    sync(true);
  }));
  $('swap').addEventListener('click',()=>{
    [left.value,right.value] = [right.value,left.value];
    slider.value = 100 - Number(slider.value);
    sync(false);
  });
  slider.addEventListener('input',split);
  zoom.addEventListener('change',()=>{ place(); sync(true); });
  window.addEventListener('resize',place);
  left.value='6';
  right.value='7';
  sync(false);
  // The revised materials exist only as matched stills, separate from the cut.
  const studies = $('studies');
  const links = [...document.querySelectorAll('[data-frame]')];
  const region = $('region');
  const captionsByRegion = {
    character: $('observation').textContent,
    aluminium: 'Follow the sky reflection over the curved metal and the wear along the blue panels.',
    enamel: 'I kept dust around the vents and seams, leaving larger areas of white paint exposed.',
    sand: 'The dry sand catches on the feet. Darker grease collects where the ankle joints meet.',
    wide: 'The camera and canyon stay fixed. Open either image to inspect the full frame.'
  };
  const observation = () => {
    const active = links.find(link => link.hasAttribute('aria-current'));
    $('observation').textContent = 'Frame ' + active.dataset.frame + ' · ' + captionsByRegion[region.value];
  };
  observation();
  region.parentElement.hidden = false;
  region.addEventListener('change', () => {
    studies.dataset.region = region.value;
    observation();
  });
  let request = 0;
  links.forEach(link => link.addEventListener('click', async e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    const id = ++request;
    const frame = link.dataset.frame;
    const views = [...studies.querySelectorAll('[data-edition]')];
    studies.setAttribute('aria-busy','true');
    $('observation').textContent = 'Loading frame ' + frame + '…';
    try {
      // Decode both full frames before replacing either side.
      const pair = await Promise.all(views.map(async view => {
        const img = new Image(1920, 816);
        img.src = mediaRoot + view.dataset.edition + '_' + frame + '.webp';
        img.alt = (view.dataset.edition === 'v062' ? 'Film finish' : 'Revised materials') + ' at frame ' + frame + ', full image';
        await img.decode();
        return img;
      }));
      if (id !== request) return;
      views.forEach((view, i) => {
        view.href = pair[i].src;
        view.replaceChildren(pair[i]);
      });
      current(links,link);
      observation();
    } catch {
      if (id === request) $('observation').textContent = 'Frame ' + frame + ' could not load. Select it again to retry.';
    } finally {
      if (id === request) studies.removeAttribute('aria-busy');
    }
  }));
  document.querySelector('[data-year]').textContent = new Date().getFullYear();

})();
