(() => {
'use strict';
const $ = s => document.querySelector(s);
const menu=$('#menu'),nav=$('#sections'),phones=matchMedia('(max-width:740px)');
menu.hidden=false;
function toggleMenu(open){
 menu.setAttribute('aria-expanded',String(open));
 nav.classList.toggle('open',open);
}
menu.onclick=()=>toggleMenu(menu.getAttribute('aria-expanded')!=='true');
document.addEventListener('click',e=>{if(!menu.contains(e.target))toggleMenu(false)});
document.addEventListener('focusin',e=>{if(!menu.contains(e.target)&&!nav.contains(e.target))toggleMenu(false)});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape' && nav.classList.contains('open')){toggleMenu(false);menu.focus()}
});
const film=$('#film'),gray=$('#gray'),cover=$('.cover'),hero=$('#plano'),watch=$('#watch');
const films=[film,gray,$('#reel')];
function updateHero(){
 cover.hidden=!phones.matches&&hero.classList.contains('playing');
 const verb=film.ended?'Replay':film.paused?'Play':'Pause';
 $('.playlabel').textContent=verb+' shot';
 watch.setAttribute('aria-label',verb+' shot');
 $('.playicon path').setAttribute('d',film.paused?'M5 2.9v14.2l12-7.1z':'M4 3h4v14H4ZM12 3h4v14h-4Z');
}
phones.addEventListener('change',()=>{toggleMenu(false);updateHero()});
function resetPoster(v){
 v.controls=false;
 if(v===film){hero.classList.remove('playing');updateHero()}
 else v.nextElementSibling.hidden=false;
}
function openPlayer(v){
 v.controls=v!==gray;
 if(v===film){hero.classList.add('playing');updateHero()}
 else v.nextElementSibling.hidden=true;
}
function playVideo(v){
 if(v.ended)v.currentTime=0;
 openPlayer(v);
 v.play().catch(e=>{if(e.name!=='AbortError')v.controls=true});
}
films.forEach(v=>{
 resetPoster(v);
 v.addEventListener('play',()=>{films.forEach(other=>{if(v!==other)other.pause()});openPlayer(v)});
 if(v!==gray)v.addEventListener('ended',()=>resetPoster(v));
 if(v!==film && v!==gray)v.nextElementSibling.onclick=()=>{playVideo(v);v.focus({preventScroll:true})};
});
film.addEventListener('pause',updateHero);
watch.onclick=()=>{if(film.paused){playVideo(film);if(!phones.matches)film.focus({preventScroll:true})}else film.pause()};
hero.addEventListener('click',e=>{
 if(!hero.classList.contains('playing') && !e.target.closest('button') && (e.target===film||!phones.matches))playVideo(film)
});
// The clay study and the final shot use the same one-based, 24 fps timeline.
const gestures = {
  37: {from: 22, to: 54, note: 'I let her lids take longer to open than to close. Her eyes go right back to the same spot.'},
  91: {from: 52, to: 112, note: 'Her shoulder moves first. I delayed the wrist by two frames so the blue glove would feel heavy as her guard drops.'},
  139: {from: 119, to: 157, split: 28, note: 'Try half speed. The corner of her mouth peaks on frame 139. Her cheek keeps lifting until 141, just under the tattoo.'},
  168: {from: 151, to: 209, note: 'I let her free shoulder drop first. The one carrying the blue glove holds on a little longer.'}
};
const player = $('.study-player'), studyBar = $('#study-bar'), transport = $('#study-play');
const fullStudy = $('#full-study'), scrub = $('#study-position'), counter = $('#study-frame');
const cues = [...document.querySelectorAll('#cues button')], rates = [...document.querySelectorAll('#rates button')];
const actingNote = $('#acting-note'), plainNote = actingNote.textContent;
const expand = $('#study-expand'), fps = 24, totalFrames = Number(scrub.max);
const studyOverlay = gray.nextElementSibling;
let segment = null, atEnd = false, raf = 0, serial = 0;
const frameTime = f => (f - 1 + .12) / fps;

