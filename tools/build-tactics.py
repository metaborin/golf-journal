"""Add a risk map, three spoken decisions and embedded chapters to a white-tee guide.

Input files and command order are documented in COURSES.md. All writes stay inside
the work directory, so a repeat build always starts from the 7 original scenes.
"""
import argparse
from concurrent.futures import ThreadPoolExecutor
from functools import lru_cache
import json
import math
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
import wave

import imageio_ffmpeg
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from golf_voice import narration

FPS, SR = 24, 22050
WIDTH, HEIGHT = 864, 1080
KEYS = ('safe', 'standard', 'attack')
SCENES = ('map', *KEYS)
LABELS = ('安全策', '標準策', '積極策')
ZONE_NAMES = ('狙い所', '許容できるミス', '避けたい場所')
ZONE_COLORS = ('#1759b4', '#006742', '#b83225')
PLAN_COLORS = ('#006744', '#154f91', '#934011')
PINE, INK, PAPER, GOLD = '#0b352d', '#123a30', '#faf9f1', '#ffde8a'
FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()


def write_json(path, data):
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False)+'\n', encoding='utf8', newline='\n')


def say(s):
    # Expand Latin units and ambiguous readings in the Japanese desktop voice.
    s = re.sub(r'(\d+)〜(\d+)Y', r'\1から\2ヤード', s)
    s = re.sub(r'(\d+)Y', r'\1ヤード', s)
    for before, after in [
        ('OB', 'オービー'), ('1W', 'ドライバー'), ('オンへ', 'オンを目指します'),
        ('好ライ', 'よいライ'), ('左足下がり', 'ひだりあしさがり'),
        ('右手前', 'みぎてまえ'), ('左手前', 'ひだりてまえ'),
        ('谷越え', 'たにごえ'), ('池越え', 'いけごえ'), ('水路越え', 'すいろごえ'),
        ('奥行き', 'おくゆき'), ('上り', 'のぼり'), ('下り', 'くだり'), ('一打', 'いちだ'),
        ('1打目', 'いちだめ'), ('2打目', 'にだめ'), ('3打目', 'さんだめ'), ('4打目', 'よんだめ'),
        ('第1打', 'だいいちだ'), ('第2打', 'だいにだ'), ('最終打', 'さいしゅうだ'),
        ('2オン', 'ツーオン'), ('3オン', 'スリーオン'), ('4オン', 'フォーオン'),
        ('手前ピン', 'てまえのピン'), ('半面', 'はんめん'), ('広い面', 'ひろいめん'), ('幅68', 'はば、68'),
        ('左ピン', 'ひだりのピン'),
        ('旗側', 'はたがわ'), ('右端', 'みぎはし'), ('左端', 'ひだりはし'),
        ('打点', 'だてん'), ('打つ', 'うつ'), ('打てる', 'うてる'),
        ('落としのぼりを', '落とし、のぼりを'), ('風が弱く距離', '風が弱く、距離'),
        ('足元が傾き球', '足元が傾き、球'), ('沈み林も', '沈み、林も'),
        ('風が弱くてまえのピン', '風が弱く、てまえのピン'),
        ('風が安定しピン', '風が安定し、ピン'), ('風が安定し右', '風が安定し、右'),
        ('避け約', '避け、約'), ('強まり距離', '強まり、距離')
    ]:
        s = s.replace(before, after)
    return narration(s)


def script(hole):
    t = hole['tactics']
    aim, miss, risk = (z[0] for z in t['zones'])
    parts = [f"{t['focus']}。狙いは、{aim}。{miss}なら許容範囲です。{risk}を避けます。"]
    for name, key in zip(LABELS, KEYS):
        when, action = t[key]
        pause = '、' if when.endswith(('なら', 'たら')) else '。'
        parts.append(f'{name}。{when}{pause}{action}。')
    return [dict(id=f"{hole['n']:02}-{key}", text=say(s))
            for key, s in zip(SCENES, parts)]


