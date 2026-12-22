'use strict';
// These four scene numbers also appear in tools/build-tactics.py and the MP4 chapters.
const tacticsGuide=(()=>{
  const plans=[['safe','安全策'],['standard','標準策'],['attack','積極策']];
  const marks=[
    ['aim','狙い所','<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.5" fill="currentColor"/>'],
    ['allow','許容できるミス','<path d="m5 12 5 5 9-10"/>'],
    ['avoid','避けたい場所','<path d="m6 6 12 12M6 18 18 6"/>']
  ];
  const references=[
    ['H4sorooj_nY',260,'BONGOLF','ミスの幅と次の寄せやすさ'],
    ['Gd2a7sF9HlQ',653,'BONGOLF','ライを見てから打ち方を決める'],
    ['Me-UdvFV_04',188,'MY GOLF','グリーンから逆算する狙い所']
  ];
  for(const box of document.querySelectorAll('[data-planning-sources]')){
    box.innerHTML=`<p>BONちゃんの解説を参考に、冬のドライバーはラン込み210〜220Y、アイアンはダフリで短くなる場合を想定しました。各ホールの図と作戦は「わたしのゴルフ手帖」独自の提案です。</p>
      <p>安全策はボギー以内を目安に、次を打ちやすい場所へ。標準策はミスの幅を見込んでパーを狙います。積極策を選ぶのは、ライが良く、風や高低差を含めても必要なキャリーと奥の余白があるときです。</p>
      <ul>${references.map(([video,seconds,channel,title])=>`<li><a href="https://www.youtube.com/watch?v=${video}&amp;t=${seconds}s" rel="noopener" target="_blank">${title}${icon('ext')}</a> <small>${channel}　${timeCode(seconds)}〜</small></li>`).join('')}</ul>`;
  }
  function keyRow([what,label,shape],text){
    return `<div class="point ${what}"><dt><i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shape}</svg></i>${label}</dt><dd>${escapeText(text)}</dd></div>`;
  }
  function render(h){
    const t=h.tactics;
    $('readTactics').hidden=!t;
    $('planningNotes').open=false;
    if(!t){
      for(const id of ['targetBoard','choices','decisionLinks'])$(id).replaceChildren();
      return;
    }
    const map=artFile(course,'t',h.n);
    const shot=escapeText(t.focus);
    const link=(i,label)=>`<button type="button" class="scene-link" data-scene="${i}">${icon('play')}${label}</button>`;
    $('targetBoard').innerHTML=`
      <div class="map-heading"><h3>${shot}</h3>${link(7,'図の解説')}</div>
      <div class="zone-figure">
        <img width="600" height="600" src="${map}" alt="${shot}の模式図。上が奥。各記号は隣の説明を参照。">
        <dl>${marks.map((m,i)=>keyRow(m,t.zones[i][0])).join('')}</dl>
      </div>
      <p>上が奥・縮尺不同。狙いと範囲は目安です。</p>`;
    const rows=plans.map(([kind,label],i)=>{
      const [when,action]=t[kind].map(escapeText);
      return `<button type="button" class="choice ${kind}" data-scene="${i+8}" aria-label="${label}　${when}　${action}　動画で確認">
        <span class="which">${label}</span>
        <span class="shot-copy"><span>${when}</span><strong>${action}</strong></span>
        <span class="choice-play">${icon('play')}</span>
      </button>`;
    }).join('');
    const warning=h.green?.estimated&&!h.green.slope?'下り方向は標高からの推定です。現地で傾斜を確認してください。':'';
    $('choices').innerHTML=`
      <p class="strategy-distance">${escapeText(h.plan)}</p>
      <div class="choice-list">${rows}</div>
      <div class="reset-note"><h3>ミスしたら</h3><p>${escapeText(t.recover)}</p></div>
      <div class="lie-note"><div class="tip-top"><h3>ダフリ対策</h3>${link(5,'対策を再生')}</div><p>${escapeText(h.iron)}</p></div>
      <p class="help">冬の1Wはラン込み210〜220Y。池・谷・バンカーを越すときは、当日のライとキャリーを確認。${warning}</p>`;
    $('decisionLinks').innerHTML=`
      <div class="decision-head"><b>狙いと逃げ道</b>${link(7,timeCode(h.starts[7])+'から再生')}</div>
      <p>${shot}の狙いは${escapeText(t.zones[0][0])}。${escapeText(t.zones[2][0])}に注意。</p>
      <div class="decision-jumps">${plans.map(([key,label],i)=>`<button type="button" class="scene-link ${key}" data-scene="${i+8}">${icon('play')}${label}</button>`).join('')}</div>`;
  }
  return {render};
})();
