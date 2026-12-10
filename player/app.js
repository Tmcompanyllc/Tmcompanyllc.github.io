/* Tiny "store" (no compression) ZIP writer: MP3 is already compressed, so storing is
   as small as deflating and costs no CPU. Produces a Blob without copying the parts. */
(function(){
  const T=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;T[n]=c>>>0}
  function crc32(u8){let c=0xFFFFFFFF;for(let i=0;i<u8.length;i++)c=T[(c^u8[i])&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0}
  function dos(d){return{t:(d.getHours()<<11)|(d.getMinutes()<<5)|(d.getSeconds()>>1),d:((d.getFullYear()-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate()}}
  function Zip(){this.parts=[];this.cd=[];this.off=0;this.n=0}
  Zip.prototype.add=function(name,u8){
    const nm=new TextEncoder().encode(name),crc=crc32(u8),{t,d}=dos(new Date());
    const h=new DataView(new ArrayBuffer(30));
    h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x0800,true);h.setUint16(8,0,true);
    h.setUint16(10,t,true);h.setUint16(12,d,true);h.setUint32(14,crc,true);h.setUint32(18,u8.length,true);h.setUint32(22,u8.length,true);
    h.setUint16(26,nm.length,true);h.setUint16(28,0,true);
    this.parts.push(h.buffer,nm,u8);
    const c=new DataView(new ArrayBuffer(46));
    c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x0800,true);c.setUint16(10,0,true);
    c.setUint16(12,t,true);c.setUint16(14,d,true);c.setUint32(16,crc,true);c.setUint32(20,u8.length,true);c.setUint32(24,u8.length,true);
    c.setUint16(28,nm.length,true);c.setUint32(42,this.off,true);
    this.cd.push(c.buffer,nm);this.off+=30+nm.length+u8.length;this.n++;
  };
  Zip.prototype.blob=function(){
    let size=0;for(const p of this.cd)size+=p.byteLength;
    const e=new DataView(new ArrayBuffer(22));
    e.setUint32(0,0x06054b50,true);e.setUint16(8,this.n,true);e.setUint16(10,this.n,true);e.setUint32(12,size,true);e.setUint32(16,this.off,true);
    return new Blob([...this.parts,...this.cd,e.buffer],{type:'application/zip'});
  };
  window.MFZip=Zip;window.MFZip.crc32=crc32;
})();

/* MusicFlink player v2 — static, no build step, no dependencies.
   Data:  /config/tracks.json (catalog) · /config/featured.json · /config/chapters.json · /i18n/strings.json
   Routes (hash): #/  #/library  #/videos  #/track/<id>[/video]  #/chapter/<book>/<chapter>  */
