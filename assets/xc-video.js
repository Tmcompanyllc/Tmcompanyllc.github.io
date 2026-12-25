/* Xclesiasteck music video dashboards — Video.js 10 (Apache-2.0, CDN module) + playlist queue,
   WebVTT lyrics + chapters (generated in the browser), Media Session and per-song sharing. */
(function(){
var CFG=window.XC_VCFG,L=CFG.t,SLUG=CFG.slug;
var ITEMS=CFG.items,BY={};ITEMS.forEach(function(t,i){t.n=i+1;BY[t.id]=t});
var BASE=location.origin+'/'+SLUG+'/videos/',AUDIO=location.origin+'/'+SLUG+'/';
var P=new URLSearchParams(location.search);
function $(i){return document.getElementById(i)}
function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
function vtx(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/-->/g,'→')}
function ts(s){s=Math.max(0,s);var h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=(s%60).toFixed(3);return ('0'+h).slice(-2)+':'+('0'+m).slice(-2)+':'+(x<10?'0':'')+x}
function fmt(s){s=Math.max(0,Math.floor(s||0));return Math.floor(s/60)+':'+('0'+s%60).slice(-2)}
var tt;function toast(m){var e=$('toast');e.textContent=m;e.style.display='block';clearTimeout(tt);tt=setTimeout(function(){e.style.display='none'},2200)}
var V=$('vid'),VP=$('vp');
var cur=null,mode=null,audioMode=false,seq=0,LINES=[],CH=[],off=0,lastLine=-2,trackEls=[],blobs=[];
function hasAudio(t){return !!(t&&t.a)}
function hasVideo(t){return !!(t&&t.v&&(t.v.src||t.v.b||t.v.driveId))}
function driveIdOf(t){return t&&t.v&&t.v.driveId}
function hideDrive(){var f=document.getElementById('driveEmbed');if(f){f.hidden=true;var i=f.querySelector('iframe');if(i)i.removeAttribute('src')}}
function showDrive(t){var stage=$('stage');var f=document.getElementById('driveEmbed');if(!f){f=document.createElement('div');f.id='driveEmbed';f.className='drive-embed';f.innerHTML='<iframe allow="autoplay; fullscreen; encrypted-media; picture-in-picture" allowfullscreen title="Music video"></iframe><div class="drive-bar"><a class="btn" target="_blank" rel="noopener"></a><a class="btn" target="_blank" rel="noopener"></a></div>';stage.appendChild(f)}var id=driveIdOf(t);f.hidden=false;var iframe=f.querySelector('iframe');iframe.src='https://drive.google.com/file/d/'+id+'/preview';iframe.title=t.title;var links=f.querySelectorAll('a');links[0].href='https://drive.google.com/file/d/'+id+'/view';links[0].textContent='Open in Drive';links[1].href='/videos/#'+encodeURIComponent(t.id);links[1].textContent='Video Hub';}
// ---------- self-hosted media (plain URL or base64 text parts -> Blob) ----------
var CACHE={};
function b64ToU8(b){b=String(b).replace(/\s+/g,'');var bin=atob(b),arr=new Uint8Array(bin.length);for(var i=0;i<bin.length;i++)arr[i]=bin.charCodeAt(i);return arr}
function partsBlob(base,n,type){var ps=[];for(var k=0;k<n;k++)ps.push(fetch(base+'.b64.'+k).then(function(r){if(!r.ok)throw new Error('HTTP '+r.status);return r.text()}).then(b64ToU8));
 return Promise.all(ps).then(function(parts){return URL.createObjectURL(new Blob(parts,{type:type}))})}
var UNLOCKED=false,SILENT='data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
function unlock(){try{var AC=window.AudioContext||window.webkitAudioContext;if(AC){window._xcAC=window._xcAC||new AC();window._xcAC.resume()}}catch(e){}
 if(UNLOCKED)return;try{var a=new Audio(SILENT);var pr=a.play();if(pr&&pr.then)pr.then(function(){UNLOCKED=true;a.pause();a.src=''}).catch(function(){})}catch(e){}}
function playErr(e){var name=e&&e.name||'';console.error('[XC video]',name,e&&e.message||e);
 if(name==='NotAllowedError')toast(L.tapPlay);else if(name==='NotSupportedError')toast('This file cannot be played in this browser');else toast(L.err)}
function playMedia(){try{var pr=V.play();if(pr&&pr.catch)pr.catch(playErr)}catch(e){playErr(e)}}
function mediaUrl(t,kind){var key=kind+t.id;if(CACHE[key])return CACHE[key];var p;
 if(kind==='v'){var v=t.v;p=v.src?Promise.resolve(v.src):partsBlob(v.b,v.p,'video/mp4')}
 else{var a=t.a;p=a.src?Promise.resolve(a.src):partsBlob(CFG.audioBase+t.id+'.mp3',a.p,'audio/mpeg').catch(function(){return CFG.audioBase+t.id+'.mp3'})}
 CACHE[key]=p;p.catch(function(){delete CACHE[key]});return p}
// ---------- lyrics model (auto-timed, same weighting as the audio dashboards) ----------
function parse(t){var raw=(t.lyrics||'').split(/\r?\n/),out=[],secs=[],hasSec=/^\s*\[.+\]\s*$/m.test(t.lyrics||''),seen=false,tot=0,cs=null;
 raw.forEach(function(l){l=l.trim();if(!l)return;var b=l.match(/^\[(.+)\]$/),pz=l.match(/^\((.+)\)$/);
  if(b&&l.length<60){seen=true;cs={name:b[1].trim(),first:-1};secs.push(cs);out.push({sec:b[1].trim()});return}
  if(pz&&l.length<60){out.push({sec:pz[1].trim(),minor:true});return}
  if(hasSec&&!seen&&/:/.test(l)&&l.length<60&&!/[.!?"”]$/.test(l))return; // style notes before the first section
  if(!cs){cs={name:L.intro,first:-1,implicit:true};secs.push(cs)}
  var w=l.length+12;out.push({txt:l,s:tot,w:w});if(cs.first<0)cs.first=out.length-1;tot+=w});
 out.forEach(function(x){if(x.txt!=null){x.f0=x.s/tot;x.f1=(x.s+x.w)/tot}});
 return {rows:out,secs:secs.filter(function(s){return s.first>=0}),tot:tot}}
function songDur(t){return (t.a&&t.a.d)||(t.v&&!t.v.st&&t.v.d)||0}
function buildModel(t,mdur){ // times in MEDIA seconds
 var M=parse(t),sd=songDur(t)||mdur||0,a=sd*0.06,b=sd*0.94;off=(mode==='v'&&t.v&&t.v.st)||0;
 if(mode==='v'&&t.v&&t.v.k==='full'&&mdur&&!t.v.st){sd=mdur;a=sd*0.06;b=sd*0.94}
 LINES=[];M.rows.forEach(function(r){if(r.txt!=null){r.t0=a+r.f0*(b-a)-off;r.t1=a+r.f1*(b-a)-off;LINES.push(r)}});
 CH=M.secs.map(function(s,i){var r=M.rows[s.first];return {name:s.name,t0:i===0?-off:r.t0}});
 CH.forEach(function(c,i){c.t1=i<CH.length-1?CH[i+1].t0:sd-off});
 return M}
function makeVtt(cues){return 'WEBVTT\n\n'+cues.map(function(c,i){return (i+1)+'\n'+ts(c[0])+' --> '+ts(c[1])+'\n'+vtx(c[2])}).join('\n\n')+'\n'}
function clip(list,mdur){var o=[];list.forEach(function(c){var s=Math.max(0,c[0]),e=Math.min(mdur||1e9,c[1]);if(e-s>0.05)o.push([s,e,c[2]])});return o}
function clearTracks(){trackEls.forEach(function(e){try{e.remove()}catch(x){}});trackEls=[];blobs.forEach(function(u){URL.revokeObjectURL(u)});blobs=[]}
function addTrack(kind,label,cues){if(!cues.length)return;var u=URL.createObjectURL(new Blob([makeVtt(cues)],{type:'text/vtt'}));blobs.push(u);
 var tr=document.createElement('track');tr.kind=kind;tr.label=label;tr.srclang=document.documentElement.lang||'en';tr.src=u;tr.default=true;V.appendChild(tr);trackEls.push(tr);
 var set=function(){try{tr.track.mode=kind==='chapters'?'hidden':'showing'}catch(e){}};set();tr.addEventListener('load',set)}
function buildTracks(t){clearTracks();var md=isFinite(V.duration)?V.duration:0;buildModel(t,md);
 addTrack('subtitles',L.lyricsLabel,clip(LINES.map(function(r){return [r.t0,r.t1,r.txt]}),md));
 addTrack('chapters',L.chapters,clip(CH.map(function(c){return [c.t0,c.t1,c.name]}),md));
 renderLyrics(t);renderChips(md)}
// ---------- lyrics panel + chapter pills ----------
function renderLyrics(t){var box=$('lyrics');lastLine=-2;
 if(!(t.lyrics||'').trim()){box.innerHTML='<div class="none">'+(CFG.instrumental.indexOf(t.id)>=0?L.instrumental:L.noLyrics)+'</div>';return}
 var M=parse(t),h='',k=0;M.rows.forEach(function(r){if(r.sec!=null){h+='<div class="sec">'+esc(r.sec)+'</div>';return}h+='<div class="ln" data-i="'+(k++)+'">'+esc(r.txt)+'</div>'});
 box.innerHTML=h;box.scrollTop=0}
$('lyrics').addEventListener('click',function(e){var el=e.target.closest('.ln');if(!el||!LINES.length)return;var r=LINES[+el.dataset.i];if(r)seek(r.t0+0.05)});
function renderChips(md){var h='';CH.forEach(function(c,i){var ok=mode&&c.t1>0&&(!md||c.t0<md);h+='<button type="button" class="chip" data-i="'+i+'"'+(ok?'':' disabled')+'>'+esc(c.name)+(ok&&md?' <small>'+fmt(Math.max(0,c.t0))+'</small>':'')+'</button>'});
 $('chips').innerHTML=h||'<span class="note">—</span>'}
$('chips').addEventListener('click',function(e){var b=e.target.closest('.chip');if(!b||b.disabled)return;var c=CH[+b.dataset.i];seek(Math.max(0,c.t0)+0.01);if(V.paused)V.play().catch(function(){})});
function seek(s){if(!mode)return;try{V.currentTime=Math.max(0,Math.min(s,(V.duration||1e9)-0.1))}catch(e){}}
function syncUI(){if(!LINES.length)return;var c=V.currentTime,i=-1;for(var k=LINES.length-1;k>=0;k--)if(c>=LINES[k].t0){i=k;break}
 if(i!==lastLine){lastLine=i;var box=$('lyrics');box.querySelectorAll('.ln').forEach(function(el,j){el.classList.toggle('on',j===i);el.classList.toggle('past',j<i)});
  var on=box.querySelector('.ln.on');if(on)box.scrollTop=on.offsetTop-box.clientHeight*0.35}
 var ci=-1;CH.forEach(function(ch,j){if(c>=ch.t0&&c<ch.t1)ci=j});$('chips').querySelectorAll('.chip').forEach(function(b,j){b.classList.toggle('on',j===ci)})}
// ---------- queue ----------
function status(t){return hasVideo(t)?(t.v.k==='preview'?['pv',L.vPreview]:['v',L.vFull]):hasAudio(t)?['a',L.vAudio]:['x',L.vNone]}
function render(){var h='';ITEMS.forEach(function(t){var s=status(t);
 h+='<div class="row'+(cur===t?' cur':'')+'" data-id="'+t.id+'" role="button" tabindex="0" aria-label="Play '+esc(t.title)+'"><img loading="lazy" src="'+esc(t.art)+'" alt=""><div class="mt"><b>'+t.n+'. '+esc(t.title)+'</b><small>'+esc(t.sub)+'</small></div><span class="st '+s[0]+'">'+esc(s[1])+'</span><button type="button" class="ic sm sh" data-share="'+t.id+'" aria-label="'+esc(L.share)+'" title="'+esc(L.share)+'">🔗</button></div>'});
 $('list').innerHTML=h;var L2=$('list'),c=L2.querySelector('.row.cur');if(c){var top=c.offsetTop,bot=top+c.offsetHeight;if(top<L2.scrollTop||bot>L2.scrollTop+L2.clientHeight)L2.scrollTop=top-L2.clientHeight*0.3}}
function startRow(t){if(!t)return;unlock();
 if(cur===t&&mode&&V&&V.readyState>=2){if(V.paused)playMedia();else V.pause();return}
 if(hasVideo(t))load(t,true,false);else if(hasAudio(t)){audioMode=true;load(t,true,true)}else load(t,false)}
$('list').addEventListener('click',function(e){var s=e.target.closest('[data-share]');if(s){e.stopPropagation();shareSong(BY[s.dataset.share],s);return}var r=e.target.closest('.row');if(r)startRow(BY[r.dataset.id])});
$('list').addEventListener('keydown',function(e){if(e.target.closest('button,input'))return;var r=e.target.closest('.row');if(!r)return;if(e.key==='Enter'||e.key===' '){e.preventDefault();startRow(BY[r.dataset.id])}});
// ---------- loading a song ----------
function setNow(t){$('ntitle').textContent=t.title;$('nsub').textContent=t.sub||'';document.title=t.title+' · '+CFG.artist;
 VP.setAttribute('poster',t.art);V.setAttribute('poster',t.art);V.style.backgroundImage='url("'+t.art+'")';
 var hue=(CFG.hue+t.n*37)%360;document.documentElement.style.setProperty('--glow','hsl('+hue+' 85% 55% / .55)');
 var au=AUDIO+'?song='+encodeURIComponent(t.id)+'&mode=listen';$('popen').href=au;$('toaudio').href=au;
 $('ptitle').textContent=t.title;$('partt').src=t.art;$('paudio').style.display=hasAudio(t)?'':'none';$('pmsg').textContent=hasAudio(t)?L.pendingSub:L.exporting;
 history.replaceState(null,'',location.pathname+'?song='+encodeURIComponent(t.id)+'&mode=watch')}
function stopMedia(){try{V.pause()}catch(e){}V.removeAttribute('src');try{V.load()}catch(e){}clearTracks();mode=null;hideDrive()}
function load(t,autoplay,forceAudio){if(!t)return;cur=t;var my=++seq;setNow(t);render();mediaMeta(t);stopMedia();
 var want=hasVideo(t)?'v':((forceAudio||audioMode)&&hasAudio(t)?'a':null);
 if(want==='v'&&driveIdOf(t)&&!(t.v&&t.v.src)&&!forceAudio){
  $('badge').hidden=true;$('pending').hidden=true;
  buildModel(t,0);renderLyrics(t);renderChips(0);
  $('loading').hidden=true;mode='v';showDrive(t);return
 }
 $('badge').hidden=true;$('pending').hidden=!!want;
 buildModel(t,0);renderLyrics(t);renderChips(0);
 if(!want){return}
 $('loading').hidden=false;
 mediaUrl(t,want).then(function(u){if(my!==seq)return;mode=want;
  if(want==='a'){$('badge').textContent='🎧 '+L.audioBadge;$('badge').hidden=false}
  else if(t.v.k==='preview'){$('badge').textContent='🎬 '+L.previewBadge;$('badge').hidden=false}
  V.src=u;V.load();
  if(autoplay)playMedia();
 }).catch(function(e){if(my!==seq)return;$('loading').hidden=true;console.error('[XC video] load failed',e);toast(L.err);$('pending').hidden=false})}
V.addEventListener('loadedmetadata',function(){$('loading').hidden=true;if(cur&&mode)buildTracks(cur);posState()});
V.addEventListener('error',function(){if(mode){$('loading').hidden=true;toast(L.err)}});
V.addEventListener('timeupdate',function(){syncUI()});
V.addEventListener('seeked',function(){lastLine=-2;syncUI();posState()});
V.addEventListener('play',function(){if('mediaSession' in navigator){navigator.mediaSession.playbackState='playing';if(cur)mediaMeta(cur)}});
V.addEventListener('pause',function(){if('mediaSession' in navigator)navigator.mediaSession.playbackState='paused'});
V.addEventListener('ended',function(){step(1,true)});
$('paudio').onclick=function(){unlock();audioMode=true;if(cur){if(mode==='a'&&V.readyState>=2){if(V.paused)playMedia();else V.pause()}else load(cur,true,true)}};
function step(d,auto){if(!cur)return;var i=ITEMS.indexOf(cur);if(d<0&&!auto&&mode&&V.currentTime>4){seek(0);return}
 for(var k=1;k<=ITEMS.length;k++){var n=ITEMS[(i+d*k+ITEMS.length*k)%ITEMS.length];if(!auto||hasVideo(n)||(audioMode&&hasAudio(n))){load(n,true);return}}
 if(auto){load(ITEMS[(i+1)%ITEMS.length],false)}}
$('prev').onclick=function(){step(-1)};$('next').onclick=function(){step(1)};
// ---------- Media Session (lock screen / Bluetooth / car) ----------
var PNG={};function artPng(url){if(PNG[url])return PNG[url];PNG[url]=new Promise(function(res){var im=new Image();im.onload=function(){try{var c=document.createElement('canvas');c.width=c.height=512;c.getContext('2d').drawImage(im,0,0,512,512);res(c.toDataURL('image/png'))}catch(e){res(null)}};im.onerror=function(){res(null)};im.src=url});return PNG[url]}
function mediaMeta(t){if(!('mediaSession' in navigator)||typeof MediaMetadata==='undefined')return;var ms=navigator.mediaSession;
 var md={title:t.title,artist:CFG.artist,album:CFG.album,artwork:[{src:location.origin+t.art,sizes:'640x640',type:'image/svg+xml'}]};try{ms.metadata=new MediaMetadata(md)}catch(e){}
 artPng(t.art).then(function(png){if(cur!==t||!png)return;md.artwork=[{src:png,sizes:'512x512',type:'image/png'}];try{ms.metadata=new MediaMetadata(md)}catch(e){}})}
function posState(){try{if('mediaSession' in navigator&&navigator.mediaSession.setPositionState&&isFinite(V.duration)&&V.duration>0)navigator.mediaSession.setPositionState({duration:V.duration,playbackRate:V.playbackRate||1,position:Math.min(V.currentTime,V.duration)})}catch(e){}}
if('mediaSession' in navigator){var ms=navigator.mediaSession,h=function(a,f){try{ms.setActionHandler(a,f)}catch(e){}};
 h('play',function(){if(mode)V.play().catch(function(){});else if(cur&&hasAudio(cur)){audioMode=true;load(cur,true,true)}});
 h('pause',function(){V.pause()});h('previoustrack',function(){step(-1)});h('nexttrack',function(){step(1)});
 h('seekto',function(d){if(d.seekTime!=null){seek(d.seekTime);posState()}});
 h('seekbackward',function(d){seek(V.currentTime-(d.seekOffset||10))});h('seekforward',function(d){seek(V.currentTime+(d.seekOffset||10))})}
// ---------- sharing (?song=<id>&mode=watch) ----------
var mobile=/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)||(navigator.maxTouchPoints>1&&/Mac/.test(navigator.platform||''));
function songUrl(t){return BASE+'?song='+encodeURIComponent(t.id)+'&mode=watch'}
function copy(txt){if(navigator.clipboard&&navigator.clipboard.writeText)return navigator.clipboard.writeText(txt).then(function(){return true},function(){window.prompt('Copy:',txt);return true});window.prompt('Copy:',txt);return Promise.resolve(true)}
function shareSong(t,btn){if(!t)return;var url=songUrl(t),name=t.title;
 var done=function(){toast(L.linkCopied);if(btn){var o=btn.innerHTML;btn.textContent=btn.classList.contains('sm')?'✓':L.copied;btn.classList.add('on');setTimeout(function(){btn.innerHTML=o;btn.classList.remove('on')},1800)}};
 if(mobile&&navigator.share){navigator.share({title:name,text:name+' — '+CFG.artist,url:url}).catch(function(e){if(!e||e.name!=='AbortError')copy(url).then(done)});return}
 copy(url).then(done)}
$('shs').onclick=function(){shareSong(cur,this)};
// ---------- start ----------
var want=P.get('song')||P.get('track'),start=want&&BY[want]?BY[want]:(ITEMS.filter(hasVideo)[0]||ITEMS[0]);
render();load(start,false);
// refresh audio availability as more songs finish exporting (no rebuild needed)
fetch('/audio/meta.json',{cache:'no-cache'}).then(function(r){return r.ok?r.json():null}).then(function(M){if(!M)return;var ch=false;
 ITEMS.forEach(function(t){var m=M[t.id];if(!m||!m.bytes)return;if(!t.a)ch=true;if(!t.a||!t.a.src)t.a={p:Math.max(1,Math.ceil(4*Math.ceil(m.bytes/3)/4500000)),d:m.dur};else if(m.dur)t.a.d=m.dur});
 if(ch){render();if(cur&&!mode){$('paudio').style.display=hasAudio(cur)?'':'none';$('pmsg').textContent=hasAudio(cur)?L.pendingSub:L.exporting}}}).catch(function(){});
})();
