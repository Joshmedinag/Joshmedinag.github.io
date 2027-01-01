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

  // Original wipe starts in each edit, counted at 24 fps from frame zero.
  const cuts = all('.cut-options button');
  const sequences = [
    [74,106,140,174,220,266,301,336,371,406,440].map((frame,i)=>[frame,i]),
    [74,104,135,171,208,238,272].map((frame,i)=>[frame,[1,2,3,4,6,9,10][i]])
  ];
  function timecode(frame) {
    const pad=n=>String(n).padStart(2,'0');
    return '00:'+pad(Math.floor(frame/24))+':'+pad(frame%24);
  }
  const [longCut,shortCut] = sequences.map(seq=>seq.map(([f,i])=>[f,names[i]]));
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

  // Keep the visitor's chosen stage when it exists in both edits.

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
  let index = location.hash==='#solar-pass' ? 4 : 0;
  let visible=[];
  const buttons = figures.map((f,i) => {
    const b=button(names[i]);
    b.append(one('figcaption span',f).cloneNode(true));
    b.addEventListener('click',()=>show(i));
    return b;
  });
  function show(i) {
    index = visible.includes(i) ? i : visible[0];
    select.value = String(index);
    figures.forEach((f,j) => {
      f.hidden = j!==index;
      buttons[j].setAttribute('aria-pressed',String(index===j));
      buttons[j].tabIndex = index===j ? 0 : -1;
    });
  }
  const step = n => show(visible[(visible.indexOf(index)+n+visible.length)%visible.length]);
  list.addEventListener('keydown',e=>{
    if (['ArrowUp','ArrowLeft'].includes(e.key)) step(-1);
    else if (['ArrowDown','ArrowRight'].includes(e.key)) step(1);
    else if (e.key==='End') show(visible.at(-1));
    else if (e.key==='Home') show(visible[0]);
    else return;
    e.preventDefault();
    buttons[index].focus();
  });
  const prev = button('←','Previous stage'), next = button('→','Next stage');
  prev.addEventListener('click',()=>step(-1));
  next.addEventListener('click',()=>step(1));
  select.addEventListener('change',()=>show(Number(select.value)));
  mobile.append(prev,select,next);
  picker.append(list,mobile);
  stages.prepend(picker);

  function selectCut(i) {
    cuts.forEach((b,j)=>{
      const film=document.getElementById(b.getAttribute('aria-controls'));
      if(i!==j) one('video',film).pause();
      film.hidden=i!==j;
      b.setAttribute('aria-pressed',String(i===j));
    });
    one('[data-edit-label]').textContent=i?'Short cut · 15 s · 24 fps':'Full breakdown · 22 s · 24 fps';
    visible=sequences[i].map(pair=>pair[1]);
    list.replaceChildren();
    select.replaceChildren();
    figures.forEach((f,j)=>one('a',f).toggleAttribute('data-skip-gallery',!visible.includes(j)));
    let group;
    sequences[i].forEach(([frame,j])=>{
      const title=j<7?'Station':j<9?'Moon':'Composite';
      if(group?.label!==title) {
        const marker=document.createElement('div');
        marker.textContent=title;
        marker.className='stage-group';
        list.append(marker);
        group=document.createElement('optgroup');
        group.label=title;
        select.append(group);
      }
      group.append(new Option(names[j],j));
      one('figcaption span',figures[j]).textContent=one('span',buttons[j]).textContent=timecode(frame);
      list.append(buttons[j]);
    });
    show(index);
  }
  cuts.forEach((b,i)=>b.addEventListener('click',()=>selectCut(i)));
  selectCut(location.hash==='#reel-title'?1:0);
  one('.cut-options').hidden=false;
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
  const solar=one('#array-film');
  const transport=one('.solar-loop .frame-controls');
  const solarPlay=one('[data-solar-play]');
  const frameNumber=one('.frame-number',transport);
  const stops=all('[data-frame]');
  const frameHelp=one('[data-chart-help]');
  const updateFilm=frame=>{
    range.value=frame;
    frameNumber.textContent='F'+frame;
    stops.forEach(a=>a.classList.toggle('selected',Number(a.dataset.frame)===frame));
    all('[data-step]',transport).forEach(b=>{b.disabled=frame+Number(b.dataset.step)<469||frame+Number(b.dataset.step)>828;});
    readout();
  };
  const tiedToVideo=t=>updateFilm(Math.min(828,469+Math.floor(t*24+.0001)));
  let pendingFrame;
  solar.addEventListener('loadedmetadata',()=>{
    if (pendingFrame!==undefined) {
      solar.currentTime=(pendingFrame-469+.5)/24;
      pendingFrame=undefined;
    }
  });
  function inspect(frame) {
    if (solar.error) return;
    solar.pause();
    updateFilm(frame);
    if (solar.readyState>=1) {
      solar.currentTime=(frame-469+.5)/24;
    } else {
      pendingFrame=frame;
      if(solar.preload==='none') { solar.preload='auto'; solar.load(); }
    }
  }
  solar.controls=false;
  let tick;
  function follow(_,info) {
    if (solar.paused) return;
    tiedToVideo(info.mediaTime);
    tick=solar.requestVideoFrameCallback(follow);
  }
  solar.addEventListener('play',()=>{
    solarPlay.textContent='Pause';
    if (solar.requestVideoFrameCallback) tick=solar.requestVideoFrameCallback(follow);
  });
  solar.addEventListener('pause',()=>{
    if(tick!==undefined) solar.cancelVideoFrameCallback(tick);
    solarPlay.textContent='Play motion';
  });
  if(!solar.requestVideoFrameCallback) solar.addEventListener('timeupdate',()=>{if(!solar.paused)tiedToVideo(solar.currentTime);});
  solar.addEventListener('error',()=>{
    transport.hidden=frameHelp.hidden=true;
    solar.hidden=true;
    one('.open-detail').textContent='Open solar panel video ↗';
  });
  solarPlay.addEventListener('click',()=>{
    if(!solar.paused) {solar.pause();return;}
    if (Number(range.value)===828) inspect(469);
    solar.play().catch(e=>{if(e.name!=='AbortError')solar.controls=true;});
  });
  all('[data-step]',transport).forEach(b=>b.addEventListener('click',()=>inspect(Number(range.value)+Number(b.dataset.step))));
  range.addEventListener('input',()=>{
    if(solar.error) readout();
    else inspect(Number(range.value));
  });
  stops.forEach(a=>a.addEventListener('click',e=>{
    if (solar.error || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    inspect(Number(a.dataset.frame));
  }));
  one('[data-reflection]').addEventListener('click',e=>{
    if (!e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) { main.pause();inspect(634); }
  });
  updateFilm(634);
  output.hidden=range.hidden=cursor.hidden=transport.hidden=frameHelp.hidden=false;

  // The two comparisons share a wipe. Only the ring comparison changes over time.
  const ringView=one('[data-compare="rings"]');
  const frameKeys=all('[data-ring]');
  const ringSources=all('.compare-images img',ringView);
  const means={655:['85.46','82.37','84.97'],656:['85.77','83.00','85.65'],657:['85.50','82.49','85.15']};
  const cycle=one('[data-cycle]');
  const ringDetail=one('.ring-replay');
  const contextVideo=one('video',ringDetail);
  let activeFrame=656, ringTimer;
  const stills=ringSources.map(img=>img.src);
  const frames=[655,656,657];
  const ringURL=(src,n)=>n===656?src:src.replace('.webp','-'+n+'.webp');
  // Warm the two neighbouring frames just before the wipe enters view.
  if ('IntersectionObserver' in window && !navigator.connection?.saveData) {
    const warm=new IntersectionObserver(entries=>{
      if(!entries.some(entry=>entry.isIntersecting))return;
      warm.disconnect();
      for (const n of [655,657]) for (const src of stills) {
        const img=new Image();
        img.fetchPriority='low';
        img.src=ringURL(src,n);
      }
    },{rootMargin:'450px 0px'});
    warm.observe(ringView);
  }
  function setRings(n) {
    activeFrame=n;
    one('[data-ring-label]').textContent='F'+n;
    frameKeys.forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.ring)===n)));
    all('.ring-stats dd').forEach((el,i)=>el.textContent=means[n][i]);
    ringSources.forEach((img,i)=>{img.src=ringURL(stills[i],n);});
    ringView.dispatchEvent(new Event('update-frame'));
  }
  function stopCycle() {
    clearInterval(ringTimer);
    ringTimer=undefined;
    cycle.textContent='Play comparison';
  }
  frameKeys.forEach(b=>b.addEventListener('click',()=>{stopCycle();setRings(Number(b.dataset.ring));}));
  cycle.addEventListener('click',()=>{
    if(ringTimer!==undefined) {stopCycle();return;}
    all('video').forEach(v=>v.pause());
    setRings(655);
    cycle.textContent='Pause';
    ringTimer=setInterval(()=>setRings(frames[(frames.indexOf(activeFrame)+1)%3]),500);
  });
  one('.ring-transport').hidden=false;
  ringDetail.addEventListener('toggle',()=>{if(!ringDetail.open)contextVideo.pause();});
  all('video').forEach(video=>video.addEventListener('play',()=>{
    stopCycle();
    all('video').forEach(v=>{if(v!==video)v.pause();});
  }));
  if ('IntersectionObserver' in window) {
    const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
      if (!entry.isIntersecting) {
        if(entry.target===ringView) stopCycle();
        else entry.target.pause();
      }
    }));
    [solar,contextVideo,ringView].forEach(el=>observer.observe(el));
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopCycle();});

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
      cap.textContent=(f===ringView?'Frame '+activeFrame:prefix)+' · '+desc;
    }
    f.addEventListener('update-frame',draw);
    stage.classList.add('is-interactive');
    stage.append(line,slider);
    f.insertBefore(choices,cap);
    slider.addEventListener('input',draw);
    draw();
  });
})();
