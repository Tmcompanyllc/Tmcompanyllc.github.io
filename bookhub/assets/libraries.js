/* Libraries & Universities directory + submit flow — DEMO. */
(function(){
const F={view:'list',type:'All',spec:'All',acc:false,cong:false};
$('#vt').innerHTML=[['list','List'],['map','Map'],['grid','Specialization grid']].map(v=>'<button class="tab" data-v="'+v[0]+'">'+v[1]+'</button>').join('');
$('#ft').innerHTML=['All','Public','City/Town','University','Specialized'].map(t=>'<button class="chip" data-t="'+t+'">'+t+'</button>').join('');
$('#fs').innerHTML=['All'].concat(DATA.specs).map(t=>'<button class="chip" data-s="'+t+'">'+t+'</button>').join('');
GEO.mount($('#geo'),draw);
const badges=i=>(i.accepting?'<span class="badge b-ch">Accepting submissions</span>':'')+(i.partner?'<span class="badge b-bv">BookHub Partner</span>':'')+(i.events.some(e=>e.kind==='Academic congress')?'<span class="badge b-fa">Congress</span>':'');
function list(){return DATA.institutions.map(i=>Object.assign({},i,GEO.within(i.lat,i.lng))).filter(i=>i.ok&&(F.type==='All'||i.type===F.type)&&(F.spec==='All'||i.spec===F.spec)&&(!F.acc||i.accepting)&&(!F.cong||i.events.some(e=>e.kind==='Academic congress'||e.kind==='Library conference'))).sort((a,b)=>a.d-b.d)}
function card(i){return `<div class="card"><div class="row sp"><b style="font:700 18px Georgia">${esc(i.name)}</b><span class="demo">DEMO</span></div><div class="sm muted">${i.type}${i.spec?' · '+i.spec:''} · ${esc(i.city)}, ${esc(i.country)} · ${Math.round(i.d)} mi away</div><div style="margin:6px 0">${badges(i)}</div><p class="sm">${esc(i.focus)}. Interested in: ${i.interests.join(', ')}.</p><a class="btn s p" href="library.html?id=${i.id}">Open profile</a> <a class="btn s" href="#submit" data-lib="${i.id}">Submit a book</a></div>`}
function draw(){const L=list();$$('#vt .tab').forEach(b=>b.classList.toggle('on',b.dataset.v===F.view));$$('#ft .chip').forEach(c=>c.classList.toggle('on',c.dataset.t===F.type));$$('#fs .chip').forEach(c=>c.classList.toggle('on',c.dataset.s===F.spec));
 let h='<p class="tiny">'+L.length+' fictional institutions match.</p>';
 if(F.view==='list')h+='<div class="grid g2">'+L.map(card).join('')+'</div>';
 if(F.view==='map'){h+=GEO.svgMap(L.map(i=>({id:i.id,lat:i.lat,lng:i.lng,label:i.name,color:i.type==='University'?'#2a7de1':i.spec?'#b55ad1':'#0f9d94'})))+'<div class="grid g2" style="margin-top:12px">'+L.slice(0,8).map(card).join('')+'</div>'}
 if(F.view==='grid'){h+='<div class="grid g4">'+DATA.specs.map(s=>{const n=L.filter(i=>i.spec===s);return `<div class="card"><h3 style="margin:0">${s}</h3><div class="tiny">${n.length} institution(s)</div>${n.map(i=>'<p class="sm" style="margin:4px 0"><a href="library.html?id='+i.id+'">'+esc(i.name)+'</a></p>').join('')||'<p class="muted sm">None match</p>'}</div>`}).join('')+'</div>'}
 $('#out').innerHTML=h;match()}
$('#vt').onclick=e=>{if(e.target.dataset.v){F.view=e.target.dataset.v;draw()}};$('#ft').onclick=e=>{if(e.target.dataset.t){F.type=e.target.dataset.t;draw()}};$('#fs').onclick=e=>{if(e.target.dataset.s){F.spec=e.target.dataset.s;draw()}};$('#facc').onchange=e=>{F.acc=e.target.checked;draw()};$('#fcong').onchange=e=>{F.cong=e.target.checked;draw()};
$('#out').addEventListener('click',e=>{const p=e.target.closest('[data-pt]');if(p){location.href='library.html?id='+p.dataset.pt}});
/* submit flow */
$('#sa').innerHTML=DATA.authors.map(a=>'<option value="'+a.id+'">'+esc(a.name)+'</option>').join('');
const bk=()=>{$('#sb').innerHTML=DATA.books.filter(b=>b.authorId===$('#sa').value).map(b=>'<option value="'+b.id+'">'+esc(b.title)+' — '+esc(b.genre)+'</option>').join('')};bk();
const TOPIC={Theology:'Theology',Devotional:'Theology','Kids Picture':"Children's",'Kids Adventure':"Children's",Memoir:'Archives','Historical Fiction':'Rare Books',Business:'Law'};
function match(){const b=DATA.book($('#sb').value);if(!b)return;const sp=TOPIC[b.genre];const sc=DATA.institutions.map(i=>{let s=20+(i.interests.includes(b.genre)?35:0)+(i.spec&&i.spec===sp?30:0)+(i.accepting?10:-15)+(i.partner?5:0);return{i,s:Math.max(5,Math.min(99,s))}}).sort((a,b)=>b.s-a.s).slice(0,6);
 $('#match').innerHTML=sc.map(m=>`<label class="ck"><input type="checkbox" class="mi" value="${m.i.id}" ${m.s>60?'checked':''}><span><b>${esc(m.i.name)}</b> <span class="badge b-bv">${m.s}% match</span><br><span class="tiny">${m.i.type}${m.i.spec?' · '+m.i.spec:''} · ${esc(m.i.city)}${m.i.spec&&m.i.spec===sp?' · topic matches specialization':''}${m.i.accepting?'':' · not accepting now'}</span></span></label>`).join('')}
$('#sa').onchange=()=>{bk();match()};$('#sb').onchange=match;
const subs=()=>store.get('lib.subs',[]);
const OUT=['Acquired','Review copy requested','Event invite','Declined'];
$('#sgo').onclick=()=>{const ids=$$('.mi:checked').map(x=>x.value);if(!ids.length)return toast('Select at least one match');const b=DATA.book($('#sb').value);const ac=$$('.ac:checked').map(x=>x.value);const s=subs();ids.forEach(id=>{const r=rng(id+b.id)();s.push({id:uid(),authorId:b.authorId,bookId:b.id,bookTitle:b.title,libId:id,academic:ac,ts:Date.now(),stage:0,outcome:OUT[Math.floor(r*(DATA.institution(id).accepting?3.4:4))]||'Declined',status:'Submitted'})});store.set('lib.subs',s);toast('Submitted (demo) — nobody was contacted');drawTrack()};
function drawTrack(){const s=subs();if(!s.length){$('#track').innerHTML='';return}const now=Date.now();let ch=false;s.forEach(x=>{const st=now-x.ts>7000?2:now-x.ts>2500?1:0;if(st!==x.stage){x.stage=st;ch=true}x.status=['Submitted','Under review',x.outcome][x.stage]});if(ch)store.set('lib.subs',s);
 $('#track').innerHTML='<h3>Status tracker <span class="demo">MOCK RESPONSES</span></h3><div class="scroll"><table class="tbl"><tr><th>Book</th><th>Institution</th><th>Progress</th><th>Response</th><th>Academic review</th></tr>'+s.slice().reverse().map(x=>{const I=DATA.institution(x.libId);return `<tr><td>${esc(x.bookTitle)}</td><td><a href="library.html?id=${I.id}">${esc(I.name)}</a></td><td><div class="track" style="margin:0">${['Submitted','Under review','Response'].map((n,k)=>'<div class="'+(k<x.stage?'on':k===x.stage?'cur':'')+'" style="min-width:70px;padding:6px 2px">'+n+'</div>').join('')}</div></td><td>${x.stage===2?'<span class="badge '+(x.outcome==='Declined'?'b-fa':'b-ch')+'">'+x.outcome+'</span>':'<span class="tiny">pending…</span>'}</td><td class="sm">${(x.academic||[]).join(', ')||'—'}</td></tr>`}).join('')+'</table></div><button class="btn s" id="clr" style="margin-top:8px">Clear demo submissions</button>';$('#clr').onclick=()=>{store.set('lib.subs',[]);drawTrack()}}
setInterval(()=>{if(subs().some(x=>x.stage<2))drawTrack()},1200);
document.addEventListener('click',e=>{const l=e.target.dataset&&e.target.dataset.lib;if(l){const I=DATA.institution(l);toast('Pick a book and tick '+I.name)}});
draw();drawTrack();
})();
