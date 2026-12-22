'use strict';
const $ = id => document.getElementById(id);
const num = n => String(n).padStart(2,'0');
const videoFile=n=>clipFile(course,holes[n-1]);
let course,holes=[],movieCacheName;
const escapeText=value=>String(value??'').replace(/[&<>"']/g,t=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[t]));
const timeCode=t=>Math.floor(t/60)+':'+num(Math.floor(t%60));
const iconPaths = {
  target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 1v4m11 7h-4M12 23v-4M1 12h4"/>',
  green:'<path d="M11 14V2l9 3-9 3"/><path d="M8 10c-4 .7-6 3-6 5.5C2 19 6.2 22 12 22s10-2.7 10-6.5c0-2.4-2-4.5-6.2-5.4"/><path d="M8.5 15c.5 1.5 4.5 1.5 5 0"/>',
  score:'<rect x="4" y="3" width="16" height="18" rx="2.5"/><path d="M4 8h16m-11 0v13m3.5-9H16m-3.5 5H16"/>',
  club:'<path d="M6 3l5 16q.8 2 3 2h6v-5l-9 1M5 3l2-.7 2.5 7-2.5.8Z"/><circle cx="17.8" cy="8" r="2.8"/>',
  number:'<path d="M10 3 6 21M18 3l-4 18M4 8h17M3 16h17"/>',
  chevron:'<path d="m5 9 7 7 7-7"/>',plus:'<path d="M12 4v16M4 12h16"/>',
  slope:'<path d="M7 4v16m-4-5 4 5 4-5M17 4v16m-4-5 4 5 4-5"/>',
  check:'<path d="m4 12 5 5L20 6"/>',
  profile:'<path d="M2 19 8 9l3 5 5-9 6 14ZM14 10l2 2 2-2"/>',
  install:'<rect x="5" y="2" width="14" height="20" rx="3"/><path d="M9 11h6m-3-3v6m-1 5h2"/>',
  iosshare:'<path d="M12 15V2m-4 4 4-4 4 4M8 10H4v12h16V10h-4"/>',
  pause:'<path d="M7 5v14M17 5v14" stroke-width="5" stroke-linecap="butt"/>',
  sound:'<path d="M3 9h4l5-5v16l-5-5H3zm13-2q5 5 0 10m3-13q8 8 0 16"/>',
  muted:'<path d="M3 9h4l5-5v16l-5-5H3zm13 0 6 6m0-6-6 6"/>',
  full:'<path d="M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6"/>',
  down:'<path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/>',
  play:'<path d="M5.5 3.5 20 12 5.5 20.5Z" fill="currentColor"/>',
  next:'<path d="m9 5 7 7-7 7"/>',prev:'<path d="m15 5-7 7 7 7"/>',
  grid:'<path d="M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z" fill="currentColor" stroke-width="1"/>',
  list:'<path d="M3 5h2m4 0h12M3 12h2m4 0h12M3 19h2m4 0h12"/>',
  edit:'<path d="M10 5H4v15h15v-6M8 16l4-1L22 5l-3-3L9 12Z"/>',
  book:'<path d="M12 6c-3-2-6-2-10-2v15c4 0 7 0 10 2 3-2 6-2 10-2V4c-4 0-7 0-10 2v15"/>',
  flag:'<path d="M5 22V3m0 1h14l-3 4 3 4H5"/>',
  x:'<path d="m6 6 12 12M6 18 18 6"/>',ext:'<path d="M6 18 18 6M7 6h11v11"/>',
  share:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5V3H3v12h2"/>'
};
function icon(key){
  return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'+iconPaths[key]+'</svg>';
}
document.querySelectorAll('[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon));
let messageTimer;
function toast(message,long=false){
  clearTimeout(messageTimer);
  const el=$('toast');
  (document.querySelector('dialog[open]')||document.body).append(el);
  el.textContent=message;el.hidden=false;
  messageTimer=setTimeout(()=>el.hidden=true,long?7000:3000);
}
const storageKey='golf-journal:';
function read(key,fallback){
  try{return JSON.parse(localStorage.getItem(storageKey+key))??fallback}catch{return fallback}
}
function save(key,value){
  try{localStorage.setItem(storageKey+key,JSON.stringify(value));return true}
  catch{toast('保存できません。ブラウザの空き容量と設定をご確認ください。',true);return false}
}
async function copyText(text){
  try{await navigator.clipboard.writeText(text);toast('コピーしました')}
  catch{window.prompt('選択してコピーしてください',text)}
}
function fileDownload(data,type,name){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([data],{type}));a.download=name;
  document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}

const player=$('player'),movie=$('movie');
let nine=0,current=1,mode='guide',layout=read('view',null);
if(!['grid','list'].includes(layout))layout=matchMedia('(max-width:720px)').matches?'list':'grid';
let activePage='course';
const courseKey=(name,id=course.id)=>id===primaryCourse?name:name+':'+id;
const linkFor=(page,id=course.id)=>'#'+(id===primaryCourse?'':'c/'+id+'/')+page;
const hasFilm=h=>Boolean(course.media&&h.size);
const getLayout=()=>course.personal?'list':layout;
const totalOf=(list,key)=>list.every(h=>h[key])?list.reduce((v,h)=>v+h[key],0):null;
const yardsText=list=>totalOf(list,'yards')?.toLocaleString('en-US')??'—';
const parText=list=>totalOf(list,'par')??'—';
const specs=h=>'PAR '+(h.par??'—')+'　'+(h.yards??'—')+' Y';
const guideModes=[['guide','攻略動画'],['tactics','作戦'],['terrain','高低差'],['green','グリーン']];
const panelByRoute={hole:'guide',plan:'tactics',green:'green',profile:'terrain'};
function allowedModes(h){
  const present={guide:hasFilm(h),tactics:h.tactics,terrain:h.terrain,green:h.green||course.personal};
  return guideModes.filter(([name])=>present[name]);
}
function showCards(){
  document.querySelectorAll('[data-nine]').forEach(el=>el.setAttribute('aria-pressed',Number(el.dataset.nine)===nine));
  const list=holes.slice(nine*9,nine*9+9);
  const section=nine?'IN':'OUT';
  $('holeCards').innerHTML=list.map(h=>{
    const green=h.green, altitude=h.terrain?terrainGuide.label(h):'';
    const meta=`<span class="card-meta"><span class="index">H${num(h.n)}</span>PAR ${h.par??'—'}<i></i>${h.yards??'—'} Y</span>`;
    if(course.personal){
      return `<div class="personal-row"><span class="personal-n">${num(h.n)}</span><button data-green="${h.n}">${meta}<span>${escapeText(notebook.greenText(h.n)||'グリーンメモを追加')}</span></button>
      <a href="${linkFor('score')}" data-mark="${h.n}" aria-label="${h.n}番のスコア記録">${icon('score')}記録</a></div>`;
    }
    return `<article class="hole-card">
     <button class="hole" data-n="${h.n}" aria-label="${h.n}番の動画を再生　パー${h.par}　${h.yards}ヤード　${escapeText(h.name)}　${altitude}">
      <span class="thumb"><img alt="" src="${artFile(course,'h',h.n)}" width="720" height="405" loading="${(h.n-1)%9>=3?'lazy':'eager'}">
      <span class="no">${num(h.n)}</span><span class="play">${icon('play')}</span>
      <span class="duration">${timeCode(Math.round(h.duration))}</span></span>
      <span class="card-text"><span class="card-top">${meta}${h.terrain?terrainGuide.card(h):''}</span>
      <span class="card-title">${escapeText(h.name)}</span><span class="rowplan">${escapeText(h.plan)}</span></span>
     </button>
     <div class="hole-links">
      ${h.tactics?`<button class="plan-shortcut" data-plan="${h.n}" aria-label="${h.n}番の狙いと3つの作戦">${icon('target')}作戦</button>`:''}
      ${green?`<button class="green-shortcut" data-green="${h.n}" aria-label="${h.n}番 グリーン図　${escapeText(green.title)} ${dimensions(green)} ${slopeNote(green)}">${icon('green')}<span>${escapeText(green.title)}${green.estimated&&!green.slope?'（推定）':''}</span>${icon('next')}</button>`:''}
     </div>
    </article>`;
  }).join('');
  $('total').textContent=section+'　'+yardsText(list)+' Y　PAR '+parText(list);
  $('otherNine').innerHTML=(nine?'OUT 1–9番へ':'IN 10–18番へ')+icon('next');
  applyLayout();
}
function applyLayout(){
  $('holeCards').classList.toggle('rows',getLayout()==='list');
  for(const id of ['list','grid'])$(id).setAttribute('aria-pressed',getLayout()===id);
}
function switchNine(v){
  nine=v;save(courseKey('nine'),v);showCards();
}
for(const id of ['list','grid'])$(id).onclick=()=>{layout=id;save('view',id);applyLayout()};
document.querySelectorAll('[data-nine]').forEach(el=>el.onclick=()=>switchNine(Number(el.dataset.nine)));
$('otherNine').onclick=()=>{switchNine(1-nine);$('library').scrollIntoView()};
$('holeCards').onclick=e=>{
  const hole=e.target.closest('[data-n]'),green=e.target.closest('[data-green]'),mark=e.target.closest('[data-mark]');
  const plan=e.target.closest('[data-plan]');
  if(plan)openHole(Number(plan.dataset.plan),false,false,false,'tactics');
  else if(green)openHole(Number(green.dataset.green),false,false,false,'green');
  else if(hole)openHole(Number(hole.dataset.n));
  else if(mark)notebook.focusHole(Number(mark.dataset.mark));
};
$('playAll').onclick=()=>openHole(1,true);
$('playIn').onclick=()=>openHole(10,true);

let greenFilter='all';
function dimensions(g){
  const approx=g?.estimated?'約':'';
  return g?.width&&g?.depth?'幅 '+approx+g.width+'Y × 奥行き '+approx+g.depth+'Y':'';
}
function slopeNote(g){
  if(g?.estimated)return g.slope?'下り（公式）':'下り（推定）';
  return '';
}
function mapKey(g){
  const items=[
    (g.bunkers.length||g.waterSide==='beach')&&'<i class="sand-swatch"></i>バンカー',
    g.grassBunkers?.length&&'<i class="grass-swatch"></i>芝の窪み',
    g.waterSide&&'<i class="pond-swatch"></i>池',
    (g.slope||g.falls?.length)&&icon('slope')+(slopeNote(g)||'下る方向'),
    '縮尺不同'
  ];
  return '<div class="map-key">'+items.filter(Boolean).map(t=>'<span>'+t+'</span>').join('')+'</div>';
}
function showGreens(){
  const personal=course.personal;
  const groups=[
    ['all','全18H',holes],['out','OUT',holes.slice(0,9)],['in','IN',holes.slice(9)],
    ['slope',course.greenSurvey?'公式の特徴':'傾斜・二段',holes.filter(h=>h.green?.slope||h.green?.tiers===2)],
    ['water','池・水路',holes.filter(h=>h.green?.waterPlay)]
  ];
  const views=groups.filter(([, ,rows])=>rows.length);
  if(!views.some(([v])=>v===greenFilter))greenFilter='all';
  const list=views.find(([v])=>v===greenFilter)[2];
  $('greenKey').hidden=personal;
  $('greenFilters').innerHTML=views.map(([v,label])=>`<button type="button" data-filter="${v}" aria-pressed="${greenFilter===v}">${label}</button>`).join('');
  $('greenCards').innerHTML=list.map(h=>{
    const g=h.green,note=notebook.greenText(h.n);
    const b=g?.estimated?slopeNote(g):g?.tiers===3?'三段':g?.tiers===2?'二段':g?.waterPlay?'池・水路':g?.slope?'傾斜':'';
    return `<button class="green-row" data-green="${h.n}" aria-label="${h.n}番のグリーンを開く　${escapeText(g?.title||note)} ${dimensions(g)} ${slopeNote(g)}">
      <span class="green-head"><strong>${num(h.n)}</strong><span>${specs(h)}</span>${b?'<em'+(g?.estimated&&!g.slope?' class="estimated"':'')+'>'+b+'</em>':''}${icon('next')}</span>
      ${g?`${greenMap(g,h.n,true)}<span class="green-copy"><b>${escapeText(g.title)}</b>${dimensions(g)?'<small class="green-measure">'+dimensions(g)+'</small>':''}<span>${escapeText(g.aim)}</span></span>`:''}
      ${note||personal?`<span class="green-note">${escapeText(note||'メモを追加')}</span>`:''}
    </button>`;
  }).join('');
  $('greenDetailSource').hidden=personal;
}
$('greenFilters').onclick=e=>{
  const b=e.target.closest('[data-filter]');if(!b)return;
  const top=$('greenFilters').getBoundingClientRect().top;
  if(top<2)window.scrollBy(0,$('greenCards').getBoundingClientRect().top-$('greenFilters').offsetHeight-8);
  greenFilter=b.dataset.filter;showGreens();
  $('greenFilters').querySelector('[aria-pressed=true]').focus({preventScroll:true});
};
$('greenCards').onclick=e=>{
  const b=e.target.closest('[data-green]');
  if(b)openHole(Number(b.dataset.green),false,false,false,'green');
};
function greenPanel(h){
  const g=h.green;
  $('greenPanel').innerHTML=(g?`${dimensions(g)?'<p class="green-measure">'+dimensions(g)+'</p>':''}<div class="map-area">${greenMap(g,h.n)}${mapKey(g)}</div>
    <p class="green-description">${escapeText(g.fact)}</p>
    <div class="takeaway"><div class="tip-top"><strong>狙い方</strong>${h.starts?.[6]!=null?'<button type="button" class="scene-link" data-scene="6">'+icon('play')+'解説を再生</button>':''}</div><p>${escapeText(g.aim)}</p></div>`:'')+
    `<label class="stack observation">グリーンメモ <small>この端末に自動保存</small>
       <textarea maxlength="300" id="observation" rows="2" placeholder="当日のピン位置、転がり、次に狙いたい所"></textarea></label>`+
    (g?`<p class="help">${g.estimated?'幅・奥行きは国土地理院の空中写真から推定。'+(g.slope?'矢印は公式案内に基づく下り方向です。':'矢印は標高から推定した下りの目安です。'):g.slope||g.falls?.length?'矢印は大まかな下り方向です。':'矢印のないグリーンにも起伏があります。'}当日のピン位置と傾斜は現地で確認してください。</p>`:'');
  $('observation').value=notebook.greenText(h.n);
  if(!g)$('observation').rows=4;
  $('observation').oninput=e=>notebook.setGreenText(h.n,e.target.value);
}
function sceneTitle(h){
  return mode==='green'?(h.green?.title||h.n+'番のグリーンメモ'):mode==='terrain'?h.n+'番のコース断面図':h.name;
}
function holeHash(n,panel){
  const label=Object.keys(panelByRoute).find(key=>panelByRoute[key]===panel);
  return linkFor(label+'-'+num(n));
}
function setGuideOnly(on){
  const film=hasFilm(holes[current-1]);
  $('missingMovie').hidden=!on||!film;
  $('mediaControls').hidden=on;
  $('direct').hidden=on;
  $('screen').classList.toggle('guideOnly',on);
  player.querySelectorAll('.chapters button, .choice-list button').forEach(b=>b.disabled=on);
  player.querySelectorAll('.scene-link[data-scene]').forEach(b=>b.hidden=on);
}

let movieRequest=0,requestedTime=null;
// 読むだけの画面では動画URLを設定しない。再生かシークの操作で初めて読み込む。
function preparePlayback(){
  if(!player.open||!hasFilm(holes[current-1])||$('screen').classList.contains('guideOnly'))return false;
  if(!movie.hasAttribute('src')){
    movie.preload='metadata';
    movie.src=videoFile(current);
    movie.load();movie.playbackRate=speed;
  }
  return true;
}
function tryPlay(){
  if(!preparePlayback())return;
  movie.play().catch(e=>{
    if(e.name==='NotAllowedError')toast('動画の再生ボタンを押してください');
  });
}
async function loadMovie(n,play){
  const serial=++movieRequest;
  requestedTime=null;
  movie.pause();
  movie.removeAttribute('src');movie.load();
  if(!hasFilm(holes[n-1])){setGuideOnly(true);return}
  setGuideOnly(false);
  if(!navigator.onLine){
    let stored;
    try{stored=await caches.match(videoFile(n),{cacheName:movieCacheName})}catch{}
    if(serial!==movieRequest||!player.open)return;
    if(!stored&&!navigator.onLine){setGuideOnly(true);return}
  }
  if(play&&mode==='guide')tryPlay();
}
window.addEventListener('online',()=>{
  if(player.open&&(!$('missingMovie').hidden||movie.error))loadMovie(current,false);
});
function displayPanel(next,updateUrl=true){
  const h=holes[current-1];
  const available=allowedModes(h).map(([v])=>v);
  mode=available.includes(next)?next:available[0];
  if(mode!=='guide'){movie.pause();$('autoplay').checked=false}
  if(updateUrl)history.replaceState(history.state,'',holeHash(current,mode));
  player.dataset.mode=mode;
  player.classList.toggle('no-video',!hasFilm(h));
  $('panelTabs').hidden=available.length<2;
  for(const b of $('panelTabs').children){
    b.hidden=!available.includes(b.dataset.panel);
    b.setAttribute('aria-pressed',b.dataset.panel===mode);
  }
  $('strategy').hidden=mode!=='guide';
  $('targetBoard').hidden=$('tacticsPanel').hidden=mode!=='tactics';
  $('terrainPanel').hidden=mode!=='terrain';
  $('greenPanel').hidden=mode!=='green';
  $('screen').hidden=!hasFilm(h)||mode==='tactics';
  $('movieTitle').textContent=sceneTitle(h);
  document.title=current+'番 '+(mode==='guide'?h.name:guideModes.find(([id])=>id===mode)[1])+'｜'+course.name;
  $('continuous').hidden=mode!=='guide';
  $('readPosition').hidden=mode==='guide';
  $('readPosition').textContent=current+' / '+holes.length;
  $('playerActions').hidden=course.personal;
  $('playerHelp').hidden=mode!=='guide';
  $('direct').hidden=mode!=='guide'||$('screen').classList.contains('guideOnly');
  player.querySelector('.playerScroll').scrollTop=0;
  player.querySelector('.info').scrollTop=0;
}
function openHole(n,continuous=false,play=true,route=false,panel='guide'){
  if(!holes[n-1]||!Number.isInteger(n))return;
  const h=holes[n-1],prefix=n<10?'OUT':'IN';
  current=n;
  if(!allowedModes(h).some(([v])=>v===panel))panel=allowedModes(h)[0][0];
  if(!route){
    if(player.open)history.replaceState(history.state,'',holeHash(n,panel));
    else history.pushState({fromApp:true},'',holeHash(n,panel));
  }
  $('movieName').innerHTML=prefix+'　'+n+'番'+icon('chevron');
  $('movieName').setAttribute('aria-label',course.name+' '+n+'番、ホールを選択');
  $('topPar').textContent=specs(h);
  $('autoplay').checked=continuous;
  $('meta').textContent=course.shortName+'　/　'+course.tee+'ティー　・　'+prefix+' '+num(n);
  if(h.terrain)terrainGuide.panel(h);
  greenPanel(h);
  tacticsGuide.render(h);
  if(hasFilm(h)){
    $('plan').textContent=h.plan;
    $('detail').textContent=h.note;
    $('iron').textContent=h.iron||h.tip?.join('。')||'';
    $('chapters').innerHTML=h.steps.map(([k,a,b],i)=>`
      <button data-step="${i+1}" data-scene="${i+2}"><b>${timeCode(h.starts[i+2])}</b><span>${escapeText(k)}<small>${escapeText(a)}<br>${escapeText(b)}</small></span></button>`).join('');
    $('chapterLinks').innerHTML=[[1,'高低差'],[5,'ダフリ対策'],[6,'グリーン']].filter(([i])=>h.starts[i]!=null).map(([i,t])=>
     `<button class="scene-link" data-scene="${i}">${icon('play')}${t}</button>`).join('');
    $('seek').max=h.duration;
    $('seek').value=0;$('clock').textContent='0:00';
    $('direct').href=videoFile(n);$('direct').download=course.id+'-'+num(n)+'.mp4';
    movie.poster=artFile(course,'p',n);
    movie.setAttribute('aria-label',n+'番 '+h.name+'　日本語音声・字幕付き');
  }
  $('previous').disabled=n===1;
  $('previous').innerHTML=icon('prev')+(n>1?(n-1)+'番へ':'前へ');
  $('next').innerHTML=n===holes.length?'一覧へ':(n+1)+'番へ'+icon('next');
  if(!player.open)player.showModal();
  displayPanel(panel,false);loadMovie(n,play);
}
$('panelTabs').onclick=e=>{
  const b=e.target.closest('[data-panel]');if(b)displayPanel(b.dataset.panel);
};
$('readTactics').onclick=()=>displayPanel('tactics');
player.addEventListener('click',e=>{
  const step=e.target.closest('[data-scene]');
  if(!step||step.disabled||!preparePlayback())return;
  const seek=holes[current-1].starts[Number(step.dataset.scene)];
  if(!Number.isFinite(seek))return;
  displayPanel('guide');requestedTime=seek;
  if(movie.readyState>=1){movie.currentTime=seek;requestedTime=null}
  tryPlay();
});
movie.onloadedmetadata=()=>{
  if(requestedTime!==null){movie.currentTime=requestedTime;requestedTime=null}
};
movie.addEventListener('timeupdate',()=>{
  const stages=holes[current-1]?.starts;if(!stages)return;
  const stage=stages.filter(s=>movie.currentTime>=s-.01).length-1;
  player.querySelectorAll('[data-scene]').forEach(el=>{
    if(stage===Number(el.dataset.scene))el.setAttribute('aria-current','step');else el.removeAttribute('aria-current');
  });
});
movie.addEventListener('ended',()=>{
  if($('autoplay').checked&&current<holes.length&&mode==='guide')openHole(current+1,true);
});
movie.addEventListener('error',()=>{
  if(player.open&&movie.hasAttribute('src')){
    if(!navigator.onLine)setGuideOnly(true);
    else toast('再生できません。通信状態かオフライン保存の状況をご確認ください。',true);
  }
});
function adjacentHole(n){openHole(n,$('autoplay').checked,mode==='guide',false,mode)}
$('previous').onclick=()=>adjacentHole(current-1);
$('next').onclick=()=>{
  if(current===holes.length){switchNine(1);closePlayer()}else adjacentHole(current+1);
};
function publicCourseURL(view){
  const destination=new URL('./',document.baseURI);
  if(course&&!course.personal){
    destination.searchParams.set('course',course.id);
    if(view!=='course')destination.searchParams.set('view',view);
  }
  return destination.href;
}
$('link').onclick=()=>copyText(course.id===primaryCourse?location.href:publicCourseURL(readRoute().page));
function closePlayer(){
  if(history.state?.fromApp)history.back();
  else{
    history.replaceState(null,'',linkFor(mode==='green'?'greens':mode==='terrain'?'elevation':'course'));
    routePage();
  }
}
document.querySelectorAll('[data-close]').forEach(el=>el.onclick=()=>{
  if(el.closest('dialog')===player)closePlayer();else el.closest('dialog').close();
});
player.oncancel=e=>{e.preventDefault();closePlayer()};
player.onclose=()=>{if(player.open)return;movieRequest++;movie.pause();movie.removeAttribute('src');movie.load()};
document.querySelectorAll('dialog').forEach(d=>d.addEventListener('click',e=>{
  const r=d.getBoundingClientRect();
  if(e.target===d&&(e.clientX<r.left||e.clientY<r.top||e.clientX>r.right||e.clientY>r.bottom)){
    if(d===player)closePlayer();else if(d!==$('courseEditor'))d.close()
  }
}));
let speed=1;
function togglePlayback(){
  if(movie.paused){if(mode!=='guide')displayPanel('guide');tryPlay()}else movie.pause();
}
movie.controls=false;
$('mediaControls').hidden=false;
$('pause').onclick=movie.onclick=togglePlayback;
function updateControl(id,key,title){
  $(id).innerHTML=icon(key);$(id).setAttribute('aria-label',title);$(id).title=title;
}
movie.onplay=()=>{if(mode!=='guide')displayPanel('guide');updateControl('pause','pause','一時停止')};
movie.onpause=()=>updateControl('pause','play','再生');
movie.addEventListener('timeupdate',()=>{
  $('seek').value=movie.currentTime;
  $('clock').textContent=timeCode(movie.currentTime);
  $('seek').setAttribute('aria-valuetext',Math.floor(movie.currentTime)+'秒');
});
$('seek').oninput=()=>{
  if(!preparePlayback())return;
  const target=Number($('seek').value);
  if(movie.readyState<1)requestedTime=target;
  else movie.currentTime=target;
};
$('rate').onclick=()=>{
  speed=({1:1.25,1.25:1.5,1.5:.75,.75:1})[speed];
  movie.playbackRate=speed;$('rate').textContent=speed+'×';
};
$('mute').onclick=()=>{movie.muted=!movie.muted};
movie.onvolumechange=()=>updateControl('mute',movie.muted?'muted':'sound',movie.muted?'消音を解除':'消音');
$('expand').onclick=async()=>{
  try{
    if(document.fullscreenElement)await document.exitFullscreen();
    else if($('screen').requestFullscreen&&document.fullscreenEnabled)await $('screen').requestFullscreen();
    else if(movie.webkitEnterFullscreen)movie.webkitEnterFullscreen();
    else toast('このブラウザは全画面表示に対応していません');
  }catch{toast('再生中に全画面をお試しください')}
};
document.onfullscreenchange=()=>updateControl('expand','full',document.fullscreenElement?'全画面を終了':'全画面');
player.addEventListener('keydown',e=>{
  if(mode==='guide'&&e.code==='Space'&&!e.target.closest('button,input,a,summary,textarea,select')){e.preventDefault();togglePlayback()}
});

const pages={course:'コース攻略',greens:'グリーン早見表',elevation:'全18ホールの高低差',score:'スコア記録',journal:'ゴルフノート',bag:'クラブ別の飛距離'};
let navigation=0;
function readRoute(){
  const raw=location.hash.slice(1);
  const named=/^c\/([a-z0-9-]+)\/(.+)$/.exec(raw);
  const page=named?named[2]:raw;
  const resume=!raw||page==='install'||(!course&&['score','journal','bag'].includes(page));
  const id=named?named[1]:resume?read('lastCourse',primaryCourse):primaryCourse;
  const hole=/^(hole|plan|green|profile)-(0?[1-9]|1[0-8])$/.exec(page);
  return {id,page,hole,explicit:!!named};
}
async function routePage(refresh=false){
  const count=++navigation;
  let {id,page,hole,explicit}=readRoute();
  const old=course;
  if(!libraryUI.find(id)){
    if(explicit)toast('この端末に該当コースがありません。コース一覧から選んでください。',true);
    id=primaryCourse;page='course';hole=null;history.replaceState(null,'',linkFor('course',id));
  }
  const change=old?.id!==id||refresh===true;
  if(change){
    if(player.open)player.close();
    try{
      const selected=await libraryUI.load(id);
      if(count!==navigation)return;
      course=selected;holes=selected.holes;
      movieCacheName=movieStore(course);
      nine=read(courseKey('nine'),0)===1?1:0;
      greenFilter='all';save('lastCourse',id);
      libraryUI.apply();
      notebook.activate();
      terrainGuide.reset();
      showCards();
      window.dispatchEvent(new Event('coursechange'));
    }catch(error){
      if(count!==navigation)return;
      console.error(error);
      $('bootStatus').innerHTML='コースを開けませんでした。<button class="more" id="tryAgain">再読み込み</button> <a class="more" href="#course">最初のコースを開く</a>';
      $('bootStatus').hidden=false;
      $('tryAgain').onclick=()=>location.reload();
      return;
    }
  }
  $('bootStatus').hidden=true;
  const isClosing=player.open&&!hole;
  if(isClosing)player.close();
  if(!explicit&&id!==primaryCourse&&!hole&&(!page||Object.hasOwn(pages,page)))history.replaceState(null,'',linkFor(page||'course'));
  if(hole&&!change&&history.state?.fromApp){
    openHole(Number(hole[2]),false,false,true,panelByRoute[hole[1]]);
    return;
  }
  if(hole){
    page=({green:'greens',profile:'elevation',hole:'course',plan:'course'})[hole[1]];
    const n=Number(hole[2]);if((n>9?1:0)!==nine)switchNine(n>9?1:0);
  }
  const previous=activePage;
  let view=Object.hasOwn(pages,page)?page:'course';
  if(view==='elevation'&&!course.hasTerrain)view='course';
  activePage=view;
  document.querySelectorAll('main .view').forEach(el=>el.hidden=el.id!==view);
  document.querySelectorAll('.primary a').forEach(el=>{
    if(el.dataset.route===(['elevation','greens'].includes(view)?'course':view))el.setAttribute('aria-current','page');else el.removeAttribute('aria-current');
  });
  const namedCourse=['elevation','greens','score'].includes(view);
  $('courseStrip').hidden=!namedCourse;
  document.title=(view==='course'?course.name:pages[view]+(namedCourse?'｜'+course.shortName:''))+'｜わたしのゴルフ手帖';
  $('backup').hidden=!['score','journal','bag'].includes(view);
  if(view==='elevation')terrainGuide.overview();
  if(view==='greens')showGreens();
  if(view==='course'&&course.personal)showCards();
  if(view==='score')notebook.resumeScore();
  if(!isClosing&&(change||previous!==view||!hole))window.scrollTo(0,0);
  if(hole)openHole(Number(hole[2]),false,false,true,panelByRoute[hole[1]]);
}
window.addEventListener('hashchange',()=>routePage());
document.addEventListener('DOMContentLoaded',()=>{
  // A query link survives a first visit through an older, cached version of the app.
  const query=new URLSearchParams(location.search);
  const id=query.get('course'),view=query.get('view')||'course';
  if(publishedCourses.some(c=>c.id===id)&&/^(?:course|greens|elevation|score|(?:hole|plan|green|profile)-(?:0?[1-9]|1[0-8]))$/.test(view)){
    history.replaceState(null,'',location.pathname+linkFor(view,id));
  }
  terrainGuide.init();
  routePage();
});
