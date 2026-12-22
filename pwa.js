'use strict';
(function(){
  const panel=$('installPanel');
  const appMode=matchMedia('(display-mode: standalone)');
  const ua=navigator.userAgent;
  const ios=/iPhone|iPad|iPod/.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  const platform=ios?'ios':/Android/i.test(ua)?'android':'desktop';
  let selected=platform;
  let installEvent=null;
  let installed=false;
  let prompting=false;
  let message='';

  function inApp(){
    return appMode.matches||navigator.standalone===true||document.referrer.startsWith('android-app://');
  }
  function qrView(){
    return course?.qr?.[activePage]?activePage:'course';
  }
  function render(){
    const app=inApp();
    const done=app||installed;
    const native=installEvent&&selected===platform&&!done;
    document.documentElement.classList.toggle('installed',done);
    $('openInstall').hidden=done;
    $('setupOptions').hidden=done;
    $('installTitle').textContent=app?'アプリで起動中':installed?'追加しました':'アプリを追加';
    $('nativeInstall').hidden=!native;
    $('nativeInstall').disabled=prompting;
    $('manualInstall').hidden=Boolean(native);
    const qr=$('setupQR');
    qr.hidden=platform!=='desktop';
    const page=qrView(),path=course?.qr?.[page]||'art/qr.png';
    const label=course?.qr?course.shortName+'の'+pages[page]:'ゴルフ手帖';
    qr.querySelector('a').href=qr.querySelector('img').src=path;
    qr.querySelector('img').alt=label+'を開くQRコード';
    qr.querySelector('b').textContent=course?.qr?label:'スマホで使う';
    $('copyApp').querySelector('span').textContent=course?.qr?'このページのURLをコピー':'サイトのURLをコピー';
    $('promptStatus').textContent=app?'ホーム画面から起動できます。':installed?'インストール後、ゴルフ手帖のアイコンから開いてください。':message;
    $('promptStatus').hidden=!$('promptStatus').textContent;
    document.querySelectorAll('[data-device]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.device===selected));
    document.querySelectorAll('[data-steps]').forEach(steps=>steps.hidden=steps.dataset.steps!==selected);
  }
  function open(){
    if(panel.open)return;
    selected=platform;
    message='';
    render();
    panel.showModal();
    panel.querySelector('.setupBody').scrollTop=0;
  }
  $('openInstall').onclick=open;
  $('copyApp').onclick=()=>copyText(publicCourseURL(qrView()));
  window.addEventListener('coursechange',render);
  for(const b of document.querySelectorAll('[data-device]')){
    b.onclick=()=>{selected=b.dataset.device;message='';render()};
  }
  window.addEventListener('beforeinstallprompt',event=>{
    if(inApp())return;
    event.preventDefault();
    installEvent=event;
    installed=false;
    message='';
    render();
  });
  window.addEventListener('appinstalled',()=>{
    installEvent=null;
    installed=true;
    render();
    if(!panel.open)toast('ゴルフ手帖を追加しました');
  });
  $('nativeInstall').onclick=async()=>{
    if(!installEvent||prompting)return;
    const current=installEvent;
    prompting=true;
    render();
    try{
      await current.prompt();
      const result=await current.userChoice;
      message=result.outcome==='accepted'?'追加を受け付けました。インストールの完了をお待ちください。':
        'インストールを見送りました。後からブラウザのメニューでも追加できます。';
    }catch{
      message='ブラウザのメニューから追加してください。';
    }finally{
      if(installEvent===current)installEvent=null;
      prompting=false;
      render();
    }
  };
  if(appMode.addEventListener)appMode.addEventListener('change',render);
  else appMode.addListener(render);
  window.addEventListener('pageshow',render);
  function fromLink(){
    if(location.hash==='#install')open();
    else if(panel.open)panel.close();
  }
  panel.addEventListener('close',()=>{
    if(location.hash==='#install')history.replaceState(null,'',course?linkFor('course'):'#course');
  });
  window.addEventListener('hashchange',fromLink);
  if(location.search==='?install=1')history.replaceState(null,'','./#install');
  render();
  fromLink();
})();
