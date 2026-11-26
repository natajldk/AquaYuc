let DATA=[],CRIT={};
const IND={no3:{n:'Nitratos (N-NO₃)',u:'mg/L',m:'nit'},as:{n:'Arsénico',u:'mg/L',m:'met'},cd:{n:'Cadmio',u:'mg/L',m:'met'},cr:{n:'Cromo',u:'mg/L',m:'met'},hg:{n:'Mercurio',u:'mg/L',m:'met'},pb:{n:'Plomo',u:'mg/L',m:'met'},mn:{n:'Manganeso',u:'mg/L',m:'met'},fe:{n:'Hierro',u:'mg/L',m:'met'},cf:{n:'Coliformes fecales',u:'NMP/100 mL',m:'col'}};
const SC={VERDE:'var(--q1)',AMARILLO:'var(--q2)',ROJO:'var(--q4)'};
const qc=q=>{q=String(q||'').trim();return /No apta|Fuertemente|Puede afectar/.test(q)?'var(--q4)':/Contaminada/.test(q)?'var(--q3)':/Aceptable|Apta como|Sin efectos/.test(q)?'var(--q2)':/Buena/.test(q)?'var(--q1)':q?'var(--q0)':'var(--pri2)'};
const CN={AS:['Arsénico','Confirmar con laboratorio acreditado y revisar el uso actual del pozo.'],NO3:['Nitratos','Confirmar con muestreo de contraste y revisar fuentes cercanas (agropecuarias, fosas, descargas).'],FE:['Hierro','Repetir el muestreo y revisar el estado de la tubería y del pozo.'],DT:['Dureza total','Revisar si corresponde a la composición natural del acuífero.'],CONDUC:['Conductividad','Revisar posible influencia salina o mineralización natural.'],ALC:['Alcalinidad','Revisar si corresponde a la composición natural del acuífero.'],SDT_ra:['Sólidos disueltos (riego agrícola)','Revisar posible influencia salina o mineralización natural.'],SDT_sal:['Sólidos disueltos (salinización)','Revisar posible influencia salina o mineralización natural.']};
let tab='evo',sel='';const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const cap=s=>s?String(s).toLowerCase().replace(/(^|\s)\S/g,c=>c.toUpperCase()):'—';
const uniq=k=>[...new Set(DATA.map(r=>r[k]).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'es'));
const dot=c=>`<span class="dot" style="background:${c}"></span>`;
const nv=v=>typeof v=='number'?v:0;
function poblar(){
$('mu').innerHTML+=uniq('municipio').map(s=>`<option value="${esc(s)}">${esc(cap(s))}</option>`).join('');
$('sb').innerHTML+=uniq('subtipo').map(s=>`<option value="${esc(s)}">${esc(cap(s))}</option>`).join('');
$('pm').innerHTML=Object.keys(IND).map(k=>`<option value="${k}">${IND[k].n}</option>`).join('');
}
async function draw(){const mu=$('mu').value,sb=$('sb').value,p=$('pm').value,I=IND[p];
const R=DATA.filter(r=>(!mu||r.municipio===mu)&&(!sb||r.subtipo===sb));$('cn').textContent=R.length+' SITIOS';
const sem=s=>R.filter(r=>r.semaforo===s).length;
const nit=R.filter(r=>/No apta/.test(r.q_no3||'')).length,met=R.filter(r=>['as','cd','cr','hg','pb','mn','fe'].some(k=>r['q_'+k]&&!/Excelente/.test(r['q_'+k]))).length,col=R.filter(r=>/Aceptable|Contaminada|Fuertemente/.test(r.q_cf||'')).length;
const K=(b,t)=>`<div class="card kpi"><b>${R.length?b:'—'}</b><span>${t}</span></div>`;
let h=`<div class="kpis">${K(R.length,'Sitios en el perímetro')}${K(sem('VERDE'),'Semáforo verde')}${K(sem('AMARILLO'),'Semáforo amarillo')}${K(sem('ROJO'),'Semáforo rojo')}${K(nit,'Nitratos «No apta como FAAP»')}${K(met,'Con algún metal fuera de «Excelente»')}${K(col,'Coliformes «Aceptable» o peor')}</div>`;
if(!R.length){$('app').innerHTML=h+'<div class="card empty">Perímetro vacío: sin sitios para este filtro.</div>';return}
if(tab=='evo'){h+=await evo(R,p)}
if(tab=='cal'){const v=R.filter(r=>r[p]!=null).sort((a,b)=>nv(b[p])-nv(a[p])),mx=Math.max(...v.map(r=>nv(r[p])),1e-9),top=v.slice(0,25);
h+=`<div class="card"><h2>${I.n} (${I.u}) · ${top.length} de ${v.length} sitios</h2>`+(v.length?top.map(r=>`<div class="bar"><span title="${esc(r.sitio)}">${esc(cap(r.municipio))} · ${esc(r.clave.replace('OCPYU',''))}</span><div class="track"><div class="fill" style="width:${100*nv(r[p])/mx}%;background:${qc(r['q_'+p])}"></div></div><b>${r[p]}</b></div>`).join('')+`<p class="note">Se muestran los 25 mayores valores. Color según la clasificación de CONAGUA; «&lt;» = bajo el límite de detección. ${R.length-v.length} sitio(s) sin dato.</p>`:'<p class="note">Sin datos para este indicador en el perímetro.</p>')+`</div><div class="card"><h2>Criterio de CONAGUA · ${I.n}</h2><div class="leg" style="flex-direction:column;gap:4px">${CRIT[p].map(c=>`<span>${dot(qc(c[0]))}<b>${esc(c[0])}</b>: ${esc(c[1])}</span>`).join('')}</div></div>`;
h+=`<div class="card"><h2>Detalle por sitio</h2><div class="scroll"><table><tr><th>Clave</th><th>Sitio</th><th>Municipio</th><th>Tipo</th>${Object.keys(IND).map(k=>`<th>${IND[k].n}</th>`).join('')}<th>Semáforo</th></tr>`+R.map(r=>`<tr><td>${esc(r.clave)}</td><td>${esc(cap(r.sitio).slice(0,38))}</td><td>${esc(cap(r.municipio))}</td><td>${esc(cap(r.subtipo))}</td>${Object.keys(IND).map(k=>`<td>${r[k]==null?'—':dot(qc(r['q_'+k]))+r[k]}</td>`).join('')}<td>${r.semaforo?dot(SC[r.semaforo])+cap(r.semaforo):'—'}</td></tr>`).join('')+'</table></div></div>'}
if(tab=='mapa'){const la=R.map(r=>r.lat),lo=R.map(r=>r.lon),x0=Math.min(...lo)-.08,x1=Math.max(...lo)+.08,y0=Math.min(...la)-.08,y1=Math.max(...la)+.08,k=Math.min(700/(x1-x0),380/(y1-y0)),W=(x1-x0)*k+40,H=(y1-y0)*k+40;
h+=`<div class="card"><h2>Ubicación de los sitios y semáforo</h2><svg viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="var(--bg)" rx="8"/>`+R.map(r=>`<circle cx="${20+(r.lon-x0)*k}" cy="${H-20-(r.lat-y0)*k}" r="6" fill="${r.semaforo?SC[r.semaforo]:'none'}" stroke="${r.semaforo?'var(--card)':'var(--mut)'}" stroke-width="1.5"><title>${esc(cap(r.sitio))} · ${esc(cap(r.municipio))} · ${r.semaforo?cap(r.semaforo):'sin semáforo'}</title></circle>`).join('')+`</svg><div class="leg"><span>${dot(SC.VERDE)}Verde</span><span>${dot(SC.AMARILLO)}Amarillo</span><span>${dot(SC.ROJO)}Rojo</span></div><p class="note">Esquema por coordenadas de CONAGUA, sin mapa base. Pasa el cursor sobre un punto para ver el sitio.</p></div>`}
if(tab=='rev'){const Q=R.filter(r=>r.semaforo&&r.semaforo!='VERDE').sort((a,b)=>(b.semaforo=='ROJO')-(a.semaforo=='ROJO'));
const ev=c=>({AS:'as',NO3:'no3',FE:'fe'}[c]);
h+=`<div class="card"><h2>Cola de revisión humana · ${Q.length} sitios</h2>`+(Q.length?Q.map(r=>{const cs=(r.contaminantes||'').split(',').map(s=>s.trim()).filter(Boolean);return `<div class="q ${r.semaforo=='ROJO'?'r':''}"><b>${esc(cap(r.sitio).slice(0,60))}</b> · ${esc(cap(r.municipio))} · ${esc(r.clave)} · semáforo ${cap(r.semaforo)}<br>Motivo: ${cs.map(c=>esc((CN[c]||[c])[0])).join(', ')||'no especificado'}<br>Evidencia: ${cs.map(c=>{const k=ev(c);return k&&r[k]!=null?`${esc(CN[c][0])} ${r[k]} mg/L (${esc(r['q_'+k])})`:esc((CN[c]||[c])[0])+' fuera de rango según CONAGUA'}).join('; ')||'sin detalle'}<br>Siguiente comprobación: ${[...new Set(cs.map(c=>(CN[c]||[,'Consultar el informe técnico de CONAGUA.'])[1]))].join(' ')||'Consultar el informe técnico de CONAGUA.'}</div>`}).join(''):'<p class="note">Ningún sitio del perímetro tiene semáforo amarillo o rojo.</p>')+'<p class="note">Cada alerta requiere validación de una persona; el panel no sustenta decisiones por sí solo.</p></div>'}
$('app').innerHTML=h}
$('mu').onchange=$('sb').onchange=$('pm').onchange=draw;
$('tabs').onclick=e=>{const t=e.target.dataset.t;if(t){tab=t;[...$('tabs').children].forEach(b=>b.classList.toggle('on',b.dataset.t==t));draw()}};
$('pr').onclick=reporte;
(async()=>{[DATA,CRIT]=await Promise.all([fetch('/api/sitios').then(r=>r.json()),fetch('/api/criterios').then(r=>r.json())]);poblar();$('pm').value='no3';draw()})();

