import * as G from './guias.js';
import {FIG} from './figuras.js';
/* Las rutas publicadas viven en contenido/rutas.json; las personales, en este teléfono (guias.js).
   Tipos de tarjeta: video (escenas animadas), yt (video de YouTube), ask, ddx, steps, quiz. */
let SRC={},PUB=[],MIAS=[],NEWS=null;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const P={back:'<path d="M15 5l-7 7 7 7"/>',plus:'<path d="M12 5v14M5 12h14"/>',save:'<path d="M6 4h12v16l-6-4-6 4z"/>',voice:'<path d="M4 10v4h4l5 4V6L8 10zM17 9c1.5 2 1.5 4 0 6"/>',list:'<path d="M5 6h14M5 12h14M5 18h14"/>',src:'<path d="M6 3h9l4 4v14H6zM9 12h7M9 16h7"/>',rutas:'<path d="M6 21V9a4 4 0 014-4h8M14 1l4 4-4 4"/>',guias:'<path d="M12 6c-3-2-6-2-9-1v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zM12 6v14"/>',novedades:'<path d="M6 17V10a6 6 0 0112 0v7l2 2H4zM10 22h4"/>',repaso:'<path d="M4 12a8 8 0 118 8M4 12V6M4 12h6"/>',down:'<path d="M12 5v14M6 13l6 6 6-6"/>'};
const ic=k=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${P[k]}</svg>`;

/* ---------- Estado (solo en este navegador) ---------- */
const KEY='pase1',DAY=864e5,GAPS=[1,3,7,21,60];
let S={saved:[],q:{},last:{},done:{},v:{}};
try{S=Object.assign(S,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch{}
const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}};
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const app=$('#app'),sheet=$('#sheet');
const rutas=()=>[...PUB,...MIAS];
const all=()=>rutas().flatMap(r=>r.cards.map(c=>(c.r=r,c)));
const find=id=>all().find(c=>c.id===id);
const col=r=>`--c:${esc(r.c)};--on:${esc(r.on)}`;
const midnight=n=>{const d=new Date();d.setHours(0,0,0,0);return d.getTime()+n*DAY};
const due=()=>all().filter(c=>c.t==='quiz'&&S.q[c.id]&&S.q[c.id].due<=Date.now());
const fecha=s=>new Date(s+'T12:00').toLocaleDateString('es-MX',{day:'numeric',month:'long',year:'numeric'});
const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
let voice=false,stop=()=>{},io=null,cur=0,list=[],mezcla=null,pending=null;

/* ---------- Pantallas ---------- */
const nuevas=()=>NEWS?[...NEWS.articulos.filter(a=>a.visto>(S.news||'')),...NEWS.documentos.filter(d=>d.cambio&&d.cambio>(S.news||''))].length:0;
const tabs=v=>`<nav class="tabs" aria-label="Secciones">${[['rutas','Rutas',0],['guias','Mis guías',0],['novedades','Novedades',nuevas()],['repaso','Repaso',due().length],['guardadas','Guardadas',0]].map(([h,n,k])=>`<a href="#${h}"${h===v?' aria-current="page"':''}><span class="ti">${ic(h==='guardadas'?'save':h)}${k?`<em aria-label="${k} pendientes">${k}</em>`:''}</span>${n}</a>`).join('')}</nav>`;
const boton=r=>{const n=S.last[r.id]||0;return`<button class="route" style="${col(r)}" data-go="${esc(r.id)}"><b>${esc(r.name)}</b><span>${esc(r.sub)}</span><span>${S.done[r.id]?'Completada':n?`Sigue en la ${n+1} de ${r.cards.length}`:`${r.cards.length} tarjetas`}</span></button>`};
function home(){
 app.innerHTML=`<main class="page"><h1>¿Qué tiene tu paciente?</h1><p>Elige un motivo de consulta y sigue la línea hasta el final.</p><button class="mix" data-mix><i></i><span><b>Pase rápido</b><span>12 tarjetas mezcladas: videos, animaciones y preguntas</span></span></button><div class="routes">${PUB.map(boton).join('')}</div>${MIAS.length?`<h2 class="h">De tus guías</h2><div class="routes">${MIAS.map(boton).join('')}</div>`:''}<p class="note">Prototipo educativo. El contenido es un borrador sin revisión médica y no sirve para decidir sobre pacientes reales. Adaptado a documentos del IMSS y guías de práctica clínica de México.</p></main>${tabs('rutas')}`;
}
function review(){
 const d=due(),next=Object.values(S.q).map(x=>x.due).filter(t=>t>Date.now()).sort((a,b)=>a-b)[0];
 if(d.length)return feed({id:'repaso',name:'Repaso de hoy',cards:d,mixed:1},0);
 app.innerHTML=`<main class="page"><h1>Nada pendiente</h1><p>${next?`Tu próxima pregunta vuelve el ${new Date(next).toLocaleDateString('es-MX',{weekday:'long',day:'numeric',month:'long'})}.`:'Las preguntas que respondas en una ruta vuelven aquí a los 1, 3, 7, 21 y 60 días. Si fallas, el ciclo empieza de nuevo.'}</p><a class="cta" href="#rutas">Ver rutas</a></main>${tabs('repaso')}`;
}
function saved(){
 const s=S.saved.map(find).filter(Boolean);
 app.innerHTML=`<main class="page"><h1>Guardadas</h1><p>${s.length?'Lo que quieres tener a la mano.':'Toca Guardar en cualquier tarjeta y la encontrarás aquí.'}</p><div class="routes">${s.map(c=>`<button class="saved" style="${col(c.r)}" data-go="${esc(c.r.id)}" data-at="${c.r.cards.indexOf(c)}"><i></i><span><b>${esc(c.h)}</b><small>${esc(c.r.name)}, ${esc(c.ph.toLowerCase())}</small></span></button>`).join('')}</div></main>${tabs('guardadas')}`;
}
/* Mezcla: primero lo no visto, alternando algo visual con algo para pensar. */
function mix(){
 const azar=a=>a.map(x=>[(S.v[x.id]||0)+Math.random()*(S.v[x.id]?DAY:1),x]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
 const rep=due().slice(0,3),c=all().filter(x=>!rep.includes(x)),o=[];
 const ver=azar(c.filter(x=>x.t==='video'||x.t==='yt')),resp=[...rep,...azar(c.filter(x=>x.t==='quiz'))],leer=azar(c.filter(x=>['ask','ddx','steps'].includes(x.t)));
 while(o.length<12&&ver.length+resp.length+leer.length)for(const l of[ver,resp,ver,leer])if(l.length&&o.length<12)o.push(l.shift());
 return{id:'mezcla',name:'Pase rápido',cards:o,mixed:1};
}

/* ---------- Novedades ---------- */
function news(){
 const ant=S.news||'',n=x=>x&&x>ant?'<em class="new">Nuevo</em>':'';
 app.innerHTML=`<main class="page"><h1>Novedades</h1>${NEWS?`<p>Guías y consensos recientes en PubMed sobre tus rutas. Se busca cada lunes. Última revisión: ${fecha(NEWS.revisado)}.</p>${PUB.map(r=>{const a=NEWS.articulos.filter(x=>x.ruta===r.id);return`<h2 class="h" style="${col(r)}"><i></i>${esc(r.name)}</h2>${a.length?`<ul class="news">${a.map(x=>`<li>${n(x.visto)}<a href="https://pubmed.ncbi.nlm.nih.gov/${encodeURIComponent(x.pmid)}/" target="_blank" rel="noopener">${esc(x.titulo)}</a><small>${esc(x.revista)}, ${esc(x.fecha)}</small><button class="lk" data-pm="${esc(x.pmid)}">Hacer tarjetas con el resumen</button></li>`).join('')}</ul>`:'<p class="note">Sin guías nuevas en los últimos dos años.</p>'}`}).join('')}<h2 class="h">Documentos oficiales que usa Pase</h2><ul class="news">${NEWS.documentos.map(d=>`<li>${n(d.cambio)}<a href="${esc(d.url)}" target="_blank" rel="noopener">${esc(d.nombre)}</a><small>${d.modificado?`Archivo del ${fecha(d.modificado)}`:'Sin fecha'}${d.cambio?`. Cambió; detectado el ${fecha(d.cambio)}`:''}${d.comprobado?`. Comprobado el ${fecha(d.comprobado)}`:''}</small></li>`).join('')}</ul><p class="note">El sitio del IMSS no responde a la revisión automática, así que sus documentos se comprueban a mano.</p><p class="note">Aquí solo llegan títulos y enlaces, casi siempre en inglés. Las tarjetas de Pase no cambian solas.</p>`:'<p>No se pudieron cargar. Revisa tu conexión e inténtalo de nuevo.</p><button class="cta" data-retry>Reintentar</button>'}</main>`;
 if(NEWS){S.news=[NEWS.revisado,...NEWS.articulos.map(a=>a.visto)].sort().pop();keep()}
 app.insertAdjacentHTML('beforeend',tabs('novedades'));
}

/* ---------- Mis guías ---------- */
let F={texto:'',tema:'',files:[]},JOB=null;
function guias(){
 const a=G.ajustes(),ok=G.lista();
 app.innerHTML=`<main class="page"><h1>Mis guías</h1><p>Sube tus apuntes o un PDF y conviértelos en tarjetas y preguntas para estudiar.</p>
 ${JOB?.run?`<section class="job" aria-live="polite"><b id="jMsg">${esc(JOB.msg)}</b><div class="prog"><i></i></div><p class="note">Puedes seguir usando Pase. No cierres la app.</p><button class="cta alt" data-stop>Cancelar</button></section>`:`
 ${JOB?.err?`<p class="err" role="alert">${esc(JOB.err)}</p>`:''}
 <form id="gf"><label for="gt">Texto de la guía</label><textarea id="gt" rows="5" placeholder="Pega aquí tus apuntes">${esc(F.texto)}</textarea>
 <label class="cta alt" for="gfile">Agregar PDF o fotos</label><input id="gfile" class="vh" type="file" multiple accept=".pdf,.txt,.md,.json,image/*">
 ${F.files.length?`<ul class="files">${F.files.map((f,i)=>`<li><span>${esc(f.name)}</span><button type="button" class="lk" data-rm="${i}" aria-label="Quitar ${esc(f.name)}">Quitar</button></li>`).join('')}</ul>`:''}
 <label for="gm">¿En qué me enfoco? (opcional)</label><input id="gm" value="${esc(F.tema)}" placeholder="Ejemplo: tratamiento y dosis">
 <button class="cta" type="submit">${ok?'Crear tarjetas':'Conectar una IA para empezar'}</button></form>
 <p class="note">${ok?`Tu guía se enviará a ${esc(G.orden().map(k=>G.nombre(k)).join(' y, si falla, a '))} con tu propia clave.`:'Necesitas una clave de Claude, Gemini u otro proveedor.'} No subas datos de pacientes. Las guías largas se dividen en partes y cada una usa tu clave. <button class="lk" data-ia>Cambiar IA o clave</button></p>`}
 ${MIAS.length?`<h2 class="h">Listas para estudiar</h2><div class="routes">${MIAS.map(r=>boton(r)+`<div class="acts"><button class="lk" data-share="${esc(r.id)}">Compartir</button><button class="lk" data-del="${esc(r.id)}">Eliminar</button></div>`).join('')}</div>`:'<p class="note">Lo que crees se guarda solo en este teléfono.</p>'}</main>${tabs('guias')}`;
}
const guardaForm=()=>{if($('#gt')){F.texto=$('#gt').value;F.tema=$('#gm').value}};
function panelIA(){
 const a=G.ajustes();
 open(`<h2>Conectar una IA</h2><form id="iaf">${Object.entries(G.IA).map(([k,p])=>`<label class="rad"><input type="radio" name="prov" value="${k}"${a.prov===k?' checked':''}><span><b>${p.n}${a.claves[k]?' (clave guardada)':''}</b><small>${p.d}</small></span></label>`).join('')}
 <div data-de="claude"><label for="mod">Modelo de Claude</label><select id="mod">${Object.entries(G.MODELOS).map(([id,m])=>`<option value="${id}"${a.modelo===id?' selected':''}>${m.n}</option>`).join('')}</select></div>
 <div data-de="otro"><label for="ourl">Dirección del servicio</label><input id="ourl" type="url" inputmode="url" autocapitalize="off" placeholder="https://mi-servidor.com/v1" value="${esc(a.otro.url)}"><label for="omod">Nombre del modelo</label><input id="omod" autocapitalize="off" spellcheck="false" value="${esc(a.otro.modelo)}"></div>
 <label for="clave">Clave de API</label><input id="clave" type="password" autocomplete="off" autocapitalize="off" spellcheck="false">
 <label class="rad"><input type="checkbox" id="alt"${a.alterna?' checked':''}><span><b>Cambiar solo si se agota el límite</b><small>Usa tus otras claves guardadas cuando la elegida falle. Si la siguiente es Claude, se cobra por uso.</small></span></label>
 <p class="note"><a id="gk" target="_blank" rel="noopener">Obtener una clave</a> <span>Se guarda solo en este navegador y se envía únicamente al servicio que elijas. Usa una clave exclusiva para Pase y ponle un límite de gasto.</span></p><p class="err" id="iaErr" role="alert" hidden></p>
 <button class="cta" type="submit">Guardar</button><button class="cta alt" type="button" data-olvida hidden>Borrar esta clave</button></form>`);
 ajustaIA(a.prov);
}
function ajustaIA(k){
 const a=G.ajustes();
 $$('[data-de]').forEach(x=>x.hidden=x.dataset.de!==k);
 $('#gk').hidden=!G.IA[k].url;$('#gk').href=G.IA[k].url||'';
 $('#clave').placeholder=a.claves[k]?'Ya hay una guardada':k==='otro'?'La clave de ese servicio':'Pega tu clave';
 const b=$('[data-olvida]');b.hidden=!a.claves[k];b.dataset.olvida=k;
}
async function crear(){
 guardaForm();
 if(!G.lista())return panelIA();
 if(!F.texto.trim()&&!F.files.length){JOB={err:'Pega un texto o agrega un archivo.'};return guias()}
 const ac=new AbortController(),j=JOB={run:1,msg:'Leyendo tu guía…',ac};guias();
 let lock;try{lock=await navigator.wakeLock?.request('screen')}catch{}
 try{
  const r=await G.crear({...F,signal:ac.signal,avisa:m=>{j.msg=m;const e=$('#jMsg');if(e)e.textContent=m}});
  MIAS=[r,...MIAS];F={texto:'',tema:'',files:[]};JOB=r.aviso?{err:r.aviso}:null;delete r.aviso;
  if(location.hash==='#guias')JOB?guias():location.hash=r.id;
 }catch(e){JOB=ac.signal.aborted?null:{err:e.message||'No se pudo crear. Inténtalo de nuevo.'};if(location.hash==='#guias')guias()}
 finally{lock?.release?.().catch(()=>{})}
}

/* ---------- Tarjetas ---------- */
const BODY={
 video:c=>`<div class="bars">${c.sc.map(()=>'<i></i>').join('')}</div><div class="cap"></div><div class="fig">${c.fig?FIG[c.fig]||'':''}</div><button class="play" type="button">Pausar</button>`,
 yt:c=>`<h2>${esc(c.h)}</h2><div class="yt"><img src="https://i.ytimg.com/vi/${encodeURIComponent(c.yt)}/hqdefault.jpg" alt="" loading="lazy"><p class="off">Este video necesita internet.</p></div><p class="by">Video de ${esc(c.canal)}, ${Math.max(1,Math.round((c.fin-c.ini)/60))} min. Empieza sin sonido: actívalo en el video.</p><ul class="keys">${c.x.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`,
 ask:c=>`<h2>${esc(c.h)}</h2><ul class="ask">${c.x.map(([q,a],i)=>`<li><button aria-expanded="${!i}"><span>${esc(q)}</span>${ic('plus')}</button><p${i?' hidden':''}>${esc(a)}</p></li>`).join('')}</ul>`,
 ddx:c=>`<h2>${esc(c.h)}</h2>${c.x.map(([g,l])=>`<h3 class="grp">${esc(g)}</h3><ul class="dl">${l.map(([a,b])=>`<li><b>${esc(a)}</b><span>${esc(b)}</span></li>`).join('')}</ul>`).join('')}`,
 steps:c=>`<h2>${esc(c.h)}</h2><ol class="steps">${c.x.map(([a,b],i)=>`<li><i>${i+1}</i><div><b>${esc(a)}</b><span>${esc(b)}</span></div></li>`).join('')}</ol>`,
 quiz:c=>`<h2>${esc(c.h)}</h2><p class="stem">${esc(c.q)}</p><div class="opts">${c.o.map((o,i)=>`<button data-o="${i}">${esc(o)}</button>`).join('')}</div><p class="fb" aria-live="polite"></p>`
};
function feed(r,at){
 list=r.cards;list.forEach(c=>delete c.res);at=Math.min(at,list.length);cur=at;
 const mz=r.id==='mezcla';
 app.innerHTML=`<header class="head"><button class="ib" data-home aria-label="Volver">${ic('back')}</button><b>${esc(r.name)}</b><span id="pos"></span></header><main class="feed" tabindex="0" aria-label="Tarjetas">${list.map((c,i)=>`<section class="card ${c.t==='video'?'vid'+(c.fig?'':' big'):''}" style="${col(c.r)}" data-i="${i}"><div class="in"><p class="phase">${r.mixed?esc(c.r.name)+': '+esc(c.ph.toLowerCase()):esc(c.ph)}</p>${BODY[c.t](c)}${c.mx?`<p class="mx"><b>En México.</b> ${esc(c.mx)}</p>`:''}${c.ojo?`<p class="mx"><b>Ojo.</b> ${esc(c.ojo)}</p>`:''}</div></section>`).join('')}<section class="card" style="${r.mixed?'--c:var(--ink);--on:var(--bg)':col(r)}" data-i="${list.length}"><div class="in"><p class="phase">Fin de la línea</p><h2>${r.mixed?'Terminaste':'Llegaste al final'}</h2><p id="sum"></p>${r.busca?`<a class="cta alt" target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=${encodeURIComponent(r.busca)}">Buscar videos de este tema</a>`:''}${mz?'<button class="cta" data-mix>Otras 12 tarjetas</button>':''}<button class="cta${mz?' alt':''}" data-home>Elegir otra ruta</button></div></section></main><nav class="tools" aria-label="Acciones"><button id="bList">${ic('list')}Índice</button><button id="bVoice" aria-pressed="${voice}">${ic('voice')}Voz</button><button id="bSave" aria-pressed="false">${ic('save')}Guardar</button><button id="bSrc">${ic('src')}Fuentes</button><button id="bNext">${ic('down')}Sigue</button></nav>`;
 const f=$('.feed'),cards=$$('.card',f);
 const arrive=i=>{
  stop();stop=()=>{};cur=i;const c=list[i];
  cards.forEach((x,j)=>x.classList.toggle('on',j===i));
  $('#pos').textContent=c?`${i+1} de ${list.length}`:'';
  $('#bSave').disabled=$('#bSrc').disabled=$('#bNext').disabled=!c;
  $('#bSave').setAttribute('aria-pressed',!!c&&S.saved.includes(c.id));
  if(c)S.v[c.id]=Date.now();
  if(!r.mixed){S.last[r.id]=c?i:0;if(!c)S.done[r.id]=Date.now()}
  keep();
  if(!c){const qs=list.filter(x=>x.t==='quiz'),ok=qs.filter(x=>x.res===true).length;$('#sum').textContent=(qs.some(x=>x.res!==undefined)?`Acertaste ${ok} de ${qs.length}. `:'')+'Las preguntas respondidas volverán en Repaso. Buen momento para guardar el teléfono.'}
  arranca(i);
  if(c&&voice&&c.t!=='video'&&c.t!=='yt')speak(c.h);
 };
 io?.disconnect();
 io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)arrive(+e.target.dataset.i)}),{root:f,threshold:.6});
 f.scrollTop=at*f.clientHeight;cards.forEach(c=>io.observe(c));f.focus({preventScroll:true});
}
const arranca=i=>{const c=list[i],el=$$('.card')[i];if(c?.t==='video')stop=play(c,el);else if(c?.t==='yt')stop=tube(c,el)};
const go=i=>{const f=$('.feed');f&&f.children[i]?.scrollIntoView({behavior:calm()?'auto':'smooth'})};

/* El reproductor de YouTube solo existe mientras su tarjeta está en pantalla. */
function tube(c,el){
 const box=$('.yt',el);let f;
 const pon=()=>{
  if(f)return;f=document.createElement('iframe');
  f.src=`https://www.youtube-nocookie.com/embed/${encodeURIComponent(c.yt)}?${new URLSearchParams({start:c.ini,end:c.fin,autoplay:calm()?0:1,mute:1,playsinline:1,rel:0,hl:'es',cc_load_policy:1,cc_lang_pref:'es'})}`;
  f.title=c.h;f.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';f.allowFullscreen=true;f.referrerPolicy='strict-origin-when-cross-origin';
  box.append(f);box.classList.remove('sin');
 };
 const t=setTimeout(()=>navigator.onLine?pon():box.classList.add('sin'),350);addEventListener('online',pon);
 return()=>{clearTimeout(t);removeEventListener('online',pon);f?.remove();f=null};
}

