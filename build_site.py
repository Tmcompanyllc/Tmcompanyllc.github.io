#!/usr/bin/env python3
"""XclesiastecK dashboards generator.

Usage:
  python3 build_site.py ingest <english|spanish|portuguese> <NN> <audio file> [cover.jpg]
      -> converts to 128k MP3, splits into audio/<lang>/<id>.mp3.b64.N parts, updates audio/meta.json
         (peaks + duration), optional cover -> art/<lang>/<id>.svg
  python3 build_site.py build
      -> regenerates index.html, english/, spanish/, portuguese/ from manifest + audio/ + art/
  python3 build_site.py files <id>...   -> prints repo paths to push for those ids
Audio playable = audio/<lang>/<id>.mp3 (binary, if pushed with git) OR <id>.mp3.b64.0.. parts.
"""
import json,os,re,sys,glob,subprocess,base64,array,io
ROOT=os.path.dirname(os.path.abspath(__file__))
MANIFEST='/workspace/multimedia-book/repertoires/manifest.json'
LANGS={'english':'en','spanish':'es','portuguese':'pt'}
CHUNK=4500000
META=os.path.join(ROOT,'audio','meta.json')
INSTRUMENTAL={16}
ARTIST='Cesar Pinedo · XclesiastecK'
ED={
 'english':dict(album='Prepare to Be Surprised — English',edition='English Edition',name='My English Playlist',title='English Dashboard',accent='#f5c451',accent2='#ff8a3d',hue=40,html='en',nav='English'),
 'spanish':dict(album='Prepárate para Sorprenderte — Español',edition='Edición en Español',name='Mi Lista en Español',title='Spanish Dashboard',accent='#ff4d6d',accent2='#ff9f43',hue=350,html='es',nav='Español'),
 'portuguese':dict(album='Prepare-se para se Surpreender — Português',edition='Edição em Português',name='Minha Lista em Português',title='Portuguese Dashboard',accent='#2ee59d',accent2='#14b8d4',hue=155,html='pt',nav='Português'),
}
BAD=re.compile(r'(?i)suno|udio\b|ai music generator')
def clean_lyrics(s):
    return '\n'.join(l for l in (s or '').split('\n') if not BAD.search(l)).strip()
