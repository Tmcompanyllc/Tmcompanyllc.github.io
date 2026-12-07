/* Xclesiasteck self-hosted player — WaveformPlayer (MIT, vendored) + custom transport */
(function(){
var CFG=window.XC_CFG;
var SLUG=CFG.slug,SK='xc_dash_'+SLUG+'_v1',BASE=location.origin+'/'+SLUG+'/';
var ITEMS=CFG.items,BY={};ITEMS.forEach(function(t,i){t.n=i+1;BY[t.id]=t});
var P=new URLSearchParams(location.search);
var LISTEN=P.get('mode')==='listen'||P.has('playlist')||P.has('track')||P.has('song');
function $(i){return document.getElementById(i)}
function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
function fmt(s){s=Math.max(0,Math.floor(s||0));return Math.floor(s/60)+':'+('0'+s%60).slice(-2)}
var tt;function toast(m){var e=$('toast');e.textContent=m;e.style.display='block';clearTimeout(tt);tt=setTimeout(function(){e.style.display='none'},2000)}
function copy(txt,msg){if(navigator.clipboard&&navigator.clipboard.writeText){return navigator.clipboard.writeText(txt).then(function(){toast(msg||'Copied!');return true},function(){window.prompt('Copy:',txt)})}window.prompt('Copy:',txt);return Promise.resolve(true)}
var IC={play:'<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>',pause:'<svg viewBox="0 0 24 24"><path d="M6 5h4v14H6zm8 0h4v14h-4z"/></svg>',prev:'<svg viewBox="0 0 24 24"><path d="M6 6h2v12H6zm3.5 6 8.5 6V6z"/></svg>',next:'<svg viewBox="0 0 24 24"><path d="M16 6h2v12h-2zM6 18l8.5-6L6 6z"/></svg>',shuf:'<svg viewBox="0 0 24 24"><path d="M10.6 9.2 5.4 4 4 5.4l5.2 5.2zM14.5 4l2 2L4 18.6 5.4 20 18 7.5l2 2V4zm.3 9.4-1.4 1.4 3.1 3.1-2 2H20v-5.5l-2 2z"/></svg>',rep:'<svg viewBox="0 0 24 24"><path d="M7 7h10v3l4-4-4-4v3H5v6h2zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2z"/></svg>',vol:'<svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 5V4L7 9zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4z"/></svg>',mute:'<svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 5V4L7 9zm18.4 0L20 7.6 17.6 10 15.2 7.6 13.8 9l2.4 2.4-2.4 2.4 1.4 1.4 2.4-2.4 2.4 2.4 1.4-1.4-2.4-2.4z"/></svg>',share:'<svg viewBox="0 0 24 24"><path d="M18 16a3 3 0 0 0-2.4 1.2l-6.7-3.4a3 3 0 0 0 0-1.6l6.7-3.4A3 3 0 1 0 15 7l-6.7 3.4a3 3 0 1 0 0 3.2L15 17a3 3 0 1 0 3-1z"/></svg>'};
// ---------- state (same storage key/shape as earlier dashboards) ----------
var S;function defState(){return{titles:{},notes:{},lyrics:{},on:{},order:ITEMS.map(function(t){return t.id}),name:CFG.defaultName}}
function load(){try{S=JSON.parse(localStorage.getItem(SK))||defState()}catch(e){S=defState()}
S.titles=S.titles||{};S.notes=S.notes||{};S.lyrics=S.lyrics||{};S.on=S.on||{};S.name=S.name||CFG.defaultName;
var o=(S.order||[]).filter(function(i){return BY[i]});ITEMS.forEach(function(t){if(o.indexOf(t.id)<0)o.push(t.id)});S.order=o}
function save(){try{localStorage.setItem(SK,JSON.stringify(S))}catch(e){}}
load();
var PREFS={};try{PREFS=JSON.parse(localStorage.getItem('xc_player_prefs'))||{}}catch(e){}
function savePrefs(){try{localStorage.setItem('xc_player_prefs',JSON.stringify(PREFS))}catch(e){}}
var shuffle=!!PREFS.shuffle,repeat=PREFS.repeat||'all',vol=PREFS.vol==null?1:PREFS.vol,muted=false;
function title(t){return S.titles[t.id]||t.title}
function lyr(t){return S.lyrics[t.id]!=null?S.lyrics[t.id]:(t.lyrics||'')}
function playable(t){return !!(t&&t.a)}
function art(t){return t&&t.art?t.art:CFG.art}
var curLoad=null,cur=null,queue=[],editing=false,wp=null,loadSeq=0,playing=false,dur=0,ctime=0;
function selIds(){return S.order.filter(function(i){return S.on[i]&&playable(BY[i])})}
function queueList(){if(LISTEN)return queue;var s=selIds();var ids=s.length?s:S.order.filter(function(i){return playable(BY[i])});return ids.map(function(i){return BY[i]})}
// ---------- audio fetch (self-hosted MP3, split into base64 parts) ----------
var CACHE={},ORDER=[],UNLOCKED=false,readyId=null;
var SILENT='data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
function b64ToU8(b){b=String(b).replace(/\s+/g,'');var bin=atob(b),arr=new Uint8Array(bin.length);for(var i=0;i<bin.length;i++)arr[i]=bin.charCodeAt(i);return arr}
function partsBlob(base,n,type){var ps=[];for(var k=0;k<n;k++)ps.push(fetch(base+'.b64.'+k).then(function(r){if(!r.ok)throw new Error('HTTP '+r.status);return r.text()}).then(b64ToU8));
 return Promise.all(ps).then(function(parts){return URL.createObjectURL(new Blob(parts,{type:type}))})}
var unlocking=false;
function isSilent(a){var s=a&&(a.currentSrc||a.src)||'';return s.indexOf('data:audio/wav')===0}
// Safari/iOS only lets an <audio> element play() later if play() was first called on THAT element inside a tap.
// So on every tap we start the player's own element on a silent clip (sync, in the gesture), then swap in the real song.
function resumeAC(){try{var AC=window.AudioContext||window.webkitAudioContext;if(AC){window._xcAC=window._xcAC||new AC();window._xcAC.resume()}}catch(e){}}
function unlock(){
 try{ensureWP();var a=audioEl();if(!a||a.__xcU)return;a.__xcU=true;unlocking=true;
  try{a.src=SILENT;var pr=a.play();if(pr&&pr.then)pr.then(function(){unlocking=false}).catch(function(){unlocking=false})}catch(e){unlocking=false}}catch(e){unlocking=false}}
function showTap(){var b=$('xc-tap');if(!b){b=document.createElement('button');b.id='xc-tap';b.type='button';b.setAttribute('aria-label','Tap to play');b.innerHTML='\u25b6 Tap to play';
  b.style.cssText='position:absolute;inset:0;z-index:6;width:100%;height:100%;border-radius:0;background:rgba(0,0,0,.6);color:#fff;font-size:20px;font-weight:800;letter-spacing:.02em';
  b.onclick=function(ev){ev.stopPropagation();hideTap();var a=audioEl();if(a&&a.__xcU===undefined)a.__xcU=true;playNow()};$('artbox').appendChild(b)}b.style.display='flex'}
function hideTap(){var b=$('xc-tap');if(b)b.style.display='none'}
function setRowLoading(id,on){var el=document.querySelector('.item[data-id="'+id+'"]');if(!el)return;el.classList.toggle('loading',!!on);var d=el.querySelector('.dur');if(d){if(on){d.dataset.d=d.dataset.d||d.textContent;d.textContent='Loading\u2026'}else if(d.dataset.d){d.textContent=d.dataset.d;delete d.dataset.d}}}
function playErr(e){var name=e&&e.name||'';console.error('[XC player]',name,e&&e.message||e);playing=false;ui();
 if(name==='NotAllowedError'){toast('Tap \u25b6 to play');showTap()}
 else if(name==='NotSupportedError')toast('This file cannot be played in this browser');
 else toast('Could not play this track')}
function audioEl(){return wp&&wp.audio?wp.audio:document.querySelector('#wave audio')}
function isReady(t){var a=audioEl();return !!(wp&&a&&a.readyState>=2&&(!t||readyId===t.id))}
function playNow(){if(!wp)return;try{var pr=wp.play();if(pr&&pr.catch)pr.catch(playErr);else if(!pr){var a=audioEl();if(a){var p2=a.play();if(p2&&p2.catch)p2.catch(playErr)}}}catch(e){playErr(e)}}
function audioUrl(t){
 if(CACHE[t.id])return CACHE[t.id];
 var a=t.a,p;
 if(a.src)p=Promise.resolve(a.src);
 else p=partsBlob(CFG.audioBase+t.id+'.mp3',a.p,'audio/mpeg');
 CACHE[t.id]=p;ORDER.push(t.id);
 p.catch(function(){delete CACHE[t.id]});
 while(ORDER.length>4){var old=ORDER.shift();if(cur&&old===cur.id){ORDER.push(old);continue}var op=CACHE[old];delete CACHE[old];if(op)op.then(function(u){if(typeof u==='string'&&u.indexOf('blob:')===0)URL.revokeObjectURL(u)})}
 return p}
function prefetchNext(){var q=queueList();if(!cur||q.length<2)return;var i=q.indexOf(cur);var n=q[(i+1)%q.length];if(n&&!shuffle)audioUrl(n)}
// ---------- artwork -> PNG for Media Session ----------
var PNG={};
function artPng(url){if(PNG[url])return PNG[url];PNG[url]=new Promise(function(res){var im=new Image();im.onload=function(){try{var c=document.createElement('canvas');c.width=c.height=512;c.getContext('2d').drawImage(im,0,0,512,512);res(c.toDataURL('image/png'))}catch(e){res(null)}};im.onerror=function(){res(null)};im.src=url});return PNG[url]}
// ---------- player ----------
function ensureWP(){if(wp)return wp;
 wp=new WaveformPlayer($('wave'),{url:'',height:72,waveformStyle:'mirror',barWidth:3,barSpacing:2,barRadius:2,colorPreset:'dark',waveformColor:'rgba(255,255,255,.22)',progressColor:[CFG.accent,CFG.accent2],showControls:false,showInfo:false,showTime:false,showHoverTime:true,seekHandle:false,enableMediaSession:false,singlePlay:true,preload:'auto',volume:vol,
  onTimeUpdate:function(c,d){ctime=c;if(d&&isFinite(d))dur=d;tick()},
  onPlay:function(){if(isSilent(audioEl()))return;playing=true;hideTap();ui()},onPause:function(){if(isSilent(audioEl()))return;playing=false;ui()},onEnd:function(){if(isSilent(audioEl()))return;playing=false;ended()},
  onError:function(){if(isSilent(audioEl()))return;toast('Could not play this track')}});
 return wp}
function ended(){if(repeat==='one'){wp.seekTo(0);wp.play();return}
 var q=queueList(),i=q.indexOf(cur);if(!shuffle&&repeat==='off'&&i===q.length-1){ui();return}step(1,true)}
function step(d,auto){var q=queueList();if(!q.length)return;if(d<0&&ctime>4&&!auto){wp&&wp.seekTo(0);return}
 var i=q.indexOf(cur),n;if(shuffle&&q.length>1){do{n=q[Math.floor(Math.random()*q.length)]}while(n===cur)}else n=q[i<0?0:(i+d+q.length)%q.length];play(n)}
function setNow(t){
 $('ntitle').textContent=title(t);$('nsub').textContent=t.sub||'';
 var a=art(t);$('nart').src=a;$('mart').src=a;$('mt').textContent=title(t);
 var hue=(CFG.hue+(t.n*37))%360;document.documentElement.style.setProperty('--glow','hsl('+hue+' 85% 55% / .65)');
 document.title=title(t)+' · '+CFG.artist;dur=t.a?t.a.d||0:0;ctime=0;$('tcur').textContent='0:00';$('tdur').textContent=fmt(dur);
 buildLyrics(t);mediaMeta(t)}
function play(t,startAt,cueOnly){if(!playable(t))return;
 if(!cueOnly)resumeAC();
 if(!cueOnly&&cur===t&&isReady(t)){if(playing){wp.pause();return}playNow();return}
 if(!cueOnly&&cur===t&&curLoad&&!isReady(t)){curLoad.then(function(){if(cur===t)playNow()});return}
 if(!cueOnly)unlock();cur=t;var my=++loadSeq;hideTap();if(wp&&playing&&!cueOnly){try{wp.pause()}catch(e){}}setNow(t);render();if(!cueOnly)setRowLoading(t.id,true);
 $('artbox').classList.add('loading');$('pp').disabled=false;
 ensureWP();
 curLoad=audioUrl(t).then(function(u){if(my!==loadSeq)return;
  return wp.loadTrack(u,title(t),CFG.artist,{waveform:t.a.w||null,duration:t.a.d||null,autoplay:false}).then(function(){if(my!==loadSeq)return;$('artbox').classList.remove('loading');setRowLoading(t.id,false);readyId=t.id;dur=t.a.d||0;ctime=0;
   try{wp.setVolume(muted?0:vol)}catch(e){}
   if(startAt)wp.seekTo(startAt);
   if(cueOnly){tick();return}
   playNow();prefetchNext()})})
 .catch(function(e){if(my!==loadSeq)return;$('artbox').classList.remove('loading');setRowLoading(t.id,false);console.error('[XC player] load failed',e);toast('Audio failed to load — check connection')});
 ui()}
function toggle(){resumeAC();if(!cur){var q=queueList();if(q.length)play(q[0]);return}if(!wp)return play(cur);if(playing){wp.pause();return}if(isReady(cur)){playNow();return}play(cur)}
function ui(){var pi=playing?IC.pause:IC.play;$('pp').innerHTML=pi;$('mpp').innerHTML=pi;$('pp').setAttribute('aria-label',playing?'Pause':'Play');
 $('shuf').classList.toggle('act',shuffle);$('rep').classList.toggle('act',repeat!=='off');$('rep').title='Repeat: '+repeat;$('repb').textContent=repeat==='one'?'1':'';
 $('mute').innerHTML=muted||vol==0?IC.mute:IC.vol;
 if('mediaSession' in navigator)try{navigator.mediaSession.playbackState=playing?'playing':'paused'}catch(e){}}
var lastPos=0;
function tick(){$('tcur').textContent=fmt(ctime);$('tdur').textContent=fmt(dur);$('mprog').style.width=(dur?ctime/dur*100:0)+'%';syncLyrics();
 if('mediaSession' in navigator&&navigator.mediaSession.setPositionState&&dur&&Math.abs(ctime-lastPos)>1){lastPos=ctime;try{navigator.mediaSession.setPositionState({duration:dur,position:Math.min(ctime,dur),playbackRate:1})}catch(e){}}}
function mediaMeta(t){if(!('mediaSession' in navigator))return;var ms=navigator.mediaSession;
 var md={title:title(t),artist:CFG.artist,album:CFG.album,artwork:[]};try{ms.metadata=new MediaMetadata(md)}catch(e){}
 artPng(art(t)).then(function(png){if(cur!==t)return;try{md.artwork=png?[{src:png,sizes:'512x512',type:'image/png'}]:[{src:location.origin+art(t),sizes:'640x640',type:'image/svg+xml'}];ms.metadata=new MediaMetadata(md)}catch(e){}})}
if('mediaSession' in navigator){var ms=navigator.mediaSession,h=function(a,f){try{ms.setActionHandler(a,f)}catch(e){}};
 h('play',function(){if(!playing)toggle()});h('pause',function(){if(playing)toggle()});h('previoustrack',function(){step(-1)});h('nexttrack',function(){step(1)});
 h('seekto',function(d){if(wp&&d.seekTime!=null)wp.seekTo(d.seekTime)});h('seekbackward',function(d){if(wp)wp.seekTo(Math.max(0,ctime-(d.seekOffset||10)))});h('seekforward',function(d){if(wp)wp.seekTo(Math.min(dur,ctime+(d.seekOffset||10)))})}
// ---------- lyrics (auto-timed sync) ----------
var LL=[],lyFull=false,lastIdx=-1,userScroll=0;
function buildLyrics(t){var box=$('lyrics'),txt=lyr(t);LL=[];lastIdx=-1;
 if(!txt.trim()){box.innerHTML='<div class="none">'+(CFG.instrumental&&CFG.instrumental.indexOf(t.id)>=0?'♪ Instrumental':'Lyrics not available yet.')+'</div>';return}
 var lines=txt.split(/\r?\n/),h='',tot=0;
 lines.forEach(function(l){l=l.trim();if(!l)return;var m=l.match(/^\[(.+)\]$/)||l.match(/^\((.+)\)$/);
  if(m&&l.length<60){h+='<div class="sec">'+esc(m[1])+'</div>';return}
  var w=l.length+12;LL.push({w:w,s:tot});tot+=w;h+='<div class="ln" data-i="'+(LL.length-1)+'">'+esc(l)+'</div>'});
 LL.forEach(function(x){x.f=x.s/tot});box.innerHTML=h;box.scrollTop=0}
function lineAt(c){if(!dur||!LL.length)return -1;var a=dur*0.06,b=dur*0.94;if(c<a)return -1;var f=(c-a)/(b-a);for(var i=LL.length-1;i>=0;i--)if(f>=LL[i].f)return i;return 0}
function syncLyrics(){if(lyFull||!LL.length)return;var i=lineAt(ctime);if(i===lastIdx)return;lastIdx=i;var box=$('lyrics');
 var els=box.querySelectorAll('.ln');for(var k=0;k<els.length;k++){els[k].classList.toggle('on',k===i);els[k].classList.toggle('past',k<i)}
 if(i>=0&&Date.now()-userScroll>3500){var el=els[i];box.scrollTop=el.offsetTop-box.clientHeight*0.35}}
$('lyrics').addEventListener('wheel',function(){userScroll=Date.now()},{passive:true});$('lyrics').addEventListener('touchmove',function(){userScroll=Date.now()},{passive:true});
$('lyrics').onclick=function(e){var l=e.target.closest('.ln');if(!l||!wp||!dur||lyFull)return;var x=LL[+l.dataset.i];wp.seekTo(dur*0.06+x.f*dur*0.88+0.01);userScroll=0};
$('lyt').onclick=function(){lyFull=!lyFull;$('lyrics').classList.toggle('full',lyFull);this.textContent=lyFull?'Synced view':'Full lyrics';lastIdx=-2;if(!lyFull)syncLyrics()};
// ---------- share ----------
function songUrl(t){return BASE+'?song='+encodeURIComponent(t.id)+'&mode=listen'}
function plUrl(){var s=selIds();if(!s.length)s=S.order.filter(function(i){return playable(BY[i])});return BASE+'?playlist='+s.join(',')+'&title='+encodeURIComponent(S.name||CFG.defaultName)+'&mode=listen'}
var mobile=window.matchMedia&&matchMedia('(pointer:coarse)').matches;
function shareLink(url,name,btn){var done=function(){if(btn){var o=btn.innerHTML;btn.textContent='Copied!';btn.classList.add('on');setTimeout(function(){btn.innerHTML=o;btn.classList.remove('on')},1800)}};
 if(mobile&&navigator.share){navigator.share({title:name,text:name+' — '+CFG.artist,url:url}).catch(function(){copy(url,'Link copied!').then(done)});return}
 copy(url,'Link copied!').then(done)}
$('shs').onclick=function(){if(cur)shareLink(songUrl(cur),title(cur),this)};
$('share').onclick=function(){shareLink(plUrl(),S.name||CFG.defaultName,this)};
// ---------- transport wiring ----------
$('pp').onclick=toggle;$('mpp').onclick=toggle;$('prev').onclick=function(){step(-1)};$('next').onclick=function(){step(1)};$('mprev').onclick=function(){step(-1)};$('mnext').onclick=function(){step(1)};
$('shuf').onclick=function(){shuffle=!shuffle;PREFS.shuffle=shuffle;savePrefs();ui();toast('Shuffle '+(shuffle?'on':'off'))};
$('rep').onclick=function(){repeat=repeat==='all'?'one':repeat==='one'?'off':'all';PREFS.repeat=repeat;savePrefs();ui();toast('Repeat: '+repeat)};
$('vol').value=vol;$('vol').oninput=function(){vol=+this.value;muted=false;PREFS.vol=vol;savePrefs();if(wp)wp.setVolume(vol);ui()};
$('mute').onclick=function(){muted=!muted;if(wp)wp.setVolume(muted?0:vol);ui()};
document.addEventListener('keydown',function(e){var tg=e.target.tagName;if(tg==='INPUT'||tg==='TEXTAREA'||tg==='SELECT'||e.target.isContentEditable)return;
 if(e.code==='Space'||e.key===' '){e.preventDefault();toggle()}else if(e.key==='ArrowRight'&&wp){wp.seekTo(Math.min(dur,ctime+5))}else if(e.key==='ArrowLeft'&&wp){wp.seekTo(Math.max(0,ctime-5))}else if(e.key==='n')step(1);else if(e.key==='p')step(-1)},true);
// ---------- list ----------
function row(t,i,listen){var id=esc(t.id),c=t===cur,pl=playable(t),on=!!S.on[t.id];
 return '<div class="item'+(c?' cur':'')+'" data-id="'+id+'" role="button" tabindex="0" aria-label="'+(pl?'Play ':'')+esc(title(t))+'"><div class="ih">'+(listen?'':'<input type="checkbox" data-chk="'+id+'" '+(on?'checked':'')+' aria-label="Add to playlist" '+(pl?'':'disabled')+'>')+
 '<span class="num">'+(c&&playing?'♪':(listen?i+1:t.n))+'</span><div class="it"><b>'+esc(title(t))+'</b><small>'+esc(t.sub||'')+(S.notes[t.id]?' · 📝 '+esc(S.notes[t.id]).slice(0,60):'')+'</small></div>'+
 (pl?'<span class="dur">'+fmt(t.a.d)+'</span><button class="mini p" data-play="'+id+'" aria-label="Play">'+IC.play+'</button>':'<span class="exp">Audio exporting…</span><button class="mini" disabled aria-label="Audio exporting">'+IC.play+'</button>')+'</div>'+
 (listen?'':'<div class="acts">'+(pl?'<button data-link="'+id+'">🔗 Share</button>':'')+'<button data-lyr="'+id+'">📝 Lyrics</button><span class="editonly"><button data-up="'+id+'" aria-label="Move up">▲</button> <button data-dn="'+id+'" aria-label="Move down">▼</button></span></div>'+
 '<div class="edit"><input type="text" data-ren="'+id+'" value="'+esc(title(t))+'" aria-label="Track title"><textarea data-note="'+id+'" placeholder="Notes…" aria-label="Notes">'+esc(S.notes[t.id]||'')+'</textarea></div>')+'</div>'}
function render(){
 if(LISTEN){$('list').innerHTML=queue.map(function(t,i){return row(t,i,true)}).join('');$('stat').textContent=queue.length+' track'+(queue.length==1?'':'s');return}
 var qv=($('q').value||'').toLowerCase(),n=0,np=0,h='';
 S.order.forEach(function(id){var t=BY[id];if(playable(t))np++;var hay=(title(t)+' '+t.title+' '+(t.sub||'')+' '+(S.notes[id]||'')).toLowerCase();if(qv&&hay.indexOf(qv)<0)return;n++;h+=row(t,0,false)});
 $('list').innerHTML=h;var sel=selIds().length;
 $('stat').textContent=ITEMS.length+' songs · '+np+' playable · '+(ITEMS.length-np)+' exporting · '+sel+' in playlist'+(qv?' · '+n+' shown':'')}
function startItem(t){if(!playable(t))return;if(cur===t&&(playing||isReady(t)))toggle();else play(t);if(window.innerWidth<900)window.scrollTo({top:0,behavior:'smooth'})}
$('list').onclick=function(e){if(e.target.closest('input,textarea,select'))return;
 var b=e.target.closest('button');if(b){var d=b.dataset;e.stopPropagation();
  if(d.play){startItem(BY[d.play]);return}
  if(d.link){shareLink(songUrl(BY[d.link]),title(BY[d.link]),b);return}
  if(d.lyr){openLyrics(d.lyr);return}
  if(d.up||d.dn){var id=d.up||d.dn,i=S.order.indexOf(id),j=d.up?i-1:i+1;if(j>=0&&j<S.order.length){S.order.splice(i,1);S.order.splice(j,0,id);save();render()}return}
  return}
 var item=e.target.closest('.item');if(item)startItem(BY[item.dataset.id])};
$('list').addEventListener('pointerdown',function(e){if(e.pointerType!=='mouse')return;var it=e.target.closest('.item[data-id]');if(!it)return;var t=BY[it.dataset.id];if(playable(t)&&t!==cur)audioUrl(t)});
$('list').addEventListener('keydown',function(e){if(e.target.closest('input,textarea,select,button'))return;var item=e.target.closest('.item');if(!item)return;if(e.key==='Enter'||e.key===' '){e.preventDefault();startItem(BY[item.dataset.id])}});
$('list').onchange=function(e){var c=e.target.dataset.chk;if(c){S.on[c]=e.target.checked;save();render()}};
$('list').oninput=function(e){var d=e.target.dataset;if(d.ren){var v=e.target.value.trim();if(v&&v!==BY[d.ren].title)S.titles[d.ren]=v;else delete S.titles[d.ren];save()}else if(d.note){if(e.target.value)S.notes[d.note]=e.target.value;else delete S.notes[d.note];save()}};
$('list').addEventListener('focusout',function(e){if(e.target.dataset.ren||e.target.dataset.note){render();if(cur)setNow(cur)}});
$('plname').value=S.name;$('plname').oninput=function(){S.name=this.value;save()};
$('editBtn').onclick=function(){editing=!editing;document.body.classList.toggle('editing',editing);this.textContent='✏️ Edit Mode: '+(editing?'ON':'OFF');this.className=editing?'on':''};
$('selAll').onclick=function(){ITEMS.forEach(function(t){if(playable(t))S.on[t.id]=true});save();render();toast('All playable songs selected')};
$('clr').onclick=function(){S.on={};save();render()};
$('q').oninput=render;
$('reset').onclick=function(){if(confirm('Reset all edits (titles, notes, lyrics, order, playlist) to default?')){localStorage.removeItem(SK);load();$('plname').value=S.name;render();toast('Reset to default')}};
$('exp').onclick=function(){var blob=new Blob([JSON.stringify({dashboard:SLUG,exported:new Date().toISOString(),state:S},null,2)],{type:'application/json'});var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='xclesiasteck-'+SLUG+'-edits.json';document.body.appendChild(a);a.click();setTimeout(function(){document.body.removeChild(a)},500);toast('Exported')};
$('imp').onclick=function(){$('impf').click()};
$('impf').onchange=function(){var f=this.files[0];if(!f)return;var r=new FileReader();r.onload=function(){try{var j=JSON.parse(r.result),s=j.state||j;if(!s.order&&!s.titles)throw 0;localStorage.setItem(SK,JSON.stringify(s));load();$('plname').value=S.name;render();toast('Imported')}catch(e){toast('Invalid JSON file')}};r.readAsText(f);this.value=''};
var dId=null;
function openLyrics(id){dId=id;var t=BY[id];$('dt').textContent=title(t);$('dta').value=lyr(t);$('dta').readOnly=!editing;$('dsave').style.display=editing?'':'none';$('drawer').style.display='flex'}
$('dclose').onclick=function(){$('drawer').style.display='none'};
$('dcopy').onclick=function(){copy($('dta').value,'Lyrics copied!')};
$('dsave').onclick=function(){var v=$('dta').value;if(v===(BY[dId].lyrics||''))delete S.lyrics[dId];else S.lyrics[dId]=v;save();toast('Lyrics saved');if(cur&&cur.id===dId)buildLyrics(cur)};
$('drawer').onclick=function(e){if(e.target===this)this.style.display='none'};
// ---------- init ----------
$('prev').innerHTML=IC.prev;$('next').innerHTML=IC.next;$('mprev').innerHTML=IC.prev;$('mnext').innerHTML=IC.next;$('shuf').innerHTML=IC.shuf;$('rep').insertAdjacentHTML('afterbegin',IC.rep);$('shs').insertAdjacentHTML('afterbegin',IC.share+' ');
var start=null;
if(LISTEN){document.body.classList.add('listen');
 var ids=(P.get('playlist')||'').split(',').filter(Boolean),one=P.get('song')||P.get('track');
 queue=ids.map(function(i){return BY[i]}).filter(playable);
 if(one&&playable(BY[one])&&!queue.length)queue=[BY[one]];
 if(!queue.length)queue=ITEMS.filter(playable);
 var nm=P.get('title');$('h1').textContent=nm||(one&&BY[one]?title(BY[one]):CFG.defaultName);
 start=one&&playable(BY[one])?BY[one]:queue[0]}
else start=queueList()[0];
render();
if(start){play(start,0,true)}
else{$('ntitle').textContent='Audio exporting…';$('nsub').textContent='Songs appear here as soon as their audio is exported.';$('pp').disabled=true}
ui();
})();
