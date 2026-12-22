'use strict';
const libraryUI=(()=>{
  const cache=new Map();
  const published=id=>publishedCourses.find(v=>v.id===id);
  const personal=id=>notebook.localCourses().find(v=>v.id===id);
  const find=id=>published(id)||personal(id);
  const staticLinks=Array.from(document.querySelectorAll('a[href^="#"]'));
  staticLinks.forEach(a=>a.dataset.route=a.hash.slice(1));

  async function load(id){
    const c=published(id);
    if(!c){
      const saved=personal(id);
      if(!saved)throw Error('コースが見つかりません');
      return {id,personal:true,name:saved.name,shortName:saved.name,location:saved.location,tee:'白',holes:saved.holes,hasTerrain:false};
    }
    if(cache.has(id))return cache.get(id);
    const res=await fetch(guideFile(c));
    if(!res.ok)throw Error('コースを取得できません');
    const list=await res.json();
    if(list.length!==18||!list.every((h,i)=>h.n===i+1&&h.size>0&&h.starts?.length===11&&h.green&&h.tactics))throw Error('コースデータを確認してください');
    const result={...c,holes:list,hasTerrain:list.every(h=>h.terrain)};
    cache.set(id,result);return result;
  }

  function resource(url,label){
    return url?`<a target="_blank" rel="noopener" href="${escapeText(url)}">${escapeText(label)}</a>`:'';
  }
  function apply(){
    const c=course,own=!!c.personal;
    document.body.classList.toggle('personal',own);
    staticLinks.forEach(a=>a.href=linkFor(a.dataset.route));
    $('courseName').textContent=c.name;
    $('courseName').classList.toggle('long-name',!own&&c.name.length>11);
    $('teeNote').hidden=!c.teeNote;
    $('teeNote').textContent=c.teeNote||'';
    $('city').textContent=own?(c.location||'この端末のコース'):c.location;
    $('hero').style.setProperty('--cover',c.cover?'url("'+c.cover+'")':'none');
    $('specs').innerHTML=[`<b></b>${escapeText(c.tee)}ティー`,totalOf(holes,'yards')?yardsText(holes)+' Y':'',totalOf(holes,'par')?'PAR '+parText(holes):'',holes.length+' HOLES'].filter(Boolean).map(t=>'<span>'+t+'</span>').join('');
    $('heroVideo').hidden=own;$('heroPersonal').hidden=!own;
    document.querySelectorAll('.course-name').forEach(t=>{t.textContent=c.name.length>11?c.shortName:c.name;t.title=c.name});
    $('guideTitle').textContent=own?'ホール別メモ':'ホール別攻略';
    document.querySelector('.modes').hidden=own;
    $('cardHelp').textContent=own?'ホールを選ぶと、この端末にメモを残せます。':(c.teeLabel||c.tee+'ティー基準'+(c.hasTerrain?'の推定高低差':''))+'　・　冬の1Wは210〜220Y';
    $('quickScore').hidden=own;
    $('greenOverview').querySelector('span').textContent=own?'グリーンメモ':'グリーン早見表';
    $('reliefOverview').hidden=$('greenToTerrain').hidden=!c.hasTerrain;
    $('courseFoot').querySelector('a').hidden=!c.hasTerrain;
    $('courseInfo').hidden=own;
    $('paperLinks').hidden=!c.sheets;
    document.querySelectorAll('[data-sheet]').forEach(a=>{
      const path=c.sheets?.[a.dataset.sheet];
      a.hidden=!path;
      if(path)a.href=path;else a.removeAttribute('href');
    });
    $('official').hidden=!c.source;
    if(c.source)$('official').href=c.source;
    const source=resource(c.source,c.sourceName)+(c.sourceIn?'・'+resource(c.sourceIn,'IN'):'');
    document.querySelectorAll('[data-source]').forEach(t=>t.innerHTML=source);
    $('aerial').innerHTML=resource(c.aerial,'国土地理院の空中写真')||'コース図';
    $('profileMethod').textContent=c.profileMethod||'';
    const flagged=holes.filter(h=>h.terrain?.flagged).map(h=>h.n);
    $('flagSummary').textContent=flagged.length?'※ '+flagged.join('・')+'番は推定位置に注意':'';
    const slopes=holes.filter(h=>h.green?.slope).map(h=>h.n);
    const tiers=holes.filter(h=>h.green?.tiers===2).map(h=>h.n);
    const survey=c.greenSurvey;
    const detailed=holes.some(h=>h.green?.falls&&!h.green?.estimated);
    const hazards=holes.some(h=>h.green?.grassBunkers?.length||h.green?.waterSide);
    $('extraKey').hidden=!(hazards||survey||c.sheets?.greens);
    $('extraKey').querySelectorAll('[data-hazard-key]').forEach(el=>el.hidden=!hazards);
    $('surveyKey').hidden=$('surveyInfo').hidden=!survey;
    $('surveyInfo').open=false;
    $('surveySource').innerHTML=survey?
      '寸法と輪郭は国土地理院の'+resource(survey.imagery,survey.label)+'から推定。'+escapeText(survey.method)+
      ' 矢印のない部分にも起伏があります。細かな曲がりや段の境目は現地でご確認ください。<br>出典　'+
      source+'・'+resource('https://maps.gsi.go.jp/development/ichiran.html','地理院タイル')+'（空中写真・'+
      resource('https://maps.gsi.go.jp/development/hyokochi.html','標高タイル')+'を加工）':'';
    $('mapCaveat').textContent=survey?
      [slopes.length&&slopes.join('・')+'番の下り',tiers.length&&tiers.join('・')+'番の二段'].filter(Boolean).join('と')+
      'は'+survey.provider+'の案内です。ほかの下りは標高から推定しました。図を押すと拡大できます。':
      detailed?'矢印は各部の大まかな下り方向です。図を押すと拡大できます。「池・水路」には途中に水があるホールも含みます。':
      '矢印は方向を確認できた'+(slopes.length?slopes.join('・')+'番':'ホール')+'のみ。矢印がなくても起伏はあります。図を押すと拡大できます。';
    const grassLink=c.grassSource?'（'+resource(c.grassSource,c.grassSourceName||'楽天GORA')+'）':'';
    $('greenDetailSource').innerHTML=source+'を基にした模式図です。'+(survey?'幅と奥行きは空中写真からの推定値です。':detailed?'幅・奥行きは公式図の表示値です。':'')+(c.greenType?'芝は'+escapeText(c.greenType)+grassLink+'。':'')+'ピン位置や速さ、細かな傾斜は当日ご確認ください。';
    $('greens').querySelector('h1').textContent=own?'グリーンメモ':'グリーン早見表';
    $('openSave').hidden=own;
    $('downloadName').textContent=c.name;
    $('courseInfo').open=$('terrainSources').open=false;
    $('terrainTables').replaceChildren();$('greenCards').replaceChildren();
  }

  function showCourses(){
    const filter=$('courseSearch').value.toLocaleLowerCase().trim().normalize('NFKC');
    const all=[...publishedCourses,...notebook.localCourses()];
    $('searchBox').hidden=all.length<4;
    const options=all.filter(c=>(c.name+' '+c.location).toLocaleLowerCase().normalize('NFKC').includes(filter));
    $('courseList').innerHTML=options.map(c=>{
      const own=!published(c.id),selected=course.id===c.id;
      const extra=own?'端末保存':'攻略動画付き';
      return `<button class="course-option" data-course="${escapeText(c.id)}" aria-pressed="${selected}">
        ${own?'<span class="own-icon">'+icon('flag')+'</span>':'<img src="'+c.cover+'" alt="" width="78" height="67">'}
        <span><strong>${escapeText(c.name)}</strong><small>${escapeText([c.location,extra].filter(Boolean).join(' ・ '))}</small></span>
        ${icon(selected?'check':'next')}
      </button>`;
    }).join('')||'<p class="help">条件に合うコースが見つかりません。</p>';
  }
  function select(id,page){
    const dest=linkFor(page,id);
    if(location.hash===dest)routePage(true);else location.hash=dest;
  }
  document.querySelectorAll('[data-picker]').forEach(b=>b.onclick=()=>{
    $('courseSearch').value='';showCourses();$('picker').showModal();
  });
  $('courseSearch').oninput=showCourses;
  $('courseList').onclick=e=>{
    const b=e.target.closest('[data-course]');if(!b)return;
    $('picker').close();
    if(b.dataset.course===course.id)return;
    const destination=activePage==='elevation'&&!published(b.dataset.course)?'course':activePage;
    select(b.dataset.course,destination);
  };

  const form=$('courseForm'),editor=$('courseEditor');
  let editingId=null,dirty=false;
  function editorError(message){
    $('courseError').textContent=message;$('courseError').hidden=false;
    $('courseError').scrollIntoView({block:'nearest'});
  }
  function openEditor(entry){
    editingId=entry?.id||null;dirty=false;
    $('editorTitle').textContent=entry?'コースを編集':'コースを追加';
    $('nameField').value=entry?.name||'';
    $('nameField').setCustomValidity('');
    $('locationField').value=entry?.location||'';
    $('courseError').hidden=true;
    $('newHoles').innerHTML=[0,9].map(first=>`<details class="new-nine">
      <summary>${first?'IN　10〜18番':'OUT　1〜9番'}<span>距離・PAR・メモ</span></summary>
      ${Array.from({length:9},(_,i)=>{
        const n=first+i+1,h=entry?.holes[n-1];
        return `<div class="new-hole" data-editor-row="${n}">
          <strong>${num(n)}</strong>
          <label>Y<input type="number" aria-label="${n}番 白ティーのヤード" min="1" max="999" inputmode="numeric" value="${h?.yards??''}"></label>
          <label>PAR<select aria-label="${n}番 PAR"><option value="">—</option>${[3,4,5,6].map(t=>'<option '+(t===h?.par?'selected':'')+'>'+t+'</option>').join('')}</select></label>
          <textarea aria-label="${n}番 グリーンメモ" maxlength="300" rows="1" placeholder="グリーンメモ">${escapeText(h?.memo)}</textarea>
        </div>`;
      }).join('')}</details>`).join('');
    const hasRounds=entry&&notebook.hasScores(entry.id);
    $('removeCourse').hidden=!entry||hasRounds;
    $('localInfo').textContent=(hasRounds?'スコアのあるコースは削除できません。PARを変更すると過去の対パーも変わります。':'この端末だけのコースです。')+'端末を替えるときはスコア画面の「記録を書き出す」をご利用ください。';
    editor.showModal();form.querySelector('.dialog-body').scrollTop=0;
  }
  function cancelEditor(){
    if(!dirty||confirm('入力した変更を破棄して閉じますか？'))editor.close();
  }
  editor.oncancel=e=>{e.preventDefault();cancelEditor()};
  $('cancelCourse').onclick=$('cancelEditCourse').onclick=cancelEditor;
  $('newCourse').onclick=()=>{$('picker').close();openEditor()};
  $('editCourse').onclick=()=>openEditor(personal(course.id));
  form.oninput=()=>{dirty=true;$('nameField').setCustomValidity('');$('courseError').hidden=true};
  form.addEventListener('invalid',e=>{const d=e.target.closest('details');if(d)d.open=true},true);
  form.onsubmit=e=>{
    e.preventDefault();
    const name=$('nameField').value.trim(),location=$('locationField').value.trim();
    function nameError(msg){$('nameField').setCustomValidity(msg);$('nameField').reportValidity()}
    if(!name)return nameError('コース名を入力してください。');
    if([...publishedCourses,...notebook.localCourses()].some(c=>c.id!==editingId&&c.name.normalize('NFKC')===name.normalize('NFKC'))){
      return nameError('同じ名前のコースがあります。コース名や地域名で区別してください。');
    }
    const list=[...form.querySelectorAll('[data-editor-row]')].map(row=>({
      n:Number(row.dataset.editorRow),par:Number(row.querySelector('select').value)||null,
      yards:row.querySelector('input').valueAsNumber||null,memo:row.querySelector('textarea').value.trim()
    }));
    const id=editingId||'my-'+Array.from(crypto.getRandomValues(new Uint32Array(3)),v=>v.toString(36)).join('-');
    if(!notebook.savePersonal({id,name,location,holes:list}))return editorError('コースを保存できませんでした。端末の空き容量をご確認ください。');
    dirty=false;editor.close();select(id,'course');
    toast(editingId?'コースの変更を保存しました':'この端末にコースを追加しました');
  };
  $('removeCourse').onclick=()=>{
    const item=personal(editingId);
    if(!item||notebook.hasScores(item.id))return;
    if(!confirm('この端末の「'+item.name+'」とグリーンメモを削除しますか？'))return;
    if(!notebook.savePersonal(item,true))return;
    editor.close();select(primaryCourse,'course');toast('コースを削除しました');
  };

  let jump='guide',resume=false;
  document.querySelectorAll('[data-choose]').forEach(b=>b.onclick=()=>{
    const choices=allowedModes(holes[0]);
    jump=player.open?mode:activePage==='greens'?'green':activePage==='elevation'?'terrain':choices[0][0];
    resume=player.open&&!movie.paused;if(resume)movie.pause();
    $('openModes').hidden=choices.length===1;
    $('openModes').innerHTML=choices.map(([id,t])=>`<button data-openmode="${id}" aria-pressed="${id===jump}">${t}</button>`).join('');
    $('holeNumbers').innerHTML=[0,9].map(i=>`<div><h3>${i?'IN':'OUT'}</h3><div class="number-grid">${holes.slice(i,i+9).map(h=>
      `<button aria-label="${h.n}番" data-jump="${h.n}" ${player.open&&current===h.n?'aria-current="true"':''}><strong>${num(h.n)}</strong><small>${h.yards?h.yards+' Y':'—'}</small></button>`).join('')}</div></div>`).join('');
    $('chooseHole').showModal();$('chooseHole').querySelector('.dialog-body').scrollTop=0;
  });
  $('openModes').onclick=e=>{
    const b=e.target.closest('[data-openmode]');if(!b)return;
    jump=b.dataset.openmode;
    for(const el of $('openModes').children)el.setAttribute('aria-pressed',el===b);
  };
  $('holeNumbers').onclick=e=>{
    const b=e.target.closest('[data-jump]');if(!b)return;
    resume=false;$('chooseHole').close();
    const n=Number(b.dataset.jump);
    if(!player.open&&activePage==='course')switchNine(n>9?1:0);
    openHole(n,false,jump==='guide',false,jump);
  };
  $('chooseHole').addEventListener('close',()=>{if(resume&&player.open&&mode==='guide')tryPlay();resume=false});
  return {find,load,apply};
})();