function showFrame(f) {
  const frame = Math.min(totalFrames, Math.max(1, f));
  if (scrub.getAttribute('aria-valuetext') && Number(scrub.value) === frame && counter.dataset.frame === String(frame)) return;
  scrub.value = frame;
  scrub.style.setProperty('--played', (frame-1)/(totalFrames-1)*100+'%');
  scrub.setAttribute('aria-valuetext', 'Frame '+frame+' of '+totalFrames);
  counter.dataset.frame = frame;
  counter.textContent = 'F'+String(frame).padStart(3,'0');
}
function refreshTransport() {
  const playing = !gray.paused && !gray.ended;
  transport.setAttribute('aria-label', (playing ? 'Pause' : (atEnd || gray.ended ? 'Replay' : 'Play')) + (segment ? ' gesture' : ' animation study'));
  transport.querySelector('path').setAttribute('d', playing ? 'M4 3h4v14H4ZM12 3h4v14h-4Z' : 'M5 2.9v14.2l12-7.1z');
}
function selectGesture(n) {
  segment = gestures[n] || null;
  // Leave the mouth clear for the half-smile, unless the visitor chose a split.
  if (!manualSplit && !failedSync) setSplit(segment?.split ?? defaultSplit);
  atEnd = false;
  cues.forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.f) === n)));
  actingNote.textContent = segment ? segment.note : plainNote;
  refreshTransport();
}
function follow() {
  cancelAnimationFrame(raf);
  if (!gray.seeking && gray.readyState >= 1) {
    const frame = Math.floor(gray.currentTime * fps) + 1;
    if (segment && !atEnd && gray.currentTime >= (segment.to - .12) / fps) {
      atEnd = true;
      gray.pause();
      if (frame !== segment.to) gray.currentTime = frameTime(segment.to);
      showFrame(segment.to);
      refreshTransport();
      return;
    }
    showFrame(frame);
  }
  if (!gray.paused && !gray.ended) raf = requestAnimationFrame(follow);
}
function runStudy(start) {
  const request = ++serial;
  atEnd = false;
  films.forEach(v => { if(v!==gray)v.pause() });
  studyOverlay.hidden = true;
  if (start) {
    const seek = () => {
      if (serial !== request) return;
      gray.currentTime = frameTime(start);
      showFrame(start);
    };
    if (gray.readyState >= 1) seek();
    else gray.addEventListener('loadedmetadata', seek, {once:true});
  }
  gray.play().then(() => {
    if (request === serial) { refreshTransport(); follow() }
  }).catch(e => {
    if (request === serial && e.name !== 'AbortError') {
      if (!failedSync) singleView();
      else gray.controls = true;
      actingNote.textContent = 'Playback paused. Press play to try again.';
    }
  });
}
function toggleStudy() {
  if (!gray.paused && !gray.ended) gray.pause();
  else runStudy(atEnd || gray.ended ? (segment ? segment.from : 1) : 0);
}
function playGesture(n) {
  selectGesture(n);
  const rect = player.getBoundingClientRect();
  if ((rect.top < -5 || rect.bottom > innerHeight+5) && !document.fullscreenElement) {
    player.scrollIntoView({block:'center',behavior:'instant'});
  }
  runStudy(segment ? segment.from : 1);
}
function syncSpeed() {
  rates.forEach(b => b.setAttribute('aria-pressed',String(Number(b.dataset.speed) === gray.playbackRate)));
}
studyOverlay.onclick = () => { playGesture(0); transport.focus({preventScroll:true}) };
gray.addEventListener('click', () => { if(!gray.controls)toggleStudy() });
transport.onclick = toggleStudy;
fullStudy.onclick = () => playGesture(0);
cues.forEach(b => {
  b.setAttribute('aria-controls','gray acting-note');
  b.setAttribute('aria-label','Play '+b.lastChild.textContent.trim().toLowerCase()+' around frame '+b.dataset.f);
  b.onclick = () => playGesture(Number(b.dataset.f));
});
rates.forEach(b => b.onclick = () => {
  gray.playbackRate = Number(b.dataset.speed);
  syncSpeed();
});
scrub.addEventListener('input', () => {
  const frame = Number(scrub.value);
  serial++;
  gray.pause();
  studyOverlay.hidden = true;
  if (segment && (frame < segment.from || frame > segment.to)) selectGesture(0);
  atEnd = false;
  gray.currentTime = frameTime(frame);
  showFrame(frame);
  refreshTransport();
});
gray.addEventListener('play', () => { refreshTransport(); follow() });
gray.addEventListener('pause', () => { if(gray.paused)cancelAnimationFrame(raf);refreshTransport() });
gray.addEventListener('ended', () => { atEnd = true; showFrame(totalFrames); refreshTransport() });
gray.addEventListener('seeked', follow);
gray.addEventListener('timeupdate', follow);
gray.addEventListener('ratechange', syncSpeed);
if (player.requestFullscreen && document.fullscreenEnabled) {
  expand.hidden = false;
  expand.onclick = async () => {
    try {
      if (document.fullscreenElement === player) await document.exitFullscreen();
      else await player.requestFullscreen();
    } catch { expand.hidden = true }
  };
  document.addEventListener('fullscreenchange', () => expand.setAttribute('aria-label', document.fullscreenElement === player ? 'Exit full screen' : 'Full screen'));
}
studyBar.hidden = fullStudy.hidden = $('#cues').hidden = false;
showFrame(1);
syncSpeed();

