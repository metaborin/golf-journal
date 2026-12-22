/* Run from any directory with Node. Read-only preflight for the GitHub Pages files. */
import {readFileSync, statSync, openSync, readSync, closeSync} from 'node:fs';
import {strict as assert} from 'node:assert';
import {runInNewContext} from 'node:vm';

const root=new URL('../',import.meta.url);
function file(path){
  const url=new URL(path,root);
  assert(url.href.startsWith(root.href), 'Outside the site: '+path);
  url.search='';url.hash='';
  return url;
}
const read=path=>readFileSync(file(path),'utf8');
const js=read('course.js')+'\n'+read('green-map.js');
const {courses,guideFile,artFile,clipFile,greenMap}=runInNewContext(js+'\n;({courses:publishedCourses,guideFile,artFile,clipFile,greenMap})');
const index=read('index.html'),sw=read('sw.js');
const checkTerms=(copy,label)=>assert.doesNotMatch(copy,/砂|すな(?:ごえ|越え|[のをがにへと])/,label+' バンカーの表記を確認してください');
for(const path of ['index.html','tactics.js'])checkTerms(read(path),path);
assert.equal(courses[0]?.id,'kishigawa','Keep the old hash links and record IDs stable');
const used=new Set(),prefixes=new Set();
function checkMedia(path,expected,h){
  const bytes=statSync(file(path)).size;
  assert(bytes>0&&bytes<100*1024*1024,'File size: '+path);
  if(expected===undefined)return;
  assert.equal(bytes,expected,path+' offline download size');
  const fd=openSync(file(path),'r');
  try{
    const chunk=Buffer.alloc(Math.min(bytes,1000000));
    readSync(fd,chunk,0,chunk.length,0);
    assert(chunk.includes('ftyp')&&chunk.indexOf('moov')>0&&chunk.indexOf('moov')<chunk.indexOf('mdat'),path+' needs faststart');
    assert(chunk.includes('avc1')&&chunk.includes('mp4a'),path+' video and audio');
    if(h){
      // Compare the embedded chapter table and presentation duration with the seek buttons.
      const head=chunk.indexOf('mvhd'), table=chunk.indexOf('chpl');
      assert(head>0&&chunk[head+4]===0&&table>0&&chunk[table+4]===1,path+' missing movie or chapter header');
      const seconds=chunk.readUInt32BE(head+20)/chunk.readUInt32BE(head+16);
      assert(Math.abs(seconds-h.duration)<.05,path+' duration mismatch');
      assert.equal(chunk[table+12],h.starts.length,path+' chapter count');
      const labels=['狙いと逃げ道','安全策','標準策','積極策'];
      let pos=table+13;
      for(const [i,start] of h.starts.entries()){
        const at=Number(chunk.readBigUInt64BE(pos))/1e7;
        assert(Math.abs(start-at)<.002,path+' chapter '+i+' starts at '+at);
        const len=chunk[pos+8],title=chunk.toString('utf8',pos+9,pos+9+len);
        if(i>=7)assert.equal(title,labels[i-7],path+' chapter '+i);
        pos+=9+len;
      }
    }
  }finally{closeSync(fd)}
}
for(const [,path] of index.matchAll(/(?:src|href)="([^"]+\.(?:css|js)\?v=\d+)"/g)){
  checkMedia(path);assert(sw.includes("'"+path+"'"),path+' must be precached');
}
for(const c of courses){
  const id=c.id;
  assert(/^[a-z0-9][a-z0-9-]{0,79}$/.test(id)&&!id.startsWith('my-')&&!Object.hasOwn(Object.prototype,id)&&!used.has(id),'Invalid or duplicate course id: '+id);
  used.add(id);
  for(const prop of ['name','shortName','location','tee','cover','images','media','source','sourceName'])assert(c[prop],id+' missing '+prop);
  assert(!prefixes.has(c.media)&&![...prefixes].some(p=>p.startsWith(c.media)||c.media.startsWith(p)),'Choose independent video paths for '+id);
  prefixes.add(c.media);
  assert(Number.isInteger(c.version)&&c.version>0,id+' invalid version');
  checkMedia(c.cover);
  for(const target of Object.values(c.qr||{}))checkMedia(target);
  for(const target of Object.values(c.sheets||{})){
    checkMedia(target);
    const pdf=readFileSync(file(target));
    assert(pdf.subarray(0,5).equals(Buffer.from('%PDF-'))&&pdf.includes('%%EOF'),target+' invalid PDF');
  }
  const list=JSON.parse(read(guideFile(c)));
  assert.equal(list.length,18,id);
  const distances=[0,0],pars=[0,0];
  let bytes=0;
  for(const [i,h] of list.entries()){
    const label=id+' / '+(i+1);
    checkTerms(JSON.stringify(h),label);
    assert.equal(h.n,i+1,label);
    assert([3,4,5,6].includes(h.par)&&Number.isInteger(h.yards)&&h.yards>0,label+' invalid par or distance');
    assert(h.name&&h.plan&&h.note&&h.iron,label+' missing shot guide');
    assert(h.steps.length===3&&h.steps.every(a=>a.length===3&&a.every(v=>typeof v==='string'&&v)),label+' missing stage');
    assert(h.starts.length===11&&h.starts[0]===0&&h.starts.every((n,i)=>Number.isFinite(n)&&n<h.duration&&(!i||n>h.starts[i-1])),label+' invalid chapter times');
    const tactics=h.tactics, text=s=>typeof s==='string'&&s.trim().length>0;
    assert(tactics&&text(tactics.focus)&&text(tactics.recover),label+' missing shot focus or recovery');
    const zones=tactics.zones;
    assert(zones.length===3&&zones.every(([s,x,y])=>text(s)&&Number.isFinite(x)&&x>=0&&x<864&&Number.isFinite(y)&&y>=0&&y<810),label+' invalid aim, acceptable miss or hazard');
    assert.equal(new Set(zones.map(z=>z[0])).size,3,label+' duplicate targets');
    const choices=['safe','standard','attack'].map(k=>tactics[k]);
    assert(choices.every(pair=>Array.isArray(pair)&&pair.length===2&&pair.every(text)),label+' missing condition or action');
    assert.equal(new Set(choices.map(pair=>pair[1])).size,3,label+' identical decisions');
    const g=h.green;
    assert(g.title&&g.aim&&g.fact&&g.outline.length===3&&g.outline.every(Number.isFinite),label+' invalid green');
    assert(g.bunkers.every(b=>b.length===5&&b.every(Number.isFinite)&&b[2]>0&&b[3]>0),label+' bunker shape');
    assert(!g.slope||['front','back','diagonal'].includes(g.slope),label+' check slope');
    assert(!g.tiers||[2,3].includes(g.tiers),label+' check tiers');
    if(g.falls){
      assert(!g.slope&&g.falls.length>0&&g.falls.every(p=>p.length===3&&p.every(Number.isFinite)&&p[0]>=0&&p[0]<=150&&p[1]>=0&&p[1]<=115),label+' slope vectors');
    }
    if(g.estimated){
      assert(c.greenSurvey?.provider&&c.greenSurvey?.imagery&&c.greenSurvey?.method&&c.greenSurvey?.label,label+' missing green sources');
      assert(g.width&&g.depth&&(g.slope||g.falls?.length),label+' incomplete green estimate');
    }
    if(g.rim){
      assert(g.rim.length>=4&&g.rim.every(p=>p.length===2&&p.every(v=>Number.isFinite(v)&&Math.abs(v)<=1)),label+' footprint');
      assert(Math.abs(g.outline[0]/g.outline[1]-g.width/g.depth)<.02,label+' green proportions');
    }
    if(g.width||g.depth)assert([g.width,g.depth].every(n=>Number.isFinite(n)&&n>0),label+' dimensions');
    if(g.grassBunkers)assert(g.grassBunkers.every(b=>b.length===5&&b.every(Number.isFinite)&&b[2]>0&&b[3]>0),label+' grass bunkers');
    if(g.waterSide)assert(g.waterPlay&&['front','left','beach'].includes(g.waterSide),label+' water hazard');
    assert(!/NaN|undefined|Infinity/.test(greenMap(g,h.n)),label+' SVG');
    if(h.terrain){
      const t=h.terrain;
      assert(t.trackY>0&&Number.isFinite(t.green)&&Number.isFinite(t.heights[0])&&t.heights.every(y=>y===null||Number.isFinite(y)),label+' heights');
      assert(Math.abs(t.trackY-t.heights.length*5)<=5.1,label+' check 5Y samples');
      if(t.planY)assert(t.planY%5===0&&Number.isFinite(t.heights[t.planY/5]),label+' carry point');
    }
    checkMedia(artFile(c,'h',h.n));checkMedia(artFile(c,'p',h.n));
    const mapPath=artFile(c,'t',h.n);
    checkMedia(mapPath);
    assert(readFileSync(file(mapPath)).subarray(8,12).equals(Buffer.from('WEBP')),label+' decision diagram');
    assert(Number.isInteger(h.size),label+' byte count');checkMedia(clipFile(c,h),h.size,h);
    distances[Math.floor(i/9)]+=h.yards;pars[Math.floor(i/9)]+=h.par;bytes+=h.size;
  }
  if(id==='kishigawa'){
    assert.deepEqual(distances,[2945,3152]);
    assert(list.every(h=>h.green.estimated===true&&h.green.rim&&h.terrain));
    assert.equal(list.filter(h=>h.green.falls?.length>=3).length,14);
    assert.deepEqual([list[15].green.width,list[15].green.depth],[36,19]);
    assert(list[8].green.falls.every(a=>a[2]>90&&a[2]<180));
    assert(c.sheets?.greens&&c.sheets?.elevation);
    assert.deepEqual(pars,[36,36]);
    assert.deepEqual(list.filter(h=>h.green.slope).map(h=>[h.n,h.green.slope]),[[2,'front'],[4,'back'],[7,'diagonal'],[17,'front']]);
    assert.deepEqual(list.filter(h=>h.green.tiers===2).map(h=>h.n),[12]);
  }
  if(id==='inami'){
    assert.deepEqual(distances,[2908,2970]);
    assert.deepEqual(pars,[36,36]);
    assert(list.every(h=>!h.green.estimated&&h.green.falls?.length===4&&h.green.width&&h.green.depth&&h.terrain));
    assert(list.every(h=>h.par===3?h.par3Cue&&!h.terrain.planY:[210,215,220].every(y=>Number.isFinite(h.terrain.heights[y/5]))));
    assert.deepEqual(list.filter(h=>h.terrain.planY&&h.terrain.planY!==215).map(h=>[h.n,h.terrain.planY]),[[4,190],[5,185],[18,180]]);
    assert.deepEqual(list.filter(h=>h.terrain.heights.includes(null)).map(h=>h.n),[11,16]);
    assert.equal(list[4].green.tiers,3);
    assert(list[12].green.falls.every(a=>Math.cos(a[2]*Math.PI/180)<0));
    assert.deepEqual([list[14].green.width,list[14].green.depth],[68,27]);
    assert.deepEqual(list.filter(h=>h.green.waterPlay).map(h=>h.n),[2,9,10,11,12,15,16,18]);
    for(const name of ['course','greens','elevation'])checkMedia(c.images+name+'-qr.png');
  }
  assert.equal(new Set(list.map(h=>h.tactics.recover)).size,18,id+' review duplicate recoveries');
  assert.equal(new Set(list.map(h=>JSON.stringify([h.tactics.safe,h.tactics.standard,h.tactics.attack]))).size,18,id+' duplicate hole plans');
  console.log(c.name,distances.join(' + ')+' Y','PAR '+pars.join(' + '),'18 videos, 198 chapters, 54 decisions, 18 risk maps, 18 greens, '+bytes+' bytes');
}