def check_source(holes):
    assert len(holes) == 18
    for n, hole in enumerate(holes, 1):
        assert hole['n'] == n and len(hole['starts']) == 7
        t = hole['tactics']
        assert len(t['zones']) == 3 and t['focus'] and t['recover']
        assert all(len(t[k]) == 2 and all(t[k]) for k in KEYS)
        assert all(text and 0 <= x < 864 and 0 <= y < 810 for text, x, y in t['zones'])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('operation', choices=['speech', 'preview', 'render', 'join'])
    parser.add_argument('folder', type=Path)
    parser.add_argument('--name', help='Course display name')
    parser.add_argument('--holes', type=int, nargs='+', choices=range(1,19))
    parser.add_argument('--jobs', type=int, default=2)
    parser.add_argument('--font', type=Path, default=Path('C:/Windows/Fonts/meiryob.ttc'))
    args = parser.parse_args()
    folder = args.folder.resolve()
    assert re.fullmatch('[a-z0-9][a-z0-9-]*', folder.name)
    holes = json.loads((folder/'source.json').read_text(encoding='utf8'))
    check_source(holes)
    chosen = [h for h in holes if not args.holes or h['n'] in args.holes]
    out = folder/'output'
    out.mkdir(exist_ok=True)
    if args.operation == 'speech':
        write_json(folder/'speech.json', [s for h in chosen for s in script(h)])
        return
    assert args.name, 'supply --name for the finished video'
    if args.operation == 'join':
        return join(folder, out, args.name, holes)
    def build(h):
        return render(folder, out, args.name, h, args.font, args.operation=='preview')
    with ThreadPoolExecutor(args.jobs) as pool:
        list(pool.map(build, chosen))


@lru_cache(None)
def face(path, size):
    return ImageFont.truetype(str(path), size)


