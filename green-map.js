'use strict';
// The same perspective and geometry are used in the pocket guide and the movie.
// Coordinates describe relative positions in the illustration, never measured distances.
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
  const two=g.tiers===2?'<text x="75" y="56" fill="#103f30" font-family="Meiryo, sans-serif" font-weight="700" font-size="14" text-anchor="middle">二段</text>':'';
  const edge=g.taper
    ? 'M-.94-.29C-.91-.82-.61-1 .05-1S1-.59.98-.27C.9.27.51 1 .04 1S-.83.29-.94-.29Z'
    : 'M-1 0C-1-.6-.58-1 .03-1C.62-1 1-.58 1-.05C1 .55 .65 .99 .04 1C-.6 1-1 .64-1 0Z';
  const oval=(x,y,c)=>`<path d="${edge}" transform="scale(${x} ${y})" fill="${c}"/>`;
  const approach=!g.approach?'':`<path fill="#c5e1a7" d="M33 115 Q47 88 60 66H90Q96 92 116 115Z"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" class="green-map" viewBox="0 0 150 115" role="img" aria-label="${number}番グリーンとバンカーの模式図。上が奥、下が手前">
    <rect width="150" height="115" fill="#e1efd8"/>
    ${approach}
    <g transform="${center}">${oval(rx+3.3,ry+3.3,'#65955b')}${oval(rx+1.45,ry+1.45,'#1c7045')}${oval(rx,ry,'#92d18b')}</g>
    ${sand}${arrows}${two}
    ${compact?'':'<g font-size="6.5" font-weight="700" font-family="Meiryo,sans-serif" fill="#345940"><text x="6" y="11">奥</text><text x="6" y="109">手前</text></g>'}
  </svg>`;
}