def peaks_for(mp3):
    raw=subprocess.run(['ffmpeg','-nostdin','-loglevel','error','-i',mp3,'-ac','1','-ar','8000','-f','s16le','-'],capture_output=True).stdout
    a=array.array('h',raw);n=len(a);N=800;st=max(1,n//N)
    pk=[max((abs(x) for x in a[i*st:(i+1)*st]),default=0) for i in range(N)];m=max(pk) or 1
    return {'peaks':'wp1:'+base64.urlsafe_b64encode(bytes(round(p/m*255) for p in pk)).decode().rstrip('='),'dur':round(n/8000,2),'bytes':os.path.getsize(mp3)}
def loadmeta():
    return json.load(open(META)) if os.path.exists(META) else {}
def ingest(lang,nn,src,cover=None):
    pre=LANGS[lang];id='%s%02d'%(pre,int(nn))
    os.makedirs(os.path.join(ROOT,'audio',lang),exist_ok=True)
    tmp='/workspace/dashboard-audio/%s/%s.mp3'%(lang,id);os.makedirs(os.path.dirname(tmp),exist_ok=True)
    br=subprocess.run(['ffprobe','-v','error','-show_entries','format=bit_rate','-of','csv=p=0',src],capture_output=True,text=True).stdout.strip()
    if src.lower().endswith('.mp3') and br.isdigit() and int(br)<=170000:
        import shutil;shutil.copyfile(src,tmp)
    else: subprocess.run(['ffmpeg','-nostdin','-loglevel','error','-y','-i',src,'-map','0:a:0','-map_metadata','-1','-ac','2','-ar','44100','-codec:a','libmp3lame','-b:a','128k','-id3v2_version','0','-write_id3v1','0',tmp],check=True)
    for old in glob.glob(os.path.join(ROOT,'audio',lang,id+'.mp3.b64.*')):os.remove(old)
    b=base64.b64encode(open(tmp,'rb').read()).decode()
    out=[]
    for k,i in enumerate(range(0,len(b),CHUNK)):
        p='audio/%s/%s.mp3.b64.%d'%(lang,id,k);open(os.path.join(ROOT,p),'w').write(b[i:i+CHUNK]);out.append(p)
    M=loadmeta();M[id]=peaks_for(tmp);json.dump(M,open(META,'w'))
    if cover:out.append(make_cover(lang,id,cover))
    out.append('audio/meta.json');print('\n'.join(out))
def make_cover(lang,id,jpg):
    from PIL import Image
    im=Image.open(jpg).convert('RGB');im.thumbnail((640,640));bio=io.BytesIO();im.save(bio,'JPEG',quality=82,optimize=True,progressive=True)
    b=base64.b64encode(bio.getvalue()).decode();p='art/%s/%s.svg'%(lang,id);os.makedirs(os.path.join(ROOT,'art',lang),exist_ok=True)
    open(os.path.join(ROOT,p),'w').write('<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="640" height="640" viewBox="0 0 640 640"><image width="640" height="640" preserveAspectRatio="xMidYMid slice" xlink:href="data:image/jpeg;base64,%s"/></svg>'%b)
    return p
def audio_entry(lang,id,M):
    d=os.path.join(ROOT,'audio',lang);m=M.get(id,{})
    if os.path.exists(os.path.join(d,id+'.mp3')):
        return {'src':'/audio/%s/%s.mp3'%(lang,id),'d':m.get('dur'),'w':m.get('peaks')}
    parts=sorted(glob.glob(os.path.join(d,id+'.mp3.b64.*')),key=lambda x:int(x.rsplit('.',1)[1]))
    if parts and m:
        return {'p':len(parts),'d':m.get('dur'),'w':m.get('peaks')}
    return None
def items(lang,MAN,M):
    pre=LANGS[lang];out=[]
    for m in MAN:
        i=int(m['index']);id='%s%02d'%(pre,i)
        ttl=m['english_title'] if lang=='english' else (m.get(lang+'_title') or m['english_title'])
        sub=('Track %02d'%i) if lang=='english' else 'English: '+m['english_title']
        if i in INSTRUMENTAL: sub+=' · Instrumental'
        artp='art/%s/%s.svg'%(lang,id)
        out.append({'id':id,'title':ttl,'sub':sub,'lyrics':clean_lyrics(m.get(lang+'_lyrics')),'a':audio_entry(lang,id,M),
                    'art':('/'+artp) if os.path.exists(os.path.join(ROOT,artp)) else None})
    return out
def edition_svg(lang):
    e=ED[lang];words={'english':('PREPARE','TO BE','SURPRISED'),'spanish':('PREPÁRATE','PARA','SORPRENDERTE'),'portuguese':('PREPARE-SE','PARA SE','SURPREENDER')}[lang]
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" width="1000" height="1000">
<defs><radialGradient id="g" cx="50%" cy="38%" r="75%"><stop offset="0" stop-color="{e['accent']}" stop-opacity=".95"/><stop offset=".45" stop-color="{e['accent2']}" stop-opacity=".35"/><stop offset="1" stop-color="#07070b"/></radialGradient>
<linearGradient id="t" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="{e['accent']}"/></linearGradient></defs>
<rect width="1000" height="1000" fill="#07070b"/><rect width="1000" height="1000" fill="url(#g)"/>
<g stroke="#fff" stroke-opacity=".10" fill="none">{''.join(f'<circle cx="500" cy="380" r="{r}"/>' for r in range(60,700,48))}</g>
<g fill="#fff" fill-opacity=".14">{''.join(f'<rect x="{x}" y="{560-h/2}" width="10" height="{h}" rx="5"/>' for x,h in zip(range(150,860,22),[30,60,110,70,150,90,200,120,240,160,280,180,300,190,260,150,220,120,180,90,140,70,100,50,80,40,60,30,40,20,30,24,18]))}</g>
<text x="80" y="160" font-family="Georgia,'Times New Roman',serif" font-size="34" letter-spacing="10" fill="#fff" fill-opacity=".85">XCLESIASTECK</text>
<text x="80" y="720" font-family="Georgia,'Times New Roman',serif" font-weight="700" font-size="92" fill="url(#t)">{words[0]}</text>
<text x="80" y="812" font-family="Georgia,'Times New Roman',serif" font-style="italic" font-size="70" fill="#fff" fill-opacity=".9">{words[1]}</text>
<text x="80" y="900" font-family="Georgia,'Times New Roman',serif" font-weight="700" font-size="92" fill="url(#t)">{words[2]}</text>
<text x="920" y="160" text-anchor="end" font-family="Helvetica,Arial,sans-serif" font-size="26" letter-spacing="6" fill="#fff" fill-opacity=".7">{e['edition'].upper()}</text>
<text x="920" y="950" text-anchor="end" font-family="Helvetica,Arial,sans-serif" font-size="24" letter-spacing="4" fill="#fff" fill-opacity=".6">CESAR PINEDO</text></svg>'''
def nav(cur):
    h='<div class="nav full"><a class="btn" href="/">🏠 Hub</a>'
    for l in LANGS: h+='<a class="btn%s" href="/%s/">%s</a>'%(' cur' if l==cur else '',l,ED[l]['nav'])
    return h+'</div>'
PAGE=open(os.path.join(ROOT,'page_template.html')).read() if os.path.exists(os.path.join(ROOT,'page_template.html')) else None
def build():
    MAN=json.load(open(MANIFEST));M=loadmeta();stats={}
    for lang in LANGS:
        os.makedirs(os.path.join(ROOT,lang),exist_ok=True)
        open(os.path.join(ROOT,'assets','art',lang+'.svg'),'w').write(edition_svg(lang))
        e=ED[lang];its=items(lang,MAN,M)
        for t in its:
            if not t['art']:t['art']='/assets/art/%s.svg'%lang
        npl=sum(1 for t in its if t['a'])
        cfg={'slug':lang,'album':e['album'],'artist':ARTIST,'defaultName':e['name'],'art':'/assets/art/%s.svg'%lang,'accent':e['accent'],'accent2':e['accent2'],'hue':e['hue'],
             'audioBase':'/audio/%s/'%lang,'instrumental':['%s%02d'%(LANGS[lang],i) for i in INSTRUMENTAL],'items':its}
        c=json.dumps(cfg,ensure_ascii=False).replace('</','<\\/')
        html=PAGE.replace('__CFG__',c).replace('__NAV__',nav(lang)).replace('__TITLE__',e['title']).replace('__HTMLLANG__',e['html']).replace('__SLUG__',lang)\
          .replace('__ACC__',e['accent']).replace('__ACC2__',e['accent2']).replace('__EDITION__',e['edition']).replace('__ALBUM__',e['album']).replace('__ARTIST__',ARTIST)\
          .replace('__SUB__','%d songs · %d playable now · self-hosted audio'%(len(its),npl))
        open(os.path.join(ROOT,lang,'index.html'),'w').write(html)
        stats[lang]=(npl,len(its),sum(1 for t in its if t['art'] and '/art/'+lang+'/' in t['art']))
    hub=open(os.path.join(ROOT,'hub_template.html')).read();cards=''
    for lang in LANGS:
        e=ED[lang];n,t,_=stats[lang]
        cards+=f'''<div class="card" style="--c:{e['accent']}"><img src="/assets/art/{lang}.svg" alt="{e['album']}"><div><div class="eyebrow">{e['edition']}</div><h3>{e['album']}</h3><div class="cnt">{n} of {t} songs playable · {ARTIST}</div></div><div class="r"><a class="btn p" href="/{lang}/?mode=listen">▶ Play all</a><a class="btn" href="/{lang}/">Open dashboard</a></div></div>'''
    open(os.path.join(ROOT,'index.html'),'w').write(hub.replace('__CARDS__',cards))
    for l,(n,t,a) in stats.items():print(l,'playable',n,'/',t,'covers',a)
    return stats
if __name__=='__main__':
    a=sys.argv[1:] or ['build']
    if a[0]=='ingest':ingest(a[1],a[2],a[3],a[4] if len(a)>4 else None);build()
    elif a[0]=='build':build()
    elif a[0]=='files':
        for id in a[1:]:
            lang=[l for l,p in LANGS.items() if id.startswith(p)][0]
            for f in sorted(glob.glob(os.path.join(ROOT,'audio',lang,id+'.mp3.b64.*'))+glob.glob(os.path.join(ROOT,'art',lang,id+'.svg'))):print(os.path.relpath(f,ROOT))