// Both passes occupy a single decoded image. The top half is Clay, the bottom Final Render.
// Seeking and changing the wipe never starts a second media clock.
const surface = $('#motion-frame');
const frameContext = surface.getContext('2d', {alpha: false});
const modes = [...document.querySelectorAll('#views button')];
const wipe = $('#motion-wipe');
const stage = $('#motion-stage');
const syncedPoster = new Image();
const defaultSplit = Number(wipe.getAttribute('aria-valuenow'));
let manualSplit = false;
let view = 'compare', splitAt = defaultSplit, lastPainted = -1, failedSync = false;
function paintPair(force = false) {
  if (failedSync) return;
  const ready = gray.readyState >= 2 && !gray.seeking;
  const source = ready ? gray : syncedPoster;
  if (!ready && (lastPainted > 0 || !syncedPoster.naturalWidth)) return;
  const w = ready ? gray.videoWidth : source.naturalWidth;
  const h = (ready ? gray.videoHeight : source.naturalHeight) / 2;
  if (!(w && h) || Math.abs(w / h - 1920 / 804) > .001) return;
  if (surface.width !== w || surface.height !== h) {
    surface.width = w;
    surface.height = h;
  }
  const rendered = ready ? Math.min(totalFrames, Math.floor(gray.currentTime*fps)+1) : 0;
  if (!force && rendered === lastPainted) return;
  const cut = view === 'clay' ? w : view === 'final' ? 0 : Math.round(w * splitAt / 100);
  if (cut) frameContext.drawImage(source, 0, 0, cut, h, 0, 0, cut, h);
  if (cut < w) frameContext.drawImage(source, cut, h, w-cut, h, cut, 0, w-cut, h);
  lastPainted = rendered;
}
function setSplit(value) {
  splitAt = Math.min(97, Math.max(3, Math.round(value)));
  stage.style.setProperty('--wipe', splitAt+'%');
  wipe.setAttribute('aria-valuenow',splitAt);
  wipe.setAttribute('aria-valuetext',splitAt+'% Clay, '+(100-splitAt)+'% Final Render');
  $('#left-pass').hidden = splitAt*stage.clientWidth/100 < 82;
  $('#right-pass').hidden = (100-splitAt)*stage.clientWidth/100 < 122;
  paintPair(true);
}
function selectView(v) {
  view = v;
  player.dataset.view = v;
  for (const b of modes) b.setAttribute('aria-pressed',String(b.dataset.view===view));
  wipe.hidden = view!=='compare';
  $('#motion-tip').textContent = view==='compare' ? 'Drag the divider' : '';
  setSplit(splitAt);
}
for (const b of modes) {
  const activate = () => { if (view !== b.dataset.view) selectView(b.dataset.view) };
  b.addEventListener('click',activate);
  // A touch release immediately after a drag can suppress the synthetic click.
  b.addEventListener('pointerup',e=>{
    if (e.pointerType !== 'touch' || !e.isPrimary) return;
    const r = b.getBoundingClientRect();
    if (e.clientX>=r.left && e.clientX<=r.right && e.clientY>=r.top && e.clientY<=r.bottom) activate();
  });
}
function dragSplit(e) {
  const rect = stage.getBoundingClientRect();
  manualSplit = true;
  setSplit(100*(e.clientX-rect.left)/rect.width);
}
wipe.addEventListener('pointerdown',e=>{
  if (e.button!==0 || !e.isPrimary) return;
  wipe.setPointerCapture(e.pointerId);
  dragSplit(e);
});
wipe.addEventListener('pointermove',e=>{ if (wipe.hasPointerCapture(e.pointerId)) dragSplit(e) });
wipe.addEventListener('keydown',e=>{
  const step = e.shiftKey ? 10 : 1;
  const values = {ArrowLeft:splitAt-step,ArrowRight:splitAt+step,ArrowUp:splitAt+step,ArrowDown:splitAt-step,Home:3,End:97,PageUp:splitAt+10,PageDown:splitAt-10};
  if (Object.prototype.hasOwnProperty.call(values,e.key)) { e.preventDefault(); manualSplit = true; setSplit(values[e.key]); }
});
wipe.addEventListener('dblclick',()=>{
  manualSplit = false;
  setSplit(segment?.split ?? defaultSplit);
});
surface.addEventListener('click',toggleStudy);
window.addEventListener('resize',()=>setSplit(splitAt));
function singleView() {
  if(failedSync)return;
  failedSync = true;
  player.classList.remove('synced');
  $('#motion-tabs').hidden = true;
  surface.hidden = wipe.hidden = true;
  stage.querySelectorAll('.pass-label').forEach(el=>el.hidden=true);
  gray.src = '../assets/vi/arcilla.mp4';
  gray.setAttribute('aria-label','Clay study, silent');
  $('#study-fallback').hidden = false;
  gray.load();
}
const canShowPair = Boolean(frameContext && gray.canPlayType('video/mp4'));
if (canShowPair) {
  player.classList.add('synced');
  $('#motion-tabs').hidden = surface.hidden = false;
  selectView('compare');
  syncedPoster.onload = () => paintPair(true);
  syncedPoster.src = '../assets/vi/study-sync.webp';
  gray.src = matchMedia('(max-width:740px)').matches ? '../assets/vi/study-sync-mobile.mp4' : '../assets/vi/study-sync.mp4';
  gray.disablePictureInPicture = true;
  gray.disableRemotePlayback = true;
  gray.addEventListener('error',singleView,{once:true});
  for(const event of ['loadeddata','seeked','play','pause','ended','canplay']) gray.addEventListener(event,()=>paintPair(true));
  if ('requestVideoFrameCallback' in gray) {
    const renderFrame = () => {
      if (failedSync) return;
      paintPair(true);
      gray.requestVideoFrameCallback(renderFrame);
    };
    gray.requestVideoFrameCallback(renderFrame);
  } else {
    gray.addEventListener('play',function refresh(){
      paintPair(true);
      if(!gray.paused&&!gray.ended)requestAnimationFrame(refresh);
    });
  }
} else singleView();
selectGesture(0);

