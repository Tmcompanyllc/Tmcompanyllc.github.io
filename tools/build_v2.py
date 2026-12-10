#!/usr/bin/env python3
"""Build the static data for MusicFlink player v2 (no Node needed).

  python3 tools/build_v2.py seed      # one-time: create config/tracks.json + data/lyrics from the
                                      # existing edition pages (english|spanish|portuguese/index.html)
  python3 tools/build_v2.py pages [--all]  # /ptbs/<chapter>/index.html redirect pages for the MAPPED
                                      # chapters (--all: every chapter). Unmapped / new chapters
                                      # still work through 404.html, so this is optional.
  python3 tools/build_v2.py qr [BASE] # SVG QR codes for every *mapped* chapter into /qr/
                                      # BASE defaults to https://tmcompanyllc.github.io ; use
                                      # https://musicflink.com once that domain points here.
  python3 tools/build_v2.py thumbs    # 200 px thumbnails → data/thumbs/<edition>.json (one request per edition)

config/featured.json and config/chapters.json are edited by hand or from /owner — never by this script.
"""
import base64, io, json, os, re, sys, subprocess, tempfile
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EDS = [
 dict(id='english', ui='en', iso3='eng', prefix='en', name='English', album='Prepare to Be Surprised — English'),
 dict(id='spanish', ui='es', iso3='spa', prefix='es', name='Español', album='Prepárate para Sorprenderte — Español'),
 dict(id='portuguese', ui='pt', iso3='por', prefix='pt', name='Português', album='Prepare-se para se Surpreender — Português'),
]
# Music videos that already live in this repo as plain MP4 (videos/videos.json). Others are Drive-only.
REPO_VIDEOS = {'en04': '/videos/en04-musicvideo.mp4', 'en15': '/videos/en15-musicvideo.mp4'}

def p(*a): return os.path.join(R, *a)

def seed():
    meta = json.load(open(p('audio', 'meta.json')))
    vids = {v['id']: v for v in json.load(open(p('videos', 'videos.json')))['videos']}
    out = dict(version=2, artist='Cesar Pinedo · Xclesiasteck', editions=[])
    lyrics = {}
    for e in EDS:
        h = open(p(e['id'], 'index.html')).read()
        cfg = json.loads(re.search(r'window\.XC_CFG=(\{.*?\});?\s*</script>', h, re.S).group(1))
        ed = dict(e, art='/assets/art/%s.svg' % e['id'], accent=cfg['accent'], accent2=cfg['accent2'], tracks=[])
        ed['album'] = cfg['album']
        lyr = {}
        for it in cfg['items']:
            tid = it['id']; n = tid[2:]
            parts = (it.get('a') or {}).get('p') or 0
            m = meta.get(tid, {})
            v = vids.get(tid, {})
            ed['tracks'].append(dict(
                id=tid, n=n, title=it['title'], sub=it.get('sub', ''), dur=m.get('dur'),
                instrumental=tid in cfg.get('instrumental', []),
                art=it.get('art'),
                mp3='/audio-mp3/%s/%s.mp3' % (e['id'], tid),
                b64=dict(base='/audio/%s/%s.mp3.b64.' % (e['id'], tid), parts=parts) if parts else None,
                videoUrl=REPO_VIDEOS.get(tid, ''),
                videoNote=('Drive file id %s (not directly playable; upload an MP4 from /owner)' % v['driveId']) if v.get('driveId') and tid not in REPO_VIDEOS else ''))
            if it.get('lyrics'): lyr[tid] = it['lyrics']
        lyrics[e['id']] = lyr
        out['editions'].append(ed)
    os.makedirs(p('data'), exist_ok=True)
    json.dump(lyrics, open(p('data', 'lyrics.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
    os.makedirs(p('config'), exist_ok=True)
    json.dump(out, open(p('config', 'tracks.json'), 'w'), ensure_ascii=False, indent=1)
    print('config/tracks.json:', sum(len(e['tracks']) for e in out['editions']), 'tracks')

def thumbs():
    from PIL import Image
    os.makedirs(p('data', 'thumbs'), exist_ok=True)
    for e in EDS:
        out = {}
        for f in sorted(os.listdir(p('art', e['id']))):
            m = re.search(r'data:image/jpeg;base64,([A-Za-z0-9+/=]+)', open(p('art', e['id'], f)).read())
            if not m: continue
            im = Image.open(io.BytesIO(base64.b64decode(m.group(1)))).convert('RGB'); im.thumbnail((200, 200))
            b = io.BytesIO(); im.save(b, 'JPEG', quality=72, optimize=True, progressive=True)
            out[f[:-4]] = 'data:image/jpeg;base64,' + base64.b64encode(b.getvalue()).decode()
        json.dump(out, open(p('data', 'thumbs', e['id'] + '.json'), 'w'), separators=(',', ':'))
    print('thumbs ok')

REDIRECT = '''<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>MusicFlink · {label}</title><meta name="robots" content="noindex">
<link rel="canonical" href="/player/#/chapter/{book}/{ch}">
<script>/* Chapter short link. The song is looked up at runtime in /config/chapters.json,
so changing the mapping never requires reprinting a QR code or regenerating this page. */
location.replace('/player/#/chapter/{book}/{ch}');</script>
<noscript><meta http-equiv="refresh" content="0;url=/player/#/chapter/{book}/{ch}"></noscript>
<style>body{{font:16px system-ui;background:#0b0b10;color:#eee;display:grid;place-items:center;height:100vh;margin:0}}a{{color:#f5c451}}</style>
</head><body><a href="/player/#/chapter/{book}/{ch}">▶ Tap to open · Toca para abrir · Toque para abrir</a></body></html>
'''

def pages():
    C = json.load(open(p('config', 'chapters.json')))
    book = C['book']
    for c in C['chapters']:
        if not c.get('track') and '--all' not in sys.argv: continue
        d = p(book, c['id']); os.makedirs(d, exist_ok=True)
        open(os.path.join(d, 'index.html'), 'w').write(REDIRECT.format(book=book, ch=c['id'], label=c['label']))
    print('pages:', len(C['chapters']))

def qr(base='https://tmcompanyllc.github.io'):
    import segno
    C = json.load(open(p('config', 'chapters.json')))
    os.makedirs(p('qr'), exist_ok=True)
    made = []
    for c in C['chapters']:
        if not c.get('track'): continue
        url = '%s/%s/%s' % (base.rstrip('/'), C['book'], c['id'])
        segno.make(url, error='m', micro=False).save(p('qr', '%s-%s.svg' % (C['book'], c['id'])), border=4, scale=10, dark='#000000', light='#ffffff')
        made.append(dict(chapter=c['id'], url=url, file='/qr/%s-%s.svg' % (C['book'], c['id'])))
    print('qr:', [m['chapter'] for m in made])

if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else ''
    {'seed': seed, 'pages': pages, 'thumbs': thumbs}.get(cmd, lambda: None)()
    if cmd == 'qr': qr(*[a for a in sys.argv[2:3] if not a.startswith('-')])
    if cmd not in ('seed', 'pages', 'thumbs', 'qr'): print(__doc__)
