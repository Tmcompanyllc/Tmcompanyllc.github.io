/* MusicFlink owner area (/owner/). Static-site friendly: changes are committed straight to the
   repository through the GitHub REST "contents" API with a fine-grained token that the owner
   pastes at runtime. The token lives ONLY in sessionStorage of this tab: it is never written
   to the repo, never put in a URL, never logged. Default target branch is the working branch
   (player-v2), never main unless the owner explicitly allows it. */
(function(){
'use strict';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const LANGS={en:'english',es:'spanish',pt:'portuguese'};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=s=>{s=Math.round(s||0);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const O={tab:'featured',lang:'en',cat:null,feat:null,chap:null,str:null,user:null,status:{}};
const t=(k,v)=>{let s=(O.str[O.lang]||{})[k]??O.str.en[k]??k;if(v)for(const x in v)s=s.replace('{'+x+'}',v[x]);return s};
const API=window.MF_GITHUB_API||'https://api.github.com';
const LIMIT_MP3=40, LIMIT_VIDEO=95; // MB. Contents API hard limit is 100 MB per file; GitHub warns above 50 MB.

/* --- settings (non-secret in localStorage, token in sessionStorage only) --- */
const cfg={get owner(){return localStorage.getItem('mf.gh.owner')||'Tmcompanyllc'},get repo(){return localStorage.getItem('mf.gh.repo')||'Tmcompanyllc.github.io'},
  get branch(){return localStorage.getItem('mf.gh.branch')||'player-v2'},get allowMain(){return sessionStorage.getItem('mf.gh.allowMain')==='1'}};
const token=()=>sessionStorage.getItem('mf.gh.token')||'';

/* --- GitHub contents API --- */
async function gh(path,opt={}){
  if(!token())throw new Error(t('needToken'));
  if(opt.method==='PUT'&&cfg.branch==='main'&&!cfg.allowMain)throw new Error(t('mainWarn'));
  const r=await fetch(API+path,{...opt,headers:{'Accept':'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28','Authorization':'Bearer '+token(),...(opt.body?{'Content-Type':'application/json'}:{})}});
  if(r.status===404&&opt.allow404)return null;
  if(!r.ok){let m=r.status+'';try{m+=' '+(await r.json()).message}catch(e){}throw new Error('GitHub: '+m)}
  return r.json();
}
const cpath=p=>`/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/contents/${p.split('/').map(encodeURIComponent).join('/')}`;
async function sha(path){const r=await gh(cpath(path)+'?ref='+encodeURIComponent(cfg.branch),{allow404:true});return r&&r.sha}
async function put(path,b64,message){
  const s=await sha(path);
  const r=await gh(cpath(path),{method:'PUT',body:JSON.stringify({message,content:b64,branch:cfg.branch,...(s?{sha:s}:{})})});
  return r.commit&&r.commit.sha;
}
const utf8b64=s=>{const u=new TextEncoder().encode(s);let b='';for(let i=0;i<u.length;i+=0x8000)b+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(b)};
const fileB64=f=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(',')[1]);r.onerror=rej;r.readAsDataURL(f)});
const putJSON=(path,obj,msg)=>put(path,utf8b64(JSON.stringify(obj,null,1)+'\n'),msg);

