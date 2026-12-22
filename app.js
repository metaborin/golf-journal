'use strict';
const $ = id => document.getElementById(id);
const num = n => String(n).padStart(2,'0');
const videoFile = n => 'media/kishigawa-' + num(n) + '.mp4?v=' + holes[n-1].size;
const movieCacheName='mgj-kishigawa-movies-1';
const iconPaths = {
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
let current=1;
function showCards(){
  document.querySelectorAll('[data-nine]').forEach(el=>el.setAttribute('aria-pressed',Number(el.dataset.nine)===nine));
  const list=holes.slice(nine*9,nine*9+9);
  const section=nine?'IN':'OUT';
  const box=$('holeCards');
  box.innerHTML=list.map(h=>`
    <button class="hole" data-n="${h.n}" aria-label="${h.n}番の動画を再生　パー${h.par}　${h.yards}ヤード　${h.name}">
     <span class="thumb"><img alt="" src="art/h${num(h.n)}.webp" width="720" height="405" loading="${h.n%9>3?'lazy':'eager'}">
     <span class="no">${num(h.n)}</span><span class="play">${icon('play')}</span>
     <span class="duration">0:${num(Math.round(h.duration))}</span></span>
     <span class="card-text"><span class="card-meta"><span class="index">H${num(h.n)}</span>PAR ${h.par}<i></i>${h.yards} Y</span>
     <span class="card-title">${h.name}</span><span class="rowplan">${h.plan}</span></span>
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
function openHole(n,continuous=false,play=true,route=false){
  if(n<1||n>18||!Number.isInteger(n))return;
  const h=holes[n-1];
  current=n;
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
  $('chapters').innerHTML=h.steps.map(([k,a,b],i)=>`
    <button data-step="${i+1}"><b>0:${num(Math.floor(h.starts[i+1]))}</b><span>${k}<small>${a}<br>${b}</small></span></button>`).join('');
  $('seek').max=h.duration;
  $('seek').value=0;
  $('clock').textContent='0:00';
  $('previous').disabled=n===1;
  $('next').innerHTML=n===18?'一覧へ':(n+1)+'番へ'+icon('next');
  $('direct').href=videoFile(n);$('direct').download='kishigawa-'+num(n)+'.mp4';
  movie.pause();
  movie.poster='art/p'+num(n)+'.webp';
  movie.setAttribute('aria-label',n+'番 '+h.name+'　日本語音声・字幕付き');
  loadMovie(n,play);
  document.querySelector('.playerScroll').scrollTop=0;
  document.querySelector('.info').scrollTop=0;
}
$('chapters').onclick=e=>{
  const step=e.target.closest('[data-step]');if(!step)return;
  movie.currentTime=holes[current-1].starts[Number(step.dataset.step)];
  document.querySelector('.playerScroll').scrollTop=0;tryPlay();
};
movie.addEventListener('timeupdate',()=>{
  const stage=holes[current-1].starts.filter(s=>movie.currentTime>=s-.01).length-1;
  $('chapters').querySelectorAll('button').forEach((el,i)=>{
    if(stage===i+1)el.setAttribute('aria-current','step');else el.removeAttribute('aria-current');
  });
});
movie.addEventListener('ended',()=>{
  if($('autoplay').checked&&current<18)openHole(current+1,true);
});
movie.addEventListener('error',()=>{
  if(player.open&&movie.hasAttribute('src'))toast('再生できません。通信状態かオフライン保存の状況をご確認ください。',true);
});
$('previous').onclick=()=>openHole(current-1,$('autoplay').checked);
$('next').onclick=()=>{
  if(current===18){switchNine(1);closePlayer()}else openHole(current+1,$('autoplay').checked);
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
const pages={course:'貴志川ゴルフ倶楽部',score:'スコア記録',journal:'ゴルフノート',bag:'クラブ別の飛距離'};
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
    if(el.hash==='#'+id)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current');
  });
  $('backup').hidden=id==='course';
  if(!wasPlayer)window.scrollTo(0,0);
}
const ironTips=[
  '145〜155Yを打つ前に、ボールが芝に沈んでいないか確認。沈んでいたら花道に目標を変える。',
  '手前に入ると谷や右手前の砂に届く。芯に当たったときだけ越せる番手は避ける。',
  '2打目を打つ前に、3打目で普段の振り幅を使える距離を決める。短い半端な距離を残さない。',
  '上りのライから長いアイアンで届かせようと力まない。約100Yの刻みを選べるのがこのホールの余裕。',
  '平らな場所に置けたら、3打目はいつもの振り幅で。ピンが手前でも砂ぎりぎりを狙わない。',
  '刻んだ後に左足上がりが残ったら、素振りで芝に触れる位置を確認してから構える。',
  '短い距離でも、途中で緩めて合わせにいかない。普段110Yを打つ振り幅を先に決める。',
  '2打目は足場の傾きと芝の薄さを確認。砂がかかるピンへ直接向けず、入り口に目標を置く。',
  'ラフから出すときは、長いアイアンで距離まで取り戻そうとせず、次を打ちやすい場所へ。',
  '上りで手前の砂が効く。普段のキャリーで余裕がなければ、バンカーの手前に目標を置き直す。',
  '2打目で長い番手が必要なら、手前を叩いた球がどこまで行くかも考えて、右の花道を使う。',
  '3打目は砂の手前ぎりぎりまで進めず、4打目でいつものウェッジの振り幅を使える位置に止める。',
  '170Y以上残り、足元が傾いていれば、左手前の平らな場所を次の目標にする。',
  '谷を越したくても球を上げようとせず、いつもの振り幅で届くクラブを選ぶ。',
  '木がかかるときは、無理に球を低く抑えず、次に普通の構えで振れる位置に出す。',
  '残り約100Yの上り。手前の砂までの距離を確認し、強振しなくてよい番手を選ぶ。',
  '手前に外して花道が使えるなら、ウェッジで上げる前にパターで転がせるかを見る。',
  '疲れる終盤は、2打目で飛ばしすぎず平らな場所へ。手前の砂越えが不安なら4打で乗せる。'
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
movie.onplay=()=>updateControl('pause','pause','一時停止');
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
  if(e.code==='Space'&&!e.target.closest('button,input,a')){e.preventDefault();togglePlayback()}
});
showCards();
window.addEventListener('hashchange',routePage);
routePage();
