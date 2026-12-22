'use strict';
const notebook=(()=>{
const today=()=>{const d=new Date();return [d.getFullYear(),num(d.getMonth()+1),num(d.getDate())].join('-')};
const empty=()=>({rounds:{},notes:[],clubs:['1W','3W','5W','UT','5I','6I','7I','8I','9I','PW','AW','SW'].map((name,i)=>[name,'',i?'':'210〜220'])});
let data=read('records',empty());
let day=today(),editing=null,rounds={},pendingHole=0;
function recordsFor(id){
  if(id===primaryCourse)return data.rounds;
  data.otherRounds??={};
  return data.otherRounds[id]??={};
}
function greenText(n){
  if(course.personal)return course.holes[n-1].memo||'';
  return data.greens?.[course.id]?.[n]||'';
}
function setGreenText(n,note){
  if(course.personal)course.holes[n-1].memo=note;
  else{
    data.greens??={};data.greens[course.id]??={};
    if(note)data.greens[course.id][n]=note;
    else delete data.greens[course.id][n];
  }
  persist();
}
function savePersonal(entry,remove=false){
  const list=data.personal||[],prev=list.findIndex(c=>c.id===entry.id);
  const next=remove?list.filter(c=>c.id!==entry.id):prev===-1?[...list,entry]:list.map(c=>c.id===entry.id?entry:c);
  const updated={...data,personal:next};
  if(remove&&data.otherRounds){
    updated.otherRounds={...data.otherRounds};delete updated.otherRounds[entry.id];
  }
  if(!save('records',updated))return false;
  data=updated;return true;
}
$('roundDate').value=$('noteDate').value=day;
function persist(){return save('records',data)}
function totals(round,from=0,to=18){
  const arr=round.rows.slice(from,to);
  const scores=arr.filter(r=>r[0]!==null);
  const played=scores.length;
  const sum=scores.reduce((s,r)=>s+r[0],0);
  const par=arr.reduce((s,r,i)=>s+(r[0]===null?0:holes[from+i].par),0);
  const putts=arr.reduce((s,r)=>s+(r[1]??0),0);
  const errors=arr.filter(r=>r[2]).length;
  const parKnown=arr.every((r,i)=>r[0]===null||!!holes[from+i].par);
  return {played,sum,par,putts,errors,parKnown};
}
function drawScorecard(){
  $('tables').innerHTML=[0,1].map(nine=>`
    <table><caption>${nine?'IN　10–18':'OUT　1–9'}</caption>
    <thead><tr><th>H</th><th>Y</th><th>PAR</th><th>打数</th><th>パット</th><th>ダフリ</th></tr></thead>
    <tbody>${holes.slice(nine*9,nine*9+9).map(h=>`<tr>
      <td><button class="scorebtn" data-play="${h.n}" aria-label="${h.n}番のホール情報を開く" title="${h.n}番のホール情報を開く">${h.n}</button></td><td>${h.yards??'—'}</td><td>${h.par??'—'}</td>
      ${['打数','パット','ダフリ'].map((label,k)=>`<td><input data-row="${h.n-1}" data-col="${k}" aria-label="${h.n}番 ${label}" ${k===2?'type="checkbox"':'type="number" inputmode="numeric" step="1" max="99" min="'+(k===0?'1':'0')+'"'}></td>`).join('')}
    </tr>`).join('')}</tbody>
    <tfoot id="half${nine}"></tfoot></table>`).join('');
  $('tables').querySelectorAll('[data-play]').forEach(b=>b.onclick=()=>openHole(Number(b.dataset.play),false,false,false,'green'));
}
function newRound(){return {rows:Array.from({length:18},()=>[null,null,false]),reflection:''}}
function updatePast(){
  $('pastRounds').replaceChildren(new Option('日付を選択',''));
  Object.keys(rounds).sort().reverse().forEach(date=>{
    const t=totals(rounds[date]);
    $('pastRounds').add(new Option(date+'　'+(t.played===18?t.sum:t.played+'H'),date));
  });
  $('pastRounds').value=rounds[day]?day:'';
}
function showTotals(){
  const round=rounds[day]||newRound();
  const t=totals(round);
  const values=[['入力済み',t.played+'/18'],['打数',t.sum||'–'],['対パー',t.played&&t.parKnown?(t.sum===t.par?'E':(t.sum>t.par?'+':'')+(t.sum-t.par)):'–'],['パット',t.putts],['ダフリ',t.errors+'H']];
  $('tally').innerHTML=values.map(([k,v])=>'<div><strong>'+v+'</strong>'+k+'</div>').join('');
  [0,1].forEach(i=>{
    const v=totals(round,i*9,i*9+9);
    const half=holes.slice(i*9,i*9+9);
    $('half'+i).innerHTML='<tr><td>計</td><td>'+yardsText(half)+'</td><td>'+parText(half)+'</td><td>'+(v.sum||'–')+'</td><td>'+v.putts+'</td><td>'+v.errors+'</td></tr>';
  });
  updatePast();
}
function loadRound(date){
  day=date||today();$('roundDate').value=day;
  const round=rounds[day]||newRound();
  document.querySelectorAll('[data-row]').forEach(input=>{
    const value=round.rows[input.dataset.row][input.dataset.col];
    if(input.type==='checkbox')input.checked=value;else input.value=value??'';
    input.setCustomValidity('');
  });
  $('reflection').value=round.reflection;
  showTotals();
}
$('roundDate').onchange=e=>loadRound(e.target.value);
$('pastRounds').onchange=e=>{if(e.target.value)loadRound(e.target.value)};
function storeRound(){
  const round=newRound();
  round.reflection=$('reflection').value;
  document.querySelectorAll('[data-row]').forEach(input=>{
    const i=Number(input.dataset.row),k=Number(input.dataset.col);
    input.setCustomValidity('');
    if(k===2)round.rows[i][k]=input.checked;
    else if(input.value!==''&&input.validity.valid){
      if(k===1&&round.rows[i][0]!==null&&input.valueAsNumber>round.rows[i][0])input.setCustomValidity('パット数が打数を超えています');
      else round.rows[i][k]=input.valueAsNumber;
    }
  });
  if(!round.reflection&&round.rows.every(r=>r[0]===null&&r[1]===null&&!r[2]))delete rounds[day];
  else rounds[day]=round;
  showTotals();persist();
}
$('tables').oninput=storeRound;
$('tables').onchange=e=>e.target.reportValidity();
$('reflection').oninput=storeRound;
$('export').onclick=()=>{
  if($('tables').querySelector('input:invalid')){$('tables').querySelector('input:invalid').reportValidity();return}
  const round=rounds[day]||newRound();
  const csvCell=s=>{
    const v=/^[=+@\-\t\r]/.test(s)?"'"+s:s;
    return /[,\n"\r]/.test(v)?'"'+v.replaceAll('"','""')+'"':v;
  };
  const lines=holes.map((h,i)=>[day,csvCell(course.name),course.tee,h.n,h.yards,h.par,round.rows[i][0],round.rows[i][1],Number(round.rows[i][2])].join(','));
  fileDownload('\uFEFF日付,コース,ティー,ホール,ヤード,PAR,打数,パット,ダフリあり\r\n'+lines.join('\r\n'),'text/csv;charset=utf-8',day+'-'+course.id+'.csv');
};
function drawClubs(){
  const holder=$('clubs');
  holder.innerHTML='<table><thead><tr><th>クラブ</th><th>キャリー</th><th>ラン込み</th><th></th></tr></thead><tbody></tbody></table>';
  const target=holder.querySelector('tbody');
  data.clubs.forEach((row,i)=>{
    const tr=target.insertRow();
    row.forEach((x,j)=>{
      const input=document.createElement('input');input.maxLength=24;input.value=x;
      input.setAttribute('aria-label',(i+1)+'行 '+['クラブ','キャリー','ラン込み'][j]);
      input.oninput=()=>{row[j]=input.value;persist()};
      tr.insertCell().append(input);
    });
    const b=document.createElement('button');b.className='close';b.innerHTML=icon('x');
    b.setAttribute('aria-label',(row[0]||i+1+'行')+'を削除');
    b.onclick=()=>{if(!row.some(Boolean)||confirm('このクラブの行を削除しますか？')){data.clubs.splice(i,1);persist();drawClubs()}};
    tr.insertCell().append(b);
  });
}
$('clubAdd').onclick=()=>{
  data.clubs.push(['','','']);drawClubs();persist();
  $('clubs').querySelector('tbody tr:last-child input').focus();
};
function textElement(tag,content){const el=document.createElement(tag);el.textContent=content;return el}
function article(note,isDraft=false){
  const el=document.createElement('article');el.className='post';
  el.append(textElement('span',note.category+(note.date?'　'+note.date:'')),textElement(isDraft?'h3':'h2',note.title),textElement('p',note.body));
  return el;
}
fetch('posts.json',{cache:'no-cache'}).then(r=>r.json()).then(posts=>{
  for(const post of posts)$('posts').append(article(post));
}).catch(()=>{$('posts').textContent='記事を読み込めませんでした。通信状態を確認してもう一度お試しください。'});
function resetNote(){
  editing=null;$('noteForm').reset();$('noteDate').value=today();$('writeButton').textContent='メモを保存';$('cancelEdit').hidden=true;
}
function showNotes(){
  $('myNotes').replaceChildren();
  for(const note of [...data.notes].sort((a,b)=>b.date.localeCompare(a.date))){
    const el=article(note,true),buttons=document.createElement('div');buttons.className='inline';
    const action=(label,fn)=>{const b=textElement('button',label);b.className='more';b.onclick=fn;buttons.append(b)};
    action('編集',()=>{
      editing=note;$('noteDate').value=note.date;$('kind').value=note.category;
      $('noteTitle').value=note.title;$('bodyText').value=note.body;
      $('writeButton').textContent='変更を保存';$('cancelEdit').hidden=false;$('noteTitle').focus();
    });
    action('掲載用にコピー',()=>copyText('\n'+JSON.stringify(note,null,2)+',\n'));
    action('削除',()=>{
      if(!confirm('このメモを削除しますか？'))return;
      if(editing===note)resetNote();
      data.notes=data.notes.filter(i=>i!==note);persist();showNotes();
    });
    el.append(buttons);$('myNotes').append(el);
  }
}
$('cancelEdit').onclick=resetNote;
$('noteForm').onsubmit=e=>{
  e.preventDefault();
  const note={date:$('noteDate').value,category:$('kind').value,title:$('noteTitle').value.trim(),body:$('bodyText').value.trim()};
  if(!note.title||!note.body){toast('タイトルと本文を入力してください');return}
  const previous=data.notes;
  data.notes=editing?data.notes.map(n=>n===editing?note:n):[note,...data.notes];
  if(persist()){showNotes();resetNote();toast('このブラウザにメモを保存しました')}
  else data.notes=previous;
};
$('backupSave').onclick=()=>fileDownload(JSON.stringify({format:'golf-journal-v2',data},null,2),'application/json','golf-'+today()+'.json');
$('backupOpen').onclick=()=>$('backupFile').click();
const dateOk=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s);
const isCourseId=s=>typeof s==='string'&&/^[a-z0-9][a-z0-9-]{0,79}$/.test(s)&&!Object.hasOwn(Object.prototype,s);
const str=x=>typeof x==='string';
const dict=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
function validRounds(set){
  return dict(set)&&Object.entries(set).every(([day,round])=>dateOk(day)&&round&&str(round.reflection)
    &&Array.isArray(round.rows)&&round.rows.length===18&&round.rows.every(r=>Array.isArray(r)&&r.length===3
    &&[0,1].every(i=>r[i]===null||(Number.isInteger(r[i])&&r[i]>=1-i&&r[i]<=99))&&typeof r[2]==='boolean'));
}
function validPersonal(c){
  const fits=(n,min,max)=>n===null||(Number.isInteger(n)&&n>=min&&n<=max);
  return c&&isCourseId(c.id)&&c.id.startsWith('my-')&&str(c.name)&&c.name.trim()&&c.name.length<=48
    &&str(c.location)&&c.location.length<=40&&Array.isArray(c.holes)&&c.holes.length===18
    &&c.holes.every((h,i)=>h&&h.n===i+1&&fits(h.par,3,6)&&fits(h.yards,1,999)&&str(h.memo)&&h.memo.length<=300);
}
function valid(d){
  return dict(d)&&Array.isArray(d.notes)&&Array.isArray(d.clubs)&&validRounds(d.rounds)
    &&d.notes.every(n=>n&&dateOk(n.date)&&[n.category,n.body,n.title].every(str))
    &&d.clubs.every(c=>Array.isArray(c)&&c.length===3&&c.every(str))
    &&(d.personal===undefined||Array.isArray(d.personal)&&d.personal.every(validPersonal)
      &&new Set(d.personal.map(c=>c.id)).size===d.personal.length)
    &&(d.otherRounds===undefined||dict(d.otherRounds)&&Object.entries(d.otherRounds).every(([id,set])=>isCourseId(id)&&validRounds(set)))
    &&(d.greens===undefined||dict(d.greens)&&Object.entries(d.greens).every(([id,notes])=>isCourseId(id)&&dict(notes)
      &&Object.entries(notes).every(([n,t])=>/^(?:[1-9]|1[0-8])$/.test(n)&&str(t)&&t.length<=300)));
}
$('backupFile').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  try{
    if(file.size>10_000_000)throw Error();
    const v=JSON.parse(await file.text());
    if(!['golf-journal-v1','golf-journal-v2'].includes(v.format)||!valid(v.data))throw Error();
    // 端末コースからは編集フォームで扱う値だけを復元する。
    if(v.data.personal)v.data.personal=v.data.personal.map(({id,name,location,holes})=>({
      id,name,location,holes:holes.map(({n,par,yards,memo})=>({n,par,yards,memo}))
    }));
    if(!confirm('この端末の全コースの記録と追加コース、メモ、クラブをファイルの内容で置き換えますか？'))return;
    if(!save('records',v.data))return;
    data=v.data;resetNote();drawClubs();showNotes();
    await routePage(true);loadRound(Object.keys(rounds).sort().pop());toast('記録を読み込みました');
  }catch{toast('この手帖で書き出したJSONファイルを選んでください。',true)}
  finally{e.target.value=''}
};
function activate(){
  rounds=recordsFor(course.id);
  $('roundMeta').textContent=course.tee+'ティー　・　'+yardsText(holes)+' Y　・　PAR '+parText(holes);
  drawScorecard();loadRound(day);
}
function resumeScore(){
  if(!pendingHole)return;
  const id=pendingHole-1;pendingHole=0;
  requestAnimationFrame(()=>{
    const input=$('tables').querySelector('[data-row="'+id+'"][data-col="0"]');
    input?.scrollIntoView({block:'center'});input?.focus({preventScroll:true});
  });
}
drawClubs();showNotes();
return {activate,greenText,setGreenText,savePersonal,resumeScore,focusHole:n=>{pendingHole=n},
  localCourses:()=>data.personal||[],hasScores:id=>Object.keys(data.otherRounds?.[id]||{}).length>0};
})();
