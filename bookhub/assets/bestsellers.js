/* Bestsellers dashboard — SAMPLE DATA ONLY. */
(function(){
let tf='ytd',list='Overall',top=10;
const LISTS=['Overall','Fiction','Nonfiction','Faith','YA','Kids','Business'];
const vel={};DATA.books.forEach(b=>vel[b.id]=b.vel);
const mult=(b,t)=>t==='ytd'?(1+b.weeks/70):t==='monthly'?(1+(rng(b.id+'m')()-.5)*.35):(1+(rng(b.id+'w')()-.5)*.6);
const score=b=>vel[b.id]*mult(b,tf);
const ranked=()=>DATA.books.filter(b=>list==='Overall'||b.lists.includes(list)).sort((a,b)=>score(b)-score(a));
const mv=b=>b.move==='NEW'?'<span class="badge b-bv">NEW</span>':b.move>0?'<span class="up">▲ '+b.move+'</span>':b.move<0?'<span class="dn">▼ '+(-b.move)+'</span>':'<span class="muted">—</span>';
$('#tf').innerHTML=[['ytd','Year-to-date'],['monthly','Monthly'],['weekly','Weekly']].map(x=>'<button class="tab" data-t="'+x[0]+'">'+x[1]+'</button>').join('');
$('#lists').innerHTML=LISTS.map(l=>'<button class="chip" data-l="'+l+'">'+l+'</button>').join('');
function draw(pulseId){const pos={};$$('#bs tr[data-id]').forEach(r=>pos[r.dataset.id]=r.getBoundingClientRect().top);
 const R=ranked().slice(0,top);
 $('#bs').innerHTML='<tr><th>#</th><th>Move</th><th>Cover</th><th>Title</th><th>Author</th><th>Genre</th><th>Weeks</th><th>Velocity (units/wk)</th><th>Format</th></tr>'+R.map((b,i)=>`<tr data-id="${b.id}" class="${pulseId===b.id?'pulse':''}"><td><b style="font:800 20px Georgia">${i+1}</b></td><td>${mv(b)}</td><td style="width:54px">${coverEl(b.title,'',b.id,'sm')}</td><td><a href="book.html?id=${b.id}"><b>${esc(b.title)}</b></a></td><td>${authorChip(b.authorId)}</td><td><span class="tag">${esc(b.genre)}</span></td><td>${b.weeks}</td><td><b>${Math.round(vel[b.id]*(tf==='ytd'?1:tf==='monthly'?4:1)).toLocaleString()}</b>${tf==='monthly'?'/mo':''} ${spark(DATA.salesSeries(b.id,12),70,22)}</td><td>${b.format}</td></tr>`).join('');
 $$('#bs tr[data-id]').forEach(r=>{const o=pos[r.dataset.id];if(o!=null){const d=o-r.getBoundingClientRect().top;if(d){r.style.transition='none';r.style.transform='translateY('+d+'px)';requestAnimationFrame(()=>requestAnimationFrame(()=>{r.style.transition='transform .5s';r.style.transform=''}))}}});
 $$('#tf .tab').forEach(b=>b.classList.toggle('on',b.dataset.t===tf));$$('#lists .chip').forEach(c=>c.classList.toggle('on',c.dataset.l===list));$('#more').textContent=top===10?'Show top 25':'Show top 10';
 $('#upd').textContent=new Date().toLocaleTimeString()+' ET';ticker()}
function ticker(){const cl=DATA.books.filter(b=>b.move!=='NEW').sort((a,b)=>b.move-a.move)[0],nw=DATA.books.filter(b=>b.move==='NEW').map(b=>b.title),lr=DATA.books.slice().sort((a,b)=>b.weeks-a.weeks)[0];
 $('#btick').textContent='▲ BIGGEST CLIMBER: '+cl.title+' (+'+cl.move+')   ·   ★ NEW THIS WEEK: '+nw.join(', ')+'   ·   ⏳ LONGEST RUNNING: '+lr.title+' ('+lr.weeks+' weeks)   ·   SAMPLE DATA — FICTIONAL BOOKS   ·   '}
$('#tf').onclick=e=>{if(e.target.dataset.t){tf=e.target.dataset.t;draw()}};$('#lists').onclick=e=>{if(e.target.dataset.l){list=e.target.dataset.l;draw()}};$('#more').onclick=()=>{top=top===10?25:10;draw()};
setInterval(()=>{const b=DATA.books[Math.floor(Math.random()*DATA.books.length)];vel[b.id]=Math.max(500,Math.round(vel[b.id]*(1+(Math.random()-.45)*.06)));draw(b.id)},5000);
draw();
})();