/* ---------- Reproductor de escenas ---------- */
function speak(t,end){
 if(!('speechSynthesis'in window))return end&&end();
 speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='es-MX';u.rate=1.05;if(end)u.onend=end;speechSynthesis.speak(u);
}
function play(c,el){
 const bars=$$('.bars i',el),cap=$('.cap',el),btn=$('.play',el),box=$('.in',el),quieto=calm();
 let i=0,tm,left,t0,dead=false,state='play';
 const label=()=>btn.textContent={play:'Pausar',pause:quieto?'Siguiente escena':'Continuar',end:'Ver otra vez'}[state];
 const next=()=>{if(dead)return;if(i<c.sc.length-1)show(i+1);else{bars[i].className='ok';state='end';label()}};
 const wait=ms=>{left=ms;t0=Date.now();clearTimeout(tm);tm=setTimeout(next,ms)};
 const show=n=>{
  i=n;const[a,b,k]=c.sc[i],ms=(c.fig?2600:1800)+(a.length+b.length)*52;
  bars.forEach((x,j)=>{x.className=j<i?'ok':'';x.style.setProperty('--d',ms+'ms')});
  cap.innerHTML=`<p class="say">${esc(a)}</p><p class="sub">${esc(b)}</p>`;
  $$('.fig g[data-k]',el).forEach(g=>g.classList.toggle('on',!!k&&k.includes(g.dataset.k)));
  el.classList.remove('paused');
  if(quieto){bars[i].className='ok';state=i<c.sc.length-1?'pause':'end';if(voice)speak(a+' '+b);return label()}
  void bars[i].offsetWidth;bars[i].className='now';state='play';label();
  if(voice){clearTimeout(tm);const me=i,began=Date.now();speak(a+' '+b,()=>{if(me===i&&state==='play'&&!dead)wait(Date.now()-began<400?ms:350)})}else wait(ms);
 };
 const tap=()=>{
  if(state==='end')return show(0);
  if(quieto)return show(i+1);
  if(state==='play'){state='pause';clearTimeout(tm);left-=Date.now()-t0;window.speechSynthesis?.cancel();el.classList.add('paused')}
  else{state='play';el.classList.remove('paused');voice?show(i):wait(Math.max(left,500))}
  label();
 };
 box.onclick=tap;show(0);
 return()=>{dead=true;clearTimeout(tm);box.onclick=null;window.speechSynthesis?.cancel()};
}

