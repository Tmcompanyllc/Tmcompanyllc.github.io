/* Shared geo helpers (DEMO): location input + datalist, Near me, radius slider, SVG map. */
(function(W){
const G=W.GEO={};
const RAD=[5,10,25,50,100,500,0];
G.state=store.get('geo',{name:'Orlando',lat:28.538,lng:-81.379,radius:0,near:false});
G.save=()=>store.set('geo',G.state);
G.within=(lat,lng,reach)=>{const d=haversine(G.state.lat,G.state.lng,lat,lng);return{d,ok:(!G.state.radius||d<=G.state.radius)&&(!reach||d<=reach)}};
G.mount=(el,onChange)=>{
 el.innerHTML=`<div class="row" style="align-items:flex-end"><label class="f" style="margin:0;min-width:200px"><span>Location (demo cities)</span><input type="text" id="geoIn" list="geoList" value="${esc(G.state.name)}" autocomplete="off"><datalist id="geoList">${DATA.cities.map(c=>'<option value="'+esc(c.n)+'">'+esc(c.r+', '+c.c)+'</option>').join('')}</datalist></label><button class="btn s" id="geoNear" type="button">📍 Near me</button><label class="f" style="margin:0;min-width:220px"><span>Radius: <b id="geoRv"></b></span><input type="range" id="geoR" min="0" max="6" step="1"></label></div><div class="tiny" id="geoNote"></div>`;
 const idx=()=>{const i=RAD.indexOf(G.state.radius);return i<0?6:i};
 const lbl=()=>{$('#geoRv',el).textContent=G.state.radius?G.state.radius+' mi':'Any distance';$('#geoR',el).value=idx()};lbl();
 $('#geoR',el).oninput=e=>{G.state.radius=RAD[+e.target.value];G.save();lbl();onChange()};
 $('#geoIn',el).onchange=e=>{const c=DATA.cities.find(x=>x.n.toLowerCase()===e.target.value.trim().toLowerCase());if(c){G.state=Object.assign(G.state,{name:c.n,lat:c.lat,lng:c.lng});G.save();$('#geoNote',el).textContent='Location set to '+c.n+' (demo cities only).';onChange()}else $('#geoNote',el).textContent='Pick a city from the list (demo).'};
 $('#geoNear',el).onclick=()=>{const fb=()=>{G.state=Object.assign(G.state,{name:'Orlando',lat:28.538,lng:-81.379});G.save();$('#geoIn',el).value='Orlando';$('#geoNote',el).textContent='Location unavailable — using Orlando (demo fallback).';onChange()};
  if(!navigator.geolocation)return fb();navigator.geolocation.getCurrentPosition(p=>{G.state=Object.assign(G.state,{name:'Near me',lat:p.coords.latitude,lng:p.coords.longitude});G.save();$('#geoIn',el).value='Near me';$('#geoNote',el).textContent='Using your device location (stays in your browser).';onChange()},fb,{timeout:4000})};
};
/* SVG fallback map. points: [{lat,lng,color,id,label}] */
G.svgMap=(pts,opt)=>{opt=opt||{};const W2=760,H2=380;let b=opt.bbox;if(!b){const la=pts.map(p=>p.lat).concat(G.state.lat),ln=pts.map(p=>p.lng).concat(G.state.lng);const pad=4;b=[Math.min(...ln)-pad,Math.max(...ln)+pad,Math.min(...la)-pad,Math.max(...la)+pad];if(b[1]-b[0]<20){const m=(b[0]+b[1])/2;b[0]=m-10;b[1]=m+10}if(b[3]-b[2]<10){const m=(b[2]+b[3])/2;b[2]=m-5;b[3]=m+5}}
 const X=lng=>(lng-b[0])/(b[1]-b[0])*W2,Y=lat=>(b[3]-lat)/(b[3]-b[2])*H2;let s=`<svg viewBox="0 0 ${W2} ${H2}" width="100%" role="img" aria-label="Map (demo SVG, no API)" style="background:linear-gradient(#e8f7f5,#fff8e8);border:1px solid var(--line);border-radius:14px">`;
 for(let lg=-180;lg<=180;lg+=30)if(lg>b[0]&&lg<b[1])s+=`<line x1="${X(lg)}" x2="${X(lg)}" y1="0" y2="${H2}" stroke="#eadfce"/><text x="${X(lg)+3}" y="12" font-size="9" fill="#a79b82">${lg}°</text>`;
 for(let lt=-60;lt<=80;lt+=20)if(lt>b[2]&&lt<b[3])s+=`<line y1="${Y(lt)}" y2="${Y(lt)}" x1="0" x2="${W2}" stroke="#eadfce"/><text y="${Y(lt)-3}" x="3" font-size="9" fill="#a79b82">${lt}°</text>`;
 s+=`<circle cx="${X(G.state.lng)}" cy="${Y(G.state.lat)}" r="9" fill="#1d2b2a" opacity=".15"/><circle cx="${X(G.state.lng)}" cy="${Y(G.state.lat)}" r="4" fill="#1d2b2a"/><text x="${X(G.state.lng)+7}" y="${Y(G.state.lat)-6}" font-size="10" font-weight="700">You: ${esc(G.state.name)}</text>`;
 pts.forEach(p=>{s+=`<g data-pt="${esc(p.id)}" style="cursor:pointer"><circle cx="${X(p.lng)}" cy="${Y(p.lat)}" r="8" fill="${p.color||'#0f9d94'}" stroke="#fff" stroke-width="2"/><title>${esc(p.label||'')}</title></g>`});
 return s+'</svg>'};
/* Leaflet loader with fallback (OpenStreetMap tiles, no API key). cb(L|null) */
G.leaflet=cb=>{if(W.L)return cb(W.L);const css=document.createElement('link');css.rel='stylesheet';css.href='https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';document.head.appendChild(css);const s=document.createElement('script');s.src='https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';s.onload=()=>cb(W.L);s.onerror=()=>cb(null);document.head.appendChild(s);setTimeout(()=>{if(!W.L)cb(null)},6000)};
})(window);
