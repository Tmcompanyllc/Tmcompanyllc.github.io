# Tmcompanyllc.github.io — XclesiastecK dashboards

Self-hosted music dashboards: `/english/`, `/spanish/`, `/portuguese/` and the hub `/`.

- Player: WaveformPlayer (MIT, vendored in `assets/vendor/`) + `assets/xc-player.js`.
- Audio: `audio/<lang>/<id>.mp3` (binary) **or** `<id>.mp3.b64.N` base64 parts (decoded in the browser to an MP3 blob).
- Cover art: `art/<lang>/<id>.svg` (embedded JPEG). Edition art: `assets/art/<lang>.svg`.
- Regenerate: `python3 build_site.py ingest <lang> <NN> <file.mp3|wav> [cover.jpg]` then `python3 build_site.py build`.

---

## MusicFlink player v2 (`/player/`) — branch `player-v2`

A rebuilt, mobile-first player that lives next to the existing pages (nothing old is removed or changed).
Static files only — no build step, no dependencies — so it runs on GitHub Pages as-is.

| Path | What it is |
|---|---|
| `/player/` | The player: featured song hero, videos row, track list, mini player, full now-playing view |
| `/owner/` | Owner area: featured song, chapter → song mapping, upload songs/videos (commits through the GitHub API) |
| `/ptbs/<chapter>` (`ch01`…`ch38`, `prologue`, `epilogue`) | QR short links → the song mapped to that chapter. Static pages exist for the mapped chapters; every other chapter goes through `404.html` |
| `404.html` | Router for any short link without a generated page (e.g. `/ptbs/ch7`, `/es/es13`, `/owner`) |
| `config/tracks.json` | Track manifest for the 3 editions (EN/ES/PT × 29): titles, durations, art, MP3 path, legacy base64 parts, `videoUrl` |
| `config/featured.json` | Homepage featured song per edition |
| `config/chapters.json` | Book `ptbs` chapter → song mapping |
| `i18n/strings.json` | Every UI string in English, Español, Português |
| `data/lyrics.json` | Lyrics for all editions (lazy-loaded in now-playing) |
| `audio-mp3/<edition>/<id>.mp3` | Plain MP3 files (see “Audio” below) |
| `data/thumbs/<edition>.json` | 200 px thumbnails, one request per edition, so the track list loads fast (full art stays in `art/`) |
| `qr/` | Sample QR codes (SVG) for the mapped chapters |
| `tools/` | `build_v2.py` (seed / pages / qr / thumbs) and `convert_audio.py` |
| `.github/workflows/player-v2-convert-audio.yml` | Manual-only workflow that produces `audio-mp3/` on a non-main branch |

### How to set the featured (homepage) song
Either:
1. Open **`/owner/` → Featured song**, pick a song for each edition (or tick “same song number for all editions”) and press **Save to GitHub** — or **Export JSON** and commit the file yourself; or
2. Edit `config/featured.json` by hand:
   ```json
   { "english": "en22", "spanish": "es22", "portuguese": "pt22" }
   ```
   IDs are `en|es|pt` + the two-digit track number. Nothing in the code is hardcoded; if an ID is missing the first track is shown.

### How to map chapters to songs (book “Prepare to Be Surprised”, id `ptbs`)
- One song per chapter. **Nothing is auto-assigned**: a chapter with `"track": null` shows “Not assigned yet”.
- `track` is the **song number** (`"01"`–`"29"`), not an edition ID, so one printed QR code works for every language: a reader with a Spanish phone hears the Spanish edition of that song.
- Edit in **`/owner/` → Chapter mapping** (Save to GitHub or Export JSON), or by hand in `config/chapters.json`:
  ```json
  { "id": "ch06", "label": "Chapter 6", "track": "13" }
  ```
- Seeded with the pairings already named in the PTBS story bible only: ch06 → 13 *I'm Still Yours*, ch10 → 06 *Every Road But One*, ch19 → 01 *Big House, No Home*, ch35 → 13 (reprise), epilogue → 22 *Prepare to Be Surprised*. Everything else is unassigned.
- Changing the mapping **never requires reprinting**: the short-link pages look the song up at runtime.
- Adding chapters: add an entry to `chapters`. Optional: `python3 tools/build_v2.py pages` writes static redirect pages for mapped chapters (`--all` for every chapter); without them the 404 router handles the link.

### QR codes and short links
- `/ptbs/ch06` (a tiny static page) → `/player/#/chapter/ptbs/ch06` → plays the mapped song. Unknown paths go through `404.html`, which also accepts `ch6`, `CH06/`, `prologue`, `epilogue`.
- Sample QRs: `qr/ptbs-ch06.svg`, `ptbs-ch10`, `ptbs-ch19`, `ptbs-ch35`, `ptbs-epilogue` (ECC M, 4-module quiet zone, pure black on white).
  They currently encode `https://tmcompanyllc.github.io/ptbs/<chapter>` (live only after this branch is merged).
