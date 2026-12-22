'use strict';
(function(){
const cacheName=movieCacheName;
const total=holes.reduce((sum,h)=>sum+h.size,0);
const mb=v=>(v/1000000).toFixed(1)+' MB';
let busy=false,controller=null,available=false,stored=new Set();
const older=new Set();
const hadController=Boolean(navigator.serviceWorker?.controller);
const url=h=>new URL(videoFile(h.n),document.baseURI).href;
function display(note=''){
  const count=stored.size;
  const remaining=holes.filter(h=>!stored.has(h.n)).reduce((sum,h)=>sum+h.size,0);
  $('progress').value=count;
  $('removeVideos').hidden=busy||(!count&&!older.size);
  $('replaceHint').hidden=!older.size;
  $('upgradeMovies').hidden=!older.size||busy;
  $('replaceHint').textContent=older.size?'旧版が'+older.size+'本あります。高低差付きの動画を保存すると、完了したものから順に入れ替わります。スコアとメモは残ります。':'';
  $('saveAll').hidden=!busy&&count===18;
  $('saveAll').disabled=!available;
  $('saveAll').textContent=busy?'中断する':(older.size?'新版を保存':count?'残りを保存':'18本を保存')+'（'+mb(remaining)+'）';
  $('status').textContent=note||(count===18?'保存完了。全18本を通信なしで再生できます。':count+' / 18 本を保存済み　全体 '+mb(total));
  $('saveLabel').textContent=count===18?'保存済み':busy?'保存中 '+count+'/18':older.size?'動画を更新':'オフライン保存';
  $('openSave').classList.toggle('complete',count===18);
  $('openSave').title='オフライン保存　'+count+' / 18本';
  $('openSave').setAttribute('aria-label',$('openSave').title);
  $('connection').hidden=navigator.onLine;
  $('connection').textContent='オフライン　'+(available?'動画 '+count+' / 18 本を保存済み':'通信状況を確認してください');
}
window.addEventListener('online',()=>display());
window.addEventListener('offline',()=>display());
async function check(){
  const cache=await caches.open(cacheName);
  const keys=await cache.keys();
  stored=new Set(holes.filter(h=>keys.some(k=>k.url===url(h))).map(h=>h.n));
  older.clear();
  for(const h of holes){
    if(!stored.has(h.n)&&keys.some(k=>new URL(k.url).pathname===new URL(url(h)).pathname))older.add(h.n);
  }
  display();
}
$('manageUpgrade').onclick=$('openSave').onclick=()=>{
  $('save').showModal();
  if(available&&!busy)check().catch(()=>display('保存領域を確認できませんでした。'));
};
$('saveAll').onclick=async()=>{
  if(busy){controller.abort();return}
  if(!navigator.onLine){display('動画の保存には通信が必要です。接続してからお試しください。');return}
  controller=new AbortController();busy=true;
  display('動画を準備しています…');
  let note='';
  try{
    const cache=await caches.open(cacheName);
    for(const h of holes){
      if(stored.has(h.n))continue;
      display(h.n+'番を保存中　'+stored.size+' / 18 本完了');
      const response=await fetch(url(h),{signal:controller.signal,cache:'no-store'});
      if(response.status!==200)throw Error('download');
      const body=await response.blob();
      if(body.size!==h.size)throw Error('incomplete');
      await cache.put(url(h),new Response(body,{headers:{'Content-Type':'video/mp4','Content-Length':String(h.size),'Accept-Ranges':'bytes'}}));
      stored.add(h.n);
      // Remove an older copy only after the replacement is available.
      const obsolete=(await cache.keys()).filter(k=>k.url!==url(h)&&new URL(k.url).pathname===new URL(url(h)).pathname);
      for(const k of obsolete)await cache.delete(k);
      older.delete(h.n);
      if(controller.signal.aborted)break;
    }
    if(stored.size===18)toast('全18本を保存しました');
    else if(controller.signal.aborted)note='保存を中断しました。残りから再開できます。';
  }catch(err){
    note=err.name==='AbortError'?'保存を中断しました。残りから再開できます。':
      err.name==='QuotaExceededError'?'空き容量が足りません。不要なデータを整理して再開してください。':
        '通信状態を確認し、保存を再開してください。完了した動画は残っています。';
  }finally{busy=false;display(note)}
};
$('removeVideos').onclick=async()=>{
  if(busy||!confirm('このブラウザに保存した攻略動画を削除しますか？ スコアやメモは残ります。'))return;
  try{await caches.delete(cacheName);stored.clear();older.clear();display('保存した動画を削除しました。')}
  catch{display('削除できませんでした。ブラウザの設定を確認してください。')}
};
display('保存の準備中です…');
$('reloadApp').onclick=()=>{
  if(busy){toast('動画の保存が終わってから再読み込みしてください。');return}
  if(($('noteTitle').value||$('bodyText').value)&&!confirm('編集中のメモは保存されていません。再読み込みしますか？'))return;
  location.reload();
};
(async()=>{
  let pending;
  try{
    if(!('serviceWorker' in navigator)||!('caches' in window))throw Error('unsupported');
    const sw=navigator.serviceWorker;
    let controlled=hadController;
    sw.addEventListener('controllerchange',()=>{
      if(controlled&&sw.controller)$('updateNotice').hidden=false;
      controlled=Boolean(sw.controller);
    });
    pending=setTimeout(()=>{
      $('shellState').textContent='準備に時間がかかっています。通信状態を確認してください。';
      display('通信できる場所で再読み込みしてください。');
    },25000);
    const reg=await sw.getRegistration('./');
    if(!reg?.active||reg.active.scriptURL!==new URL('./sw.js',document.baseURI).href){
      await sw.register('./sw.js',{scope:'./',updateViaCache:'none'});
    }else if(navigator.onLine){
      reg.update().catch(()=>{});
    }
    await sw.ready;
    if(!navigator.serviceWorker.controller)await new Promise(resolve=>navigator.serviceWorker.addEventListener('controllerchange',resolve,{once:true}));
    available=true;
    $('shellState').classList.add('ready');
    $('shellState').textContent='断面図・高低差一覧・スコア記録はオフラインで使えます。';
    await check();
    document.addEventListener('visibilitychange',()=>{
      if(!document.hidden&&!busy)check().catch(()=>{});
    });
  }catch{
    $('shellState').classList.remove('ready');
    $('shellState').textContent='オフライン機能を準備できませんでした。';
    available=false;display('このブラウザでは一括保存を準備できませんでした。各動画の「MP4保存」をご利用ください。');
  }finally{clearTimeout(pending)}
})();
})();
