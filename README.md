# Tmcompanyllc.github.io — XclesiastecK dashboards

Self-hosted music dashboards: `/english/`, `/spanish/`, `/portuguese/` and the hub `/`.

- Player: WaveformPlayer (MIT, vendored in `assets/vendor/`) + `assets/xc-player.js`.
- Audio: `audio/<lang>/<id>.mp3` (binary) **or** `<id>.mp3.b64.N` base64 parts (decoded in the browser to an MP3 blob).
- Cover art: `art/<lang>/<id>.svg` (embedded JPEG). Edition art: `assets/art/<lang>.svg`.
- Regenerate: `python3 build_site.py ingest <lang> <NN> <file.mp3|wav> [cover.jpg]` then `python3 build_site.py build`.