async function evo(R,p){
if(!['no3','cf'].includes(p))return '<div class="card empty">Este indicador no tiene serie anual en los informes de CONAGUA (Tablas 24 y 25: nitratos y coliformes fecales). Consulta su valor 2012-2025 en la pestaña Calidad.</div>';
const q=new URLSearchParams({municipio:$('mu').value,subtipo:$('sb').value});
const S=await fetch('/api/serie/'+p+'?'+q).then(r=>r.json());
if(!S.sitios.length)return '<div class="card empty">Sin serie anual para este filtro.</div>';
const W=760,H=340,L=58,Rr=14,T=14,B=48,lg=S.escala=='log',f=v=>lg?Math.log10(v):v;
const vals=[...S.sitios.flatMap(s=>s.puntos.map(x=>x[1]))].filter(v=>v>0||!lg);
let lo=lg?Math.min(...vals)*.7:0,hi=Math.max(...vals)*1.1;const a=f(lo),b=f(hi),nA=S.anios.length;
const X=i=>L+(W-L-Rr)*i/(nA-1),Y=v=>H-B-(f(Math.max(v,lg?lo:0))-a)/(b-a)*(H-T-B);
let ticks=[];if(lg){for(let e=Math.ceil(Math.log10(lo));e<=Math.floor(Math.log10(hi));e++)ticks.push(Math.pow(10,e))}else{const st=Math.pow(10,Math.floor(Math.log10(hi/4)));const m=[1,2,5,10].find(k=>hi/(st*k)<=6)||10;for(let v=0;v<=hi;v+=st*m)ticks.push(+v.toFixed(6))}
let g=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Evolución anual de ${esc(S.nombre)}"><rect width="${W}" height="${H}" fill="var(--bg)" rx="8"/>`;
ticks.forEach(v=>{g+=`<line x1="${L}" x2="${W-Rr}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${L-6}" y="${Y(v)+4}" font-size="11" text-anchor="end" fill="var(--mut)">${v}</text>`});
S.referencias.filter(r=>r.valor>=lo&&r.valor<=hi).forEach(r=>{g+=`<line x1="${L}" x2="${W-Rr}" y1="${Y(r.valor)}" y2="${Y(r.valor)}" stroke="var(--q4)" stroke-dasharray="5 4" opacity=".8"/><text x="${W-Rr-4}" y="${Y(r.valor)-4}" font-size="10" text-anchor="end" fill="var(--q4)">${esc(r.etiqueta)}</text>`});
S.anios.forEach((y,i)=>{g+=`<text x="${X(i)}" y="${H-B+16}" font-size="11" text-anchor="middle" fill="var(--mut)">${y}</text><text x="${X(i)}" y="${H-B+30}" font-size="10" text-anchor="middle" fill="var(--mut)">n=${S.n[i]}</text>`});
S.sitios.forEach(s=>{const on=s.clave==sel;g+=`<polyline fill="none" stroke="${on?'var(--ln-sel)':'var(--ln-sitio)'}" stroke-width="${on?3:1.2}" opacity="${on?1:.45}" points="${s.puntos.map(x=>X(x[0]-S.anios[0])+','+Y(x[1])).join(' ')}"><title>${esc(s.clave)} · ${esc(cap(s.municipio))}</title></polyline>`;if(on)s.puntos.forEach(x=>{g+=`<circle cx="${X(x[0]-S.anios[0])}" cy="${Y(x[1])}" r="3.5" fill="${x[2]?'var(--card)':'var(--ln-sel)'}" stroke="var(--ln-sel)"/>`})});
const mp=S.anios.map((y,i)=>S.mediana[i]==null?null:[X(i),Y(S.mediana[i])]).filter(Boolean);
g+=`<polyline fill="none" stroke="var(--ln-med)" stroke-width="3.5" points="${mp.map(x=>x.join(',')).join(' ')}"/>`+mp.map(x=>`<circle cx="${x[0]}" cy="${x[1]}" r="4.5" fill="var(--ln-med)"/>`).join('')+'</svg>';
return `<div class="card"><h2>Evolución anual 2012-2022 · ${esc(S.nombre)} (${esc(S.unidad)})${lg?' · escala logarítmica':''}</h2><div class="row noprint" style="margin-bottom:8px"><label>Resaltar sitio<select id="ss"><option value="">Ninguno</option>${S.sitios.map(s=>`<option value="${esc(s.clave)}" ${s.clave==sel?'selected':''}>${esc(s.clave)} · ${esc(cap(s.municipio))}</option>`).join('')}</select></label></div>${g}<div class="leg"><span>${dot('var(--ln-med)')}Mediana anual</span><span>${dot('var(--ln-sitio)')}Cada sitio (${S.sitios.length})</span>${sel?`<span>${dot('var(--ln-sel)')}Sitio resaltado</span>`:''}<span>${dot('var(--q4)')}Referencias de CONAGUA</span></div><p class="note">${esc(S.nota)} Las líneas unen los años con dato; los años sin muestreo quedan sin punto.</p></div>`}
document.addEventListener('change',e=>{if(e.target.id=='ss'){sel=e.target.value;draw()}});

