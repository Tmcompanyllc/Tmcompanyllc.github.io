/* Shared profile-social component (DEMO). Everything is stored in this browser's localStorage only. */
(function(W){
const S=W.Social={};const urls={};
const hash=s=>{let h=0;for(const c of String(s))h=(h*31+c.charCodeAt(0))>>>0;return h};
const men=t=>esc(t).replace(/@([\w\u00C0-\u017F]+)/g,'<span class="men">@$1</span>');
const ago=ts=>{const m=Math.round((Date.now()-ts)/60000);return m<1?'just now':m<60?m+'m':m<1440?Math.round(m/60)+'h':Math.round(m/1440)+'d'};
const everyone=()=>{const o=[];(DATA.authors||[]).forEach(a=>o.push([ 'author:'+a.id,a.name,'Author']));(DATA.partners||[]).forEach(a=>o.push(['partner:'+a.id,a.name,DATA.ptype[a.type]]));(DATA.printers||[]).slice(0,40).forEach(a=>o.push(['printer:'+a.id,a.name,'Printer']));(DATA.institutions||[]).forEach(a=>o.push(['library:'+a.id,a.name,'Institution']));return o};
S.everyone=everyone;
S.hosted=()=>store.get('hosted',[]);S.streams=()=>store.get('streams',[]);
S.mount=function(el,o){
 const key=o.kind+':'+o.id,K=k=>'soc.'+k+'.'+key;
 let tab='Posts';const tabs=['Posts','Videos','Interviews','Live','Events','About'];
 const follows=()=>store.get('soc.follow',{});
 const fcount=()=>(o.followers||(100+hash(key)%4000))+(follows()[key]?1:0);
 const head=()=>`<div class="head">${avatar(o.name,o.color)}<div style="flex:1;min-width:200px"><h2 style="margin:0">${esc(o.name)} ${o.verified?'<span class="badge b-ver">✓ Verified (demo)</span>':''}</h2><div class="muted">${esc(o.sub||'')}</div><div class="sm"><b id="fc">${fcount().toLocaleString()}</b> followers <span class="demo">DEMO</span></div></div><button class="btn p" id="fbtn">${follows()[key]?'✓ Following':'+ Follow'}</button></div><div class="tabs" role="tablist">${tabs.map(t=>'<button class="tab'+(t===tab?' on':'')+'" data-t="'+t+'" role="tab">'+t+'</button>').join('')}</div><div id="sbody"></div>`;
 const render=()=>{el.innerHTML='<div class="soc">'+head()+'</div>';$('#fbtn',el).onclick=()=>{const f=follows();f[key]=!f[key];store.set('soc.follow',f);toast(f[key]?'Following (demo)':'Unfollowed');render()};$$('.tab',el).forEach(b=>b.onclick=()=>{tab=b.dataset.t;render()});body()};
 const body=()=>{const b=$('#sbody',el);({Posts:posts,Videos:videos,Interviews:interviews,Live:live,Events:events,About:()=>{b.innerHTML=o.about||'<p class="muted">No details yet (demo).</p>'}})[tab](b)};
 /* POSTS */
 function posts(b){
  const list=store.get(K('posts'),[]);
  b.innerHTML=`<div class="card"><label class="f"><span>Write a post <span class="demo">DEMO</span></span><textarea id="pt" rows="3" placeholder="Share an update… use @name to mention someone"></textarea></label><div class="row"><label class="btn s">📷 Add image<input id="pimg" type="file" accept="image/*" hidden></label><button class="btn p s" id="pgo">Post</button><span class="tiny">Images preview locally only (object URL) — nothing is uploaded.</span></div><img id="pprev" class="pi" alt="" style="max-width:240px;display:none;border-radius:12px;margin-top:8px"></div><div id="plist" style="margin-top:14px"></div>`;
  let img=null;$('#pimg',b).onchange=e=>{const f=e.target.files[0];if(f){img=URL.createObjectURL(f);const p=$('#pprev',b);p.src=img;p.style.display='block'}};
  $('#pgo',b).onclick=()=>{const t=$('#pt',b).value.trim();if(!t&&!img)return toast('Write something first');const id=uid();if(img)urls[id]=img;list.unshift({id,text:t,ts:Date.now(),likes:0,liked:false,saved:false,hasImg:!!img,comments:[]});store.set(K('posts'),list);toast('Posted (demo)');posts(b)};
  const seed=[{id:'seed1',text:'Welcome to my profile! (demo post) What are you reading this month?',ts:Date.now()-7200e3,likes:12,comments:[{id:'c1',by:'Demo Reader',text:'@'+o.name.split(' ')[0]+' loving your work!',ts:Date.now()-3600e3,parent:null}]}];
  const all=list.concat(store.get(K('seed'),null)||seed);
  const pl=$('#plist',b);
  const draw=()=>{pl.innerHTML=all.map(p=>`<div class="sp-post" data-id="${p.id}"><div class="row">${avatar(o.name,o.color,32)}<b>${esc(o.name)}</b><span class="tiny">${ago(p.ts)} · demo</span></div><p style="margin:8px 0 0">${men(p.text)}</p>${p.hasImg&&urls[p.id]?'<img class="pi" src="'+urls[p.id]+'" alt="Post image preview">':''}<div class="sp-acts"><button data-a="like" class="${p.liked?'on':''}">♥ Like ${p.likes||0}</button><button data-a="cm">💬 Comment ${(p.comments||[]).length}</button><button data-a="share">↗ Share</button><button data-a="save" class="${p.saved?'on':''}">${p.saved?'★ Saved':'☆ Save'}</button></div><div class="cms">${cmtHTML(p.comments||[],null)}</div></div>`).join('')};
  const cmtHTML=(cs,par)=>cs.filter(c=>c.parent===par).map(c=>`<div class="cmt"><b>${esc(c.by)}</b> <span class="tiny">${ago(c.ts)}</span><div>${men(c.text)}</div><button class="rep" data-rep="${c.id}">Reply</button>${cmtHTML(cs,c.id)}</div>`).join('');
  const persist=()=>store.set(K('posts'),all.filter(p=>!String(p.id).startsWith('seed')));const persistSeed=()=>store.set(K('seed'),all.filter(p=>String(p.id).startsWith('seed')));
  draw();
  pl.onclick=e=>{const pe=e.target.closest('.sp-post');if(!pe)return;const p=all.find(x=>x.id===pe.dataset.id);const a=e.target.dataset.a;
   if(a==='like'){p.liked=!p.liked;p.likes=(p.likes||0)+(p.liked?1:-1)}
   if(a==='save'){p.saved=!p.saved;toast(p.saved?'Saved (demo)':'Removed')}
   if(a==='share'){shareModal(p);return}
   if(a==='cm'||e.target.dataset.rep){const parent=e.target.dataset.rep||null;const t=prompt(parent?'Reply (use @name to mention):':'Write a comment (use @name to mention):');if(t){p.comments=p.comments||[];p.comments.push({id:uid(),by:'You (demo)',text:t,ts:Date.now(),parent})}else return}
   persist();persistSeed();draw()};
  function shareModal(p){const link=location.href.split('#')[0]+'#post-'+p.id,t=encodeURIComponent((p.text||'').slice(0,200)),u=encodeURIComponent(link);
   const d=openModal(`<h3>Share post <span class="demo">DEMO</span></h3><div class="row"><button class="btn p s" id="s1">Share to BookHub feed</button><a class="btn s" target="_blank" rel="noopener" href="https://twitter.com/intent/tweet?text=${t}&url=${u}">X</a><a class="btn s" target="_blank" rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u=${u}">Facebook</a><a class="btn s" target="_blank" rel="noopener" href="https://www.linkedin.com/sharing/share-offsite/?url=${u}">LinkedIn</a><button class="btn s" id="s2">Copy link</button></div><p class="tiny">Uses the same public share URLs as the main Share panel.</p><button class="btn s" data-close>Close</button>`);
   $('#s1',d).onclick=()=>{const g=store.get('feedshares',[]);g.unshift({who:key,name:o.name,color:o.color,text:p.text,ts:Date.now()});store.set('feedshares',g);toast('Shared to feed (demo)');closeModal()};
   $('#s2',d).onclick=async()=>{await copyText(link);toast('Link copied')}}
 }
 /* VIDEOS */
 function videos(b){
  const list=store.get(K('videos'),[]);
  b.innerHTML=`<div class="card"><h3>Upload video <span class="demo">DEMO</span></h3><div class="fg"><label class="f"><span>Title</span><input type="text" id="vt"></label><label class="f"><span>Tags (comma separated)</span><input type="text" id="vg"></label><label class="f"><span>Linked book</span><select id="vb"><option value="">— none —</option>${(DATA.books||[]).map(x=>'<option>'+esc(x.title)+'</option>').join('')}</select></label><label class="f"><span>Video file</span><input type="file" id="vf" accept="video/*"></label></div><button class="btn p s" id="vgo">Add video</button><p class="note">Plays locally from your device via an object URL — nothing is uploaded. Own uploads would be hosted by BookHub; third-party interviews stream from the source only.</p></div><div id="vl" class="grid g2" style="margin-top:14px"></div>`;
  const draw=()=>{$('#vl',b).innerHTML=list.length?list.map(v=>`<div class="card"><b>${esc(v.title)}</b><div class="tiny">${esc(v.book||'')} ${(v.tags||[]).map(t=>'<span class="tag">'+esc(t)+'</span>').join('')}</div>${urls[v.id]?'<video controls playsinline style="width:100%;border-radius:12px;margin-top:8px" src="'+urls[v.id]+'"></video>':'<div class="vid" style="margin-top:8px"><div><span>▶</span>Local file — re-add to play after reload (demo)</div></div>'}</div>`).join(''):'<p class="muted">No videos yet. Add one above (demo).</p>'};draw();
  $('#vgo',b).onclick=()=>{const f=$('#vf',b).files[0],t=$('#vt',b).value.trim()||(f&&f.name)||'';if(!f||!t)return toast('Choose a file and a title');const id=uid();urls[id]=URL.createObjectURL(f);list.unshift({id,title:t,tags:$('#vg',b).value.split(',').map(x=>x.trim()).filter(Boolean),book:$('#vb',b).value});store.set(K('videos'),list);toast('Video added locally (demo)');draw()}
 }
 /* INTERVIEWS */
 function interviews(b){
  const mine=S.hosted().filter(h=>h.host===key||h.guest===key);
  const seeded=(o.interviews||[]);
  const others=everyone().filter(x=>x[0]!==key);
  b.innerHTML=`<div class="grid g2"><div>${seeded.concat(mine).map(v=>v.title?`<div class="card" style="margin-bottom:10px"><b>${esc(v.title)}</b><div class="tiny">${esc(v.sub||'')}</div>${v.href?'<a class="btn s" href="'+esc(v.href)+'" style="margin-top:8px">Play in video database</a>':''}</div>`:`<div class="card" style="margin-bottom:10px"><span class="tag gold">Hosted · demo</span><b>${esc(v.hostName)} × ${esc(v.guestName)}</b><div class="tiny">${esc(v.mode)} · ${fmtDate(v.date)} · ${esc(v.topic||'')}</div></div>`).join('')||'<p class="muted">No interviews yet (demo).</p>'}</div><div class="card"><h3>Host an interview <span class="demo">DEMO</span></h3><label class="f"><span>Guest (demo profiles)</span><select id="ig">${others.map(x=>'<option value="'+x[0]+'">'+esc(x[1])+' — '+x[2]+'</option>').join('')}</select></label><label class="f"><span>Date</span><input type="date" id="id" value="${new Date(Date.now()+7*864e5).toISOString().slice(0,10)}"></label><label class="f"><span>Format</span><select id="im"><option>Video</option><option>Audio</option></select></label><label class="f"><span>Topic</span><input type="text" id="it" placeholder="e.g. Writing hopeful fiction"></label><button class="btn p s" id="igo">Create interview</button><p class="tiny">Creates an entry on both the host's and the guest's profile.</p></div></div>`;
  $('#igo',b).onclick=()=>{const g=$('#ig',b),gn=g.options[g.selectedIndex].text.split(' — ')[0];const h=S.hosted();h.unshift({id:uid(),host:key,hostName:o.name,guest:g.value,guestName:gn,date:$('#id',b).value,mode:$('#im',b).value,topic:$('#it',b).value});store.set('hosted',h);toast('Interview created on both profiles (demo)');interviews(b)}
 }
 /* LIVE */
 function live(b){
  const sched=S.streams().filter(s=>s.key===key);
  b.innerHTML=`<div class="livebox"><div><div class="livev" id="lv"><div>📹 Camera preview appears here<br><span class="tiny">Local only — nothing is broadcast or recorded</span></div></div><div class="row" style="margin-top:8px"><button class="btn p s" id="gl">Go live (camera preview)</button><button class="btn s" id="st" disabled>End stream</button><span id="lb"></span><span class="tiny">Viewers: <b id="vw">0</b> (demo)</span></div><div class="rbar" id="rb"><button>❤️</button><button>🙏</button><button>👏</button><button>🔥</button><span class="tiny" id="rc"></span></div></div><div><div class="chat" id="ch"><p class="tiny">Mock live chat (demo). Messages from demo viewers are scripted.</p></div><div class="row" style="margin-top:6px"><input type="text" id="cm" placeholder="Say something…" style="flex:1"><button class="btn s p" id="cs">Send</button></div><h4 style="margin-top:12px">Q&amp;A</h4><div id="qa"></div><div class="row"><input type="text" id="qi" placeholder="Ask a question" style="flex:1"><button class="btn s" id="qs">Ask</button></div></div></div><div class="grid g2" style="margin-top:16px"><div class="card"><h3>Schedule a stream <span class="demo">DEMO</span></h3><label class="f"><span>Title</span><input type="text" id="sti"></label><label class="f"><span>Date &amp; time</span><input type="datetime-local" id="sdt"></label><button class="btn p s" id="sgo">Schedule</button><p class="tiny">Also appears on the Events calendar.</p><div id="sl">${sched.map(s=>`<div class="row sp" style="border-top:1px solid var(--line);padding:8px 0"><span><b>${esc(s.title)}</b><br><span class="tiny">${new Date(s.date).toLocaleString()}</span></span><button class="btn s" data-rm="${s.id}">${s.remind?'✓ Reminder set':'Remind me'}</button></div>`).join('')}</div></div><div class="card"><h3>Past broadcasts</h3>${[['Q&A: writing in daylight',1860],['Book launch party (replay)',3300]].map((p,i)=>'<div style="border-top:1px solid var(--line);padding:8px 0"><b>'+p[0]+'</b> <span class="tiny">'+Math.round(p[1]/60)+' min · placeholder</span><div><button class="btn s" data-rp="'+i+'">▶ Replay + chat replay</button></div></div>').join('')}<div id="rpv"></div></div></div>`;
  let stream=null,timers=[],rc={};const chat=$('#ch',b);
  const say=(n,t)=>{chat.insertAdjacentHTML('beforeend','<p><b>'+esc(n)+':</b> '+men(t)+'</p>');chat.scrollTop=1e6};
  const stop=()=>{timers.forEach(clearInterval);timers=[];if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}$('#lv',b).innerHTML='<div>Stream ended (demo)</div>';$('#lb',b).innerHTML='';$('#st',b).disabled=true;$('#gl',b).disabled=false};
  $('#gl',b).onclick=async()=>{let ok=true;try{stream=await navigator.mediaDevices.getUserMedia({video:true,audio:false})}catch(e){ok=false;toast('Camera unavailable — showing demo preview')}
   const lv=$('#lv',b);if(ok){lv.innerHTML='<video autoplay muted playsinline></video>';lv.firstChild.srcObject=stream}else lv.innerHTML='<div>🎥 Demo preview (no camera)</div>';
   $('#lb',b).innerHTML='<span class="liveon">● LIVE (local demo)</span>';$('#st',b).disabled=false;$('#gl',b).disabled=true;let v=12;
   const msgs=[['Ana','Hello from Orlando!'],['Sam','Loved the last chapter'],['Priya','@'+o.name.split(' ')[0]+' what inspired the cover?'],['Leo','🙏'],['Mia','When is the next book out?']];let i=0;
   timers.push(setInterval(()=>{say(msgs[i%msgs.length][0]+' (demo)',msgs[i%msgs.length][1]);i++;v=Math.max(3,v+Math.round(Math.random()*6-2));$('#vw',b).textContent=v},2500))};
  $('#st',b).onclick=stop;
  $('#cs',b).onclick=()=>{const i=$('#cm',b);if(i.value.trim()){say('You',i.value);i.value=''}};
  $$('#rb button',b).forEach(x=>x.onclick=()=>{rc[x.textContent]=(rc[x.textContent]||0)+1;$('#rc',b).textContent=Object.entries(rc).map(e=>e[0]+' '+e[1]).join('  ')});
  const qs=[{t:'How long did the first draft take?',v:4},{t:'Will there be a Spanish edition?',v:2}];const drawQ=()=>{$('#qa',b).innerHTML=qs.sort((a,c)=>c.v-a.v).map((q,i)=>`<div class="row sp" style="padding:4px 0"><span class="sm">${esc(q.t)}</span><button class="btn s" data-q="${i}">▲ ${q.v}</button></div>`).join('')};drawQ();
  $('#qa',b).onclick=e=>{const i=e.target.dataset.q;if(i!=null){qs[i].v++;drawQ()}};$('#qs',b).onclick=()=>{const i=$('#qi',b);if(i.value.trim()){qs.push({t:i.value,v:1});i.value='';drawQ()}};
  $('#sgo',b).onclick=()=>{const t=$('#sti',b).value.trim()||'Live stream',d=$('#sdt',b).value;if(!d)return toast('Pick a date and time');const s=S.streams();s.push({id:uid(),key,name:o.name,title:t,date:d,remind:false,type:'Live'});store.set('streams',s);toast('Stream scheduled — also on Events calendar (demo)');live(b)};
  $('#sl',b).onclick=e=>{const id=e.target.dataset.rm;if(!id)return;const s=S.streams();const x=s.find(z=>z.id===id);x.remind=!x.remind;store.set('streams',s);live(b)};
  b.onclick=e=>{const r=e.target.dataset.rp;if(r==null)return;$('#rpv',b).innerHTML='<div class="vid" style="margin-top:8px"><div><span>▶</span>Replay placeholder (demo)</div></div><div class="chat" style="margin-top:6px"><p><b>Ana (demo):</b> Great session!</p><p><b>Sam (demo):</b> Replaying this for my book club.</p><p><b>Mia (demo):</b> 🙏</p></div>'};
  S.stopLive=stop;
 }
 /* EVENTS */
 function events(b){
  const ev=(o.events||[]),sched=S.streams().filter(s=>s.key===key);
  b.innerHTML=(ev.length||sched.length)?`<div class="grid g2">${ev.map(e=>`<a class="tile" href="events.html#${e.id}"><b>${esc(e.title)}</b><span>${fmtDate(e.date)} · ${esc(e.where)}</span></a>`).join('')}${sched.map(s=>`<div class="tile"><b>${esc(s.title)}</b><span>Live stream · ${new Date(s.date).toLocaleString()} · demo</span></div>`).join('')}</div>`:'<p class="muted">No upcoming events yet (demo). <a href="events.html">Browse events</a></p>';
 }
 render();
};
/* Reader reviews with star ratings for book pages */
S.reviews=function(el,key,title){
 const K='soc.reviews.'+key;let rating=5;
 const draw=()=>{const l=store.get(K,[{by:'Demo Reader',stars:5,text:'Bright, hopeful and hard to put down. (demo)',ts:Date.now()-864e5*3},{by:'Book Club Bea',stars:4,text:'Our club loved it. (demo)',ts:Date.now()-864e5*9}]);const avg=l.reduce((s,x)=>s+x.stars,0)/l.length;
  el.innerHTML=`<div class="row"><b style="font:800 28px Georgia">${avg.toFixed(1)}</b>${stars(avg)}<span class="muted">${l.length} reader reviews (demo)</span></div><div class="card" style="margin:10px 0"><div class="row">Your rating: <span id="rs">${[1,2,3,4,5].map(i=>'<button class="chip" data-s="'+i+'" style="min-height:34px;padding:4px 10px">'+(i<=rating?'★':'☆')+'</button>').join('')}</span></div><label class="f" style="margin-top:8px"><textarea id="rt" rows="2" placeholder="Write a reader comment…"></textarea></label><button class="btn p s" id="rg">Post review</button></div>${l.map(x=>`<div class="sp-post"><b>${esc(x.by)}</b> ${stars(x.stars)} <span class="tiny">${ago(x.ts)}</span><p style="margin:6px 0 0">${men(x.text)}</p></div>`).join('')}`;
  $('#rs',el).onclick=e=>{if(e.target.dataset.s){rating=+e.target.dataset.s;draw()}};
  $('#rg',el).onclick=()=>{const t=$('#rt',el).value.trim();if(!t)return toast('Write a comment');l.unshift({by:'You (demo)',stars:rating,text:t,ts:Date.now()});store.set(K,l);draw()}};
 draw();
};
})(window);
