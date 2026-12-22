'use strict';
importScripts('./course.js?v=13');
// このサイト専用のキャッシュ。他のGitHub Pagesプロジェクトには触れない。
const shellPrefix='mgj-journal-shell-';
const ownShell=n=>n.startsWith(shellPrefix)||n.startsWith('mgj-kishigawa-shell-');
const shell=shellPrefix+'14';
const base=self.registration.scope;
const absolute=s=>new URL(s,base).href;
const core=[...new Set([
  './','index.html','style.css?v=7','guide.css?v=12','tactics.css?v=1','tactics.js?v=1','app.js?v=13','journal.js?v=7','offline.js?v=8','pwa.js?v=9',
  'course.js?v=13','library.js?v=13','terrain.js?v=7','green-map.js?v=12',
  'posts.json','manifest.webmanifest','mark.svg','art/icon-192.png','art/icon-512.png',
  'art/apple-touch-icon.png','art/maskable-512.png','art/qr.png',
  ...publishedCourses.flatMap(c=>[guideFile(c),c.cover,...courseAssets(c),...Object.values(c.qr||{}),...Object.values(c.sheets||{})])
])];
const paths=new Set(core.map(absolute));
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(shell);
  await cache.addAll(core.map(s=>new Request(absolute(s),{cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const keys=await caches.keys();
  const upgrading=keys.some(n=>ownShell(n)&&n!==shell);
  await Promise.all(keys.filter(n=>ownShell(n)&&n!==shell).map(n=>caches.delete(n)));
  await self.clients.claim();
  // Refresh explicit links that older shells cannot open. Do not interrupt a round or a draft.
  if(upgrading){
    const pages=await self.clients.matchAll({type:'window'});
    // A navigation may need this worker to finish activating before it can load.
    for(const p of pages){
      const target=new URL(p.url);
      const courseLink=target.pathname===new URL(base).pathname&&publishedCourses.some(c=>c.id===target.searchParams.get('course'));
      if(courseLink||p.url===base+'?install=1'||p.url===base+'#install'||p.url===base+'#elevation'||p.url===base+'#greens'||p.url.startsWith(base+'#green-')||p.url.startsWith(base+'#profile-'))p.navigate(p.url).catch(()=>{});
    }
  }
})()));
async function serveVideo(request){
  const course=publishedCourses.find(c=>request.url.startsWith(absolute(c.media)));
  if(!course)return fetch(request);
  const hit=await (await caches.open(movieStore(course))).match(request.url,{ignoreSearch:!new URL(request.url).search});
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
  // A PDF or QR opened directly must keep its own cached content and MIME type.
  const key=request.mode==='navigate'&&!paths.has(request.url)?absolute('./'):request.url;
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
  else if(paths.has(req.url))event.respondWith(serveStatic(req));
  else if(req.mode==='navigate'&&['','index.html'].includes(new URL(req.url).pathname.slice(new URL(base).pathname.length)))event.respondWith(serveStatic(req));
});