(function(){
'use strict';
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const LANGS={en:'english',es:'spanish',pt:'portuguese'}, ED2UI={english:'en',spanish:'es',portuguese:'pt'};
const S={thumbs:{},cat:null,feat:null,chap:null,str:null,lang:'en',cur:null,queue:[],mode:'audio',lyr:{},blobs:{},q:'',sheet:false};
const audio=$('#audio');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const t=(k,v)=>{let s=(S.str[S.lang]||{})[k]??S.str.en[k]??k;if(v)for(const x in v)s=s.replace('{'+x+'}',v[x]);return s};
const fmt=s=>{if(!isFinite(s)||s<0)s=0;s=Math.round(s);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const ed=()=>S.cat.editions.find(e=>e.id===LANGS[S.lang]);
const byId=id=>{for(const e of S.cat.editions){const x=e.tracks.find(t=>t.id===id);if(x)return x}return null};
const edOf=tr=>S.cat.editions.find(e=>e.tracks.includes(tr));
const j=u=>fetch(u,{cache:'no-cache'}).then(r=>{if(!r.ok)throw new Error(u+' '+r.status);return r.json()});
const thumb=tr=>S.thumbs[tr.id]||(S.thumbsReady?tr.art||'':'data:image/gif;base64,R0lGODlhAQABAAAAACw=');
const icon={
 play:'<svg viewBox="0 0 24 24"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>',
 pause:'<svg viewBox="0 0 24 24"><rect x="6" y="5" width="4.2" height="14" rx="1.2"/><rect x="13.8" y="5" width="4.2" height="14" rx="1.2"/></svg>',
 next:'<svg viewBox="0 0 24 24"><path d="M5 6.2v11.6a.8.8 0 0 0 1.2.7L15 13v5h2.5V6H15v5L6.2 5.5A.8.8 0 0 0 5 6.2z"/></svg>',
 prev:'<svg viewBox="0 0 24 24"><path d="M19 6.2v11.6a.8.8 0 0 1-1.2.7L9 13v5H6.5V6H9v5l8.8-5.5a.8.8 0 0 1 1.2.7z"/></svg>',
 down:'<svg viewBox="0 0 24 24"><path d="M12 3.5v11m0 0-4.5-4.5M12 14.5l4.5-4.5M4.5 17.5v2h15v-2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
 chev:'<svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
 vid:'<svg viewBox="0 0 24 24"><rect x="3" y="6" width="13" height="12" rx="2.5"/><path d="m17 10.5 4-2.5v8l-4-2.5z"/></svg>',
 note:'<svg viewBox="0 0 24 24"><path d="M9 17.5V6l10-2v11.5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="6.5" cy="17.5" r="2.5"/><circle cx="16.5" cy="15.5" r="2.5"/></svg>'};

/* ---------- language ---------- */
function initLang(){
  const saved=localStorage.getItem('mf.lang');
  const nav=(navigator.languages||[navigator.language||'en']).map(x=>x.slice(0,2).toLowerCase()).find(x=>LANGS[x]);
  S.lang=LANGS[saved]?saved:(nav||'en');
}
function setLang(l,{keepTrack=true}={}){
  if(!LANGS[l]||l===S.lang)return;
  const n=S.cur&&S.cur.n, wasPlaying=!audio.paused, pos=audio.currentTime;
  S.lang=l;localStorage.setItem('mf.lang',l);document.documentElement.lang=l;
  applyTheme();
  // Same song number in the new edition, so switching language mid-song keeps your place in the album.
  if(keepTrack&&n){const tr=ed().tracks.find(x=>x.n===n);if(tr){load(tr,{autoplay:wasPlaying});}}
  render();
}
function applyTheme(){const e=ed();document.documentElement.style.setProperty('--ac',e.accent);document.documentElement.style.setProperty('--ac2',e.accent2)}

/* ---------- audio loading (plain MP3 first, base64-part fallback for the legacy files) ---------- */
async function b64Blob(tr){
  if(S.blobs[tr.id])return S.blobs[tr.id];
  if(!tr.b64||!tr.b64.parts)throw new Error('no source');
  const parts=await Promise.all(Array.from({length:tr.b64.parts},(_,i)=>fetch(tr.b64.base+i).then(r=>{if(!r.ok)throw new Error('part');return r.text()})));
  const bin=atob(parts.join('').replace(/\s+/g,'')),u8=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);
  return S.blobs[tr.id]=URL.createObjectURL(new Blob([u8],{type:'audio/mpeg'}));
}
async function trackBytes(tr){
  try{const r=await fetch(tr.mp3);if(r.ok&&/audio|mpeg|octet/.test(r.headers.get('content-type')||'audio'))return new Uint8Array(await r.arrayBuffer())}catch(e){}
  const u=await b64Blob(tr);return new Uint8Array(await (await fetch(u)).arrayBuffer());
}
let loadSeq=0;
function load(tr,{autoplay=true,at=0}={}){
  const seq=++loadSeq;S.cur=tr;S.queue=edOf(tr).tracks;
  if(S.mode==='video'&&!tr.videoUrl)S.mode='audio';
  stopVideo();
  audio.dataset.fallback='';audio.src=tr.mp3;
  if(at)audio.currentTime=at;
  if(autoplay){ // called synchronously from the tap handler → counts as a user gesture on iOS/Android
    const p=audio.play();if(p)p.catch(err=>{if(err.name==='NotAllowedError'){S.needTap=true;paint()}});
  }
  audio.onerror=async()=>{ // plain MP3 not on this branch yet → decode the legacy base64 parts
    if(seq!==loadSeq||audio.dataset.fallback)return;audio.dataset.fallback='1';
    try{audio.src=await b64Blob(tr);if(seq!==loadSeq)return;if(autoplay)audio.play().catch(()=>{S.needTap=true;paint()})}catch(e){toast(t('error'))}
  };
  mediaSession(tr);paint();
  if(S.mode==='video')startVideo();
}
function playTrack(tr,opts={}){ // ONE tap: start immediately, no intermediate screen
  S.needTap=false;
  if(opts.video&&tr.videoUrl){S.mode='video';load(tr,{autoplay:false});return}
  if(S.cur===tr){if(audio.paused&&S.mode==='audio')audio.play();else if(S.mode==='audio')audio.pause();paint();return}
  load(tr);
}
function toggle(){if(!S.cur)return;if(S.mode==='video'){const v=$('#npvideo');if(v){v.paused?v.play():v.pause()}return}audio.paused?audio.play():audio.pause()}
function step(d){if(!S.cur)return;const q=S.queue,i=q.indexOf(S.cur);const n=q[(i+d+q.length)%q.length];playTrack(n,{video:S.mode==='video'&&!!n.videoUrl})}
audio.addEventListener('ended',()=>step(1));
['play','pause','loadedmetadata'].forEach(e=>audio.addEventListener(e,paint));
audio.addEventListener('timeupdate',progress);

/* ---------- video (per-track optional videoUrl; plays instead of the audio, same position) ---------- */
function startVideo(fromTap){
  const tr=S.cur;if(!tr||!tr.videoUrl)return;S.mode='video';
  const at=audio.currentTime||0;audio.pause();
  openSheet();
  const v=$('#npvideo');if(!v)return;
  if(v.getAttribute('src')!==tr.videoUrl)v.src=tr.videoUrl;
  v.currentTime=at;const p=v.play();if(p)p.catch(()=>{});
}
function stopVideo(){const v=$('#npvideo');if(v&&!v.paused){const at=v.currentTime;v.pause();return at}return null}
function setMode(m){
  if(!S.cur||m===S.mode)return;
  if(m==='video'){if(!S.cur.videoUrl){toast(t('noVideo'));return}startVideo(true)}
  else{const v=$('#npvideo');const at=v?v.currentTime:0;if(v)v.pause();S.mode='audio';audio.currentTime=at;audio.play()}
  paint();
}

/* ---------- downloads ---------- */
const safe=s=>s.replace(/[\\/:*?"<>|]+/g,'').trim();
const fname=tr=>`${tr.n} - ${safe(tr.title)}.mp3`;
function saveBlob(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},4000)}
async function downloadTrack(tr){toast(t('preparing'));try{saveBlob(new Blob([await trackBytes(tr)],{type:'audio/mpeg'}),fname(tr));toast(t('downloadReady'))}catch(e){toast(t('error'))}}
async function downloadAlbum(){
  const e=ed(),z=new MFZip(),btn=$('#dlalbum');
  for(let i=0;i<e.tracks.length;i++){
    if(btn)btn.textContent=t('zipping',{n:i+1,t:e.tracks.length});
    try{z.add(fname(e.tracks[i]),await trackBytes(e.tracks[i]))}catch(err){}
  }
  saveBlob(z.blob(),safe(e.album)+' (MP3).zip');if(btn)btn.textContent=t('downloadAlbum');toast(t('downloadReady'));
}

/* ---------- media session (lock screen / headphones) ---------- */
function mediaSession(tr){
  if(!('mediaSession'in navigator))return;
  navigator.mediaSession.metadata=new MediaMetadata({title:tr.title,artist:S.cat.artist,album:edOf(tr).album,artwork:tr.art?[{src:tr.art,sizes:'640x640',type:'image/svg+xml'}]:[]});
  navigator.mediaSession.setActionHandler('play',()=>audio.play());navigator.mediaSession.setActionHandler('pause',()=>audio.pause());
  navigator.mediaSession.setActionHandler('nexttrack',()=>step(1));navigator.mediaSession.setActionHandler('previoustrack',()=>step(-1));
}

/* ---------- views ---------- */
const playing=tr=>S.cur===tr&&(S.mode==='video'||!audio.paused);
function row(tr){
  return `<li class="row${S.cur===tr?' on':''}" data-id="${tr.id}" tabindex="0" role="button" aria-label="${esc(t('play'))}: ${esc(tr.title)}">
   <span class="thumb"><img loading="lazy" decoding="async" src="${thumb(tr)}" alt=""><i class="eq${playing(tr)?' live':''}"><b></b><b></b><b></b></i></span>
   <span class="meta"><b>${esc(tr.title)}</b><small>${tr.n} · ${esc(tr.sub)}${tr.instrumental?' · '+t('instrumental'):''}</small></span>
   ${tr.videoUrl?`<button class="chip vbtn" data-video="${tr.id}" aria-label="${esc(t('video'))}">${icon.vid}<span>${t('hasVideo')}</span></button>`:''}
   <span class="dur">${fmt(tr.dur)}</span>
   <button class="ib dl" data-dl="${tr.id}" aria-label="${esc(t('download'))}" title="${esc(t('download'))}">${icon.down}</button></li>`;
}
function langSwitch(){
  return `<div class="lang" role="group" aria-label="${esc(t('language'))}">${Object.keys(LANGS).map(l=>`<button data-lang="${l}" class="${l===S.lang?'on':''}" aria-pressed="${l===S.lang}">${l.toUpperCase()}</button>`).join('')}</div>`;
}
function header(){
  return `<header class="top"><a class="brand" href="#/">${icon.note}<span>MusicFlink</span></a>
   <nav><a href="#/" class="${route().v==='home'?'on':''}">${t('home')}</a><a href="#/videos" class="${route().v==='videos'?'on':''}">${t('videos')}</a></nav>${langSwitch()}</header>`;
}
function home(){
  const e=ed(),fid=S.feat[e.id],f=e.tracks.find(x=>x.id===fid)||e.tracks[0];
  const list=e.tracks.filter(x=>!S.q||(x.title+' '+x.sub).toLowerCase().includes(S.q.toLowerCase()));
  const vids=e.tracks.filter(x=>x.videoUrl);
  return `${header()}<main>
  <section class="hero" style="--art:url('${f.art||e.art}')">
    <div class="heroart"><img src="${f.art||e.art}" alt="" fetchpriority="high"></div>
    <div class="herotxt"><span class="kicker">${t('featured')} · ${esc(e.name)}</span><h1>${esc(f.title)}</h1>
     <p>${esc(S.cat.artist)} · ${esc(e.album)}</p>
     <div class="acts"><button class="big" data-id="${f.id}">${playing(f)?icon.pause:icon.play}<span>${playing(f)?t('pause'):t('playFeatured')}</span></button>
     ${f.videoUrl?`<button class="ghost" data-video="${f.id}">${icon.vid}<span>${t('video')}</span></button>`:''}</div></div>
  </section>
  ${vids.length?`<section><h2>${t('videos')}</h2><div class="vrow">${vids.map(v=>`<button class="vcard" data-video="${v.id}"><img src="${thumb(v)}" alt=""><span>${icon.play}</span><b>${esc(v.title)}</b></button>`).join('')}</div></section>`:''}
  <section><div class="lh"><h2>${t('allSongs')} <small>${e.tracks.length} ${t('songs')}</small></h2>
   <button id="dlalbum" class="ghost sm">${icon.down}<span>${t('downloadAlbum')}</span></button></div>
   <input class="search" type="search" placeholder="${esc(t('search'))}" value="${esc(S.q)}" aria-label="${esc(t('search'))}">
   <ul class="list">${list.map(row).join('')||`<li class="empty">${t('empty')}</li>`}</ul></section>
  <footer><a href="/owner/">${t('ownerArea')}</a> · © Cesar Pinedo · Xclesiasteck</footer></main>`;
}
function videos(){
  const all=ed().tracks.filter(x=>x.videoUrl);
  return `${header()}<main><section><h2>${t('videos')}</h2>${all.length?`<div class="vgrid">${all.map(v=>`<button class="vcard" data-video="${v.id}"><img src="${thumb(v)}" alt=""><span>${icon.play}</span><b>${esc(v.title)}</b></button>`).join('')}</div>`:`<p class="empty">${t('noVideo')}</p>`}</section></main>`;
}
function chapterLabel(c){if(c.id==='prologue')return t('prologue');if(c.id==='epilogue')return t('epilogue');return t('chapter')+' '+parseInt(c.id.replace(/\D/g,''),10)}
function chapterView(book,ch){
  const c=(S.chap.book===book)&&S.chap.chapters.find(x=>x.id===ch);
  const tr=c&&c.track?ed().tracks.find(x=>x.n===c.track):null;
  const body=!c?`<p class="empty">${t('notAssigned')}</p>`:tr?`
     <div class="chcard"><img src="${tr.art}" alt=""><div><span class="kicker">${t('chapterSong')}</span><h2>${esc(tr.title)}</h2><p>${esc(tr.sub)}</p>
     <div class="acts"><button class="big" data-id="${tr.id}">${playing(tr)?icon.pause:icon.play}<span>${S.needTap?t('tapToPlay'):playing(tr)?t('pause'):t('play')}</span></button>
     ${tr.videoUrl?`<button class="ghost" data-video="${tr.id}">${icon.vid}<span>${t('video')}</span></button>`:''}</div></div></div>`
    :`<div class="chcard na"><div><span class="kicker">${t('chapterSong')}</span><h2>${t('notAssigned')}</h2><p>${t('notAssignedLong')}</p><a class="ghost" href="#/">${t('browseAlbum')}</a></div></div>`;
  return `${header()}<main><section><span class="kicker">${esc(S.chap.title)}</span><h1 class="chh">${c?chapterLabel(c):esc(ch)}</h1>${body}</section></main>`;
}
function sheet(){
  const tr=S.cur;if(!tr)return'';const e=edOf(tr),ly=(S.lyr[e.id]||{})[tr.id];
  return `<div class="sheet${S.sheet?' open':''}" role="dialog" aria-label="${esc(t('nowPlaying'))}">
   <div class="sh-top"><button class="ib" id="shclose" aria-label="${esc(t('close'))}">${icon.chev}</button><span>${t('nowPlaying')} · ${esc(e.name)}</span>${langSwitch()}</div>
   <div class="stage">${S.mode==='video'?`<video id="npvideo" playsinline controls preload="metadata" poster="${tr.art}"></video>`:`<img class="npart" src="${tr.art}" alt="">`}</div>
   <div class="modes" role="tablist"><button data-mode="audio" class="${S.mode==='audio'?'on':''}" role="tab">${icon.note}${t('audio')}</button><button data-mode="video" class="${S.mode==='video'?'on':''}${tr.videoUrl?'':' off'}" role="tab" ${tr.videoUrl?'':'aria-disabled="true"'}>${icon.vid}${t('video')}</button></div>
   <h2 class="nptitle">${esc(tr.title)}</h2><p class="npsub">${esc(S.cat.artist)} · ${esc(tr.sub)}</p>
   ${S.mode==='audio'?`<div class="seek"><input id="seek" type="range" min="0" max="1000" value="0" aria-label="seek"><div class="times"><span id="tcur">0:00</span><span id="tdur">${fmt(tr.dur)}</span></div></div>
   <div class="ctrl"><button class="ib" data-step="-1" aria-label="${esc(t('prev'))}">${icon.prev}</button><button class="pp" id="pp" aria-label="${esc(audio.paused?t('play'):t('pause'))}">${audio.paused?icon.play:icon.pause}</button><button class="ib" data-step="1" aria-label="${esc(t('next'))}">${icon.next}</button></div>`:''}
   <div class="npacts"><button class="ghost sm" data-dl="${tr.id}">${icon.down}<span>${t('download')}</span></button></div>
   <details class="lyrics"><summary>${t('lyrics')}</summary><pre>${ly?esc(ly):t('noLyrics')}</pre></details></div>`;
}
function mini(){
  const tr=S.cur;if(!tr)return'';
  return `<div class="mini" id="mini"><div class="mbar"><i id="mprog"></i></div><img src="${thumb(tr)}" alt=""><div class="mm" id="mopen"><b>${esc(tr.title)}</b><small>${S.mode==='video'?t('video'):esc(edOf(tr).name)}</small></div>
   <button class="ib" data-step="-1" aria-label="${esc(t('prev'))}">${icon.prev}</button><button class="pp sm" id="mpp" aria-label="${esc(t('play'))}">${(S.mode==='audio'&&!audio.paused)?icon.pause:icon.play}</button><button class="ib" data-step="1" aria-label="${esc(t('next'))}">${icon.next}</button></div>`;
}
function route(){const h=location.hash.replace(/^#\/?/,'').split('/');if(h[0]==='chapter')return{v:'chapter',book:h[1],ch:h[2]};if(h[0]==='videos')return{v:'videos'};if(h[0]==='track')return{v:'track',id:h[1],video:h[2]==='video'};return{v:'home'}}
let lastView='';
function render(){
  const r=route();document.title=(S.cur?S.cur.title+' · ':'')+'MusicFlink';
  const view=r.v==='chapter'?chapterView(r.book,r.ch):r.v==='videos'?videos():home();
  const app=$('#app'),sy=scrollY,v=$('#npvideo'),vt=v&&v.currentTime,vp=v&&!v.paused;
  app.innerHTML=view+mini()+sheet()+'<div id="toast"></div>';
  if(r.v===lastView)scrollTo(0,sy);lastView=r.v;
  document.body.classList.toggle('hasmini',!!S.cur);document.body.classList.toggle('lock',S.sheet);
  const nv=$('#npvideo');if(nv&&S.cur){nv.src=S.cur.videoUrl;if(vt)nv.currentTime=vt;if(vp||S.mode==='video')nv.play().catch(()=>{})}
  progress();
}
function paint(){render()}
function progress(){
  const d=audio.duration||(S.cur&&S.cur.dur)||0,c=audio.currentTime||0;
  const m=$('#mprog');if(m)m.style.width=(d?c/d*100:0)+'%';
  const s=$('#seek');if(s&&!s.matches(':active'))s.value=d?Math.round(c/d*1000):0;
  const tc=$('#tcur');if(tc)tc.textContent=fmt(c);const td=$('#tdur');if(td&&audio.duration)td.textContent=fmt(audio.duration);
}
function openSheet(){S.sheet=true;render()}
let tt;function toast(m){const el=$('#toast');if(!el)return;el.textContent=m;el.className='show';clearTimeout(tt);tt=setTimeout(()=>el.className='',2200)}

/* ---------- events (delegated) ---------- */
document.addEventListener('click',ev=>{
  const g=s=>ev.target.closest(s);let el;
  if(el=g('[data-lang]')){setLang(el.dataset.lang);return}
  if(el=g('[data-dl]')){ev.stopPropagation();downloadTrack(byId(el.dataset.dl));return}
  if(el=g('#dlalbum')){downloadAlbum();return}
  if(el=g('[data-video]')){ev.stopPropagation();playTrack(byId(el.dataset.video),{video:true});return}
  if(el=g('[data-mode]')){setMode(el.dataset.mode);return}
  if(el=g('[data-step]')){step(+el.dataset.step);return}
  if(g('#pp')||g('#mpp')){toggle();return}
  if(g('#mopen')){openSheet();return}
  if(g('#shclose')){S.sheet=false;if(S.mode==='video'){const v=$('#npvideo');const at=v?v.currentTime:0;S.mode='audio';audio.currentTime=at;if(v&&!v.paused)audio.play()}render();return}
  if(el=g('[data-id]')){playTrack(byId(el.dataset.id));return}
});
document.addEventListener('keydown',ev=>{if(ev.key==='Enter'&&ev.target.matches('.row'))playTrack(byId(ev.target.dataset.id));if(ev.key===' '&&ev.target===document.body){ev.preventDefault();toggle()}});
document.addEventListener('input',ev=>{
  if(ev.target.matches('.search')){S.q=ev.target.value;const pos=ev.target.selectionStart;render();const s=$('.search');s.focus();s.setSelectionRange(pos,pos)}
  if(ev.target.id==='seek'&&audio.duration)audio.currentTime=ev.target.value/1000*audio.duration;
});
addEventListener('hashchange',()=>{const r=route();if(r.v==='track'){const tr=byId(r.id);if(tr)playTrack(tr,{video:r.video})}render()});

/* ---------- boot ---------- */
Promise.all([j('/config/tracks.json'),j('/config/featured.json'),j('/config/chapters.json'),j('/i18n/strings.json')]).then(([cat,feat,chap,str])=>{
  Object.assign(S,{cat,feat,chap,str});
  const qs=new URLSearchParams(location.search);if(LANGS[qs.get('lang')])localStorage.setItem('mf.lang',qs.get('lang'));
  initLang();document.documentElement.lang=S.lang;applyTheme();
  const r=route();
  if(r.v==='track'){const tr=byId(r.id);if(tr){S.lang=ED2UI[edOf(tr).id];applyTheme();load(tr,{autoplay:true})}}  // deep link (?song= equivalents)
  if(r.v==='chapter'){const c=chap.chapters.find(x=>x.id===r.ch);const tr=c&&c.track&&ed().tracks.find(x=>x.n===c.track);if(tr)load(tr,{autoplay:true})} // QR scan: try to start right away
  render();
  Promise.all(S.cat.editions.map(e=>j('/data/thumbs/'+e.id+'.json').then(m=>Object.assign(S.thumbs,m)).catch(()=>{}))).then(()=>{S.thumbsReady=true;render()});
  j('/data/lyrics.json').then(l=>{S.lyr=l}).catch(()=>{});
}).catch(e=>{$('#app').innerHTML='<p class="empty">MusicFlink: '+esc(e.message)+'</p>'});
window.MF={S,playTrack,setLang,byId}; // for tests
})();