/* ---------- Hojas ---------- */
const open=h=>{sheet.innerHTML=h+'<button class="cta alt" data-close>Cerrar</button>';if(!sheet.open)sheet.showModal()};
function fuentes(c){
 if(c.r.mia)return open(`<h2>De tu guía</h2>${c.cita?`<blockquote>${esc(c.cita)}</blockquote>`:''}<p>${c.pag?`Página ${esc(c.pag)}. `:''}${c.citaOk===false?'<b>Esta frase no aparece igual en tu texto.</b> ':''}Tarjeta creada con ${esc(c.r.ia)}. Compárala con tu guía antes de confiar en ella.</p>`);
 open(`<h2>Fuentes</h2>${c.t==='yt'?`<p><a href="https://www.youtube.com/watch?v=${encodeURIComponent(c.yt)}&t=${c.ini}s" target="_blank" rel="noopener">Video de ${esc(c.canal)} en YouTube</a></p><p>Se revisó su transcripción, no las imágenes.</p>`:''}${c.src.map(k=>SRC[k]).map(([n,u])=>`<p>${u?`<a href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a>`:esc(n)}</p>`).join('')}${c.src.includes('aha')?'<p><b>Cifras sin cotejar.</b> No se pudo abrir el texto completo de esta guía al redactar la tarjeta.</p>':''}${c.src.includes('wses')?'<p><b>Hay una edición más nueva (2025).</b> Esta tarjeta usa la de 2020 y falta compararla. La encuentras en Novedades.</p>':''}${c.r.aviso?`<p>${esc(c.r.aviso)}</p>`:''}<p>Estado: borrador, sin revisión médica.</p>`);
}