const passes=[
 {
  "slug": "clay",
  "title": "Clay Render",
  "kind": "Clay study",
  "note": "I used the clay render to check the weight of the blue glove. As Vi eases her guard, her wrist follows her shoulder by two frames.",
  "alt": "Vi in matte gray with both fists raised.",
  "extended": 203,
  "quick": 185
 },
 {
  "slug": "color",
  "title": "Diffuse Color",
  "kind": "Cycles pass",
  "note": "The warm strokes on the cheekbone are part of the skin material. I anchored them to the mesh so they move with the smile.",
  "alt": "The material colors of the face, hair and gloves without the main lighting.",
  "extended": 235,
  "quick": 202
 },
 {
  "slug": "mist",
  "title": "Mist",
  "kind": "Depth pass",
  "note": "I used this depth gradient to soften the garage. The dark shape protects Vi’s face and the fine tips of her hair.",
  "alt": "A dark silhouette of Vi against a pale depth gradient.",
  "extended": 267,
  "quick": 218
 },
 {
  "slug": "fog",
  "title": "Volume",
  "kind": "Volume Direct",
  "note": "The patch of blue just behind her head comes from the skylight scattering through the haze.",
  "alt": "Blue skylight scattered through the air behind Vi.",
  "extended": 299,
  "quick": 233
 },
 {
  "slug": "key",
  "title": "Key Light",
  "kind": "Light group",
  "note": "The window catches the bridge of her nose. I kept the shadow from her fringe across the brow.",
  "alt": "Side light across Vi’s cheekbone, nose and jaw.",
  "extended": 337,
  "quick": 253
 },
 {
  "slug": "fill",
  "title": "Fill Light",
  "kind": "Light group",
  "note": "The corner of her mouth was my guide. As soon as I could see it lift, I stopped adding fill.",
  "alt": "Soft fill light on the shadow side of Vi’s face.",
  "extended": 372,
  "quick": 271
 },
 {
  "slug": "eye",
  "title": "Eye Light",
  "kind": "Light group",
  "note": "I kept the glints small. The shadow from the upper lid still cuts across each iris.",
  "alt": "The light on both eyes isolated against black.",
  "extended": 406,
  "quick": 287
 },
 {
  "slug": "rim",
  "title": "Rim Light",
  "kind": "Light group",
  "note": "Magenta catches the top of her hair. I let a few tips pick up the cool light and left gaps along the edge.",
  "alt": "Magenta across the hair and cool highlights on the outer edges.",
  "extended": 440,
  "quick": 303
 },
 {
  "slug": "metal",
  "title": "Metal Reflections",
  "kind": "Light group",
  "note": "I widened the reflection on the hinge until I could read the curve of the brass. These are the lights I aimed at the gloves.",
  "alt": "Highlights on the brass hinges and steel bevels of the two gauntlets.",
  "extended": 475,
  "quick": 321
 },
 {
  "slug": "emission",
  "title": "Emission",
  "kind": "Cycles pass",
  "note": "That little sliver at the bottom right is the crystal. The halo around it comes later, in compositing.",
  "alt": "A small cyan strip of the crystal near the bottom right corner.",
  "extended": 512,
  "quick": 340
 },
 {
  "slug": "reflejo",
  "title": "Bounce Mask",
  "kind": "Custom AOV",
  "note": "White marks the parts of the cheek and neck where I let the blue from the glove reach her skin.",
  "alt": "A white mask covering part of the cheek and neck.",
  "extended": 550,
  "quick": 356
 },
 {
  "slug": "base",
  "title": "Combined",
  "kind": "Cycles render",
  "note": "This is the Cycles render. Drag the divider across the crystal and watch the blue spread onto the edge of the glove.",
  "alt": "The Cycles image before compositing.",
  "extended": 584,
  "quick": 372
 },
 {
  "slug": "final",
  "title": "Final Comp",
  "kind": "Finished frame",
  "note": "I checked the finished frame at playback size. I wanted to catch the smile even with the glove at full charge.",
  "alt": "The final image with blue haze, a soft glow on the gauntlet and Vi’s half-smile.",
  "extended": 620,
  "quick": 391
 }
];
const range=$('#split'),compare=$('#compare'),img=$('#layer'),left=$('#layername'),right=$('#reference');
const ref=compare.querySelector('img:first-child'),note=$('#note'),jump=$('#infilm');
const picker=$('#pass-select');
passes.forEach(p=>picker.add(new Option(p.title,p.slug)));
picker.addEventListener('change',()=>choose(picker.selectedIndex));
$('#back-pass').onclick=()=>choose((passIndex+passes.length-1)%passes.length);
$('#next-pass').onclick=()=>choose((passIndex+1)%passes.length);
$('#compact-passes').hidden=false;
let passIndex=11;
function draw(){
 const value=Number(range.value);
 compare.style.setProperty('--split',value+'%');
 range.setAttribute('aria-valuetext',value+'% '+left.textContent+', '+(100-value)+'% '+right.textContent);
 left.style.visibility=compare.clientWidth*value/100<left.offsetWidth+26?'hidden':'visible';
 right.style.visibility=compare.clientWidth*(100-value)/100<right.offsetWidth+26?'hidden':'visible';
}
function choose(i){
 passIndex=i;picker.selectedIndex=i;
 const p=passes[i],final=p.slug==='final';
 const pair=final ? passes[11] : p;
 document.querySelectorAll('#lights button').forEach((other,j)=>other.setAttribute('aria-pressed',String(i===j)));
 img.src='../assets/vi/'+pair.slug+'.webp';
 img.alt=pair.alt;ref.alt=passes[12].alt;
 left.textContent=pair.title;right.textContent='Final Comp';
 left.classList.toggle('darkText',p.slug==='mist');
 note.textContent=p.note;$('#solo').href='../assets/vi/'+p.slug+'.webp';
 $('#solo').setAttribute('aria-label','View '+p.title+' at full size');
 $('#number').textContent=String(i+1).padStart(2,'0')+' / 13';
 $('#kind').textContent=p.kind;
 jump.setAttribute('aria-label','Find '+p.title+' in the breakdown video');
 range.value=({clay:54,color:55,mist:53,fog:77,key:44,fill:57,eye:65,rim:66,metal:86,emission:96,reflejo:66,base:72,final:0})[p.slug];
 draw();
}
passes.forEach((p,i)=>{
 const bt=document.createElement('button');bt.type='button';bt.textContent=p.title;
 bt.setAttribute('aria-controls','compare note');
 bt.addEventListener('click',()=>choose(i));
 $('#lights').append(bt);
});
range.addEventListener('input',draw);
window.addEventListener('resize',draw);
document.fonts.ready.then(draw);choose(11);