def badge(draw, xy, role, radius):
    x, y = xy
    r = radius
    def ring(a, fill, outline=None, w=1):
        size = round(a*r)
        draw.ellipse((x-size, y-size, x+size, y+size), fill=fill, outline=outline, width=w)
    ring(1.04, '#153e32')
    ring(1, ZONE_COLORS[role], '#fffef4', max(2, r//9))
    if role == 0:
        ring(.55, None, 'white', max(3, r//8))
        ring(.21, 'white')
    elif role == 1:
        draw.line([(x-.5*r,y-.04*r),(x-.13*r,y+.32*r),(x+.5*r,y-.38*r)],
                  fill='white', width=max(4,r//5), joint='curve')
    else:
        for sign in [-1,1]:
            draw.line((x-.4*r,y-sign*.4*r,x+.4*r,y+sign*.4*r),'white',max(4,r//5))


def marked_map(path, zones):
    # The diagram is a local, symbolic crop. Do not convert pixel distances to yards.
    raw = Image.open(path).convert('RGB')
    assert raw.size == (864, 810)
    coords = [(x,y) for _,x,y in zones]
    xs, ys = zip(*coords)
    side = max(268, round(max(max(xs)-min(xs), max(ys)-min(ys))*1.52+47))
    assert side <= min(raw.size)
    left = max(0, min(raw.width-side, (max(xs)+min(xs)-side)//2))
    top = max(0, min(raw.height-side, (max(ys)+min(ys)-side)//2))
    img = raw.crop((left,top,left+side,top+side)).resize((840,840),Image.Resampling.LANCZOS)
    points = [(round((x-left)*840/side),round((y-top)*840/side)) for x,y in coords]
    separation = min(math.dist(p,q) for i,p in enumerate(points) for q in points[i+1:])
    radius = min(60, int(separation*.44))
    assert radius >= 37 and all(radius < v < 840-radius for pt in points for v in pt), (path,points,radius)
    # Translucent footprints have deliberately soft edges. The symbols remain distinct in monochrome.
    wash = Image.new('RGBA',img.size)
    d = ImageDraw.Draw(wash)
    for role,(x,y) in enumerate(points):
        a,b = round(radius*1.55), round(radius*1.23)
        d.ellipse((x-a,y-b,x+a,y+b), fill=ZONE_COLORS[role]+'6a', outline='white', width=4)
    img = Image.alpha_composite(img.convert('RGBA'),wash).convert('RGB')
    d = ImageDraw.Draw(img)
    for role,pt in enumerate(points):
        badge(d,pt,role,radius)
    return img.resize((600,600),Image.Resampling.LANCZOS)


def lines_of(text, f, max_width):
    rows, line = [], ''
    for ch in text:
        if line and f.getlength(line+ch)>max_width and ch not in '、。）」':
            rows.append(line)
            line = ''
        line += ch
    return rows+[line]


def board(h, name, diagram, font, stage):
    n, t = h['n'], h['tactics']
    bg = Image.new('RGB',(WIDTH,HEIGHT),PAPER)
    d = ImageDraw.Draw(bg)
    def put(x,y,s,size,fill=INK,limit=790,align='l',smallest=23):
        while size >= smallest and face(font,size).getlength(s)>limit:
            size -= 1
        assert size >= smallest, (name,n,s,limit)
        f = face(font,size)
        a,b,c,e = f.getbbox(s)
        pos = x-({'l':a,'m':(a+c)/2,'r':c}[align])
        assert 0<=pos+a and pos+c<=WIDTH, (n,s,pos,c)
        d.text((round(pos),round(y-(b+e)/2)),s,fill=fill,font=f)
    d.rectangle((0,0,864,100),fill=PINE)
    put(34,50,f'{n:02}',54,GOLD,100)
    put(139,50,'狙いと逃げ道' if stage==0 else '3つの作戦',37,'white',300)
    put(829,50,f'白ティー   PAR {h["par"]}   {h["yards"]} Y',29,PAPER,382,'r')
    thumb = diagram.resize((412,412),Image.Resampling.LANCZOS)
    mask = Image.new('L',thumb.size)
    ImageDraw.Draw(mask).rounded_rectangle((0,0,411,411),radius=21,fill=255)
    bg.paste(thumb,(31,130),mask)
    put(239,573,'模式図  /  上が奥  /  縮尺不同',23,'#496356',420,'m')
    put(477,157,t['focus'],35,INK,362)
    d.line((477,197,829,197),'#c4d1c1',3)
    for idx,(label,_,_) in enumerate(t['zones']):
        y = 258+idx*120
        badge(d,(500,y),idx,25)
        put(546,y-21,ZONE_NAMES[idx],25,ZONE_COLORS[idx],285)
        put(546,y+22,label,34,INK,289,smallest=25)
    if stage==0:
        d.rounded_rectangle((31,617,833,1004),radius=24,fill=PINE)
        put(65,683,'ミスしたら',36,GOLD)
        d.line((66,725,792,725),'#457064',2)
        for size in range(41,29,-1):
            rows = lines_of(t['recover'],face(font,size),706)
            if len(rows)<=4 and min(map(len,rows))>2: break
        assert len(rows)<=4
        for i,s in enumerate(rows):
            put(64,864+(i-(len(rows)-1)/2)*59,s,size,PAPER,743)
    else:
        for i, (key,title) in enumerate(zip(KEYS,LABELS)):
            y = 605 + i*138
            active = stage==i+1
            tone = PLAN_COLORS[i]
            d.rounded_rectangle((31,y,833,y+127),radius=21,fill=tone if active else '#edf0e6')
            put(56,y+64,title,35,'white' if active else tone,129)
            d.line((191,y+28,191,y+99),'#ffffff' if active else '#bdcabd',2)
            when, action = t[key]
            put(214,y+35,when,28,'#fff1b8' if active else '#475f54',595)
            put(214,y+85,action,36,'white' if active else INK,597,smallest=26)
    put(38,1042,name,24,'#476458',455)
    put(829,1042,'冬の1W 210〜220Y（ラン込）',23,'#476458',401,'r')
    return bg


def ff(*args):
    # Encode to scratch space before publishing a finished movie to a synced folder.
    with tempfile.TemporaryDirectory() as temp:
        scratch = Path(temp)/'video.mp4'
        subprocess.run([FFMPEG, '-loglevel', 'error', '-nostdin', '-y', *map(str,args[:-1]), str(scratch)], check=True)
        shutil.copyfile(scratch,args[-1])


def encode_end(out, tag, counts):
    # Keep a precise 24 fps timeline. Only the inserted frames are encoded.
    args, graph, elapsed = [], [], 0
    for i, count in enumerate(counts):
        args.extend(['-loop', '1', '-framerate', FPS, '-t', f'{(count+8)/FPS:.8f}',
                     '-i', out/f'{tag}-{i}.png'])
        graph.append(f'[{i}:v]format=yuv420p,setsar=1[f{i}]')
        if i:
            graph.append(f'[{prev}][f{i}]xfade=transition=fade:duration=0.208333:offset={elapsed/FPS:.8f}[s{i}]')
        prev = f's{i}' if i else 'f0'
        elapsed += count
    graph.append(f'color=c=0xffda75:s=864x6:r={FPS}:d={elapsed/FPS+.5}[bar]')
    graph.append(f'[{prev}][bar]overlay=x=main_w*(t*{FPS}/{elapsed}-1):y=main_h-6[v]')
    ff(*args,'-filter_complex_threads',2,'-filter_complex',';'.join(graph),'-map','[v]',
       '-frames:v',elapsed,'-c:v','libx264','-preset','veryfast','-crf',19,'-threads',3,
       '-profile:v','high','-pix_fmt','yuv420p','-g',132,'-video_track_timescale',12288,
       '-force_key_frames',','.join(f'{sum(counts[:j])/FPS:.8f}' for j in range(1,len(counts))),
       out/f'end-{tag}.mp4')


def samples(path):
    with wave.open(str(path),'rb') as r:
        assert (r.getnchannels(),r.getsampwidth(),r.getframerate())==(1,2,SR), path
        return np.frombuffer(r.readframes(r.getnframes()), dtype='<i2')


def write_audio(file, parts):
    with wave.open(str(file), 'wb') as stream:
        stream.setparams((1,2,SR,0,'NONE','not compressed'))
        for part in parts:
            stream.writeframes(part.astype('<i2').tobytes())


def soundtrack(folder,out,tag,base_frames):
    first = samples(folder/f'track{tag}.wav')
    assert abs(len(first) - base_frames*SR/FPS) <= 1
    parts = [first]
    counts = []
    for i, key in enumerate(SCENES):
        y = samples(folder/f'voice/{tag}-{key}.wav').astype(float)/32768
        audible = np.flatnonzero(abs(y)>.002)
        y = y[max(0,audible[0]-700):audible[-1]+1350]
        y *= .73 / max(.25, max(abs(y)))
        count = math.ceil(max(7 if i==0 else 5.8, len(y)/SR+(1.21 if i==3 else .94))*FPS)
        track = np.zeros(round(count*SR/FPS))
        start = round(.31*SR)
        track[start:start+len(y)] += y
        u = np.arange(round(.46*SR))/SR
        freq = (494,523.25,587,659)[i]
        track[:len(u)] += .028*np.sin(math.tau*freq*u)*(1-np.exp(-u*124))*np.exp(-u*11)
        if i==3:
            track[-len(u):] += .022*np.sin(math.tau*523.25*u)*(1-np.exp(-u*124))*np.exp(-u*11)
        assert np.max(abs(track)) < .99 and np.mean(track**2)**.5 > .013
        parts.append(track*32767)
        counts.append(count)
    write_audio(out/f'full-{tag}.wav',parts)
    return counts


def comment(path):
    # Preserve the source and survey notes already published with the first seven chapters.
    data = path.read_bytes()[:1_000_000]
    tag = data.find(b'\xa9cmt')
    assert tag > 0 and data[tag+8:tag+12] == b'data', 'Missing MP4 source credit'
    size = int.from_bytes(data[tag-4:tag],'big')
    credit = data[tag+20:tag-4+size].decode('utf8').strip('\x00')
    assert len(credit)>10
    return credit+' 作戦はBONGOLF・MY GOLFのコースマネジメント解説を参考にした個人案。図は模式図。ライとキャリーは現地で確認。'


def chapter_file(path, title, credit, chapters):
    def escaped(s):
        return re.sub(r'([\\;=#])',r'\\\1',s.replace('\n',' '))
    lines = [';FFMETADATA1','title='+escaped(title),'comment='+escaped(credit)]
    for start,end,heading in chapters:
        lines.extend(['[CHAPTER]',f'TIMEBASE=1/{FPS}',f'START={start}',f'END={end}','title='+escaped(heading)])
    path.write_text('\n'.join(lines)+'\n',encoding='utf8',newline='\n')


def assemble(out,tag,files,counts,meta,track,dest):
    # Both the original and the comparison section are video-only at this point.
    playlist = out/f'cuts-{tag}.txt'
    playlist.write_text(''.join(f"file '{p.name}'\nduration {count/FPS:.9f}\n"
                               for p,count in zip(files,counts)),encoding='utf8',newline='\n')
    ff('-f','concat','-safe',0,'-i',playlist,'-i',track,'-i',meta,'-map','0:v:0','-map','1:a:0',
       '-map_chapters',2,'-map_metadata',2,'-c:v','copy','-c:a','aac','-ar',44100,'-b:a','88k',
       '-video_track_timescale',12288,'-movie_timescale',24000,'-movflags','+faststart',dest)


def silent(video, dest):
    ff('-i',video,'-map','0:v:0','-map_chapters',-1,'-an','-c:v','copy','-video_track_timescale',12288,dest)


def verify(video,chapters):
    cmd=[FFMPEG,'-hide_banner','-nostdin','-xerror','-threads','2','-i',str(video),'-map','0:v:0',
         '-map','0:a:0','-f','null','-']
    log=subprocess.run(cmd,check=True,capture_output=True).stderr.decode('utf8','replace')
    head=log.split('Stream mapping:')[0]
    for required in ('Video: h264','Audio: aac','864x1080','24 fps','44100 Hz'):
        assert required in head,(video,required,head[:800])
    times = re.findall(r'Chapter #0:\d+: start ([\d.]+), end ([\d.]+)',head)
    assert len(times)==len(chapters), (video, times)
    for (a,b),(start,end,_) in zip(times,chapters):
        assert abs(float(a)-start/FPS)<.0011 and abs(float(b)-end/FPS)<.0011
    frames=int(re.findall(r'frame=\s*(\d+)',log)[-1])
    assert frames == chapters[-1][1], (video,frames,chapters[-1][1])
    with video.open('rb') as f:
        buf=f.read(4_000_000)
        assert 0 < buf.index(b'moov') < buf.index(b'mdat')
        assert b'BONGOLF' in buf and b'MY GOLF' in buf


def make_movie(folder,out,name,h,tag):
    prefix = f'{folder.name}-{tag}'
    original = folder/f'{prefix}.mp4'
    assert h['size']==original.stat().st_size
    base_frames = round(h['duration']*FPS)
    counts = soundtrack(folder,out,tag,base_frames)
    encode_end(out,tag,counts)
    start = [round(t*FPS) for t in h['starts']]+[base_frames]
    for count in counts:
        start.append(start[-1]+count)
    names = [h['name'],'高低差',*[s[0] for s in h['steps']],'ダフリ対策','グリーン','狙いと逃げ道',*LABELS]
    chapters = list(zip(start,start[1:],names))
    assert len(chapters)==11
    meta=out/f'{tag}.txt'
    chapter_file(meta,f"{name} {h['n']}番 白ティー攻略｜高低差・グリーン・3つの作戦",comment(original),chapters)
    beginning = out/f'base-{tag}.mp4'
    silent(original,beginning)
    dest=out/f'{prefix}.mp4'
    assemble(out,tag,[beginning,out/f'end-{tag}.mp4'],[base_frames,sum(counts)],meta,out/f'full-{tag}.wav',dest)
    verify(dest,chapters)
    h.update(size=dest.stat().st_size,starts=[round(t/FPS,3) for t in start[:-1]],duration=round(start[-1]/FPS,3))
    write_json(out/f'{tag}.json',h)
    print(prefix, h['duration'], 'seconds',h['size'],'bytes verified',flush=True)


def join(folder,out,name,holes):
    rows, chapters, files, lengths = [], [], [], []
    total = 0
    for base in holes:
        tag = f"{base['n']:02}"
        h = json.loads((out/f'{tag}.json').read_text(encoding='utf8'))
        assert h['tactics']==base['tactics'] and h['starts'][:7]==base['starts']
        assert len(h['starts'])==11 and (out/f't{tag}.webp').is_file()
        video=out/f'{folder.name}-{tag}.mp4'
        assert video.stat().st_size==h['size']
        temp=out/f'video-{tag}.mp4'
        silent(video,temp)
        count=round(h['duration']*FPS)
        files.append(temp)
        lengths.append(count)
        chapters.append((total,total+count,tag+'　'+h['name']))
        total+=count
        rows.append(h)
    track=out/'all.wav'
    write_audio(track,(samples(out/f'full-{n:02}.wav') for n in range(1,19)))
    meta=out/'chapters.txt'
    chapter_file(meta,name+' 白ティー全18ホール｜高低差・グリーン・3つの作戦',
                 comment(folder/f'{folder.name}-01.mp4'),chapters)
    dest=out/'round.mp4'
    assemble(out,'round',files,lengths,meta,track,dest)
    verify(dest,chapters)
    write_json(out/f'{folder.name}.json',rows)
    print('Verified 18 chapters',name,total/FPS,'seconds',dest.stat().st_size,'bytes',flush=True)


def render(folder,out,name,h,font,preview):
    tag = f"{h['n']:02}"
    diagram = marked_map(folder/f'map{tag}.png',h['tactics']['zones'])
    diagram.save(out/f't{tag}.webp',quality=90)
    frames = [board(h,name,diagram,font,i) for i in range(4)]
    for i,img in enumerate(frames):
        img.save(out/f'{tag}-{i}.png', compress_level=2)
    if preview:
        return
    make_movie(folder,out,name,h,tag)


if __name__=='__main__':
    main()
