'use strict';
// The same perspective and geometry are used in the pocket guide and the movie.
// The rim runs around the footprint in [-1,1] coordinates. Bunkers remain schematic.
function tracedRim(rim){
  const mid=(a,b)=>a.map((v,i)=>Number(((v+b[i])/2).toFixed(3))).join(' ');
  return 'M'+mid(rim.at(-1),rim[0])+rim.map((p,i)=>
    'Q'+p.join(' ')+' '+mid(p,rim[(i+1)%rim.length])).join('')+'Z';
}
function greenMap(g,number,compact=false){
  const [rx,ry,a]=g.outline;
  const center=`translate(75 51) rotate(${a})`;
  const rotation={front:0,back:180,diagonal:45}[g.slope];
  const sand=g.bunkers.map(([x,y,w,h,r],i)=>{
    const shape=i%2
      ? 'M-1 .06C-.97-.8-.35-1.16.22-.93C.68-.77 1.18-.16.91.47C.71.97.17 1.13-.18.86C-.55.56-.99.84-1 .06Z'
      : 'M-.91-.19C-.66-1.24.09-1 .47-.81C1.01-.56 1.18.27.74.74C.17 1.28-.08.66-.52.75C-1 .84-1.11.43-.91-.19Z';
    return `<g transform="translate(${x} ${y}) rotate(${r}) scale(${w} ${h})"><path d="${shape}" fill="#986325" stroke="#815726" stroke-width=".115"/><path d="${shape}" transform="translate(0 .08) scale(.96 .88)" fill="#ffdb93"/></g>`;
  }).join('');
  const arrows=Number.isInteger(rotation)?`<g transform="rotate(${rotation} 75 51)" fill="none" stroke="#084634" stroke-linecap="round" stroke-linejoin="round" stroke-width="3.3"><path d="M66 38v26m-6 -7 6 7 6 -7M84 38v26m-6 -7 6 7 6 -7"/></g>`:'';
  const zones=(g.falls||[]).map(([x,y,angle])=>
    `<path transform="translate(${x} ${y}) rotate(${angle})${g.estimated&&ry<22?' scale(.86)':''}" d="M0 -6.6V6M-4 1.3 0 6.2 4 1.3"/>`).join('');
  const falls=zones?`<g fill="none" stroke="${g.estimated?'#10455b':'#104333'}" stroke-linecap="round" stroke-linejoin="round" stroke-width="${compact?3.2:2.2}">${zones}</g>`:'';
  const grass=(g.grassBunkers||[]).map(([x,y,w,h,r])=>
    `<g transform="translate(${x} ${y}) rotate(${r})"><ellipse rx="${w}" ry="${h}" stroke="#547c23" stroke-width="1.4" fill="#b2d45f"/><path d="M-5 2l-3-6M0 2V-6M5 2l3-6M-6 6Q0 4 6 6" fill="none" stroke="#426a28" stroke-width="1.5" stroke-linecap="round"/></g>`).join('');
  const pond={
    left:'M-2 36Q29 41 31 66T49 102Q55 110 54 119H-2Z',
    front:'M-1 87Q18 81 33 95T89 102Q121 90 152 99V119H-1Z',
    beach:'M69 -3Q81 6 102 11C133 19 107 69 122 77Q133 86 153 78V-4Z'
  }[g.waterSide];
  const water=pond?`<path d="${pond}" fill="#90cce3" stroke="#3e879a" stroke-width="1.4"/>`:'';
  const beach=g.waterSide==='beach'?'<path d="M59 -2Q66 9 96 15C117 21 105 67 118 82Q132 94 151 85V-4H60Z" fill="#ffdb93" stroke="#815726" stroke-width="1.4"/>':'';
  const tierLabel=g.tiers?`<rect x="114" y="8" width="30" height="15" rx="5" fill="#164634"/><text x="129" y="18.5" text-anchor="middle" font-family="Meiryo,sans-serif" font-size="8" font-weight="bold" fill="#fff">${g.tiers===2?'二段':'三段'}</text>`:'';
  const edge=g.rim?tracedRim(g.rim):g.shape==='wide'
    ? 'M-1 0C-1-.69-.8-1.06-.58-.9C-.07-.35 .04-.75 .29-.91C.75-1.26 1-.73 1 .03C1 .8 .58 1 .26 .94C-.11 .86-.24 .57-.6 .79C-.81 .92-1 .57-1 0Z'
    :g.shape==='bean'
    ? 'M-.9 -.19C-1.19-.69-.6-1.09 .14-.98C.86-.9 1-.33 .97 .04C.91 .5 .95 .96 .21 1C-.65 1.05-.85 .65-.76 .4Q-.65 .12-.9-.19Z'
    :g.taper
    ? 'M-.94-.29C-.91-.82-.61-1 .05-1S1-.59.98-.27C.9.27.51 1 .04 1S-.83.29-.94-.29Z'
    : 'M-1 0C-1-.6-.58-1 .03-1C.62-1 1-.58 1-.05C1 .55 .65 .99 .04 1C-.6 1-1 .64-1 0Z';
  const oval=(x,y,c)=>`<path d="${edge}" transform="scale(${x} ${y})" fill="${c}"/>`;
  const approach=!g.approach?'':`<path fill="#c5e1a7" d="M33 115 Q47 88 60 66H90Q96 92 116 115Z"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" class="green-map" viewBox="0 0 150 115" role="img" aria-label="${number}番グリーンとバンカーの模式図。上が奥、下が手前${g.estimated?'。'+g.title+'（'+(g.slope?'公式案内':'傾斜は推定')+'）':''}">
    <rect width="150" height="115" fill="#e1efd8"/>
    ${approach}${beach}${water}${grass}
    <g transform="${center}">${oval(rx+3.3,ry+3.3,'#65955b')}${oval(rx+1.45,ry+1.45,'#1c7045')}${oval(rx,ry,'#92d18b')}</g>
    ${sand}${arrows}${falls}${tierLabel}
    ${compact?'':'<g font-size="6.5" font-weight="700" font-family="Meiryo,sans-serif" fill="#345940"><text x="6" y="11">奥</text><text x="6" y="109">手前</text></g>'}
  </svg>`;
}