/* --- validation --- */
async function checkMp3(f){
  if(!/\.mp3$/i.test(f.name))throw new Error(t('badMp3'));
  const mb=f.size/1048576;if(mb>LIMIT_MP3)throw new Error(t('tooBig',{mb:mb.toFixed(1),max:LIMIT_MP3}));
  const h=new Uint8Array(await f.slice(0,10).arrayBuffer());let off=0;
  if(h[0]===0x49&&h[1]===0x44&&h[2]===0x33)off=10+((h[6]&127)<<21|(h[7]&127)<<14|(h[8]&127)<<7|(h[9]&127)); // skip ID3v2 tag
  const s=new Uint8Array(await f.slice(off,off+4).arrayBuffer());
  if(!(s[0]===0xFF&&(s[1]&0xE0)===0xE0&&((s[1]>>1)&3)!==0))throw new Error(t('badMp3')); // MPEG frame sync + layer
  const dur=await new Promise(res=>{const a=new Audio();const u=URL.createObjectURL(f);a.preload='metadata';a.onloadedmetadata=()=>{res(a.duration);URL.revokeObjectURL(u)};a.onerror=()=>{res(0);URL.revokeObjectURL(u)};a.src=u;setTimeout(()=>res(0),8000)});
  return {dur,mb};
}
function checkVideo(f){
  if(!/\.(mp4|m4v|webm)$/i.test(f.name)||(f.type&&!/^video\//.test(f.type)))throw new Error(t('badVideo'));
  const mb=f.size/1048576;if(mb>LIMIT_VIDEO)throw new Error(t('tooBig',{mb:mb.toFixed(1),max:LIMIT_VIDEO}));return{mb};
}

/* --- views --- */
const edList=()=>O.cat.editions;
const trackOpts=(e,sel,none)=>(none?`<option value="">${esc(t('none'))}</option>`:'')+e.tracks.map(x=>`<option value="${x.id}"${x.id===sel?' selected':''}>${x.n} · ${esc(x.title)}</option>`).join('');
function st(k){const s=O.status[k];return s?`<div class="status ${s.c}" id="st-${k}">${esc(s.m)}</div>`:''}
function setSt(k,m,c=''){O.status[k]={m,c};const el=$('#st-'+k);if(el){el.textContent=m;el.className='status '+c}else render()}
function vFeatured(){
  return `<div class="card"><h3>${t('tabFeatured')}</h3><p class="help">${t('featuredHelp')}</p>
   <label><input type="checkbox" id="same"> ${t('sameForAll')}</label>
   ${edList().map(e=>{const tr=e.tracks.find(x=>x.id===O.feat[e.id]);return `<label class="f">${esc(e.name)}</label><div class="feat"><img src="${tr&&tr.art||e.art}" alt=""><select data-feat="${e.id}">${trackOpts(e,O.feat[e.id])}</select></div>`}).join('')}
   <div class="bar"><button class="btn" id="savefeat">${t('commit')}</button><button class="ghost sm" id="expfeat">${t('exportJson')} · featured.json</button></div>${st('feat')}</div>`;
}
function chapLabel(c){if(c.id==='prologue')return t('prologue');if(c.id==='epilogue')return t('epilogue');return t('chapter')+' '+parseInt(c.id.slice(2),10)}
function vChapters(){
  const e=edList().find(x=>x.id===LANGS[O.lang])||edList()[0];
  const used={};O.chap.chapters.forEach(c=>{if(c.track)(used[c.track]=used[c.track]||[]).push(c.id)});
  return `<div class="card"><h3>${t('tabChapters')} · ${esc(O.chap.title)}</h3><p class="help">${t('chaptersHelp')}</p><div class="chg">
   ${O.chap.chapters.map(c=>{const id=c.track?e.tracks.find(x=>x.n===c.track)?.id:'';const d=(used[c.track]||[]).filter(x=>x!==c.id);
     return `<div class="lab">${chapLabel(c)}<small>/${O.chap.book}/${c.id}</small></div><select data-ch="${c.id}" class="${c.track?'':'na'}">${trackOpts(e,id,true)}</select>${d.length?`<div class="dup">${t('usedTwice')} ${d.join(', ')}</div>`:''}`}).join('')}
   </div><div class="bar"><button class="btn" id="savech">${t('commit')}</button><button class="ghost sm" id="expch">${t('exportJson')} · chapters.json</button></div>${st('ch')}</div>`;
}
function vUpload(){
  return `<div class="card"><h3>${t('uploadSong')}</h3>
   <div class="grid2"><div><label class="f">${t('edition')}</label><select id="upEd">${edList().map(e=>`<option value="${e.id}"${e.id===LANGS[O.lang]?' selected':''}>${esc(e.name)}</option>`).join('')}</select></div>
   <div><label class="f">${t('slot')}</label><select id="upSlot"><option value="new">${t('newTrack')}</option>${(edList().find(e=>e.id===LANGS[O.lang])||edList()[0]).tracks.map(x=>`<option value="${x.id}">${t('replace')} ${x.n} · ${esc(x.title)}</option>`).join('')}</select></div></div>
   <label class="f">${t('title')}</label><input type="text" id="upTitle" maxlength="120">
   <label class="f">${t('file')} (.mp3, ≤ ${LIMIT_MP3} MB)</label><input type="file" id="upFile" accept=".mp3,audio/mpeg">
   <div class="bar"><button class="btn" id="upGo">${t('upload')}</button></div>${st('up')}</div>
   <div class="card"><h3>${t('uploadVideo')}</h3>
   <div class="grid2"><div><label class="f">${t('edition')}</label><select id="vEd">${edList().map(e=>`<option value="${e.id}"${e.id===LANGS[O.lang]?' selected':''}>${esc(e.name)}</option>`).join('')}</select></div>
   <div><label class="f">${t('slot')}</label><select id="vSlot">${trackOpts(edList().find(e=>e.id===LANGS[O.lang])||edList()[0])}</select></div></div>
   <label class="f">${t('file')} (.mp4 / .webm, ≤ ${LIMIT_VIDEO} MB)</label><input type="file" id="vFile" accept="video/mp4,video/webm,.mp4,.webm,.m4v">
   <div class="bar"><button class="btn" id="vGo">${t('upload')}</button></div>${st('v')}</div>`;
}
function vConnect(){
  const on=!!O.user;
  return `<div class="card"><h3>${t('tabConnect')}</h3><p class="help">${t('tokenNote')}</p>
   <div class="grid2"><div><label class="f">${t('repo')}</label><input type="text" id="cRepo" value="${esc(cfg.owner+'/'+cfg.repo)}"></div>
   <div><label class="f">${t('branch')}</label><input type="text" id="cBranch" value="${esc(cfg.branch)}"></div></div>
   ${cfg.branch==='main'?`<div class="status warn">${t('mainWarn')}<br><label><input type="checkbox" id="cMain"${cfg.allowMain?' checked':''}> ${t('allowMain')}</label></div>`:''}
   <label class="f">${t('tokenLabel')}</label><input type="password" id="cTok" autocomplete="off" spellcheck="false" placeholder="github_pat_…" value="">
   <div class="bar"><button class="btn" id="cGo">${t('connect')}</button><button class="ghost sm" id="cForget">${t('disconnect')}</button>
   <span class="pill ${on?'ok':''}" id="cState">${on?esc(t('connected',{user:O.user,repo:cfg.owner+'/'+cfg.repo,branch:cfg.branch})):t('notConnected')}</span></div>${st('c')}</div>`;
}
function render(){
  const tabs=[['featured','tabFeatured'],['chapters','tabChapters'],['upload','tabUpload'],['connect','tabConnect']];
  $('#owner').innerHTML=`<header class="top"><a class="brand" href="/player/"><svg viewBox="0 0 24 24"><path d="M9 17.5V6l10-2v11.5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="6.5" cy="17.5" r="2.5"/><circle cx="16.5" cy="15.5" r="2.5"/></svg><span>MusicFlink · ${t('owner')}</span></a>
   <nav><a href="/player/">${t('backToPlayer')}</a></nav><div class="lang">${Object.keys(LANGS).map(l=>`<button data-lang="${l}" class="${l===O.lang?'on':''}">${l.toUpperCase()}</button>`).join('')}</div></header>
   <div class="ow"><h1 style="margin-top:18px">${t('ownerArea')}</h1><p class="help">${t('ownerIntro')}</p>
   <p><span class="pill ${O.user?'ok':''}">${O.user?esc(t('connected',{user:O.user,repo:cfg.owner+'/'+cfg.repo,branch:cfg.branch})):t('notConnected')}</span></p>
   <div class="tabs">${tabs.map(([k,l])=>`<button data-tab="${k}" class="${O.tab===k?'on':''}">${t(l)}</button>`).join('')}</div>
   ${O.tab==='featured'?vFeatured():O.tab==='chapters'?vChapters():O.tab==='upload'?vUpload():vConnect()}</div>`;
  history.replaceState(null,'','#/'+O.tab);
}
function download(name,obj){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(obj,null,1)+'\n'],{type:'application/json'}));a.download=name;a.click()}
async function reloadCat(){O.cat=await gh(cpath('config/tracks.json')+'?ref='+encodeURIComponent(cfg.branch)).then(r=>JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(r.content.replace(/\n/g,'')),c=>c.charCodeAt(0)))))}

