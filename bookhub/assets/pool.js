/* Publishing Pool — DEMO. */
(function(){
const TABS=[['requests','Open requests'],['compare','Compare offers'],['new','Post a request'],['opps','Opportunities'],['creators','Creators match'],['join','Join the network']];
const show=t=>{$$('.panel').forEach(p=>p.hidden=p.id!=='p-'+t);$$('#ptabs .tab').forEach(b=>b.classList.toggle('on',b.dataset.t===t));if(location.hash!=='#'+t)history.replaceState(null,'','#'+t)};
$('#ptabs').innerHTML=TABS.map(t=>'<button class="tab" data-t="'+t[0]+'">'+t[1]+'</button>').join('');
$('#ptabs').onclick=e=>{if(e.target.dataset.t)show(e.target.dataset.t)};
/* data */
let sd=store.get('pool.deadlines',null);if(!sd){sd={};DATA.poolSeeds.forEach(r=>sd[r.id]=Date.now()+r.hours*3600e3);store.set('pool.deadlines',sd)}
const mine=()=>store.get('pool.requests',[]);
const allReq=()=>DATA.poolSeeds.map(r=>Object.assign({},r,{deadline:sd[r.id]})).concat(mine());
const extra=()=>store.get('pool.extraOffers',{});
const BUD=r=>r.budget<3000?1:r.budget<=8000?2:3;
const PUBS=['Sunrise House','Ibero Press','Harborlight Books','Meridian Publishing'],PRTS=['Lisboa Press Co.','Aurora Print Works','Tidewater Printing','Lago Verde Gráfica'],LENS=['Granite Capital','Bright Path Lending','First Harbor Bank'];
function offersFor(r){const g=rng(r.id),o=[];
 PUBS.slice(0,2).forEach((n,i)=>{const roy=Math.round(10+g()*8),fee=Math.round(300+g()*900),adv=Math.round(g()*1500);const rev=r.run*14;o.push({id:'pu'+i,type:'Publisher',partner:n+' (demo)',head:'Distribution deal',terms:`${roy}% royalty · ${money(adv)} advance · ${money(fee)} setup`,cost:Math.round(fee+rev*roy/100*.5),days:Math.round(35+g()*30),rating:3.8+g()*1.1})});
 PRTS.slice(0,2).forEach((n,i)=>{const cpc=Math.round((2.2+g()*2.4+r.pages/200)*100)/100,min=Math.round(100+g()*200),days=Math.round(14+g()*20);o.push({id:'pt'+i,type:'Printer',partner:n+' (demo)',head:'Print run quote',terms:`${money(cpc)}/copy · min ${min} · ${days}-day turnaround`,cost:Math.round(cpc*r.run),days,rating:3.9+g()*1.0})});
 LENS.slice(0,2).forEach((n,i)=>{const apr=Math.round((6+g()*5)*10)/10,term=[12,18,24,36][Math.floor(g()*4)];const L=Math.round(r.budget*.8),m=apr/1200,pay=Math.round(L*m/(1-Math.pow(1+m,-term)));o.push({id:'lo'+i,type:'Lender',partner:n+' (demo)',head:'Print loan',terms:`${apr}% APR · ${term} mo · ${money(pay)}/mo on ${money(L)}`,cost:Math.round(pay*term-L),days:Math.round(3+g()*6),rating:3.7+g()*1.2})});
 DATA.partners.filter(p=>p.type==='agent').slice(0,2).forEach((p,i)=>{o.push({id:'ag'+i,type:'Agent',partner:p.name,href:'partner.html?id='+p.id,head:'Representation',terms:`${p.commission}% commission · ${p.term}-mo term · ${p.services.join(', ')}`,cost:Math.round(r.run*14*p.commission/100),days:60+i*20,rating:p.rating})});
 DATA.partners.filter(p=>p.type==='pr').slice(0,2).forEach((p,i)=>{const pk=p.packages[1+i%2>2?2:1];o.push({id:'pr'+i,type:'PR',partner:p.name,href:'partner.html?id='+p.id,head:'PR package: '+pk[0],terms:pk[2],cost:pk[1],days:pk[0]==='Launch'?42:84,rating:p.rating})});
 (extra()[r.id]||[]).forEach(x=>o.push(x));return o}
/* requests */
const cd=ms=>{if(ms<=0)return 'Closed';const s=Math.floor(ms/1000),d=Math.floor(s/86400),h=Math.floor(s%86400/3600),m=Math.floor(s%3600/60);return (d?d+'d ':'')+String(h).padStart(2,'0')+':'+String(m).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};
const fmts=['All formats','Paperback','Hardcover','Bookazine','Magazine','Multimedia book'];$('#ffmt').innerHTML=fmts.map(f=>'<option>'+f+'</option>').join('');
const acc=()=>store.get('pool.accepted',{});
function drawReq(){const f=$('#ffmt').value,b=+$('#fbud').value;const list=allReq().filter(r=>(f==='All formats'||r.format===f)&&(!b||BUD(r)===b));
 $('#reqgrid').innerHTML=list.map(r=>{const n=offersFor(r).length;return `<div class="card req"><div class="row sp"><b style="font:700 18px Georgia">${esc(r.title)}</b><span class="demo">DEMO</span></div><div>${r.authorId?authorChip(r.authorId):'<span class="tiny">by '+esc(r.name)+'</span>'}</div><div class="meta"><span class="tag">${esc(r.genre)}</span><span class="tag">${esc(r.format)}</span><span class="tag">Run ${(+r.run).toLocaleString()}</span><span class="tag gold">${money(r.budget*.8)}–${money(r.budget*1.2)}</span></div><div class="row sp"><span class="sm muted">Closes in</span><span class="cd" data-dl="${r.deadline}">${cd(r.deadline-Date.now())}</span></div><div class="row sp"><span class="sm"><b>${n}</b> offers</span>${acc()[r.id]?'<span class="badge b-ch">Accepted</span>':''}<button class="btn p s" data-v="${r.id}">View offers</button></div></div>`}).join('')||'<p class="muted">No requests match the filters.</p>'}
setInterval(()=>$$('.cd').forEach(c=>c.textContent=cd(+c.dataset.dl-Date.now())),1000);
$('#ffmt').onchange=$('#fbud').onchange=drawReq;
$('#reqgrid').onclick=e=>{if(e.target.dataset.v){cur=e.target.dataset.v;drawCmp();show('compare')}};
/* compare */
let cur=null,ftype='All';
function drawCmp(){const r=allReq().find(x=>x.id===cur)||allReq()[0];cur=r.id;const all=offersFor(r);
 $('#cmphead').innerHTML=`<div class="row sp"><div><h3 style="margin:0">${esc(r.title)}</h3><div class="sm muted">${esc(r.genre)} · ${esc(r.format)} · run ${(+r.run).toLocaleString()} · budget ${money(r.budget)} · ${r.weeks} weeks</div></div>${r.authorId?authorChip(r.authorId):''}<select id="cmpsel" style="max-width:260px">${allReq().map(x=>'<option value="'+x.id+'"'+(x.id===cur?' selected':'')+'>'+esc(x.title)+'</option>').join('')}</select></div>`;
 $('#cmpsel').onchange=e=>{cur=e.target.value;drawCmp()};
 $('#cmpchips').innerHTML=['All','Publisher','Printer','Lender','Agent','PR'].map(t=>'<button class="chip '+(t===ftype?'on':'')+'" data-t="'+t+'">'+(t==='Agent'?'Literary agents':t==='PR'?'PR packages':t==='All'?'All offers':t+'s')+'</button>').join('');
 const list=all.filter(o=>ftype==='All'||o.type===ftype);
 if(list.length){const cs=list.map(o=>o.cost),ds=list.map(o=>o.days),cmin=Math.min(...cs),cmax=Math.max(...cs)||1,dmin=Math.min(...ds),dmax=Math.max(...ds)||1;
  list.forEach(o=>o.score=.5*(1-(o.cost-cmin)/((cmax-cmin)||1))+.3*(1-(o.days-dmin)/((dmax-dmin)||1))+.2*((o.rating-3)/2));
  const best=list.reduce((a,b)=>b.score>a.score?b:a);
  const tcls={Publisher:'ty-pub',Printer:'ty-prt',Lender:'ty-len',Agent:'ty-agt',PR:'ty-agt'};
  $('#cmptbl').innerHTML='<tr><th>Partner</th><th>Type</th><th>Offer &amp; terms</th><th>Est. cost</th><th>Speed</th><th>Rating</th><th>Badges</th><th></th></tr>'+list.map(o=>`<tr><td><b>${o.href?'<a href="'+o.href+'">'+esc(o.partner)+'</a>':esc(o.partner)}</b></td><td><span class="ty ${tcls[o.type]}">${o.type==='Agent'?'Literary agent':o.type}</span></td><td><b>${esc(o.head)}</b><br><span class="sm muted">${esc(o.terms)}</span></td><td>${money(o.cost)}</td><td>${o.days} days</td><td>${stars(o.rating)}</td><td>${o.cost===cmin?'<span class="badge b-ch">Cheapest</span>':''}${o.days===dmin?'<span class="badge b-fa">Fastest</span>':''}${o===best?'<span class="badge b-bv">Best value</span>':''}</td><td>${acc()[r.id]===o.id?'<span class="badge b-ch">Accepted</span>':'<button class="btn p s" data-o="'+o.id+'">Accept</button>'}</td></tr>`).join('')}
 else $('#cmptbl').innerHTML='<tr><td>No offers of this type yet.</td></tr>';
 $('#tracker').innerHTML='';if(acc()[r.id])track(r,all.find(o=>o.id===acc()[r.id]),true)}
$('#cmpchips').onclick=e=>{if(e.target.dataset.t){ftype=e.target.dataset.t;drawCmp()}};
$('#cmptbl').onclick=e=>{const id=e.target.dataset.o;if(!id)return;const r=allReq().find(x=>x.id===cur),o=offersFor(r).find(x=>x.id===id);
 openModal(`<h3>Accept offer <span class="demo">DEMO</span></h3><p><b>${esc(o.partner)}</b> — ${esc(o.head)}<br><span class="muted">${esc(o.terms)}</span></p><p class="note">Demo only: no contract is signed and no money moves into escrow.</p><div class="row"><button class="btn p" data-close id="okacc">Accept (demo)</button><button class="btn" data-close>Cancel</button></div>`);
 $('#okacc').onclick=()=>{const a=acc();a[r.id]=id;store.set('pool.accepted',a);drawReq();drawCmp();setTimeout(()=>$('#tracker').scrollIntoView({behavior:'smooth'}),100)}};
let tm=null;function track(r,o,instant){const S=['Contract','Escrow','Proof','Printing','Distribution','Live'];let i=instant?S.length-1:0;const box=$('#tracker');
 const d=()=>{box.innerHTML='<h3 style="margin-top:18px">Workflow tracker <span class="demo">DEMO</span></h3><p class="sm muted">'+esc(o?o.partner:'')+' · '+esc(r.title)+'</p><div class="track">'+S.map((s,k)=>'<div class="'+(k<i?'on':k===i?'cur':'')+'">'+s+'</div>').join('')+'</div><p class="tiny">'+(i>=S.length-1?'Live (pretend). Nothing was actually printed or published.':'Moving automatically — demo timeline.')+'</p>'};d();clearInterval(tm);if(!instant)tm=setInterval(()=>{if(i<S.length-1){i++;d()}else clearInterval(tm)},1300)}
/* new request */
$('#ra').innerHTML=DATA.authors.map(a=>'<option value="'+a.id+'">'+esc(a.name)+'</option>').join('');
$('#rgoals').innerHTML=['Amazon','Bookstores','Libraries','Church','Direct'].map((g,i)=>'<label><input type="checkbox" value="'+g+'" '+(i<2?'checked':'')+'> '+g+'</label>').join('');
$('#reqform').onsubmit=e=>{e.preventDefault();const r={id:'u'+uid(),authorId:$('#ra').value,name:$('#rn').value,title:$('#rt').value,genre:$('#rg').value,format:$('#rf').value,pages:+$('#rp').value,trim:$('#rtr').value,run:+$('#rr').value,goals:$$('#rgoals input:checked').map(x=>x.value),budget:+$('#rb').value,weeks:+$('#rw').value,deadline:Date.now()+72*3600e3};const m=mine();m.unshift(r);store.set('pool.requests',m);toast('Request added to the demo pool');cur=r.id;drawReq();drawCmp();show('requests')};
/* opportunities */
const OPPS=DATA.opps;
$('#oppgrid').innerHTML=OPPS.map((o,i)=>{const p=DATA.partner(o[0]);return `<div class="card"><div class="row sp"><span class="ty ${o[3]==='Agent'?'ty-agt':o[3]==='PR'?'ty-prt':'ty-len'}">${DATA.ptype[p.type]}</span><span class="demo">DEMO</span></div><h3 style="margin:8px 0 4px">${esc(o[1])}</h3><div class="sm muted"><a href="partner.html?id=${p.id}">${esc(p.name)}</a> · ${esc(p.org)}</div><div class="tag" style="margin-top:8px">${o[2]}</div><div style="margin-top:10px"><button class="btn p s" data-r="${i}">Respond with my request</button></div></div>`}).join('');
$('#oppgrid').onclick=e=>{const i=e.target.dataset.r;if(i==null)return;const o=OPPS[i],p=DATA.partner(o[0]);const rs=allReq();
 const d=openModal(`<h3>Respond to “${esc(o[1])}” <span class="demo">DEMO</span></h3><label class="f"><span>Attach one of my requests</span><select id="rsel">${rs.map(r=>'<option value="'+r.id+'">'+esc(r.title)+' ('+esc(r.genre)+')</option>').join('')}</select></label><p class="tiny">Adds a demo offer from ${esc(p.name)} to that request. Nobody is actually contacted.</p><div class="row"><button class="btn p" id="rgo">Send response</button><button class="btn" data-close>Cancel</button></div>`);
 $('#rgo',d).onclick=()=>{const rid=$('#rsel',d).value;const x=extra();x[rid]=x[rid]||[];const ty=o[3];x[rid].push(ty==='Agent'?{id:'xa'+i,type:'Agent',partner:p.name,href:'partner.html?id='+p.id,head:'Representation (responded)',terms:`${p.commission}% commission · ${p.term}-mo term · ${p.services.join(', ')}`,cost:Math.round(14000*p.commission/100),days:55,rating:p.rating}:ty==='PR'?{id:'xp'+i,type:'PR',partner:p.name,href:'partner.html?id='+p.id,head:'PR package: Launch (responded)',terms:p.packages[1][2],cost:p.packages[1][1],days:42,rating:p.rating}:{id:'xc'+i,type:'PR',partner:p.name,href:'partner.html?id='+p.id,head:'Creator feature (responded)',terms:p.rates[0][0]+' · '+p.stats.subs+' subs',cost:p.rates[0][1],days:21,rating:p.rating});store.set('pool.extraOffers',x);closeModal();toast('Response sent (demo) — see the new offer');cur=rid;drawReq();drawCmp();show('compare')}};
/* creators match */
function drawCm(){const rs=allReq();const sel=$('#cmbook');const pv=sel.value;sel.innerHTML=rs.map(r=>'<option value="'+r.id+'">'+esc(r.title)+' — '+esc(r.genre)+'</option>').join('');if(pv)sel.value=pv;const r=rs.find(x=>x.id===sel.value)||rs[0];const ac=store.get('pool.creatorAccepts',{});
 $('#cmgrid').innerHTML=DATA.partners.filter(p=>p.type==='creator').map(p=>{const g=p.genres.includes(r.genre);const aud=Math.round((g?70:35)+rng(p.id+r.id)()*25);return `<div class="card"><div class="row">${avatar(p.name,p.color,40)}<div><a href="partner.html?id=${p.id}"><b>${esc(p.name)}</b></a><br><span class="tiny">${esc(p.role)}</span></div></div><div style="margin:8px 0"><span class="badge b-bv">AI match ${aud}%</span>${g?'<span class="badge b-ch">Genre match</span>':''}<span class="badge b-fa">${esc(p.stats.audience.split(',')[0])}</span></div><div class="sm muted">${p.stats.subs} subs · ${p.stats.views} · ${p.rates[0][0]} from ${money(p.rates[0][1])} (demo)</div><div style="margin-top:8px">${ac[r.id+p.id]?'<span class="badge b-ch">Accepted — demo</span>':'<button class="btn p s" data-c="'+p.id+'">Accept feature</button>'}</div></div>`}).join('')}
$('#cmbook').onchange=drawCm;$('#cmgrid').onclick=e=>{const c=e.target.dataset.c;if(!c)return;const ac=store.get('pool.creatorAccepts',{});ac[$('#cmbook').value+c]=1;store.set('pool.creatorAccepts',ac);toast('Feature accepted (demo). Nobody was contacted.');drawCm()};
/* join */
const drawJ=()=>{const j=store.get('pool.partners',[]);$('#joined').innerHTML=j.length?j.map(x=>'<div style="padding:6px 0;border-bottom:1px solid var(--line)"><b>'+esc(x.name)+'</b> <span class="tag">'+esc(x.type)+'</span><br><span class="tiny">'+esc(x.region)+' · '+esc(x.focus)+' · demo</span></div>').join(''):'<p class="muted">Nobody yet — add one with the form (demo).</p>'};drawJ();
$('#joinform').onsubmit=e=>{e.preventDefault();const j=store.get('pool.partners',[]);j.unshift({name:$('#jn').value,type:$('#jt').value,focus:$('#jf').value||'—',region:$('#jr').value});store.set('pool.partners',j);toast('Welcome to the network (demo)');drawJ();e.target.reset()};
$('#sites').innerHTML=DATA.partners.map(p=>'<a class="chip" href="partner.html?id='+p.id+'">'+esc(p.name)+' · '+DATA.ptype[p.type]+'</a>').join('');
drawReq();
const h=(location.hash||'#requests').slice(1);show(TABS.some(t=>t[0]===h)?h:'requests');if(h==='compare')drawCmp();drawCm();
$('#ptabs').addEventListener('click',e=>{const t=e.target.dataset.t;if(t==='compare')drawCmp();if(t==='creators')drawCm()});
window.addEventListener('hashchange',()=>{const t=location.hash.slice(1);if(TABS.some(x=>x[0]===t)){show(t);if(t==='compare')drawCmp()}});
})();