const reel = $('#reel');
const saveReel = $('.reellinks a');
const narrowScreen = window.matchMedia(reel.querySelector('source[media]').media);
const cuts = [...document.querySelectorAll('#cuts button')];
let selectedCut = cuts[0];
function selectReel(changeCut = false) {
  const {cut, clip, seconds} = selectedCut.dataset;
  const suffix = narrowScreen.matches ? '-mobile' : '';
  const source = new URL('../assets/vi/' + clip + suffix + '.mp4', document.baseURI).href;
  const name = cut === 'quick' ? 'Quick' : 'Extended';
  saveReel.href = source;
  saveReel.download = 'Joshua-Medina-Vi-Breakdown-V08-' + cut + suffix + '.mp4';
  saveReel.setAttribute('aria-label', 'Download the ' + cut + ' breakdown');
  $('#reel-time').textContent = '00:' + seconds;
  reel.setAttribute('aria-label', name + ' breakdown, ' + seconds + ' seconds. Thirteen passes at frame 139.');

  // Switching cuts starts at the beginning. Rotating a phone never interrupts the shot.
  const idle = reel.paused && (reel.currentTime === 0 || reel.ended);
  if (changeCut || (idle && reel.currentSrc && reel.currentSrc !== source)) {
    const resume = !reel.paused;
    resetPoster(reel);reel.src = source;
    if (resume) playVideo(reel);
  }
}
cuts.forEach(button => button.addEventListener('click', () => {
  if (button === selectedCut) return;
  selectedCut = button;
  cuts.forEach(b => b.setAttribute('aria-pressed', String(b === selectedCut)));
  selectReel(true);
}));
$('#cuts').hidden = false;
const refreshReel = () => selectReel();
selectReel();
reel.addEventListener('loadedmetadata', refreshReel);
reel.addEventListener('ended', refreshReel);
if (narrowScreen.addEventListener) narrowScreen.addEventListener('change',refreshReel);
else narrowScreen.addListener(refreshReel);

jump.hidden=false;
let jumpId=0;
jump.addEventListener('click',()=>{
 const requestId=++jumpId;
 const p=passes[passIndex],cut=selectedCut.dataset.cut;
 films.forEach(v=>v.pause());
 const locate=()=>{
   if(requestId!==jumpId || cut!==selectedCut.dataset.cut)return;
   openPlayer(reel);reel.currentTime=(p[cut]+.25)/24;
   reel.focus({preventScroll:true});
   reel.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
 };
 if(reel.readyState>=1)locate();
 else{reel.addEventListener('loadedmetadata',locate,{once:true});reel.preload='auto';reel.load()}
});
const stamp = document.querySelector('[data-year]');
if (stamp) stamp.textContent = new Date().getFullYear();
})();
