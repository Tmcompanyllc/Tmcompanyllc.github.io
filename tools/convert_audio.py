#!/usr/bin/env python3
"""Turn the base64 audio parts (audio/<lang>/<id>.mp3.b64.N) into plain MP3 files
(audio-mp3/<lang>/<id>.mp3) with ID3v2.3 tags: title, artist, album, track no., cover art.

Usage:  python3 tools/convert_audio.py [--reencode KBPS] [--root .]

The current sources are already 128 kbps CBR / 44.1 kHz / stereo MP3 (checked with ffprobe),
so by default the audio stream is copied bit-for-bit (no quality loss); the saving comes from
dropping the base64 wrapper (+33%) and the in-browser decode. Pass --reencode 128 (or 96, 160)
to force a libmp3lame CBR re-encode, e.g. if a future upload is WAV/FLAC or a higher bitrate.
Requires ffmpeg on PATH. Originals are never modified.
"""
import argparse, base64, glob, json, os, re, subprocess, sys, tempfile
ap = argparse.ArgumentParser()
ap.add_argument('--root', default=os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ap.add_argument('--reencode', type=int, default=0)
a = ap.parse_args()
R = a.root
T = json.load(open(os.path.join(R, 'config', 'tracks.json')))
report = []
for ed in T['editions']:
    lang = ed['id']
    os.makedirs(os.path.join(R, 'audio-mp3', lang), exist_ok=True)
    for t in ed['tracks']:
        parts = sorted(glob.glob(os.path.join(R, 'audio', lang, t['id'] + '.mp3.b64.*')), key=lambda p: int(p.rsplit('.', 1)[1]))
        if not parts:
            print('skip (no parts):', t['id']); continue
        raw = b''.join(base64.b64decode(open(p, 'rb').read()) for p in parts)
        b64size = sum(os.path.getsize(p) for p in parts)
        with tempfile.TemporaryDirectory() as td:
            src = os.path.join(td, 'src.mp3'); open(src, 'wb').write(raw)
            cover = None
            svg = os.path.join(R, 'art', lang, t['id'] + '.svg')
            if os.path.exists(svg):
                m = re.search(r'data:image/jpeg;base64,([A-Za-z0-9+/=]+)', open(svg).read())
                if m:
                    cover = os.path.join(td, 'cover.jpg'); open(cover, 'wb').write(base64.b64decode(m.group(1)))
            out = os.path.join(R, 'audio-mp3', lang, t['id'] + '.mp3')
            cmd = ['ffmpeg', '-v', 'error', '-y', '-i', src]
            if cover: cmd += ['-i', cover, '-map', '0:a', '-map', '1:v', '-c:v', 'copy', '-disposition:v', 'attached_pic',
                              '-metadata:s:v', 'title=Album cover', '-metadata:s:v', 'comment=Cover (front)']
            else: cmd += ['-map', '0:a']
            cmd += (['-c:a', 'libmp3lame', '-b:a', '%dk' % a.reencode, '-ar', '44100', '-ac', '2'] if a.reencode else ['-c:a', 'copy'])
            cmd += ['-map_metadata', '-1', '-id3v2_version', '3', '-write_id3v1', '1',
                    '-metadata', 'title=' + t['title'], '-metadata', 'artist=' + T['artist'],
                    '-metadata', 'album=' + ed['album'], '-metadata', 'track=%d/%d' % (int(t['n']), len(ed['tracks'])),
                    '-metadata', 'language=' + ed['iso3'], out]
            subprocess.run(cmd, check=True)
        report.append(dict(id=t['id'], b64=b64size, raw=len(raw), mp3=os.path.getsize(out)))
        print(t['id'], b64size, '->', os.path.getsize(out))
json.dump(report, open(os.path.join(R, 'audio-mp3', 'conversion-report.json'), 'w'), indent=1)
tb = sum(r['b64'] for r in report); tm = sum(r['mp3'] for r in report); n = len(report)
print('tracks %d  before %.1f MB (avg %.2f)  after %.1f MB (avg %.2f)' % (n, tb/1e6, tb/n/1e6, tm/1e6, tm/n/1e6))