/* --- actions --- */
document.addEventListener('change',ev=>{
  const el=ev.target;
  if(el.dataset.feat){O.feat[el.dataset.feat]=el.value;if($('#same')?.checked){const n=el.value.slice(2);edList().forEach(e=>{const x=e.tracks.find(y=>y.n===n);if(x)O.feat[e.id]=x.id})}render()}
  if(el.dataset.ch){const c=O.chap.chapters.find(x=>x.id===el.dataset.ch);c.track=el.value?el.value.slice(2):null;render()}  // explicit choice only
  if(el.id==='upEd'||el.id==='vEd'){const e=edList().find(x=>x.id===el.value);const s=$(el.id==='upEd'?'#upSlot':'#vSlot');s.innerHTML=(el.id==='upEd'?`<option value="new">${t('newTrack')}</option>`+e.tracks.map(x=>`<option value="${x.id}">${t('replace')} ${x.n} · ${esc(x.title)}</option>`).join(''):trackOpts(e))}
  if(el.id==='upFile'&&el.files[0]){checkMp3(el.files[0]).then(r=>setSt('up',t('mp3ok',{dur:fmt(r.dur),mb:r.mb.toFixed(1)}),'ok'),e=>setSt('up',e.message,'err'));if(!$('#upTitle').value)$('#upTitle').value=el.files[0].name.replace(/\.mp3$/i,'').replace(/^\d+\s*[-.]\s*/,'')}
  if(el.id==='cMain')sessionStorage.setItem('mf.gh.allowMain',el.checked?'1':'0');
});
document.addEventListener('click',async ev=>{
  const g=s=>ev.target.closest(s);let el;
  if(el=g('[data-lang]')){O.lang=el.dataset.lang;localStorage.setItem('mf.lang',O.lang);document.documentElement.lang=O.lang;render();return}
  if(el=g('[data-tab]')){O.tab=el.dataset.tab;render();return}
  if(g('#expfeat')){download('featured.json',O.feat);return}
  if(g('#expch')){download('chapters.json',O.chap);return}
  if(g('#savefeat')){try{setSt('feat','…');const s=await putJSON('config/featured.json',O.feat,'MusicFlink owner: set featured songs');setSt('feat',t('saved',{sha:(s||'').slice(0,7)}),'ok')}catch(e){setSt('feat',e.message,'err')}return}
  if(g('#savech')){try{setSt('ch','…');const s=await putJSON('config/chapters.json',O.chap,'MusicFlink owner: update chapter → song mapping');setSt('ch',t('saved',{sha:(s||'').slice(0,7)}),'ok')}catch(e){setSt('ch',e.message,'err')}return}
  if(g('#cGo')){
    const [ow,rp]=($('#cRepo').value||'').trim().split('/');const br=($('#cBranch').value||'').trim()||'player-v2';const tk=$('#cTok').value.trim();
    localStorage.setItem('mf.gh.owner',ow||'Tmcompanyllc');localStorage.setItem('mf.gh.repo',rp||'Tmcompanyllc.github.io');localStorage.setItem('mf.gh.branch',br);
    if(tk)sessionStorage.setItem('mf.gh.token',tk);$('#cTok').value='';
    try{const u=await gh('/user');await gh(`/repos/${cfg.owner}/${cfg.repo}/branches/${encodeURIComponent(cfg.branch)}`);O.user=u.login;O.status.c=null;render()}
    catch(e){O.user=null;render();setSt('c',e.message,'err')}
    return}
  if(g('#cForget')){sessionStorage.removeItem('mf.gh.token');O.user=null;render();return}
  if(g('#upGo')){
    const f=$('#upFile').files[0],edId=$('#upEd').value,slot=$('#upSlot').value,title=$('#upTitle').value.trim();
    try{
      if(!f)throw new Error(t('badMp3'));const {dur}=await checkMp3(f);
      await reloadCat();const e=O.cat.editions.find(x=>x.id===edId);
      let tr=slot==='new'?null:e.tracks.find(x=>x.id===slot);
      if(!tr){const n=String(Math.max(0,...e.tracks.map(x=>+x.n))+1).padStart(2,'0');tr={id:e.prefix+n,n,title:title||f.name,sub:'',art:e.art,videoUrl:'',b64:null};e.tracks.push(tr)}
      Object.assign(tr,{title:title||tr.title,dur:Math.round(dur*100)/100||tr.dur,mp3:`/audio-mp3/${e.id}/${tr.id}.mp3`,b64:null});
      setSt('up',t('uploading',{what:f.name}));
      await put(`audio-mp3/${e.id}/${tr.id}.mp3`,await fileB64(f),`MusicFlink owner: upload ${tr.id} ${tr.title}`);
      setSt('up',t('uploading',{what:'config/tracks.json'}));
      const s=await putJSON('config/tracks.json',O.cat,`MusicFlink owner: track manifest (${tr.id})`);
      setSt('up',t('saved',{sha:(s||'').slice(0,7)})+' · '+tr.id+' · '+tr.title,'ok');
    }catch(e){setSt('up',e.message,'err')}
    return}
  if(g('#vGo')){
    const f=$('#vFile').files[0],edId=$('#vEd').value,id=$('#vSlot').value;
    try{
      if(!f)throw new Error(t('badVideo'));checkVideo(f);
      await reloadCat();const tr=O.cat.editions.find(x=>x.id===edId).tracks.find(x=>x.id===id);
      const ext=(f.name.match(/\.(mp4|m4v|webm)$/i)||['','mp4'])[1].toLowerCase();const path=`videos/v2/${id}.${ext}`;
      setSt('v',t('uploading',{what:f.name}));
      await put(path,await fileB64(f),`MusicFlink owner: video for ${id}`);
      tr.videoUrl='/'+path;tr.videoNote='';
      const s=await putJSON('config/tracks.json',O.cat,`MusicFlink owner: video link for ${id}`);
      setSt('v',t('saved',{sha:(s||'').slice(0,7)})+' · '+tr.title,'ok');
    }catch(e){setSt('v',e.message,'err')}
    return}
});

const j=u=>fetch(u,{cache:'no-cache'}).then(r=>r.json());
Promise.all([j('/config/tracks.json'),j('/config/featured.json'),j('/config/chapters.json'),j('/i18n/strings.json')]).then(async([cat,feat,chap,str])=>{
  Object.assign(O,{cat,feat,chap,str});delete O.feat.note;
  const s=localStorage.getItem('mf.lang');const nav=(navigator.language||'en').slice(0,2);O.lang=LANGS[s]?s:LANGS[nav]?nav:'en';document.documentElement.lang=O.lang;
  const h=location.hash.replace(/^#\/?/,'');if(['featured','chapters','upload','connect'].includes(h))O.tab=h;
  render();
  if(token()){try{O.user=(await gh('/user')).login;render()}catch(e){}}
});
})();
