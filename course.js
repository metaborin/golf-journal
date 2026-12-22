'use strict';
// Shared by the browser and sw.js. The first entry owns the original, unprefixed URLs.
// See COURSES.md for publishing another 18-hole course. Browser-only entries never go here.
const publishedCourses = [
  {
    id:'kishigawa',
    name:'貴志川ゴルフ倶楽部',
    shortName:'貴志川',
    location:'和歌山県 紀の川市',
    region:'WAKAYAMA',
    tee:'白',
    cover:'art/cover.webp',
    images:'art/',
    media:'media/kishigawa-',
    version:7,
    source:'https://booking.pacificgolf.co.jp/?cc_id=94&p=guide.course_layout',
    sourceName:'PGM公式コースガイド',
    aerial:'https://maps.gsi.go.jp/#16/34.23326/135.30304/&base=seamlessphoto&ls=seamlessphoto&disp=1',
    greenType:'ベント・1グリーン',
    grassSource:'https://booking.gora.golf.rakuten.co.jp/guide/course_info/disp/c_id/300007',
    profileMethod:'国土地理院の約1mメッシュのDEM1Aから5Yごとに半径約3m以内の標高の中央値を求め、主要な地点をDEM5Aでも照合しました。'
  }
];
const primaryCourse=publishedCourses[0].id;
const guideFile=c=>'courses/'+c.id+'.json?v='+c.version;
const artFile=(c,kind,n)=>c.images+kind+String(n).padStart(2,'0')+'.webp?v='+c.version;
const clipFile=(c,h)=>c.media+String(h.n).padStart(2,'0')+'.mp4?v='+(h.videoVersion||h.size);
const movieStore=c=>'mgj-'+c.id+'-movies-1';
const courseAssets=c=>c.images?Array.from({length:18},(_,i)=>[artFile(c,'h',i+1),artFile(c,'p',i+1)]).flat():[];
