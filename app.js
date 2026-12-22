'use strict';
const $ = id => document.getElementById(id);
const num = n => String(n).padStart(2,'0');
const videoFile = n => 'media/kishigawa-' + num(n) + '.mp4?v=' + holes[n-1].size;
const movieCacheName='mgj-kishigawa-movies-1';
const iconPaths = {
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
let nine=read('nine',0)===1?1:0;
let layout=read('view','grid')==='list'?'list':'grid';
const player=$('player'),movie=$('movie');
let current=1,readingProfile=false;
function showCards(){
  document.querySelectorAll('[data-nine]').forEach(el=>el.setAttribute('aria-pressed',Number(el.dataset.nine)===nine));
  const list=holes.slice(nine*9,nine*9+9);
  const section=nine?'IN':'OUT';
  const box=$('holeCards');
  box.innerHTML=list.map(h=>`
    <button class="hole" data-n="${h.n}" aria-label="${h.n}番の動画を再生　パー${h.par}　${h.yards}ヤード　${h.name}　${terrainGuide.label(h)}">
     <span class="thumb"><img alt="" src="art/h${num(h.n)}.webp?v=6" width="720" height="405" loading="${h.n%9>3?'lazy':'eager'}">
     <span class="no">${num(h.n)}</span><span class="play">${icon('play')}</span>
     <span class="duration">0:${num(Math.round(h.duration))}</span></span>
     <span class="card-text"><span class="card-meta"><span class="index">H${num(h.n)}</span>PAR ${h.par}<i></i>${h.yards} Y</span>
     <span class="card-title">${h.name}</span>${terrainGuide.card(h)}<span class="rowplan">${h.plan}</span></span>
    </button>`).join('');
  $('total').textContent=section+'　'+(nine?'3,152':'2,945')+' Y　PAR 36';
  $('otherNine').innerHTML=(nine?'OUT 1–9番へ':'IN 10–18番へ')+icon('next');
  applyLayout();
}
function applyLayout(){
  $('holeCards').classList.toggle('rows',layout==='list');
  for(const id of ['list','grid'])$(id).setAttribute('aria-pressed',layout===id);
}
function switchNine(v){
  nine=v;save('nine',v);showCards();
}
for(const id of ['list','grid'])$(id).onclick=()=>{layout=id;save('view',id);applyLayout()};
document.querySelectorAll('[data-nine]').forEach(el=>el.onclick=()=>switchNine(Number(el.dataset.nine)));
$('otherNine').onclick=()=>{switchNine(1-nine);$('library').scrollIntoView()};
$('holeCards').onclick=e=>{
  const hole=e.target.closest('[data-n]');if(hole)openHole(Number(hole.dataset.n));
};
$('playAll').onclick=()=>openHole(1,true);
$('playIn').onclick=()=>openHole(10,true);
function tryPlay(){
  if(!movie.hasAttribute('src'))return;
  movie.play().catch(e=>{
    if(e.name==='NotAllowedError')toast('動画の再生ボタンを押してください');
  });
}
function setGuideOnly(on){
  $('missingMovie').hidden=!on;
  $('mediaControls').hidden=on;
  $('direct').hidden=on;
  $('screen').classList.toggle('guideOnly',on);
  $('chapters').querySelectorAll('button').forEach(b=>b.disabled=on);
  player.querySelectorAll('.scene-link[data-scene]').forEach(b=>b.hidden=on);
}
let movieRequest=0;
async function loadMovie(n,play){
  const serial=++movieRequest;
  setGuideOnly(false);
  if(!navigator.onLine){
    movie.removeAttribute('src');
    movie.load();
    let stored;
    try{stored=await caches.match(videoFile(n),{cacheName:movieCacheName})}catch{}
    if(serial!==movieRequest||!player.open)return;
    if(!stored&&!navigator.onLine){setGuideOnly(true);return}
  }
  movie.src=videoFile(n);
  movie.load();
  movie.playbackRate=speed;
  if(play)tryPlay();
}
window.addEventListener('online',()=>{
  if(player.open&&(!$('missingMovie').hidden||movie.error))loadMovie(current,false);
});
function openHole(n,continuous=false,play=true,route=false,showTerrain=false){
  if(n<1||n>18||!Number.isInteger(n))return;
  const h=holes[n-1];
  current=n;readingProfile=showTerrain;
  const hash='#hole-'+num(n);
  if(!route){
    if(player.open)history.replaceState(history.state,'',hash);
    else history.pushState({fromApp:true},'',hash);
  }
  if(!player.open)player.showModal();
  const prefix=n<10?'OUT':'IN';
  $('movieName').textContent='貴志川　/　'+prefix+'　'+n+'番';
  document.title=n+'番 '+h.name+'｜貴志川ゴルフ倶楽部';
  $('autoplay').checked=continuous;
  $('movieTitle').textContent=h.name;
  $('meta').textContent='HOLE '+num(n)+'　PAR '+h.par+'　'+h.yards+' Y　白ティー';
  $('plan').textContent=h.plan;
  $('detail').textContent=h.note;
  $('iron').textContent=ironTips[n-1];
  terrainGuide.panel(h);
  $('chapters').innerHTML=h.steps.map(([k,a,b],i)=>`
    <button data-step="${i+1}" data-scene="${i+2}"><b>0:${num(Math.floor(h.starts[i+2]))}</b><span>${k}<small>${a}<br>${b}</small></span></button>`).join('');
  $('seek').max=h.duration;
  $('seek').value=0;
  $('clock').textContent='0:00';
  $('previous').disabled=n===1;
  $('next').innerHTML=n===18?'一覧へ':(n+1)+'番へ'+icon('next');
  $('direct').href=videoFile(n);$('direct').download='kishigawa-'+num(n)+'.mp4';
  movie.pause();
  movie.poster='art/p'+num(n)+'.webp?v=6';
  movie.setAttribute('aria-label',n+'番 '+h.name+'　日本語音声・字幕付き');
  loadMovie(n,play);
  document.querySelector('.playerScroll').scrollTop=0;
  document.querySelector('.info').scrollTop=0;
  if(showTerrain&&matchMedia('(max-width:720px) and (orientation:portrait)').matches){
    $('terrainPanel').scrollIntoView({block:'start'});
  }
}
player.addEventListener('click',e=>{
  const step=e.target.closest('[data-scene]');if(!step||step.disabled||!movie.hasAttribute('src'))return;
  movie.currentTime=holes[current-1].starts[Number(step.dataset.scene)];
  document.querySelector('.playerScroll').scrollTop=0;tryPlay();
});
movie.addEventListener('timeupdate',()=>{
  const stage=holes[current-1].starts.filter(s=>movie.currentTime>=s-.01).length-1;
  player.querySelectorAll('[data-scene]').forEach(el=>{
    if(stage===Number(el.dataset.scene))el.setAttribute('aria-current','step');else el.removeAttribute('aria-current');
  });
});
movie.addEventListener('ended',()=>{
  if($('autoplay').checked&&current<18)openHole(current+1,true);
});
movie.addEventListener('error',()=>{
  if(player.open&&movie.hasAttribute('src'))toast('再生できません。通信状態かオフライン保存の状況をご確認ください。',true);
});
function adjacentHole(n){
  const continuous=$('autoplay').checked;
  const quiet=readingProfile&&!continuous;
  openHole(n,continuous,!quiet,false,quiet);
}
const playerScroll=player.querySelector('.playerScroll');
function viewingProfile(){
  return playerScroll.scrollTop>=$('screen').offsetHeight*.8;
}
playerScroll.addEventListener('scroll',()=>{
  const label=viewingProfile()?'動画へ':'断面図へ';
  if($('jumpProfile').textContent!==label)$('jumpProfile').textContent=label;
},{passive:true});
$('jumpProfile').onclick=()=>{
  if(viewingProfile())playerScroll.scrollTop=0;
  else{
    movie.pause();
    readingProfile=true;
    $('terrainPanel').scrollIntoView({block:'start'});
  }
};
$('previous').onclick=()=>adjacentHole(current-1);
$('next').onclick=()=>{
  if(current===18){switchNine(1);closePlayer()}else adjacentHole(current+1);
};
$('link').onclick=()=>copyText(location.href);
function closePlayer(){
  if(history.state?.fromApp)history.back();
  else{history.replaceState(null,'','#course');routePage()}
}
document.querySelectorAll('[data-close]').forEach(el=>el.onclick=()=>{
  if(el.closest('dialog')===player)closePlayer();else el.closest('dialog').close();
});
player.oncancel=e=>{e.preventDefault();closePlayer()};
player.onclose=()=>{movieRequest++;movie.pause();movie.removeAttribute('src');movie.load()};
document.querySelectorAll('dialog').forEach(d=>d.addEventListener('click',e=>{
  const r=d.getBoundingClientRect();
  if(e.target===d&&(e.clientX<r.left||e.clientY<r.top||e.clientX>r.right||e.clientY>r.bottom)){
    if(d===player)closePlayer();else d.close()
  }
}));
const pages={course:'貴志川ゴルフ倶楽部',elevation:'全18ホールの高低差',score:'スコア記録',journal:'ゴルフノート',bag:'クラブ別の飛距離'};
function routePage(){
  const hash=location.hash.slice(1);
  const hole=/^hole-(0?[1-9]|1[0-8])$/.exec(hash);
  if(hole){
    const n=Number(hole[1]);
    if(!history.state?.fromApp)switchNine(n>9?1:0);
    openHole(n,false,false,true);return
  }
  const wasPlayer=player.open;
  if(wasPlayer)player.close();
  const id=Object.hasOwn(pages,hash)?hash:'course';
  document.title=pages[id]+'｜わたしのゴルフ手帖';
  document.querySelectorAll('main .view').forEach(el=>el.hidden=el.id!==id);
  document.querySelectorAll('nav a').forEach(el=>{
    if(el.hash==='#'+(id==='elevation'?'course':id))el.setAttribute('aria-current','page');else el.removeAttribute('aria-current');
  });
  $('backup').hidden=id==='course'||id==='elevation';
  if(id==='elevation')terrainGuide.overview();
  if(!wasPlayer)window.scrollTo(0,0);
}
const ironTips=[
  'ティーからは下りでも、2打目は足元を見直す。球が芝に沈んでいたら左右の砂を避け、花道に置いて転がす。',
  '谷の深さが気になっても球をすくい上げない。手前の砂を越すキャリーに余裕があるか確かめ、いつものテンポで振る。',
  '2打目の足場が傾いていたら、145Yの目安にこだわらず、次の一打を普段の振り幅で打てる平らな所へ。',
  '長いアイアンで上りを一気に届かせようとすると力みやすい。足場が悪ければ、約100Y刻んで正面から寄せる。',
  '上りで飛距離が短くなったら残りを測り直す。2打目は平らな所に置き、3打目にいつもの振り幅を残す。',
  '刻んだ先が左足上がりなら、素振りでヘッドが芝に触れる位置を確認。無理に球を上げず、右手前の砂を避ける。',
  '短い距離でも途中で緩めず、いつもの振り幅を先に決める。手前に砂があるので、グリーン中央までのキャリーを確認。',
  '170Yで刻むと上りが残る想定。薄い芝や傾斜からピンへ直接向かうのが難しければ、砂を避けて花道に置く。',
  '下りで転がったら残りを測り直す。左足下がりなら球をすくわず、バランスを保てる振り幅で花道へ。',
  '2打目は上り返し。手前のバンカーを普段のキャリーで越す余裕がなければ、力まず砂の手前に刻む。',
  '方向優先で刻んだ後は上りが残る。傾斜から長いアイアンが不安なら、左の砂を避けて右の花道につなぐ。',
  '下りでランが伸びたら距離を測り直す。3打目で砂に近づきすぎず、平らな所からいつもの振り幅で4打目を打つ。',
  '残りが長く足元が傾いていたら、左手前の平らな場所を狙う。右手前の砂を避け、3打目で乗せる。',
  'グリーンとの高低差が小さくても途中は谷。球をすくわず、普段の振り幅で手前の砂を越えられるかを確認。',
  '上りで右の木がかかるときは、無理な姿勢で低く打たない。まず横に出し、普通に構えられる所から狙う。',
  '上りでも、球を上げようとしない。手前の砂を越す距離とグリーン奥までを現地で測り、強振が必要なら刻む。',
  '短く外して花道の芝が薄ければ、ウェッジで上げる前にパターで転がせるかを見る。',
  '後半は上り返す。疲れてきたら2打目は距離を欲張らず、平らな所へ。手前の砂越えが不安なら4打で乗せる。'
];
let speed=1;
function togglePlayback(){
  if(movie.paused)tryPlay();else movie.pause();
}
movie.controls=false;
$('mediaControls').hidden=false;
$('pause').onclick=movie.onclick=togglePlayback;
function updateControl(id,key,title){
  $(id).innerHTML=icon(key);$(id).setAttribute('aria-label',title);$(id).title=title;
}
movie.onplay=()=>{readingProfile=false;updateControl('pause','pause','一時停止')};
movie.onpause=()=>updateControl('pause','play','再生');
movie.addEventListener('timeupdate',()=>{
  $('seek').value=movie.currentTime;
  $('clock').textContent='0:'+num(Math.floor(movie.currentTime));
  $('seek').setAttribute('aria-valuetext',Math.floor(movie.currentTime)+'秒');
});
$('seek').oninput=()=>{movie.currentTime=Number($('seek').value)};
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
  if(e.code==='Space'&&!e.target.closest('button,input,a,summary')){e.preventDefault();togglePlayback()}
});
terrainGuide.init();
showCards();
window.addEventListener('hashchange',routePage);
routePage();