/* ---------- Navegación ---------- */
const VISTAS={repaso:review,guardadas:saved,novedades:news,guias};
const route=()=>{
 stop();stop=()=>{};io?.disconnect();guardaForm();if(sheet.open)sheet.close();
 const h=decodeURIComponent(location.hash.slice(1)),r=rutas().find(r=>r.id===h);
 if(r){const at=pending??S.last[r.id]??0;pending=null;r.cards.forEach(c=>c.r=r);return feed(r,at)}
 if(h==='mezcla')return feed(mezcla||=mix(),0);
 (VISTAS[h]||home)();
};
document.addEventListener('click',async e=>{
 if(e.target===sheet)return sheet.close();
 const b=e.target.closest('button');if(!b)return;
 const d=b.dataset;
 if(d.go){pending=d.at!==undefined?+d.at:null;location.hash=d.go}
 else if('mix'in d){mezcla=mix();location.hash==='#mezcla'?route():location.hash='mezcla'}
 else if('home'in d)location.hash='rutas';
 else if('close'in d)sheet.close();
 else if('retry'in d){await carga();route()}
 else if('ia'in d)panelIA();
 else if('olvida'in d){G.olvida(d.olvida);guardaForm();guias();panelIA()}
 else if('stop'in d)JOB?.ac?.abort();
 else if(d.rm){guardaForm();F.files.splice(+d.rm,1);guias()}
 else if(d.pm){b.disabled=true;b.textContent='Trayendo el resumen…';try{F={texto:await G.resumen(d.pm),tema:'',files:[]};if(!JOB?.run)JOB=null;location.hash='guias'}catch(x){b.disabled=false;b.textContent=x.message}}
 else if(d.share)G.comparte(MIAS.find(r=>r.id===d.share));
 else if(d.del){const r=MIAS.find(r=>r.id===d.del);open(`<h2>¿Eliminar “${esc(r.name)}”?</h2><p>Se borran sus ${r.cards.length} tarjetas de este teléfono. No se puede deshacer.</p><button class="cta" data-delok="${esc(r.id)}">Eliminar</button>`)}
 else if(d.delok){const r=MIAS.find(r=>r.id===d.delok);await G.borra(r.id);r.cards.forEach(c=>{delete S.q[c.id];delete S.v[c.id]});delete S.last[r.id];delete S.done[r.id];S.saved=S.saved.filter(i=>!r.cards.some(c=>c.id===i));keep();MIAS=MIAS.filter(x=>x!==r);mezcla=null;sheet.close();guardaForm();guias()}
 else if(d.jump){sheet.close();go(+d.jump)}
 else if(b.parentElement.parentElement?.matches('.ask')){const o=b.getAttribute('aria-expanded')!=='true';b.setAttribute('aria-expanded',o);b.nextElementSibling.hidden=!o}
 else if(d.o!==undefined){
  const el=b.closest('.card'),c=list[+el.dataset.i],ok=+d.o===c.a;c.res=ok;
  $$('.opts button',el).forEach((x,i)=>{x.disabled=true;if(i===c.a)x.className='good';else if(x===b)x.className='bad'});
  const q=S.q[c.id],early=q&&q.due>Date.now(); // repetir antes de tiempo no alarga el intervalo
  if(!ok)S.q[c.id]={box:0,due:midnight(1)};
  else if(!early){const box=Math.min((q?.box??-1)+1,GAPS.length-1);S.q[c.id]={box,due:midnight(GAPS[box])}}
  keep();
  const n=Math.max(1,Math.round((S.q[c.id].due-midnight(0))/DAY));$('.fb',el).innerHTML=`<b>${ok?'Correcto.':'No es la mejor opción.'}</b> ${esc(c.f)} La verás de nuevo ${n===1?'mañana':`en ${n} días`}.`;
  $('.fb',el).scrollIntoView({block:'nearest'});
 }
 else if(b.id==='bNext')go(cur+1);
 else if(b.id==='bVoice'){voice=!voice;b.setAttribute('aria-pressed',voice);const c=list[cur];if(c?.t==='video'){stop();arranca(cur)}else if(voice&&c&&c.t!=='yt')speak(c.h);else window.speechSynthesis?.cancel()}
 else if(b.id==='bSave'){const id=list[cur].id,k=S.saved.indexOf(id);k<0?S.saved.push(id):S.saved.splice(k,1);keep();b.setAttribute('aria-pressed',k<0)}
 else if(b.id==='bSrc')fuentes(list[cur]);
 else if(b.id==='bList')open(`<h2>Índice</h2><ul>${list.map((c,i)=>`<li style="${col(c.r)}"><button data-jump="${i}"><i></i><span>${esc(c.ph)}: ${esc(c.h)}</span></button></li>`).join('')}</ul>`);
});
document.addEventListener('submit',e=>{
 e.preventDefault();
 if(e.target.id==='gf')return crear();
 const er=G.guarda({prov:$('[name=prov]:checked').value,modelo:$('#mod').value,clave:$('#clave').value.trim(),url:$('#ourl').value.trim(),omod:$('#omod').value.trim(),alterna:$('#alt').checked});
 if(er){$('#iaErr').hidden=false;$('#iaErr').textContent=er}else{sheet.close();guardaForm();guias()}
});
document.addEventListener('change',async e=>{
 if(e.target.name==='prov')ajustaIA(e.target.value);
 if(e.target.id==='gfile'){
  guardaForm();JOB=null;const fs=[...e.target.files];
  for(const f of fs)if(/\.json$/i.test(f.name)){try{const r=await G.importa(f);MIAS=[r,...MIAS]}catch(x){JOB={err:x.message}}}else F.files.push(f);
  const m=G.revisa(F.files);if(m){JOB={err:m};F.files=F.files.filter(f=>!fs.includes(f))}
  guias();
 }
});
document.addEventListener('error',e=>{if(e.target.matches?.('.yt img'))e.target.remove()},true);
document.addEventListener('keydown',e=>{if(!$('.feed')||sheet.open)return;const s={ArrowDown:1,ArrowUp:-1}[e.key];if(s){e.preventDefault();go(cur+s)}});
document.addEventListener('visibilitychange',()=>{if(!$('.feed')||list[cur]?.t!=='video')return;if(document.hidden){stop();stop=()=>{}}else arranca(cur)});
addEventListener('hashchange',route);

async function carga(){
 const j=u=>fetch(u,{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error(r.status);return r.json()});
 const[a,n,m]=await Promise.allSettled([j('contenido/rutas.json'),j('contenido/novedades.json'),G.todas()]);
 if(a.value){SRC=a.value.fuentes;PUB=a.value.rutas}
 NEWS=n.value||NEWS;MIAS=m.value||[];
 return!!a.value;
}
const inicia=async()=>{if(await carga())route();else{app.innerHTML='<main class="page"><h1>No se pudo cargar</h1><p>Revisa tu conexión. Después de abrir Pase una vez con internet, también funciona sin señal.</p><button class="cta" id="re">Reintentar</button></main>';$('#re').onclick=inicia}};
inicia();
try{navigator.serviceWorker?.register('sw.js').catch(()=>{})}catch{}
