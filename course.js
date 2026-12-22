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
    version:10,
    sheets:{greens:'art/kishigawa/greens.pdf',elevation:'art/kishigawa/elevation.pdf'},
    qr:{course:'art/kishigawa/course-qr.png',greens:'art/kishigawa/greens-qr.png',elevation:'art/kishigawa/elevation-qr.png'},
    greenSurvey:{
      provider:'PGM',
      imagery:'https://maps.gsi.go.jp/#17/34.23326/135.30304/&base=std&ls=std%7Cnendophoto2021&disp=11',
      label:'2021年度の空中写真',
      method:'グリーンに向かって打つ方向を基準に、前後の長さを奥行き、左右の最大の広がりを幅としました。周囲のカラーは除きました。グリーンを狙う角度や芝の境目で誤差が生じます。傾斜は、縁を除いた面を左右・前後の4区画に分け、各区画で標高（DEM1A）が低くなる向きを推定。全体の傾きはDEM5Aでも照合しました。'
    },
    source:'https://booking.pacificgolf.co.jp/?cc_id=94&p=guide.course_layout',
    sourceName:'PGM公式コースガイド',
    aerial:'https://maps.gsi.go.jp/#16/34.23326/135.30304/&base=seamlessphoto&ls=seamlessphoto&disp=1',
    greenType:'ベント・1グリーン',
    grassSource:'https://booking.gora.golf.rakuten.co.jp/guide/course_info/disp/c_id/300007',
    profileMethod:'国土地理院の約1mメッシュのDEM1Aから5Yごとに半径約3m以内の標高の中央値を求め、主要な地点をDEM5Aでも照合しました。'
  },
  {
    id:'inami',
    name:'いなみカントリークラブフジ',
    shortName:'いなみCC フジ',
    location:'和歌山県 印南町',
    region:'WAKAYAMA',
    tee:'白',
    teeLabel:'白ティーはRegular相当',
    teeNote:'公式図の「Regular」を白ティー相当として使用しています。実際のティーマークと当日の表示をご確認ください。',
    cover:'art/inami/cover.webp',
    images:'art/inami/',
    sheets:{greens:'art/inami/greens.pdf',elevation:'art/inami/elevation.pdf'},
    qr:{course:'art/inami/course-qr.png',greens:'art/inami/greens-qr.png',elevation:'art/inami/elevation-qr.png'},
    media:'media/inami-',
    version:3,
    source:'https://inamicc.com/course.html',
    sourceName:'公式コース案内 OUT',
    sourceIn:'https://inamicc.com/coursein.html',
    aerial:'https://maps.gsi.go.jp/#16/33.82841/135.23488/&base=seamlessphoto&ls=seamlessphoto&disp=1',
    greenType:'ベント・1グリーン',
    grassSource:'https://booking.gora.golf.rakuten.co.jp/guide/course_info/disp/c_id/300023',
    profileMethod:'国土地理院の標高タイル（DEM1A、約1mメッシュ）から、5Yごとに半径約3mの中央値を求めました。ティー・グリーンと210・215・220Y地点の計78地点はDEM5Aとも照合。表示距離の起点と推定したティー位置にはずれがあり得ます。'
  }
];
const primaryCourse=publishedCourses[0].id;
const guideFile=c=>'courses/'+c.id+'.json?v='+c.version;
const artFile=(c,kind,n)=>c.images+kind+String(n).padStart(2,'0')+'.webp?v='+c.version;
const clipFile=(c,h)=>c.media+String(h.n).padStart(2,'0')+'.mp4?v='+(h.videoVersion||h.size);
const movieStore=c=>'mgj-'+c.id+'-movies-1';
const courseAssets=c=>c.images?Array.from({length:18},(_,i)=>['h','p','t'].map(kind=>artFile(c,kind,i+1))).flat():[];
