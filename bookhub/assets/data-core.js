/* DEMO DATA — every person, book, company and number below is FICTIONAL sample data. */
(function(W){
const D=W.DATA={};
D.cities=[
['Orlando','FL','USA',28.538,-81.379],['Kissimmee','FL','USA',28.292,-81.408],['Winter Park','FL','USA',28.6,-81.339],['Sanford','FL','USA',28.8,-81.273],['Miami','FL','USA',25.762,-80.192],['Tampa','FL','USA',27.951,-82.457],['Jacksonville','FL','USA',30.332,-81.656],['Atlanta','GA','USA',33.749,-84.388],['New York','NY','USA',40.713,-74.006],['Chicago','IL','USA',41.878,-87.63],['Nashville','TN','USA',36.163,-86.782],['Los Angeles','CA','USA',34.052,-118.244],['Mexico City','CDMX','Mexico',19.433,-99.133],['Guadalajara','JAL','Mexico',20.659,-103.349],['Monterrey','NL','Mexico',25.686,-100.316],['São Paulo','SP','Brazil',-23.55,-46.633],['Bogotá','DC','Colombia',4.711,-74.072],['Madrid','MD','Spain',40.417,-3.704],['Barcelona','CT','Spain',41.385,2.173],['Lisbon','LI','Portugal',38.722,-9.139],['Porto','PO','Portugal',41.158,-8.629],['London','ENG','UK',51.507,-0.128],['Berlin','BE','Germany',52.52,13.405],['Leipzig','SN','Germany',51.34,12.375],['Rome','LZ','Italy',41.903,12.496],['Milan','LM','Italy',45.464,9.19],['Shenzhen','GD','China',22.543,114.058],['Guangzhou','GD','China',23.129,113.264],['Shanghai','SH','China',31.23,121.474],['Nairobi','NBO','Kenya',-1.292,36.822],['Lagos','LA','Nigeria',6.524,3.379],['Cape Town','WC','South Africa',-33.925,18.424],['Dubai','DU','UAE',25.205,55.271],['Mumbai','MH','India',19.076,72.878],['Tokyo','TK','Japan',35.676,139.65],['Seoul','SE','South Korea',37.567,126.978],['Sydney','NSW','Australia',-33.869,151.209],['Auckland','AUK','New Zealand',-36.848,174.763]
].map(c=>({n:c[0],r:c[1],c:c[2],lat:c[3],lng:c[4]}));
D.city=n=>D.cities.find(c=>c.n===n);
const A=(id,name,city,genres,color,bio)=>({id,name,city,genres,color,bio,followers:200+((id.length*977+name.length*131)%4800)});
D.authors=[
A('mara-lindqvist','Mara Lindqvist','Orlando',['Christian Fiction'],'#0f9d94','Mara writes sunlit, hopeful Christian fiction about small-town builders, second chances and the quiet courage of showing up. (Fictional demo author.)'),
A('jonas-okafor','Jonas Okafor','Miami',['Business'],'#e98a2d','Jonas teaches first-time founders to build faith-driven, profitable small businesses. (Fictional demo author.)'),
A('sofia-ramirez','Sofía Ramírez','Mexico City',['YA Fantasy'],'#b55ad1','Sofía writes bright, adventurous YA fantasy with lighthouse cities and brave young heroes. (Fictional demo author.)'),
A('david-halloran','David Halloran','London',['Thriller'],'#2a7de1','David writes clean, page-turning thrillers set in bustling harbor towns. (Fictional demo author.)'),
A('priya-nair','Priya Nair','New York',['Memoir'],'#e35d6a','Priya\u2019s memoirs trace a family\u2019s journey across three continents with warmth and humor. (Fictional demo author.)'),
A('lucas-ferreira','Lucas Ferreira','São Paulo',['Kids Picture'],'#3aa655','Lucas creates joyful picture books about a curious beach-town kid and his dog. (Fictional demo author.)'),
A('grace-ellington','Grace Ellington','Tampa',['Devotional'],'#f3b53f','Grace writes daily devotionals for busy families, grounded in Scripture and everyday light. (Fictional demo author.)'),
A('tomas-vega','Tomás Vega','Madrid',['Historical Fiction'],'#0a7c75','Tomás brings the sunlit streets of old Iberian ports to life in sweeping historical novels. (Fictional demo author.)'),
A('hannah-brooks','Hannah Brooks','Winter Park',['Romance'],'#ff8a5b','Hannah writes sweet, faith-friendly romance full of porch swings and second chances. (Fictional demo author.)'),
A('amos-whitaker','Amos Whitaker','Sanford',['Theology'],'#7a5a2d','Amos is a seminary teacher who writes accessible theology for everyday readers. (Fictional demo author.)')
];
D.author=id=>D.authors.find(a=>a.id===id);
const LISTS={'Christian Fiction':['Fiction','Faith'],'YA Fantasy':['Fiction','YA'],'Thriller':['Fiction'],'Memoir':['Nonfiction'],'Business':['Nonfiction','Business'],'Devotional':['Nonfiction','Faith'],'Kids Picture':['Kids'],'Historical Fiction':['Fiction'],'Romance':['Fiction'],'Theology':['Nonfiction','Faith'],'Kids Adventure':['Kids','Fiction'],'YA Contemporary':['YA','Fiction'],'Self-Help':['Nonfiction']};
const B=(id,title,au,genre,fmt,weeks,vel,mv)=>({id,title,authorId:au,genre,lists:LISTS[genre]||['Fiction'],format:fmt,weeks,vel,move:mv,pages:180+((id.length*53+title.length*17)%260),year:2025+(weeks<20?1:0)});
D.books=[
B('b01','The Lighthouse Keeper\u2019s Promise','mara-lindqvist','Christian Fiction','Paperback',31,8400,2),
B('b02','Build Small, Build Well','jonas-okafor','Business','Hardcover',44,7900,-1),
B('b03','Crown of the Tidewalkers','sofia-ramirez','YA Fantasy','Paperback',12,7600,4),
B('b04','Harbor Lights at Midnight','david-halloran','Thriller','Paperback',9,7200,'NEW'),
B('b05','Three Suitcases Home','priya-nair','Memoir','Ebook',27,6800,-2),
B('b06','Milo and the Sandcastle Moon','lucas-ferreira','Kids Picture','Hardcover',38,6500,1),
B('b07','Morning Light: 365 Days','grace-ellington','Devotional','Hardcover',52,6300,0),
B('b08','The Salt Road to Cádiz','tomas-vega','Historical Fiction','Paperback',17,5900,3),
B('b09','Porch Swing Summer','hannah-brooks','Romance','Paperback',14,5600,-3),
B('b10','Grace for the Ordinary','amos-whitaker','Theology','Paperback',23,5400,1),
B('b11','The Second Harvest','mara-lindqvist','Christian Fiction','Ebook',19,5100,-1),
B('b12','The Founder\u2019s Table','jonas-okafor','Business','Paperback',8,4900,5),
B('b13','Starlit Courier','sofia-ramirez','YA Fantasy','Hardcover',6,4700,'NEW'),
B('b14','Quiet Tide','david-halloran','Thriller','Ebook',21,4500,-2),
B('b15','Letters from Kerala','priya-nair','Memoir','Paperback',33,4300,0),
B('b16','Milo Finds a Rainbow','lucas-ferreira','Kids Adventure','Paperback',11,4100,2),
B('b17','Evening Prayers for Little Ones','grace-ellington','Devotional','Paperback',25,3900,-1),
B('b18','The Cartographer\u2019s Daughter','tomas-vega','Historical Fiction','Ebook',29,3700,-4),
B('b19','A Wedding in Winter Park','hannah-brooks','Romance','Ebook',5,3600,'NEW'),
B('b20','Why the Light Wins','amos-whitaker','Theology','Hardcover',36,3400,0),
B('b21','The Builder\u2019s Daughter','mara-lindqvist','Christian Fiction','Paperback',3,3300,'NEW'),
B('b22','Lighthouse Academy','sofia-ramirez','YA Contemporary','Paperback',16,3100,-2),
B('b23','Smart Money, Simple Faith','jonas-okafor','Self-Help','Paperback',41,2900,1),
B('b24','Dockside Secrets','david-halloran','Thriller','Paperback',13,2700,-3),
B('b25','Kitchen Table Blessings','grace-ellington','Devotional','Ebook',47,2500,0),
B('b26','Sunrise over San Juan','hannah-brooks','Romance','Paperback',10,2300,-1)
];
D.book=id=>D.books.find(b=>b.id===id);
D.salesSeries=(id,n)=>{const b=D.book(id),r=rng('s'+id);let v=b.vel*.7;const o=[];for(let i=0;i<(n||26);i++){v=Math.max(b.vel*.35,v*(0.92+r()*.2)+(i>(n||26)-6?b.vel*.02:0));o.push(Math.round(v))}o[o.length-1]=b.vel;return o};
/* Interviews / video database: source-only playback. Every entry is FICTIONAL. */
D.categories=['Craft Interviews','Debut Author Spotlights','Genre Deep-Dives','Publishing Journeys','Behind the Book','Trending'];
D.platforms={YouTube:{ic:'▶',col:'#e53935'},Podcast:{ic:'🎙',col:'#7b4fd0'},'Publisher site':{ic:'📖',col:'#0a7c75'},'Literary magazine':{ic:'✒️',col:'#8a5a2b'}};
const topics={Craft:['opening lines','revision','dialogue','pacing'],Debut:['the first draft','finding an agent','launch week','first reviews'],Genre:['faith in fiction','YA worldbuilding','historical research','thriller structure'],Journey:['self-publishing vs. traditional','print runs','building a street team','community'],Book:['the setting','the title','the cover','a deleted scene'],Trend:['reader demand','audiobooks','series planning','book clubs']};
const V=(id,au,bk,cat,plat,dur,date,tg)=>({id,authorId:au,bookId:bk,category:cat,platform:plat,duration:dur,date,tags:tg});
const vraw=[
V('v01','mara-lindqvist','b01','Craft Interviews','YouTube',1620,'2026-10-02',['Christian Fiction','craft']),
V('v02','sofia-ramirez','b03','Genre Deep-Dives','YouTube',1980,'2026-09-18',['YA Fantasy','worldbuilding']),
V('v03','david-halloran','b04','Trending','Podcast',2400,'2026-11-20',['Thriller','structure']),
V('v04','priya-nair','b05','Behind the Book','Literary magazine',900,'2026-08-11',['Memoir']),
V('v05','lucas-ferreira','b06','Publishing Journeys','YouTube',1260,'2026-07-30',['Kids Picture','illustration']),
V('v06','grace-ellington','b07','Craft Interviews','Podcast',1740,'2026-10-26',['Devotional','faith']),
V('v07','tomas-vega','b08','Genre Deep-Dives','Publisher site',2100,'2026-06-14',['Historical Fiction','research']),
V('v08','hannah-brooks','b09','Debut Author Spotlights','YouTube',1380,'2026-09-02',['Romance','debut']),
V('v09','amos-whitaker','b10','Publishing Journeys','Podcast',2640,'2026-05-22',['Theology']),
V('v10','jonas-okafor','b02','Trending','YouTube',1500,'2026-11-28',['Business','founders']),
V('v11','mara-lindqvist','b21','Debut Author Spotlights','YouTube',1140,'2026-11-05',['Christian Fiction','launch']),
V('v12','sofia-ramirez','b13','Behind the Book','YouTube',840,'2026-11-12',['YA Fantasy','cover']),
V('v13','jonas-okafor','b12','Craft Interviews','Podcast',1920,'2026-10-09',['Business','writing']),
V('v14','david-halloran','b14','Behind the Book','Literary magazine',780,'2026-04-19',['Thriller']),
V('v15','priya-nair','b15','Publishing Journeys','YouTube',1560,'2026-03-08',['Memoir','journey']),
V('v16','grace-ellington','b17','Trending','YouTube',1020,'2026-11-18',['Devotional','families']),
V('v17','tomas-vega','b18','Behind the Book','Publisher site',1320,'2026-02-25',['Historical Fiction']),
V('v18','hannah-brooks','b19','Trending','Podcast',1680,'2026-11-30',['Romance','book clubs']),
V('v19','amos-whitaker','b20','Craft Interviews','YouTube',1800,'2026-01-30',['Theology','writing']),
V('v20','lucas-ferreira','b16','Debut Author Spotlights','Publisher site',960,'2026-08-27',['Kids Adventure'])
];
D.videos=vraw.map(v=>{const a=D.author(v.authorId),b=D.book(v.bookId),r=rng(v.id);const tk=v.category.split(' ')[0];const tp=topics[tk]||topics.Craft;const t1=tp[Math.floor(r()*tp.length)],t2=tp[Math.floor(r()*tp.length)];
 const L=[`Welcome! Today our guest is ${a.name}, author of \u201c${b.title}.\u201d`,`Thanks for having me \u2014 I\u2019m excited to talk about ${t1}.`,`What was the spark behind \u201c${b.title}\u201d?`,`It started with a simple image: a person doing the right thing when nobody was watching.`,`How did you approach ${t2} on this book?`,`I wrote a messy first draft, then rewrote it in daylight \u2014 hopeful, specific and honest.`,`Any advice for writers starting out?`,`Finish the draft, ask for feedback, and keep the next page in front of you.`,`Where can readers find the book?`,`Wherever books are sold \u2014 and thank you for listening.`];
 const step=Math.floor(v.duration/L.length);v.transcript=L.map((x,i)=>[i*step+(i?Math.floor(r()*20):0),x]);
 v.title=({'Craft Interviews':'Writing craft: ','Debut Author Spotlights':'Debut spotlight: ','Genre Deep-Dives':'Genre deep-dive: ','Publishing Journeys':'My publishing journey: ','Behind the Book':'Behind the book: ','Trending':'Trending now: '}[v.category])+b.title;
 v.summary=`${a.name} talks about ${t1} and ${t2} in \u201c${b.title}.\u201d (Fictional demo entry \u2014 no real interview.)`;
 v.canonicalUrl='#';v.thumbnailUrl='';v.embedUrl=v.platform==='YouTube'?'https://www.youtube.com/embed/DEMO_ID':v.platform==='Podcast'?'https://example.invalid/podcast-embed/DEMO':'';
 return v});
/* Agents / PR / creators mini-sites. Fictional. */
D.partners=[
{id:'ag-whitfield',type:'agent',name:'Eleanor Whitfield',org:'Lighthouse Literary Agency (demo)',city:'New York',color:'#7a2da3',verified:true,genres:['Christian Fiction','Historical Fiction','Romance','YA Fantasy'],bio:'Eleanor represents hopeful, voice-driven fiction and has placed debut authors with publishers of all sizes. (Fictional demo agent.)',commission:15,term:12,services:['Submission strategy','Contract review','Foreign rights'],rating:4.8,reviews:63,clients:['mara-lindqvist','sofia-ramirez','hannah-brooks','tomas-vega'],activeDeals:['The Lighthouse Keeper\u2019s Promise \u2014 audio rights (demo)','Crown of the Tidewalkers \u2014 translation, 3 territories (demo)'],closedDeals:['Porch Swing Summer \u2014 print + ebook (demo)','The Salt Road to Cádiz \u2014 print (demo)'],reviewsList:[['A. Writer','Clear, kind, and fast. (demo)',5],['B. Author','Honest feedback on my pages. (demo)',5],['C. Poet','Great contract advice. (demo)',4]]},
{id:'ag-alvarez',type:'agent',name:'Marcus Alvarez',org:'Riverbend Literary (demo)',city:'Miami',color:'#6f3fa8',verified:true,genres:['Business','Self-Help','Memoir','Theology'],bio:'Marcus builds platforms for nonfiction authors with practical, faith-friendly voices. (Fictional demo agent.)',commission:15,term:18,services:['Proposal coaching','Platform plan','Speaking deals'],rating:4.6,reviews:41,clients:['jonas-okafor','priya-nair','amos-whitaker'],activeDeals:['Build Small, Build Well \u2014 speaking tour (demo)'],closedDeals:['Grace for the Ordinary \u2014 print (demo)'],reviewsList:[['D. Founder','Made my proposal sharp. (demo)',5],['E. Teacher','Great at strategy. (demo)',4]]},
{id:'ag-chen',type:'agent',name:'Lian Chen',org:'Harborlight Agency (demo)',city:'London',color:'#8d4bb5',verified:false,genres:['Thriller','Kids Picture','Kids Adventure'],bio:'Lian champions clean thrillers and picture books for international markets. (Fictional demo agent.)',commission:12,term:12,services:['Pitch decks','Illustrator matching'],rating:4.4,reviews:22,clients:['david-halloran','lucas-ferreira'],activeDeals:['Harbor Lights at Midnight \u2014 UK print (demo)'],closedDeals:[],reviewsList:[['F. Illustrator','Super responsive. (demo)',4]]},
{id:'pr-bright',type:'pr',name:'Dana Brightwell',org:'Brightwell Book PR (demo)',city:'Nashville',color:'#e0762f',verified:true,genres:['Christian Fiction','Devotional','Romance'],bio:'Dana runs launch campaigns that put faith-friendly books in front of church, podcast and book-club audiences. (Fictional demo PR pro.)',focus:['Launch campaigns','Podcast tours','Book-club outreach','Review seeding'],packages:[['Spark',799,'2-week pitch to 40 outlets'],['Launch',2400,'6-week campaign + media kit'],['Spotlight',5200,'12 weeks, podcast tour, events']],campaigns:[['The Lighthouse Keeper\u2019s Promise','b01','38 placements, 1.2M reach (demo)'],['Morning Light: 365 Days','b07','21 podcast spots, #3 on faith list (demo)']],clients:['mara-lindqvist','grace-ellington'],rating:4.7,reviews:34,reviewsList:[['G. Author','Our launch exceeded goals. (demo)',5]]},
{id:'pr-sol',type:'pr',name:'Rafael Sol',org:'Sol y Luz Communications (demo)',city:'Mexico City',color:'#d8602a',verified:false,genres:['YA Fantasy','Historical Fiction','Kids Picture'],bio:'Rafael specializes in bilingual launches across Latin America and Spain. (Fictional demo PR pro.)',focus:['Bilingual launches','Book fairs','Influencer seeding'],packages:[['Spark',650,'2-week bilingual pitch'],['Launch',1900,'6-week LatAm + Spain'],['Spotlight',4300,'12 weeks + fair presence']],campaigns:[['Crown of the Tidewalkers','b03','52 placements, 2.1M reach (demo)']],clients:['sofia-ramirez','tomas-vega','lucas-ferreira'],rating:4.5,reviews:19,reviewsList:[['H. Author','Great regional reach. (demo)',5]]},
{id:'cr-reads',type:'creator',name:'Naomi Reads',org:'Naomi Reads (demo channel)',city:'Atlanta',color:'#2a9d8f',verified:true,genres:['Christian Fiction','Romance','Devotional'],bio:'A warm, bright book reviewer who features faith-friendly fiction. (Fictional demo creator.)',role:'Reviewer',stats:{subs:'184K',views:'1.1M / mo',eng:'6.2%',audience:'Women 25\u201354, US & Canada'},rates:[['Review video',900],['Shoutout',350],['Series feature',2400]],rating:4.9,reviews:57,reviewsList:[['I. Author','Professional and kind. (demo)',5]]},
{id:'cr-studio',type:'creator',name:'Behind the Pages',org:'Behind the Pages Studio (demo)',city:'Orlando',color:'#1f8a70',verified:true,genres:['YA Fantasy','Thriller','Kids Adventure'],bio:'Behind-the-scenes videos that show how books are made, from draft to print. (Fictional demo creator.)',role:'Behind-the-scenes creator',stats:{subs:'92K',views:'480K / mo',eng:'7.8%',audience:'Teens & parents 16\u201344, global'},rates:[['BTS mini-doc',1200],['Short feature',400],['Launch day live',1500]],rating:4.7,reviews:28,reviewsList:[['J. Author','Beautiful edit. (demo)',5]]},
{id:'cr-edu',type:'creator',name:'The Craft Hour',org:'The Craft Hour (demo)',city:'Tampa',color:'#3b8ea5',verified:false,genres:['Business','Memoir','Theology','Self-Help'],bio:'A publishing educator explaining the business of books in plain language. (Fictional demo creator.)',role:'Publishing educator',stats:{subs:'61K',views:'260K / mo',eng:'5.4%',audience:'Aspiring authors 22\u201345, US'},rates:[['Tutorial feature',600],['Interview',500],['Workshop co-host',1800]],rating:4.6,reviews:17,reviewsList:[['K. Author','Great teacher. (demo)',5]]}
];
D.partner=id=>D.partners.find(p=>p.id===id);
D.ptype={agent:'Literary agent',pr:'PR professional',creator:'Video creator'};
D.feed=[
['mara-lindqvist','Writer','Just finished chapter 12 of The Builder\u2019s Daughter \u2014 sunrise, a truck, and a decision. Beta readers welcome!','2h'],
['ag-whitfield','Agent','Seeking Christian fiction, 60\u201390k words. Hopeful voice, real faces. Open on the Opportunities board. (demo)','3h'],
['jonas-okafor','Writer','Our print run of Build Small, Build Well just reprinted. Thank you, readers!','5h'],
['pr-bright','PR','Launch tip: send your pitch kit 6 weeks before pub date, not 2. (demo)','6h'],
['cr-reads','Creator','Reading list: three bright faith-friendly novels for winter. Feature requests open. (demo)','8h'],
['sofia-ramirez','Writer','Cover reveal for Starlit Courier is live in the Cover Studio demo!','10h'],
['grace-ellington','Writer','Morning Light is now a multimedia edition \u2014 narration + ambient sound. (demo)','12h'],
['lend-demo','Lender','New: 6.9% APR, 24-month print loans for first-time authors. (demo)','1d'],
['prt-demo','Printer','Flash slot: 1,000 paperbacks, 5-day turnaround, 12 slots left. (demo)','1d'],
['pub-demo','Publisher','Open call: distribution deals for debut faith-fiction. (demo)','2d']
].map((f,i)=>({id:'f'+i,who:f[0],tier:f[1],text:f[2],ago:f[3]}));
D.tiers=['Writers','Agents','Publishers','Printers','Lenders','PR','Creators'];
D.tierMap={Writer:'Writers',Agent:'Agents',Publisher:'Publishers',Printer:'Printers',Lender:'Lenders',PR:'PR',Creator:'Creators'};
D.otherWho={'lend-demo':['Granite Capital (demo)','#117a43'],'prt-demo':['Lisboa Press Co. (demo)','#9a4a10'],'pub-demo':['Sunrise House (demo)','#2a4aa6']};
D.who=id=>{const a=D.author(id);if(a)return{name:a.name,color:a.color,href:'author.html?id='+id};const p=D.partner(id);if(p)return{name:p.name,color:p.color,href:'partner.html?id='+id};const o=D.otherWho[id];return{name:o?o[0]:id,color:o?o[1]:'#777',href:'#'}};
/* Pool seeds, deals, print bookings, PR campaigns, drafts, covers — all keyed by authorId */
D.poolSeeds=[
{id:'r1',authorId:'mara-lindqvist',name:'Mara Lindqvist',title:'The Builder\u2019s Daughter',genre:'Christian Fiction',format:'Paperback',pages:288,trim:'6x9',run:1000,goals:['Amazon','Bookstores','Church'],budget:5000,weeks:10,hours:50,seed:true},
{id:'r2',authorId:'sofia-ramirez',name:'Sofía Ramírez',title:'Starlit Courier',genre:'YA Fantasy',format:'Hardcover',pages:352,trim:'5.5x8.5',run:2500,goals:['Amazon','Libraries'],budget:14000,weeks:14,hours:30,seed:true},
{id:'r3',authorId:'grace-ellington',name:'Grace Ellington',title:'Kitchen Table Blessings II',genre:'Devotional',format:'Bookazine',pages:120,trim:'8.5x11',run:500,goals:['Church','Direct'],budget:2600,weeks:8,hours:70,seed:true},
{id:'r4',authorId:'jonas-okafor',name:'Jonas Okafor',title:'Faith & Funding',genre:'Business',format:'Magazine',pages:64,trim:'8.5x11',run:2000,goals:['Direct','Bookstores'],budget:6200,weeks:6,hours:20,seed:true},
{id:'r5',authorId:'lucas-ferreira',name:'Lucas Ferreira',title:'Milo at the Aquarium',genre:'Kids Picture',format:'Hardcover',pages:40,trim:'8x10',run:3000,goals:['Libraries','Amazon'],budget:11000,weeks:12,hours:44,seed:true},
{id:'r6',authorId:'hannah-brooks',name:'Hannah Brooks',title:'Christmas on Park Avenue',genre:'Romance',format:'Paperback',pages:240,trim:'5.5x8.5',run:750,goals:['Amazon','Bookstores'],budget:3200,weeks:7,hours:60,seed:true}
];
D.deals=[
['mara-lindqvist','Audio rights \u2014 Lighthouse Literary','active'],['sofia-ramirez','Translation \u2014 3 territories','active'],['hannah-brooks','Print + ebook \u2014 Sunrise House','closed'],['jonas-okafor','Speaking tour package','active'],['tomas-vega','Print distribution \u2014 Ibero Press','closed']
].map((d,i)=>({id:'d'+i,authorId:d[0],title:d[1],status:d[2]}));
D.printJobs=[
['mara-lindqvist','1,000 paperbacks \u2014 NA printer (demo)','In production'],['sofia-ramirez','2,500 hardcovers \u2014 EU printer (demo)','Proof approved'],['grace-ellington','500 bookazines \u2014 NA printer (demo)','Shipped'],['lucas-ferreira','3,000 picture books \u2014 LA printer (demo)','Booked']
].map((d,i)=>({id:'p'+i,authorId:d[0],title:d[1],status:d[2]}));
D.campaigns=[
['mara-lindqvist','pr-bright','Launch \u2014 The Builder\u2019s Daughter','Week 3 of 6'],['grace-ellington','pr-bright','Spotlight \u2014 Morning Light','Complete'],['sofia-ramirez','pr-sol','Launch \u2014 Starlit Courier','Week 2 of 6']
].map((d,i)=>({id:'c'+i,authorId:d[0],prId:d[1],title:d[2],status:d[3]}));
D.drafts=[
['mara-lindqvist','Concept: The Harvest Table (demo draft)','Edit'],['jonas-okafor','Concept: Faith & Funding workbook (demo draft)','Approved'],['sofia-ramirez','Concept: Tidewalker Chronicles #2 (demo draft)','Drafts']
].map((d,i)=>({id:'dr'+i,authorId:d[0],title:d[1],stage:d[2]}));
D.covers=[
['mara-lindqvist','The Builder\u2019s Daughter \u2014 cover v3'],['sofia-ramirez','Starlit Courier \u2014 cover v2'],['grace-ellington','Morning Light \u2014 cover v1']
].map((d,i)=>({id:'cv'+i,authorId:d[0],title:d[1]}));
D.opps=[['ag-whitfield','Seeking Christian fiction, 60\u201390k words','Christian Fiction','Agent'],['ag-whitfield','Open call: YA fantasy with faith themes, 70\u201395k','YA Fantasy','Agent'],['ag-alvarez','Business & faith nonfiction proposals','Business','Agent'],['ag-chen','Picture books with strong illustration plans','Kids Picture','Agent'],['pr-bright','Spring launch slots: faith fiction & devotionals','Christian Fiction','PR'],['pr-sol','Bilingual launch for Latin America & Spain','YA Fantasy','PR'],['cr-reads','Featuring faith-friendly novels this winter','Christian Fiction','Creator'],['cr-studio','Behind-the-scenes mini-docs: draft to print','YA Fantasy','Creator'],['cr-edu','Seeking nonfiction authors for explainer interviews','Business','Creator']];
})(window);