function reporte(){
const mu=$('mu').value,sb=$('sb').value,R=DATA.filter(r=>(!mu||r.municipio===mu)&&(!sb||r.subtipo===sb));
const Q=R.filter(r=>r.semaforo&&r.semaforo!='VERDE').sort((a,b)=>(b.semaforo=='ROJO')-(a.semaforo=='ROJO')||a.municipio.localeCompare(b.municipio,'es'));
const rj=Q.filter(r=>r.semaforo=='ROJO').length,am=Q.length-rj,ln=n=>'<div class="ln"></div>'.repeat(n);
const fecha=new Date().toLocaleDateString('es-MX',{day:'numeric',month:'long',year:'numeric'});
const ev=(r,c)=>{const k={AS:'as',NO3:'no3',FE:'fe'}[c];return k&&r[k]!=null?`${CN[c][0]} ${r[k]} mg/L (${r['q_'+k]})`:((CN[c]||[c])[0]+' fuera de rango según CONAGUA')};
const al=(r,i)=>{const cs=(r.contaminantes||'').split(',').map(x=>x.trim()).filter(Boolean),rojo=r.semaforo=='ROJO';
return `<section class="al ${rojo?'rojo':'amar'}"><div class="al-h"><span class="tg ${rojo?'r':'a'}">${rojo?'ROJO':'AMARILLO'}</span> <b>${i+1}. ${esc(cap(r.sitio).slice(0,70))}</b> · ${esc(cap(r.municipio))} · ${esc(r.clave)} · ${esc(cap(r.subtipo))}</div>
<p><b>Motivo:</b> ${cs.map(c=>esc((CN[c]||[c])[0])).join(', ')||'no especificado'}</p>
<p><b>Evidencia:</b> ${cs.map(c=>esc(ev(r,c))).join('; ')||'sin detalle'}</p>
<p><b>Valores 2012-2025:</b> nitratos ${r.no3??'—'} mg/L · coliformes fecales ${r.cf??'—'} NMP/100 mL</p>
<p><b>Siguiente comprobación sugerida:</b> ${esc([...new Set(cs.map(c=>(CN[c]||[,'Consultar el informe técnico de CONAGUA.'])[1]))].join(' ')||'Consultar el informe técnico de CONAGUA.')}</p>
<div class="reg"><div class="est"><b>Estado del tratamiento:</b> &#9744; Pendiente &nbsp; &#9744; En proceso &nbsp; &#9744; Resuelto &nbsp; &#9744; Sin acción posible</div>
<div class="two"><span>Responsable: <i></i></span><span>Fecha de inicio: <i></i></span><span>Próximo seguimiento: <i></i></span></div>
<b>Acciones realizadas</b>${ln(3)}<b>Resultado y observaciones</b>${ln(2)}</div></section>`};
$('reporte').innerHTML=`<h1>AquaYuc · Reporte de alertas y seguimiento</h1><p class="meta">Generado el ${fecha} · Municipio: ${mu?esc(cap(mu)):'todos'} · Tipo de sitio: ${sb?esc(cap(sb)):'todos'} · Fuente: CONAGUA, Calidad del Agua Subterránea 2012-2025</p>
<p><b>${Q.length}</b> alertas: <span class="tg r">${rj} rojas</span> <span class="tg a">${am} amarillas</span></p><div class="firma"><span>Responsable del reporte: <i></i></span><span>Fecha de revisión: <i></i></span></div>`
+(Q.length?Q.map(al).join(''):'<p>No hay alertas amarillas ni rojas en el perímetro seleccionado.</p>')
+'<p class="pie">Las clasificaciones y el semáforo son los publicados por CONAGUA. Cada alerta requiere validación de una persona; este reporte no sustituye el informe técnico.</p>';
window.print()}
