'use strict';
// このサイト専用のキャッシュ。他のGitHub Pagesプロジェクトには触れない。
const shellPrefix='mgj-kishigawa-shell-';
const shell=shellPrefix+'6';
const movies='mgj-kishigawa-movies-1';
const base=self.registration.scope;
const absolute=s=>new URL(s,base).href;
const core=['./','index.html','style.css?v=4','app.js?v=6','journal.js','offline.js?v=6','pwa.js','course.js?v=6','terrain.js?v=4','posts.json','manifest.webmanifest','mark.svg','art/icon-192.png','art/icon-512.png','art/apple-touch-icon.png','art/maskable-512.png','art/qr.png','art/cover.webp'];
for(let i=1;i<=18;i++){
  const number=String(i).padStart(2,'0');
  core.push('art/h'+number+'.webp?v=6','art/p'+number+'.webp?v=6');
}
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(shell);
  await cache.addAll(core.map(s=>new Request(absolute(s),{cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const keys=await caches.keys();
  const upgrading=keys.some(n=>n.startsWith(shellPrefix)&&n!==shell);
  await Promise.all(keys.filter(n=>n.startsWith(shellPrefix)&&n!==shell).map(n=>caches.delete(n)));
  await self.clients.claim();
  // Refresh explicit links that older shells cannot open. Do not interrupt a round or a draft.
  if(upgrading){
    const pages=await self.clients.matchAll({type:'window'});
    // A navigation may need this worker to finish activating before it can load.
    for(const p of pages){
      if(p.url===base+'?install=1'||p.url===base+'#install'||p.url===base+'#elevation')p.navigate(p.url).catch(()=>{});
    }
  }
})()));
async function serveVideo(request){
  const hit=await (await caches.open(movies)).match(request.url,{ignoreSearch:!new URL(request.url).search});
  if(!hit)return fetch(request);
  const range=request.headers.get('range');
  if(!range)return hit;
  const blob=await hit.blob();
  const size=blob.size;
  const m=/^bytes=(\d*)-(\d*)$/i.exec(range);
  if(!m||(!m[1]&&!m[2]))return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}});
  const start=m[1]?Number(m[1]):Math.max(0,size-Number(m[2]));
  const end=m[1]&&m[2]?Math.min(Number(m[2]),size-1):size-1;
  if(start>end||start>=size)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}});
  return new Response(blob.slice(start,end+1,'video/mp4'),{status:206,headers:{
    'Content-Type':'video/mp4','Accept-Ranges':'bytes',
    'Content-Length':String(end-start+1),'Content-Range':'bytes '+start+'-'+end+'/'+size
  }});
}
async function serveStatic(request){
  const cache=await caches.open(shell);
  const key=request.mode==='navigate'?absolute('./'):request.url;
  const hit=await cache.match(key);
  if(hit&&!key.endsWith('posts.json'))return hit;
  try{
    const res=await fetch(request,hit&&key.endsWith('posts.json')&&typeof AbortSignal.timeout==='function'
      ?{signal:AbortSignal.timeout(3500)}:{});
    if(!res.ok&&hit)return hit;
    if(key.endsWith('posts.json')&&res.ok)await cache.put(key,res.clone());
    return res;
  }catch(error){
    if(hit)return hit;
    throw error;
  }
}
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET'||!req.url.startsWith(base))return;
  if(new URL(req.url).pathname.endsWith('.mp4'))event.respondWith(serveVideo(req));
  else if(core.some(s=>req.url===absolute(s)))event.respondWith(serveStatic(req));
  else if(req.mode==='navigate'&&['','index.html'].includes(new URL(req.url).pathname.slice(new URL(base).pathname.length)))event.respondWith(serveStatic(req));
});
