(() => {
  'use strict';
  const one = (q, root = document) => root.querySelector(q);
  const all = (q, root = document) => Array.from(root.querySelectorAll(q));
  function button(title, label) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = title;
    if (label) b.setAttribute('aria-label', label);
    return b;
  }
  const figures = all('.orbit-frames figure');
  const names = figures.map(f => one('h3', f).textContent);
  const main = one('.orbit-final video');

  // Keep playback and keyboard focus on just the selected edit.
  const cuts = all('.cut-options button');
  function selectCut(i) {
    cuts.forEach((b, j) => {
      const film = document.getElementById(b.getAttribute('aria-controls'));
      if (i !== j) one('video', film).pause();
      film.hidden = i !== j;
      b.setAttribute('aria-pressed', String(i === j));
    });
  }
  cuts.forEach((b, i) => b.addEventListener('click', () => selectCut(i)));
  selectCut(0);
  one('.cut-options').hidden = false;

  // Wipe starts from the two 24 fps edit lists. Indices are zero-based.
  const longCut = [74,106,140,174,220,266,301,336,371,406,440].map((f,i) => [f,names[i]]);
  const shortCut = [74,104,135,171,208,238,272].map((f,i) => [f,names[[1,2,3,4,6,9,10][i]]]);
  function captionTrack(video, cues, resume) {
    const label = document.createElement('span');
    label.className = 'pass-clock';
    const text = one('figcaption > span',video.closest('figure'));
    text.after(label);
    // Only change the text when crossing a cut, not on every frame.
    function update(t) {
      const frame = Math.floor(24*t+.0001);
      const title = frame >= resume ? 'Final shot' : cues.filter(c => c[0] <= frame).pop()?.[1] || 'Final shot';
      if (label.textContent !== title) label.textContent = title;
    }
    const refresh = () => update(video.currentTime);
    let callback;
    function frameTick(_, info) {
      update(info.mediaTime);
      if (!video.paused) callback = video.requestVideoFrameCallback(frameTick);
    }
    video.addEventListener('play', () => {
      text.hidden = true;
      label.hidden = false;
      refresh();
      if (video.requestVideoFrameCallback) callback = video.requestVideoFrameCallback(frameTick);
    });
    video.addEventListener('pause', () => {
      if (callback !== undefined) video.cancelVideoFrameCallback(callback);
      refresh();
    });
    video.addEventListener('seeked', refresh);
    if (!video.requestVideoFrameCallback) video.addEventListener('timeupdate', refresh);
    video.addEventListener('ended', () => { text.hidden = false; label.hidden = true; });
    label.hidden = true;
  }
  captionTrack(one('.orbit-web video'), longCut, 456);
  captionTrack(one('.orbit-reel video'), shortCut, 288);

  all('.orbit-film video').forEach(video => {
    const player = document.createElement('div');
    player.className = 'orbit-player';
    const start = button('', 'Play ' + video.getAttribute('aria-label'));
    video.before(player);
    player.append(video,start);
    video.controls = false;
    const warning = document.createElement('div');
    warning.className = 'orbit-error';
    warning.setAttribute('role','status');
    warning.hidden = true;
    const retry = button('Retry');
    const alternative = document.createElement('a');
    alternative.href = video === main ? '../assets/spaceship-v61/final-0634.png' : '#lookdev-title';
    alternative.textContent = video === main ? 'Open frame 634' : 'Explore the lighting stages';
    warning.append('The clip couldn’t load. ',retry,alternative);
    player.after(warning);
    function failed() {
      start.hidden = true;
      video.controls = false;
      warning.hidden = false;
    }
    video.addEventListener('error',failed);
    video.addEventListener('playing', () => { warning.hidden = true; });
    async function launch() {
      try { await video.play(); }
      catch(e) {
        if (e.name === 'AbortError') return;
        if (e.name === 'NotAllowedError') {
          video.controls = true;
          start.hidden = true;
        } else failed();
      }
    }
    video.addEventListener('play', () => {
      video.controls = true;
      if (document.activeElement === start || document.activeElement === retry) video.focus({preventScroll:true});
      start.hidden = true;
    });
    start.addEventListener('click',launch);
    retry.addEventListener('click', () => { warning.hidden=true; video.load(); launch(); });
  });

  // A crop links to its exact source frame. Without JS the MP4 fragment is still usable.
  all('[data-frame]').forEach(link => link.addEventListener('click', e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    all('video').forEach(v => v.pause());
    const time = (Number(link.dataset.frame)-469+.25)/24;
    function cue() {
      main.currentTime = time;
      main.controls = true;
      one('.orbit-player button', main.closest('figure')).hidden = true;
      main.focus({preventScroll:true});
    }
    main.scrollIntoView({block:'center'});
    if (main.readyState) cue();
    else { main.addEventListener('loadedmetadata',cue,{once:true}); main.load(); }
  }));

  const stages = one('.orbit-stages');
  const picker = document.createElement('div');
  picker.className = 'orbit-picker';
  const list = document.createElement('div');
  list.className = 'orbit-list';
  list.setAttribute('role','group');
  list.setAttribute('aria-label','Frame 634 lighting stages. Navigate with the arrow keys.');
  const mobile = document.createElement('div');
  mobile.className = 'orbit-mobile';
  const select = document.createElement('select');
  select.setAttribute('aria-label','Choose lighting stage');
  let index = 0;
  function show(i) {
    index = (i+figures.length)%figures.length;
    select.selectedIndex = index;
    figures.forEach((f,j) => {
      f.hidden = j!==index;
      buttons[j].setAttribute('aria-pressed',String(index===j));
      buttons[j].tabIndex = index===j ? 0 : -1;
    });
  }
  const buttons = figures.map((f,i) => {
    select.add(new Option(names[i],i));
    const b=button(names[i]);
    b.append(one('figcaption span',f).cloneNode(true));
    b.addEventListener('click',()=>show(i));
    list.append(b);
    return b;
  });
  list.addEventListener('keydown',e=>{
    const to={ArrowUp:index-1,ArrowLeft:index-1,ArrowDown:index+1,ArrowRight:index+1,Home:0,End:figures.length-1};
    if (!Object.hasOwn(to,e.key)) return;
    e.preventDefault();
    show(to[e.key]);
    buttons[index].focus();
  });
  const prev = button('←','Previous stage'), next = button('→','Next stage');
  prev.addEventListener('click',()=>show(index-1));
  next.addEventListener('click',()=>show(index+1));
  select.addEventListener('change',()=>show(select.selectedIndex));
  mobile.append(prev,select,next);
  picker.append(list,mobile);
  stages.prepend(picker);
  show(location.hash==='#solar-pass' ? 4 : 0);
  one('.orbit-frames').setAttribute('aria-live','polite');
  one('[data-glass]').addEventListener('click',e=>{
    e.preventDefault();
    show(4);
    (list.offsetWidth ? buttons[4] : select).focus({preventScroll:true});
    stages.scrollIntoView({block:'start'});
  });

  // The shared gallery owns its own arrow navigation. Restore its final choice here.
  const dialog=one('.gallery-viewer');
  if (dialog) dialog.addEventListener('close',()=>{
    const original=one('[data-viewer-original]',dialog).href;
    const i=figures.findIndex(f=>one('a',f).href===original);
    if (i<0 || i===index) return;
    show(i);
    one('a',figures[i]).focus({preventScroll:true});
  });

  const range=one('#glass-time'), cursor=one('.chart-cursor'), output=one('.orbit-chart output');
  const curves=all('[data-series]').map(l=>l.points);
  const readout=()=>{
    const i=Number(range.value)-469;
    const percent=curve=>((128-curve.getItem(i).y)/1.2).toFixed(1)+'%';
    cursor.style.left=(i/359*100)+'%';
    const description='Frame '+range.value+' · Area '+percent(curves[0])+' · Brightness '+percent(curves[1]);
    output.value=description;
    range.setAttribute('aria-valuetext',description);
  };
  range.addEventListener('input',readout);
  readout();
  output.hidden=range.hidden=cursor.hidden=false;

  // Same-frame wipes. The optional third view lets the user compare the
  // original XPU rendering to the grade as well as to the RIS reference.
  all('.comparison').forEach(f=>{
    const stage=one('.compare-images',f);
    const images=all('img',stage);
    const last=images.length-1;
    const slider=document.createElement('input');
    slider.type='range';
    slider.min=0;slider.max=100;slider.value=50;
    slider.setAttribute('aria-label',f.dataset.compare==='rings'?'Steel ring comparison':'Station grade comparison');
    const line=document.createElement('span');
    line.className='split-line';
    const choices=document.createElement('div');
    choices.className='compare-options';
    const cap=one('figcaption',f);
    const prefix=cap.textContent.split(' · ')[0];
    let left=0;
    const controls=images.map((img,i)=>{
      const b=button(img.alt);
      b.addEventListener('click',()=>{
        if(i!==last)left=i;
        slider.value=i===last?0:100;
        draw();
      });
      choices.append(b);
      return b;
    });
    const split=button('Split');
    split.addEventListener('click',()=>{slider.value=50;draw();});
    choices.append(split);
    function draw() {
      const value=Number(slider.value);
      images.forEach((img,i)=>{
        img.hidden=i!==left && i!==last;
        img.classList.toggle('wipe-front',i===left);
        controls[i].setAttribute('aria-pressed',String((value===100&&i===left)||(value===0&&i===last)));
      });
      split.setAttribute('aria-pressed',String(value>0&&value<100));
      stage.style.setProperty('--split',value+'%');
      line.hidden=value===100||value===0;
      const desc=value===0?images[last].alt:value===100?images[left].alt:images[left].alt+' left · '+images[last].alt+' right';
      slider.setAttribute('aria-valuetext',value+'% '+images[left].alt+', '+(100-value)+'% '+images[last].alt);
      cap.textContent=prefix+' · '+desc;
    }
    stage.classList.add('is-interactive');
    stage.append(line,slider);
    f.insertBefore(choices,cap);
    slider.addEventListener('input',draw);
    draw();
  });
})();
