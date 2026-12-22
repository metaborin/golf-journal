'use strict';
// Each track samples the estimated route every 5Y. Elevations are stored in cm.
// Never interpolate missing ground in a water crossing. Only the end point is off-grid.
const terrainGuide=(()=>{
  const presets=[210,215,220];
  let drive=215;
  const fmt=v=>(v/100).toFixed(1);
  const diff=(a,b)=>Math.sign(b-a)*Math.round(Math.abs(b-a)/100);
  const signed=d=>d===0?'±0m':(d>0?'＋':'−')+Math.abs(d)+'m';
  const color=d=>d===0?'level':d>0?'rise':'fall';
  const word=d=>d===0?'ほぼ同じ高さ':(d>0?'上り':'下り')+' 約'+Math.abs(d)+'m';
  const total=t=>diff(t.heights[0],t.green);
  const toGo=(t,y)=>diff(t.heights[y/5],t.green);
  const signMarkup=d=>`<b class="${color(d)}">${signed(d)}</b>`;
  const label=h=>'推定 '+word(total(h.terrain))+(h.terrain.flagged?'　位置に注意':'');
  const card=({terrain:t})=>`<span class="hole-grade">推定 <b class="${color(total(t))}">${word(total(t))}</b>${t.flagged?'<em>位置注意</em>':''}</span>`;

  function profile(h,y,small=false){
    const t=h.terrain;
    const values=t.heights.concat(t.green).filter(v=>v!==null);
    const smallest=Math.min(...values),largest=Math.max(...values);
    const unit=[500,1000,1500,2000,2500].find(u=>largest-smallest<=u*3.1)||Math.ceil((largest-smallest)/3000)*1000;
    const low=Math.floor((smallest-150)/unit)*unit;
    const high=Math.max(low+unit*2,Math.ceil((largest+150)/unit)*unit);
    const [left,right,top,bottom]=small?[1,99,4,34]:[43,337,19,119];
    const xAt=d=>left+(right-left)*d/t.trackY;
    const yAt=z=>top+(bottom-top)*(high-z)/(high-low);
    const val=v=>Math.round(v*10)/10;
    let shapes='',run=[];
    function endRun(){
      if(run.length>1){
        const path='M'+run.map(([a,b])=>val(a)+' '+val(b)).join(' L');
        shapes+=`<path d="${path} V${bottom} H${val(run[0][0])} Z" fill="#cce1bd"/><path d="${path}" stroke="#226143" fill="none" stroke-width="${small?2.3:2.7}" stroke-linejoin="round" stroke-linecap="round"/>`;
      }
      run=[];
    }
    t.heights.forEach((v,i)=>{if(v===null)endRun();else run.push([xAt(i*5),yAt(v)])});
    run.push([right,yAt(t.green)]);endRun();
    if(small)return `<svg class="mini-track" aria-hidden="true" viewBox="0 0 100 38">${shapes}</svg>`;
    let ticks='';
    for(let z=low;z<=high;z+=unit){
      const b=val(yAt(z));
      ticks+=`<path d="M${left} ${b} H${right}" stroke="#c0cec1" stroke-width=".8"/><text x="35" y="${b+4}" text-anchor="end" class="tick">${z/100}m</text>`;
    }
    const ty=val(yAt(t.heights[0])),gy=val(yAt(t.green));
    const x=y?val(xAt(y)):0;
    const tx=Math.min(248,Math.max(110,x));
    const mid=y?`<path stroke="#21503e" stroke-width="1.4" stroke-dasharray="4 4" d="M${x} ${top}V${bottom}"/>
      <circle cx="${x}" cy="${val(yAt(t.heights[y/5]))}" r="6.4" fill="#ffce63" stroke="#143f32" stroke-width="2.4"/>
      <text x="${tx}" y="140">${y}Y地点</text><text x="${tx}" y="158" class="point-z">${fmt(t.heights[y/5])}m</text>`:'';
    const dots=`<circle cx="${left}" cy="${ty}" r="4" stroke="#164738" fill="#fbfaf3" stroke-width="2.2"/>
      <path d="M337 ${gy-3}v-20" stroke="#133f32" stroke-width="1.6"/>
      <path fill="#c44d29" d="M338 ${gy-23}l12 5-12 5Z"/>
      <circle cx="337" cy="${gy}" r="4" stroke="#164738" fill="#fbfaf3" stroke-width="2.2"/>`;
    const alt=`${h.n}番の推定断面。白ティー約${fmt(t.heights[0])}m、${y?y+'ヤード地点約'+fmt(t.heights[y/5])+'m、':''}グリーン中央約${fmt(t.green)}m。`;
    return `<svg class="big-track" role="img" aria-label="${alt}" viewBox="0 -6 358 172">
      <title>${alt}</title>${ticks}${shapes}${dots}
      <g text-anchor="middle">${mid}<text x="41" y="140">白ティー</text><text x="41" y="158" class="point-z">${fmt(t.heights[0])}m</text>
      <text x="319" y="140">グリーン</text><text x="319" y="158" class="point-z">${fmt(t.green)}m</text></g>
      </svg>`;
  }
  function controls(h){
    const laid=h&&h.terrain.planY!==215?h.terrain.planY:null;
    return `<div class="drive-row">
      <span>ティーからの総距離<small>ラン込み</small></span>
      <div role="group" aria-label="想定飛距離を選ぶ" class="drive-options">
        ${(laid?[laid,...presets]:presets).map(d=>`<button type="button" data-drive="${d}" aria-pressed="false">${d}Y</button>`).join('')}
      </div></div>
      ${h?`<details class="custom-drive"><summary>別の飛距離で試す</summary>
        <div class="range-row"><button type="button" data-move="-5" aria-label="5ヤード減らす">−</button><input type="range" min="120" max="260" step="5" aria-label="ティーからの総距離（ヤード）" value="${drive}"><button type="button" data-move="5" aria-label="5ヤード増やす">＋</button></div>
        <p>120〜260Yを5Y刻みで比較できます。初期値には上の210〜220Yの選択が引き継がれます。</p>
      </details>`:''}`;
  }
  function mark(el,d){
    el.querySelectorAll('[data-drive]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.drive)===d));
    const range=el.querySelector('input[type=range]');
    if(range){
      range.value=d;range.setAttribute('aria-valuetext',d+'ヤード');
      el.querySelector('[data-move="-5"]').disabled=d<=120;
      el.querySelector('[data-move="5"]').disabled=d>=260;
    }
  }
  function redraw(h,y){
    const t=h.terrain;
    const box=$('terrainPanel');
    box.dataset.yards=y||'';
    mark(box,y);
    box.querySelector('.profile-plot').innerHTML=profile(h,y&&t.heights[y/5]!=null?y:null);
    const out=box.querySelector('.elev-result');
    if(y){
      const delta=t.heights[y/5]==null?null:toGo(t,y);
      out.innerHTML=`<span>${y}Y地点から<br><b>残り 約${Math.max(0,h.yards-y)}Y</b></span><span>グリーンまで<br><b class="${delta===null?'level':color(delta)}">${delta===null?'データなし':word(delta)}</b></span>`;
    }else{
      out.innerHTML=`<span>白ティーから<br><b>${h.yards}Y</b></span><span class="par3-cue">${h.par3Cue}</span>`;
    }
  }
  function panel(h){
    const t=h.terrain,d=total(t),box=$('terrainPanel');
    const launch=t.planY?`動画は${t.planY}Y地点を想定。${h.par===5?'高低差は残り区間全体です。':''}`:'';
    const help=`縦方向を強調。${t.heights.includes(null)?'空白はデータ不足。':''}`;
    box.innerHTML=`<div class="profile-title"><h3>推定高低差</h3><span class="${color(d)}">全体　${word(d)}</span></div>
      ${t.flagged?`<p class="route-alert">※ 白ティーの推定位置に注意。地図上の経路と表示距離に約${Math.round(Math.abs(t.trackY-h.yards))}Yの差があります。</p>`:''}
      <div class="profile-plot"></div>
      <div class="elev-result" aria-live="polite" aria-atomic="true"></div>
      ${t.planY?controls(h):''}
      <div class="graph-foot"><span>${launch}${help}</span><button class="scene-link" data-scene="1" type="button">${icon('play')}断面図を再生</button></div>
      <details class="data-note"><summary>数値の見方・出典</summary>
      <p>白ティー候補からグリーン中央付近まで、地図でたどった約${Math.round(t.trackY)}Yの高低差です。${t.planY?'残り距離は公称'+h.yards+'Yから想定飛距離を引いた概算です。':''}高さの差と足元の傾きは別に確認し、当日の位置を優先してください。</p>
      <p>国土地理院の<a href="https://maps.gsi.go.jp/development/hyokochi.html" target="_blank" rel="noopener">標高タイル</a>を加工。位置・数値とも推定です。高低差は丸める前の標高から計算しています。</p></details>`;
    redraw(h,t.planY?drive:null);
  }
  function fillRows(){
    mark($('compareDrive'),drive);
    $('terrainTables').innerHTML=[0,9].map(first=>`<section class="nine-relief">
      <h2>${first?'IN':'OUT'} <span>${first?'10–18':'1–9'} 番</span></h2>
      <div class="relief-columns" aria-hidden="true"><span>ホール</span><span>断面</span><span>全体</span><span>残り距離</span><span>残りの差</span><span></span></div>
      ${holes.slice(first,first+9).map(h=>{
        const t=h.terrain,d=total(t),left=t.planY&&h.yards>drive?h.yards-drive:null,known=left&&t.heights[drive/5]!=null;
        const more=known?`。${drive}ヤード地点から残り約${left}ヤード、${word(toGo(t,drive))}`:'';
        return `<button class="relief-row" data-profile="${h.n}" aria-label="${h.n}番 パー${h.par} ${h.yards}ヤード。全体は${label(h)}${more}。断面図を開く">
          <span class="tn">${num(h.n)}${t.flagged?'<sup>※</sup>':''}<small>${h.yards}Y</small></span>
          ${profile(h,null,true)}${signMarkup(d)}
          <span>${left?left+'Y':'—'}</span>${known?signMarkup(toGo(t,drive)):'<span>—</span>'}${icon('next')}</button>`;
      }).join('')}</section>`).join('');
    $('compareDrive').querySelector('p').textContent=drive+'Y進んだ地点からグリーンまでの残り距離と高低差を表示中';
  }
  function overview(){
    if(!$('compareDrive').children.length)$('compareDrive').innerHTML=controls(null)+'<p role="status"></p>';
    fillRows();
  }
  function init(){

    function choose(y){
      if(!presets.includes(y))return;
      drive=y;save(courseKey('driveY'),drive);
    }
    $('terrainTables').onclick=e=>{
      const b=e.target.closest('[data-profile]');
      if(b)openHole(Number(b.dataset.profile),false,false,false,'terrain');
    };
    $('compareDrive').onclick=e=>{
      const b=e.target.closest('[data-drive]');
      if(b){choose(Number(b.dataset.drive));fillRows()}
    };
    const box=$('terrainPanel');
    box.onclick=e=>{
      const b=e.target.closest('[data-drive],[data-move]');
      if(!b)return;
      const y=b.hasAttribute('data-drive')?Number(b.dataset.drive):Number(box.dataset.yards)+Number(b.dataset.move);
      if(b.hasAttribute('data-drive'))choose(y);
      redraw(holes[current-1],y);
    };
    box.oninput=e=>{
      if(e.target.type==='range')redraw(holes[current-1],Number(e.target.value));
    };
  }
  function reset(){
    const stored=read(courseKey('driveY'),215);
    drive=presets.includes(stored)?stored:215;
    $('compareDrive').replaceChildren();
  }
  return {init,reset,panel,overview,card,label};
})();