- **When `musicflink.com` exists** (not registered — nothing was bought):
  1. Point the domain at GitHub Pages: apex `A` records `185.199.108.153`, `.109.153`, `.110.153`, `.111.153` (+ `AAAA` `2606:50c0:8000::153` … `8003::153`), and `www` `CNAME` → `tmcompanyllc.github.io`.
  2. Repo **Settings → Pages → Custom domain** = `musicflink.com`, enable HTTPS (this writes a `CNAME` file). Note: a user site’s custom domain applies to the whole `tmcompanyllc.github.io` site.
  3. `python3 tools/build_v2.py qr https://musicflink.com` → QRs now encode `https://musicflink.com/ptbs/ch06`.
  Then `musicflink.com/ptbs/ch01` is served by the same `ptbs/ch01/index.html` here — no code change.
  (Alternative if the player moves to Cloudflare Pages: same files, add `/ptbs/:ch  /player/#/chapter/ptbs/:ch  302` to `_redirects`.)

### Audio
- The originals (`audio/<lang>/<id>.mp3.b64.N`) were already **128 kbps CBR, 44.1 kHz stereo MP3**, but wrapped in base64 text (+33%) and decoded in the browser before playback.
- v2 serves **plain MP3** from `audio-mp3/`. Because the source is already a mobile bitrate, the default conversion is a **bit-exact stream copy** (no re-encode, no quality loss) plus ID3v2.3 title / artist / album / track / cover art:
  `python3 tools/convert_audio.py` (needs ffmpeg). Use `--reencode 128` (or 96/160) for WAV/FLAC or high-bitrate sources.
- Measured on all 87 tracks: **465.5 MB → 355.3 MB** (avg **5.35 MB → 4.08 MB** per track, incl. embedded cover art; audio alone 349.1 MB), and playback starts immediately (HTTP range streaming) instead of after a full 5 MB download + decode.
- If an MP3 is missing, the player automatically falls back to the legacy base64 parts, so the branch works before the MP3s are uploaded.
- Uploading the MP3s: run **Actions → “player-v2 · convert audio to plain MP3” → Run workflow** on `player-v2` (manual only, refuses `main`), or run the script locally and push `audio-mp3/`.
- Size budget: GitHub Pages sites are limited to 1 GB. Old base64 audio (465 MB) + videos (80 MB) + MP3 (355 MB) ≈ 0.9 GB, so remove `audio/*.b64.*` once v2 replaces the old pages (or move audio to Cloudflare R2).

### Video per track
- Each track in `config/tracks.json` has `"videoUrl"`: empty = audio only. Set it to a same-site path (`/videos/en15-musicvideo.mp4`) or any direct MP4/WebM URL.
- Currently wired: en04 *Dust on My Hands*, en15 *Let the Thunder Roll* (the MP4s already in `videos/`). Other music videos are only on Google Drive (`videoNote` keeps the Drive id); Drive links can’t be played inline — upload the MP4 in `/owner/` → Upload.
- Now-playing shows an **Audio / Video** toggle; switching keeps the position. Tapping a video card starts the video immediately.

### One-tap play, language, downloads
- Tapping any track row, the featured **Play** button or a video card starts playback in the same tap — no intermediate screen or second press. (A QR scan that lands on a chapter page tries to autoplay; if the phone blocks autoplay without a tap, the button reads “Tap to play”.)
- **EN / ES / PT** switcher changes both the interface language and the song edition (keeps the same song number if something is playing); remembered in `localStorage`; first visit follows the browser language; `?lang=es` forces it.
- **Download MP3** on every track and in now-playing; **Download album (ZIP of MP3s)** builds a ZIP in the browser (store mode — MP3 doesn’t compress further), so no 120 MB ZIP files have to be stored in the repo.

### Owner area (`/owner/`) — upload without editing code
- Create a **fine-grained personal access token**: GitHub → Settings → Developer settings → Fine-grained tokens → *Only select repositories*: `Tmcompanyllc.github.io` → Repository permissions → **Contents: Read and write** (nothing else). Short expiry recommended.
- `/owner/` → **GitHub connection**: repo `Tmcompanyllc/Tmcompanyllc.github.io`, branch (default **`player-v2`**), paste the token → Connect.
  The token is kept **only in this tab’s `sessionStorage`** (gone when the tab closes), never written to the repo, a URL, `localStorage` or the console. Saving to `main` is blocked unless you tick an explicit “allow main” box, because `main` publishes immediately.
- **Upload a song**: edition, *new track* or *replace N*, title, `.mp3` file → validated (extension, ID3/MPEG frame header, playable duration, ≤ 40 MB) → commits `audio-mp3/<edition>/<id>.mp3` and updates `config/tracks.json`.
- **Upload a video**: pick the song, `.mp4`/`.webm` ≤ 95 MB (GitHub’s per-file limit is 100 MB) → commits `videos/v2/<id>.mp4` and sets `videoUrl`.
- Featured song and chapter mapping save `config/featured.json` / `config/chapters.json`. Every save is a normal commit on the branch; merge the branch when you’re happy.
- Why not a serverless backend? It would need hosting (and a secret stored server-side). For one owner, a short-lived fine-grained token in the browser is simpler and costs nothing; a Cloudflare Worker that holds a GitHub App key is the upgrade path if more people need to upload.
