/* DEMO PRINT EXCHANGE DATA — FICTIONAL companies placed in real cities. Ratings, prices and details are invented sample data. */
(function(W){
const D=W.DATA;
D.groups={'North America':'NA','Latin America':'LA','Europe':'EU','Africa':'AF','Middle East':'ME','South Asia':'SA','East Asia':'EA','Oceania':'OC'};
D.currencies={USD:['$',1],EUR:['€',.92],GBP:['£',.79],MXN:['MX$',17.2],BRL:['R$',5.1],CNY:['¥',7.2],JPY:['JP¥',150],INR:['₹',83],AUD:['A$',1.52],AED:['AED ',3.67],ZAR:['R',18.5]};
D.cur=(v,c)=>{c=c||'USD';const [sym,r]=D.currencies[c];const x=v*r;return sym+(x>=1000?Math.round(x).toLocaleString():x.toFixed(c==='JPY'?0:2))};
D.cgroupOf=ct=>({Mexico:'Mexico',China:'China',USA:'USA',Spain:'Europe',Portugal:'Europe',Germany:'Europe',Italy:'Europe',UK:'Europe'}[ct]||'Other');
// [group,seq,name,city,type,years,tier(0-1),costMult,speedDays]
const P=[
['North America',14,'Sunrise Print Works','Orlando','Printer',18,.9,1.05,9],['North America',22,'Lakeshore Book Manufacturers','Chicago','Printer',31,.8,1.0,10],['North America',31,'Peachtree Press & Bindery','Atlanta','Printer',12,.6,.95,8],['North America',45,'Music City Print Co.','Nashville','Printer',9,.7,1.02,9],
['Latin America',3,'Aurora Gráfica','Mexico City','Printer',16,.75,.58,12],['Latin America',9,'Perla del Pacífico Impresores','Guadalajara','Printer',11,.6,.52,14],['Latin America',17,'Sierra Norte Ediciones','Monterrey','Publisher',22,.7,.6,13],['Latin America',24,'Luz do Sul Gráfica','São Paulo','Printer',27,.65,.7,15],['Latin America',33,'Andes Imprenta Viva','Bogotá','Printer',8,.5,.62,16],
['Europe',203,'Lisboa Press Co.','Lisbon','Printer',24,.9,.88,11],['Europe',207,'Porto Tinta & Papel','Porto','Printer',13,.7,.8,12],['Europe',212,'Madrid Imprenta Luminosa','Madrid','Printer',29,.8,.92,12],['Europe',218,'Barcelona Llibres Gràfics','Barcelona','Publisher',20,.85,.95,11],['Europe',224,'Leipziger Druckhaus Licht','Leipzig','Printer',40,.95,1.1,10],['Europe',229,'Berlin Buchwerk','Berlin','Printer',15,.8,1.05,10],['Europe',236,'Roma Stampa Aurora','Rome','Printer',33,.75,.98,13],['Europe',241,'Milano Carta e Colore','Milan','Printer',19,.85,1.04,12],['Europe',250,'Thames Quay Print','London','Printer',26,.8,1.12,9],
['Africa',5,'Savanna Print Hub','Nairobi','Printer',10,.55,.66,18],['Africa',11,'Lagos Lantern Press','Lagos','Publisher',14,.5,.6,19],['Africa',19,'Table Bay Books & Print','Cape Town','Printer',21,.7,.78,16],
['Middle East',7,'Oasis Print House','Dubai','Printer',17,.8,.9,12],
['South Asia',12,'Monsoon Printers','Mumbai','Printer',25,.65,.5,17],
['East Asia',101,'Pearl River Printing Co.','Shenzhen','Printer',22,.8,.42,21],['East Asia',104,'Harbor Dragon Book Factory','Shenzhen','Printer',15,.7,.4,23],['East Asia',118,'Canton Fine Print','Guangzhou','Printer',19,.75,.45,22],['East Asia',126,'Sakura Press Works','Tokyo','Printer',35,.95,1.2,12],['East Asia',133,'Han River Books','Seoul','Publisher',18,.85,.95,13],
['Oceania',8,'Southern Cross Printers','Sydney','Printer',23,.8,1.15,12],['Oceania',16,'Kiwi Bay Print Co.','Auckland','Printer',11,.7,1.08,13]
];
const SPEC_DEF={pages:300,interior:'B&W',paper:'Cream',cover:'Matte',binding:'Perfect',trim:'6x9',service:'Paperback'};
D.SPEC_DEF=SPEC_DEF;
const QTY=[100,500,1000,2500,5000],QF={100:1.9,500:1.22,1000:1,2500:.86,5000:.78};D.QTY=QTY;
D.cpc=(l,spec,q)=>{const s=Object.assign({},SPEC_DEF,spec||{});let b=.85+s.pages*.0105*(s.interior==='Color'?4.2:1);if(s.paper==='Cream')b+=.07;if(s.cover==='Gloss')b+=.04;if(s.binding==='Case')b+=2.9;if(s.service==='Hardcover'&&s.binding!=='Case')b+=2.9;if(s.service==='Bookazine')b+=1.1;if(s.service==='Magazine')b-=.3;if(s.binding==='Saddle')b-=.25;return b*l.mult*QF[q]*(1+(l.flash?-.12:0))};
const DOMS=[['Paper quality','paper'],['Binding durability','binding'],['Color accuracy','color'],['On-time delivery','ontime']];D.DIMS=DOMS;
const LANGS=['English','Spanish','Portuguese','German','Italian','French','Mandarin','Japanese','Korean','Hindi','Arabic','Swahili','Afrikaans'];
const SPEC=['Paperbacks','Hardcovers','Magazines','Bookazines','Children\u2019s books','Short runs','Photo books','Faith & devotional'];
const EQ=['Heidelberg-class offset press (demo)','Digital inkjet web press (demo)','Perfect binder (demo)','Case binder (demo)','Saddle stitcher (demo)','Laminator (demo)','Foil stamper (demo)'];
const CERT=['FSC-style chain of custody (demo)','ISO 9001-style quality program (demo)','Carbon-aware printing (demo)','Child-safe inks (demo)'];
const LOCAL={Mexico:'MXN',China:'CNY',USA:'USD',Spain:'EUR',Portugal:'EUR',Germany:'EUR',Italy:'EUR',UK:'GBP',Brazil:'BRL',Colombia:'USD',Kenya:'USD',Nigeria:'USD','South Africa':'ZAR',UAE:'AED',India:'INR',Japan:'JPY','South Korea':'USD',Australia:'AUD','New Zealand':'AUD'};
const REVS=[['Elena V.','Paper felt premium and the binding held up beautifully. (demo)'],['Marcus T.','Arrived two days early and the colors matched the proof. (demo)'],['Jun K.','Great communication, fair price for a small run. (demo)'],['Ama O.','Slightly slow on rush, but quality was excellent. (demo)']];
D.printers=P.map(r=>{const id=D.groups[r[0]]+'-'+String(r[1]).padStart(3,'0');const c=D.city(r[3]),g=rng(id),t=r[6];const dim={};DOMS.forEach(d=>{dim[d[1]]=Math.max(3.2,Math.min(4.95,3.5+t*1.2+(g()-.5)*.7))});const overall=(dim.paper+dim.binding+dim.color+dim.ontime)/4;const n=2+Math.floor(g()*2);
 const p={id,name:r[2],type:r[4],group:r[0],code:D.groups[r[0]],city:r[3],country:c.c,region:c.r,lat:c.lat,lng:c.lng,years:r[5],tier:t,mult:r[7],speed:r[8],verified:g()>.18,dim,overall,reviews:Math.round(25+g()*820*(.4+t)),langs:[LANGS[Math.floor(g()*3)],LANGS[3+Math.floor(g()*10)]].filter((v,i,a)=>a.indexOf(v)===i),spec:[SPEC[Math.floor(g()*8)],SPEC[Math.floor(g()*8)],SPEC[Math.floor(g()*8)]].filter((v,i,a)=>a.indexOf(v)===i),equip:EQ.filter(()=>g()>.5).slice(0,4),certs:CERT.filter(()=>g()>.55),currency:LOCAL[c.c]||'USD',jobs:Math.round(120+g()*3000),reviewsList:REVS.slice(0,3).map((x,i)=>[x[0],x[1],Math.round(Math.min(5,Math.max(3,overall+(g()-.5)))*2)/2])};
 const svcs=r[4]==='Publisher'?['Paperback','Hardcover']:[['Paperback','Hardcover','Magazine','Bookazine'][Math.floor(g()*4)],'Paperback'];
 p.listings=svcs.filter((v,i,a)=>a.indexOf(v)===i).slice(0,r[4]==='Publisher'?1:(g()>.45?2:1)).map((svc,i)=>{const num=r[1]+(i?100:0);const seat=D.groups[r[0]]+'-'+String(num).padStart(3,'0');const l={seat,printerId:id,service:svc,trim:svc==='Magazine'||svc==='Bookazine'?'8.5x11':(g()>.5?'6x9':'5.5x8.5'),binding:svc==='Hardcover'?'Case':svc==='Magazine'?'Saddle':'Perfect',paper:['Cream','White','Premium cream','Coated'][Math.floor(g()*4)],mult:r[7]*(0.92+g()*.2),std:Math.max(4,Math.round(r[8]*(.85+g()*.35))),slots:Math.floor(2+g()*28),flash:false,base:r[7]};l.rush=Math.max(2,Math.round(l.std*.5));l.eco=Math.round(l.std*1.6);return l});
 return p});
// flash slots
['NA-014','EU-203','EU-241','LA-003','EA-118','NA-045'].forEach(id=>{const p=D.printers.find(x=>x.id===id);if(p){p.listings[0].flash=true;p.listings[0].slots=Math.min(p.listings[0].slots,9)}});
D.listings=()=>D.printers.flatMap(p=>p.listings.map(l=>Object.assign(l,{printer:p})));
D.printer=id=>D.printers.find(p=>p.id===id);
D.tierOf=o=>o>=4.5?'Premier':o>=4.2?'Gold':'Standard';D.tierCol={Premier:'#0f9d94',Gold:'#f3b53f',Standard:'#ff8a5b'};
D.shipTo=(p,dest,q,spec)=>{const d=haversine(p.lat,p.lng,dest.lat,dest.lng);const perCopy=.12+d*.00022;const total=35+perCopy*q;const same=p.country===dest.c;const duty=same?0:.03;return{ship:total,dutyPct:duty,days:Math.round(2+d/900+(same?0:4))}};
// published demo ratings for countries
D.countryQuality=name=>{const L=D.printers.filter(p=>name==='Europe'?D.cgroupOf(p.country)==='Europe':name==='All'?true:(p.country===name||D.cgroupOf(p.country)===name));const n=L.length||1;const avg=k=>L.reduce((s,p)=>s+p.dim[k],0)/n;const rev=L.reduce((s,p)=>s+p.reviews,0);return{n:L.length,stars:L.reduce((s,p)=>s+p.overall,0)/n,reviews:rev,paper:avg('paper'),binding:avg('binding'),color:avg('color'),ontime:avg('ontime')}};
})(window);
