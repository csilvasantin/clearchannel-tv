import {STEPS,proposal,proposalText,proposalHtml,proposalMailto,sameSelection,merchantBrief,merchantText,merchantHtml,merchantMailto,briefDesdeTexto,nombresDeUbicaciones}from'./comercial-core.mjs?v=20261021-core-3';
import {esPeticionAnuncio,inventarAnuncioAleatorio,generarAnuncioDesdeTexto,estadoCuota,consumirCuota}from'./comercial-creativo.mjs?v=20261230-creativo-1';
// La cara y la voz (Carlos, 20-oct-2026: «que Comercial escuche el brief por el micro y responda con la voz de Admirito,
// como el Arquitecto»): la nube de digitalavatar.ai con la piel «comercial» (corbata y maletín). Lo que se le dice, por
// texto o por su micro, llega aquí (da-comercial-texto) y se interpreta como brief; aquí se le cuenta en qué está
// (da-comercial {estado, texto}). Si la nube no carga, un 🎙️ propio (Web Speech) y la voz del navegador.
export const NUBE_ORIGEN='https://digitalavatar.ai';
export const nubeUrl=lang=>`${NUBE_ORIGEN}/nube.html?personaje=comercial&embed=0&dock=1&tier=good&lang=${lang==='en'?'en':'es'}`;
import {hacerMovible} from './movible.mjs?v=20261020-comercial-4';
// Entradas visibles (Carlos, 20-oct-2026): botón en la cabecera de la portada y «Anunciarme aquí» en la ficha de cada
// Xpacio, que abre Comercial con ese local ya incorporado. Ambos vienen ocultos en el HTML: sólo aparecen si este módulo
// carga (en clearchannel.tv no hay Comercial).
if(!/^(www\.)?admira\.biz$/.test(location.hostname)&&!['localhost','127.0.0.1'].includes(location.hostname)&&!/(?:^|\.)clearchannel-tv\.pages\.dev$/.test(location.hostname))throw Error('commercial_host_required');
const ctx=window.AdmiraCommercialContext;
const language=()=>ctx?.language()==='en'?'en':'es';
const T=(es,en)=>language()==='en'?en:es;
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Madrid'}).format(new Date());
const labels={
 campaigns:['Vender campañas','Sell campaigns'],merchants:['Captar comercios','Recruit merchants'],shopName:['Nombre del comercio','Business name'],city:['Ciudad','City'],address:['Dirección','Address'],contact:['Contacto (opcional)','Contact (optional)'],screens:['Número de pantallas','Number of screens'],notes:['Ubicación de pantallas y necesidades','Screen placement and requirements'],prepareShop:['Preparar ficha de captación','Prepare recruitment brief'],portal:['Continuar en el portal de comercios','Continue in merchant portal'],downloadShop:['Descargar texto','Download text'],pdfShop:['Ficha en PDF','Brief as PDF'],mailShop:['Enviar por correo','Send by email'],
 mailShopListo:['Se abre tu correo con el asunto, el resumen y el contacto comercial en copia: adjunta el PDF y envíalo.','Your mail app opens with the subject, the summary and the commercial contact in copy: attach the PDF and send it.'],
 title:['Comercial','Commercial'],eyebrow:['Admirito · comercial','Admirito · commercial'],dictar:['Dictar el brief','Dictate the brief'],escuchando:['Te escucho…','Listening…'],dictadoNo:['Este navegador no puede dictar: escribe el brief.','This browser cannot dictate: type the brief.'],
 randomBtn:['Anuncio aleatorio · Admirito Creativo (demo)','Random ad · Admirito Creative (demo)'],creativoEyebrow:['Admirito Creativo · Demo · 0 €','Admirito Creative · Demo · €0'],creativoPlaceholder:['Pide un anuncio o pulsa 🎲…','Ask for an ad or tap 🎲…'],creativoGo:['Crear','Create'],creativoFocus:['Ver en el mapa','Show on map'],creativoClear:['Quitar previo','Remove preview'],creativoBadgeRand:['DEMO · ALEATORIO · SIN COSTE','DEMO · RANDOM · NO CHARGE'],creativoBadgePrompt:['DEMO · CREATIVO · SIN COSTE','DEMO · CREATIVE · NO CHARGE'],
 propuestaVoz:[(u,o,i)=>`Propuesta lista: ${u}${o?', '+o+' oportunidades estimadas':''}${i?' e importe orientativo de '+i:''}. La tienes en PDF o por correo.`,(u,o,i)=>`Proposal ready: ${u}${o?', '+o+' estimated opportunities':''}${i?' and an indicative price of '+i:''}. Get it as PDF or by email.`],here:['💼 Anunciarme aquí','💼 Advertise here'],entrada:['Comercial · campañas y comercios','Commercial · campaigns and merchants'],intro:['Soy Comercial. Vendemos campañas a anunciantes e incorporamos comercios y pantallas a la red.','I’m Commercial. We sell advertiser campaigns and recruit merchants and screens for the network.'],
 advertiser:['Anunciante','Advertiser'],email:['Correo del anunciante (opcional, para enviar la propuesta)','Advertiser email (optional, to send the proposal)'],mail:['Enviar por correo','Send by email'],
 mailListo:['Se abre tu correo con el asunto, el resumen y el contacto comercial en copia: adjunta el PDF y envíalo.','Your mail app opens with the subject, the summary and the commercial contact in copy: attach the PDF and send it.'],objective:['Objetivo de la campaña','Campaign objective'],audience:['¿A quién quieres llegar?','Who do you want to reach?'],
 start:['Desde','From'],end:['Hasta','Until'],budget:['Presupuesto · EUR','Budget · EUR'],passesDay:['Pases diarios','Daily plays'],durationSec:['Duración · segundos','Duration · seconds'],
 targeting:['Elegir audiencias','Choose audiences'],locations:['Elegir ubicaciones','Choose locations'],adopt:['Usar la selección del mapa','Use the map selection'],generate:['Preparar propuesta','Prepare proposal'],
 planner:['Revisar en el planificador','Review in planner'],download:['Descargar texto','Download text'],pdf:['Propuesta en PDF','Proposal as PDF'],
 pdfListo:['Elige «Guardar como PDF» en el diálogo de impresión: la propuesta sale con la marca, lista para enviar.','Choose “Save as PDF” in the print dialog: the proposal comes out branded, ready to send.'],pdfNo:['No se pudo abrir el diálogo de impresión.','The print dialog could not be opened.'],close:['Cerrar Comercial','Close Commercial'],
 selected:['Aún no has incorporado una selección del mapa.','You have not adopted a map selection yet.'],return:['Volver a Comercial','Back to Commercial']};
const errors={brief_required:['Completa anunciante, objetivo y audiencia.','Enter advertiser, objective and audience.'],settings_invalid:['Revisa fechas, presupuesto, pases y duración.','Check dates, budget, daily plays and duration.'],catalogue_loading:['El catálogo todavía está cargando. Inténtalo cuando esté listo.','The catalogue is still loading. Try again once it is ready.'],locations_required:['Selecciona ubicaciones en el mapa e incorpóralas a la propuesta.','Select locations on the map and adopt them for the proposal.']};
const panel=document.createElement('section');panel.id='comercial-panel';panel.hidden=true;panel.setAttribute('aria-label',T('Comercial, asistente de campañas','Commercial campaign assistant'));
panel.innerHTML=`<header data-shell-keep><img class="commercial-face" src="/assets/comercial.svg?v=20261021-rasgos-1" alt=""><div class="commercial-titulo"><span class="commercial-eyebrow" data-commercial="eyebrow"></span><h2 data-commercial="title"></h2></div><button class="commercial-mic" type="button" id="commercial-mic" aria-label="Dictar" title="Dictar el brief">🎙️</button><button class="commercial-random" type="button" id="commercial-random" aria-label="Anuncio aleatorio (demo)" title="Anuncio aleatorio · Admirito Creativo (demo)">🎲</button><button class="commercial-close" type="button" data-commercial-aria="close">×</button></header><div class="commercial-nube" id="commercial-nube" hidden></div><div class="commercial-cuerpo"><section class="commercial-creativo" id="commercial-creativo"><div class="commercial-creativo-head"><span class="commercial-creativo-eyebrow" data-commercial="creativoEyebrow"></span><span class="commercial-creativo-cuota" id="commercial-ad-cuota"></span></div><div class="commercial-creativo-row"><input id="commercial-ad-prompt" type="text" maxlength="240" autocomplete="off"><button type="button" id="commercial-ad-go" data-commercial="creativoGo"></button><button type="button" id="commercial-ad-random" title="🎲">🎲</button></div><div class="commercial-creativo-prev" id="commercial-ad-preview" hidden><img id="commercial-ad-img" alt=""><div class="commercial-creativo-meta"><span class="commercial-creativo-badge" id="commercial-ad-badge"></span><strong id="commercial-ad-title"></strong><small id="commercial-ad-loc"></small><div class="commercial-creativo-btns"><button type="button" id="commercial-ad-focus" data-commercial="creativoFocus"></button><button type="button" id="commercial-ad-clear" data-commercial="creativoClear"></button></div></div></div></section><p data-commercial="intro"></p><div class="commercial-actions commercial-modos" role="group"><button type="button" id="commercial-campaigns" data-commercial="campaigns" aria-pressed="true"></button><button type="button" id="commercial-merchants" data-commercial="merchants" aria-pressed="false"></button></div><section id="commercial-campaign-section"><form id="commercial-brief"><label><span data-commercial="advertiser"></span><input name="advertiser" maxlength="160" required autocomplete="organization"></label><label><span data-commercial="email"></span><input name="email" type="email" maxlength="254" autocomplete="email" inputmode="email"></label><label><span data-commercial="objective"></span><textarea name="objective" maxlength="2000" required></textarea></label><label><span data-commercial="audience"></span><textarea name="audience" maxlength="2000" required></textarea></label><div class="commercial-grid"><label><span data-commercial="start"></span><input name="start" type="date" required></label><label><span data-commercial="end"></span><input name="end" type="date" required></label></div><label><span data-commercial="budget"></span><input name="budget" type="number" min="0.01" step="0.01" max="1000000000000" required></label><div class="commercial-grid"><label><span data-commercial="passesDay"></span><select name="passesDay"><option>250</option><option>500</option><option selected>1000</option><option>2500</option></select></label><label><span data-commercial="durationSec"></span><select name="durationSec"><option>15</option><option>30</option><option>45</option><option>60</option></select></label></div><div class="commercial-actions"><button type="button" id="commercial-target" data-commercial="targeting"></button><button type="button" id="commercial-locations" data-commercial="locations"></button><button type="button" id="commercial-adopt" data-commercial="adopt"></button></div><p id="commercial-selection" data-commercial="selected"></p><button class="primary" type="submit" data-commercial="generate"></button></form><p id="commercial-status" role="status"></p><pre id="commercial-proposal" hidden></pre><div id="commercial-result-actions" class="commercial-actions" hidden><button type="button" id="commercial-pdf" class="primary" data-commercial="pdf"></button><button type="button" id="commercial-mail" data-commercial="mail"></button><button type="button" id="commercial-plan" data-commercial="planner"></button><button type="button" id="commercial-download" data-commercial="download"></button></div></section><section id="commercial-merchant-section" hidden><form id="commercial-merchant-form"><label><span data-commercial="shopName"></span><input name="name" maxlength="120" required></label><label><span data-commercial="city"></span><input name="city" maxlength="120" required></label><label><span data-commercial="address"></span><input name="address" maxlength="300" required></label><label><span data-commercial="contact"></span><input name="contact" maxlength="254"></label><label><span data-commercial="screens"></span><input name="screens" type="number" min="1" max="10000" step="1" required></label><label><span data-commercial="notes"></span><textarea name="notes" maxlength="2000"></textarea></label><button type="submit" data-commercial="prepareShop"></button></form><p id="commercial-merchant-status" role="status"></p><pre id="commercial-merchant-output" hidden></pre><div id="commercial-merchant-actions" hidden><button type="button" id="commercial-merchant-pdf" class="primary" data-commercial="pdfShop"></button><button type="button" id="commercial-merchant-mail" data-commercial="mailShop"></button><button type="button" id="commercial-merchant-download" data-commercial="downloadShop"></button><p><a href="https://admira.app/retailer" data-commercial="portal"></a></p></div></section></div>`;
document.body.append(panel);
// Ventana movible (norma de Carlos, 15/16-oct-2026): se mueve por la cabecera, cambia de tamaño por la esquina y vuelve a su sitio con doble clic; recuerda dónde se dejó (sólo la posición, nunca el brief).
const ventana=matchMedia('(max-width:600px)').matches?null:hacerMovible(panel,panel.querySelector('header'),{clave:'admira.comercial.ventana'});
const back=document.createElement('button');back.id='commercial-return';back.hidden=true;back.type='button';back.dataset.commercial='return';document.body.append(back);
const $=id=>document.getElementById(id),form=$('commercial-brief');
form.elements.start.value=today();form.elements.end.value=new Date(Date.parse(today()+'T00:00:00Z')+6*86400000).toISOString().slice(0,10);
let selected=null,result=null,merchant=null;
function translate(){for(const el of document.querySelectorAll('[data-commercial]')){const a=labels[el.dataset.commercial];if(a)el.textContent=a[language()==='en'?1:0];}panel.querySelector('[data-commercial-aria]').setAttribute('aria-label',T(...labels.close));if(merchant)$('commercial-merchant-output').textContent=merchantText(merchant,language());if(result)$('commercial-proposal').textContent=proposalText(result,language());if(selected)$('commercial-selection').textContent=selectionText(selected);const br=$('commercial-random'),bar=$('commercial-ad-random'),ip=$('commercial-ad-prompt');if(br){br.title=T(...labels.randomBtn);br.setAttribute('aria-label',T(...labels.randomBtn));}if(bar){bar.title=T(...labels.randomBtn);bar.setAttribute('aria-label',T(...labels.randomBtn));}if(ip)ip.placeholder=T(...labels.creativoPlaceholder);pintarCuota();if(ultimoAnuncio)pintarAnuncio(ultimoAnuncio);}
function selectionText(s){return s.circuit+' · '+s.items.length+' '+T('ubicaciones incorporadas','adopted locations')+' · '+s.target;}

// ── Voz: la nube de Admirito (digitalavatar.ai) o, si no carga, la voz del navegador ──
const nubeCaja=document.getElementById('commercial-nube');let nubeFrame=null,nubeLista=false,pendienteVoz=null,vozTimer=0;
function montarNube(){if(nubeFrame||!nubeCaja)return;nubeFrame=document.createElement('iframe');nubeFrame.src=nubeUrl(language());nubeFrame.title='Comercial · Admirito';nubeFrame.setAttribute('allow','microphone; autoplay');nubeCaja.append(nubeFrame);}   /* sin loading=lazy: dentro de un hueco oculto no cargaba nunca y la nube no avisaba de que estaba lista */
// La nube pone la cara, el gesto, el bocadillo, el lip-sync y, desde el 20-oct-2026, la voz de Admirito con audio
// (ElevenLabs, por brain.digitalavatar.ai/tts, dentro de la propia nube). El iframe delega el autoplay (allow) para que el
// clic en «Anunciarme aquí» valga como gesto. Mientras la nube carga, la frase espera a que avise de que está lista (8 s
// como mucho); sólo si la nube no llega, la voz del navegador.
function hablar(texto){try{if('speechSynthesis' in window&&texto){const u=new SpeechSynthesisUtterance(texto);u.lang=language()==='en'?'en-GB':'es-ES';u.rate=1.02;window.speechSynthesis.cancel();window.speechSynthesis.speak(u);}}catch{}}
function decir(estado,texto,silencio=false){
 if(nubeLista&&nubeFrame){try{nubeFrame.contentWindow.postMessage({type:'da-comercial',estado,texto:texto||'',silencio,lang:language()},NUBE_ORIGEN);return;}catch{}}
 if(silencio||!texto)return;
 if(nubeFrame){pendienteVoz={estado,texto};clearTimeout(vozTimer);vozTimer=setTimeout(()=>{if(!nubeLista&&pendienteVoz){const p=pendienteVoz;pendienteVoz=null;hablar(p.texto);}},8000);return;}
 hablar(texto);
}
window.addEventListener('message',ev=>{
 if(!nubeFrame||ev.source!==nubeFrame.contentWindow||ev.origin!==NUBE_ORIGEN||!ev.data||typeof ev.data!=='object')return;
 if(ev.data.type==='da-comercial-listo'){nubeLista=true;nubeCaja.hidden=false;const p=pendienteVoz;pendienteVoz=null;clearTimeout(vozTimer);if(p&&!panel.hidden)decir(p.estado,p.texto);else decir(panel.hidden?'reposo':'escuchando','',true);return;}
 if(ev.data.type==='da-comercial-texto'&&typeof ev.data.texto==='string')aplicarDictado(ev.data.texto);
});
// ── Dictado: del texto (micro de la nube, micro propio o teclado) al brief ──
let ultimoAnuncio=null,ultimoTema='';
function pintarCuota(){const c=estadoCuota(),el=$('commercial-ad-cuota');if(el)el.textContent=T(`${c.sesionUsos}/${c.maxSesion} sesión · ${c.diaUsos}/${c.maxDia} hoy`,`${c.sesionUsos}/${c.maxSesion} session · ${c.diaUsos}/${c.maxDia} today`);}
function pintarAnuncio(a){
 const box=$('commercial-ad-preview');if(!box)return;
 if(!a){box.hidden=true;return;}
 $('commercial-ad-img').src=a.poster;$('commercial-ad-img').alt=a.title||'';
 $('commercial-ad-badge').textContent=a.aleatorio?T(...labels.creativoBadgeRand):T(...labels.creativoBadgePrompt);
 $('commercial-ad-title').textContent=`${a.advertiser} — ${a.headline}`;
 $('commercial-ad-loc').textContent=a.ubicacion?T(`Publicado como previo demo en ${a.ubicacion.name} (sin cargos ni envío de correo).`,`Published as demo preview on ${a.ubicacion.name} (no charge, no emails sent).`):T('Anuncio demo generado (selecciona un punto del mapa para publicarlo).','Demo ad generated (pick a map point to publish it).');
 $('commercial-ad-focus').hidden=!a.ubicacion;$('commercial-ad-clear').hidden=!a.ubicacion;
 box.hidden=false;
}
function ubicacionActual(){
 try{
  const s=selected||ctx.snapshot();
  if(s&&s.ready&&s.items&&s.items.length){const it=s.items[0];return {id:it.id,name:it.name,addr:it.addr||'',orientacion:'vertical'};}
  const act=typeof ctx.activo==='function'?ctx.activo():null;
  const cand=typeof ctx.candidatosMapa==='function'?ctx.candidatosMapa():[];
  if(act){const hit=cand.find(c=>c.id===act);if(hit)return hit;}
 }catch{}
 return null;
}
function ejecutarCreativo({texto='',aleatorio=false}={}){ 
 const cuota=consumirCuota();
 pintarCuota();
 if(!cuota.ok){
  const msg=cuota.cuota.motivo==='sesion'?T(`Tope de ${cuota.cuota.maxSesion} anuncios demo por sesión alcanzado.`,`Limit of ${cuota.cuota.maxSesion} demo ads per session reached.`):T(`Tope diario de ${cuota.cuota.maxDia} anuncios demo alcanzado.`,`Daily limit of ${cuota.cuota.maxDia} demo ads reached.`);
  $('commercial-status').textContent=msg;decir('dudando',msg);return null;
 }
 open('brief');
 const cand=typeof ctx.candidatosMapa==='function'?ctx.candidatosMapa():[];
 const ub=ubicacionActual();
 const a=aleatorio||!String(texto||'').trim()?inventarAnuncioAleatorio({ubicacion:ub,ubicaciones:cand,lang:language(),evitarTema:ultimoTema}):generarAnuncioDesdeTexto(texto,{ubicacion:ub,ubicaciones:cand,lang:language()});
 ultimoAnuncio=a;ultimoTema=a.tema;
 form.elements.advertiser.value=a.advertiser;
 form.elements.objective.value=a.objective;
 form.elements.audience.value=a.audience;
 invalidate();
 let publicado=false;
 if(a.ubicacion&&typeof ctx.publicarPrevio==='function'){
  publicado=!!ctx.publicarPrevio(a.ubicacion.id,a);
  if(typeof ctx.seleccionar==='function'&&(!selected||!selected.items.length)){ctx.seleccionar(a.ubicacion.id);try{adoptar();}catch{}}
 }
 pintarAnuncio(a);pintarCuota();
 const msg=publicado?T(`Admirito Creativo generó «${a.advertiser}» y publicó el previo demo en ${a.ubicacion.name} (0 €, sin cargos).`,`Admirito Creative generated “${a.advertiser}” and published the demo preview on ${a.ubicacion.name} (€0, no charge).`):T(`Admirito Creativo generó «${a.advertiser}» en modo demo (0 €).`,`Admirito Creative generated “${a.advertiser}” in demo mode (€0).`);
 $('commercial-status').textContent=msg;decir('entregando',msg);
 return a;
}
function aplicarDictado(texto){
 const r=briefDesdeTexto(texto,{hoy:today(),lang:language()});
 const det=esPeticionAnuncio(texto);
 if(det.pedir){const a=ejecutarCreativo({texto,aleatorio:det.aleatorio});return {intencion:'creativo',anuncio:a,campos:{},resumen:$('commercial-status').textContent};}
 if(r.intencion==='comercios'){open('comercios');decir('escuchando',T('Vamos a captar un comercio: nombre, ciudad, dirección y pantallas.','Let\'s recruit a merchant: name, city, address and screens.'));return r;}
 if(r.intencion==='ubicaciones'){open('ubicaciones');decir('escuchando',T('Elige las ubicaciones en el mapa y pulsa «Usar la selección».','Choose the locations on the map and press “Use the selection”.'));return r;}
 if(r.intencion==='audiencias'){open('audiencias');decir('escuchando',T('Elige las audiencias y vuelve.','Choose the audiences and come back.'));return r;}
 if(r.intencion==='propuesta'){open('brief');form.requestSubmit();return r;}
 open('brief');
 for(const k of Object.keys(r.campos)){const el=form.elements[k];if(el)el.value=String(r.campos[k]);}
 if(Object.keys(r.campos).length)invalidate();
 $('commercial-status').textContent=r.resumen;
 decir(Object.keys(r.campos).length?'apuntando':'dudando',r.resumen);
 return r;
}
const mic=document.getElementById('commercial-mic');let rec=null;
const btnRand=document.getElementById('commercial-random');
if(btnRand)btnRand.onclick=()=>ejecutarCreativo({aleatorio:true});
const btnAdRand=document.getElementById('commercial-ad-random');
if(btnAdRand)btnAdRand.onclick=()=>ejecutarCreativo({aleatorio:true});
const btnAdGo=document.getElementById('commercial-ad-go');
const inpAdPrompt=document.getElementById('commercial-ad-prompt');
if(btnAdGo)btnAdGo.onclick=()=>ejecutarCreativo({texto:inpAdPrompt?inpAdPrompt.value:'',aleatorio:!inpAdPrompt||!inpAdPrompt.value.trim()});
if(inpAdPrompt)inpAdPrompt.addEventListener('keydown',ev=>{if(ev.key==='Enter'){ev.preventDefault();ejecutarCreativo({texto:inpAdPrompt.value,aleatorio:!inpAdPrompt.value.trim()});}});
const btnAdFocus=document.getElementById('commercial-ad-focus');
if(btnAdFocus)btnAdFocus.onclick=()=>{if(ultimoAnuncio&&ultimoAnuncio.ubicacion&&typeof ctx.enfocarUbicacion==='function')ctx.enfocarUbicacion(ultimoAnuncio.ubicacion.id);};
const btnAdClear=document.getElementById('commercial-ad-clear');
if(btnAdClear)btnAdClear.onclick=()=>{if(ultimoAnuncio&&ultimoAnuncio.ubicacion&&typeof ctx.quitarPrevio==='function'){ctx.quitarPrevio(ultimoAnuncio.ubicacion.id);$('commercial-status').textContent=T('Previo demo retirado del mapa.','Demo preview removed from the map.');ultimoAnuncio=null;pintarAnuncio(null);}};
mic.onclick=()=>{
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!SR){$('commercial-status').textContent=T(...labels.dictadoNo);return;}
 if(rec){rec.stop();return;}
 rec=new SR();rec.lang=language()==='en'?'en-GB':'es-ES';rec.interimResults=false;rec.continuous=false;
 rec.onresult=e=>{const t=Array.from(e.results).map(x=>x[0].transcript).join(' ').trim();if(t)aplicarDictado(t);};
 rec.onend=()=>{mic.classList.remove('live');rec=null;};rec.onerror=()=>{mic.classList.remove('live');rec=null;$('commercial-status').textContent=T(...labels.dictadoNo);};
 mic.classList.add('live');$('commercial-status').textContent=T(...labels.escuchando);decir('escuchando','',true);rec.start();
};
function close(){panel.hidden=true;back.hidden=true;vestirEntradas();decir('reposo','',true);}
function open(step='brief'){
 if(!STEPS.includes(step))return {ok:false,error:'commercial_step_invalid'};
 $('commercial-campaign-section').hidden=step==='comercios';$('commercial-merchant-section').hidden=step!=='comercios';$('commercial-campaigns').setAttribute('aria-pressed',String(step!=='comercios'));$('commercial-merchants').setAttribute('aria-pressed',String(step==='comercios'));ctx.hideLocations();panel.hidden=false;back.hidden=true;panel.querySelector('.commercial-cuerpo').scrollTop=0;panel.scrollTop=0;translate();vestirEntradas();if(ventana)ventana.restaurar();
 montarNube();
 if(step==='audiencias')select(true);
 if(step==='ubicaciones')select(false);
 if(step==='propuesta')form.requestSubmit();
 return {ok:true,assistant:'comercial',step};
}
function select(target){panel.hidden=true;back.hidden=false;ctx.locations(target);}
function invalidate(){result=null;$('commercial-proposal').hidden=true;$('commercial-result-actions').hidden=true;$('commercial-status').textContent='';}
function error(e){const a=errors[e.message];const m=a?T(...a):T('No se ha podido preparar la propuesta.','The proposal could not be prepared.');$('commercial-status').textContent=m;decir('dudando',m);}
back.onclick=()=>open();panel.querySelector('.commercial-close').onclick=close;
$('commercial-target').onclick=()=>select(true);$('commercial-locations').onclick=()=>select(false);
function adoptar(){const s=ctx.snapshot();if(!s.ready)throw Error('catalogue_loading');if(!s.items.length)throw Error('locations_required');selected=s;invalidate();$('commercial-selection').textContent=selectionText(s);fotosDelStock(s);}
// Fotos de fachada del Stock (21-10-2026): la portada las comprueba (HEAD) y, si aparecen, la selección se vuelve a tomar
// para que el PDF las lleve; sólo si la selección sigue siendo la misma.
function fotosDelStock(s){if(typeof ctx.prepararFotos!=='function')return;Promise.resolve(ctx.prepararFotos(s.items.map(i=>i.id))).then(n=>{if(!n||!selected||selected!==s)return;const t=ctx.snapshot();if(t.ready&&sameSelection(t,selected))selected=t;}).catch(()=>{});}
// «Usar la selección»: adoptar() borra la propuesta anterior (invalidate), así que aquí no hay cifras que decir; la voz
// con las cifras va al preparar la propuesta (form.onsubmit). Antes se leía result tras invalidar y saltaba el error.
$('commercial-adopt').onclick=()=>{try{adoptar();decir('apuntando',nombresDeUbicaciones(selected.items,{lang:language()})+T(' en la propuesta. Cuando quieras, la preparo.',' in the proposal. Whenever you like, I will prepare it.'));}catch(e){error(e);}};
// «Anunciarme aquí»: la selección del mapa pasa a ser ese local y Comercial lo incorpora al abrirse.
// Si el catálogo aún carga, la selección se vuelve a fijar cuando esté listo (al cargar, el mapa reponía «todos los puntos»
// y la propuesta salía con miles de ubicaciones): se espera hasta 20 s y entonces se incorpora el local.
let pendiente=null,esperas=0;
// Al abrirse con un local, el catálogo puede estar aún cargando (recién abierta la portada, o un rato tras aplicar el
// circuito): se espera lo que haga falta (hasta 3 minutos) avisando en el estado, en vez de rendirse a los 20 s y dejar
// «Aún no has incorporado…» y el error «el catálogo todavía está cargando» al preparar la propuesta.
function incorporarPendiente(){if(!pendiente)return;const s=ctx.snapshot();if(!s.ready){if(esperas++<360){if(esperas===4)$('commercial-status').textContent=T('Incorporando el local en cuanto cargue el catálogo…','Adding the venue as soon as the catalogue loads…');setTimeout(incorporarPendiente,500);}else{$('commercial-status').textContent=T('El catálogo no ha cargado; pulsa «Usar la selección del mapa» cuando esté listo.','The catalogue did not load; press “Use the map selection” when it is ready.');}return;}const id=pendiente;pendiente=null;$('commercial-status').textContent='';if(ctx.seleccionar(id)){try{adoptar();const it=(selected.items||[]).find(i=>i.id===id)||selected.items[0]||{};decir('apuntando',T('Incorporado ','Added ')+(it.name||T('el local','the venue'))+T('. Cuéntame la campaña o pulsa el micro.','. Tell me about the campaign or press the mic.'));}catch(e){error(e);}}}
function abrirConLocal(id){open('brief');if(!id||typeof ctx.seleccionar!=='function')return;pendiente=id;esperas=0;incorporarPendiente();}
const entrada=document.getElementById('header-comercial-toggle'),aqui=document.getElementById('p-comercial');
if(entrada){entrada.hidden=false;entrada.onclick=()=>{if(panel.hidden)open('brief');else close();};}
if(aqui){aqui.hidden=false;aqui.onclick=e=>{e.preventDefault();abrirConLocal(aqui.dataset.comercialLocal||(typeof ctx.activo==='function'?ctx.activo():null));};}
function vestirEntradas(){if(entrada){entrada.title=T(...labels.entrada);entrada.setAttribute('aria-label',T(...labels.entrada));entrada.setAttribute('aria-pressed',String(!panel.hidden));}}
document.addEventListener('admira:lang',()=>{translate();vestirEntradas();});
form.addEventListener('input',invalidate);
// Sin selección incorporada (27-oct-2026): antes se pasaba `selected` nulo al núcleo y, como mira primero si el catálogo
// está listo, decía «el catálogo todavía está cargando» con el catálogo ya cargado. Ahora se le pasa el estado real del
// catálogo y cero ubicaciones: pide ubicaciones, o avisa de la carga sólo si de verdad sigue cargando.
form.onsubmit=e=>{e.preventDefault();try{if(selected&&!sameSelection(ctx.snapshot(),selected))throw Error('locations_required');decir('proponiendo','',true);result=proposal(Object.fromEntries(new FormData(form)),selected||{ready:ctx.snapshot().ready,items:[]},window.CampaignPlanner,today());$('commercial-proposal').textContent=proposalText(result,language());$('commercial-proposal').hidden=false;$('commercial-result-actions').hidden=false;$('commercial-status').textContent=T('Propuesta preparada para revisar.','Proposal ready for review.');const nf=v=>new Intl.NumberFormat(language()==='en'?'en-GB':'es-ES').format(v),mf=v=>new Intl.NumberFormat(language()==='en'?'en-GB':'es-ES',{style:'currency',currency:'EUR'}).format(v);decir('entregando',labels.propuestaVoz[language()==='en'?1:0](nombresDeUbicaciones(selected?selected.items:result.locations,{lang:language()}),result.estimate?nf(result.estimate.estimatedImpr):'',result.estimate?mf(result.estimate.price):''));}catch(e){invalidate();error(e);}};
$('commercial-plan').onclick=()=>{if(!result)return;try{const current=ctx.snapshot();if(!sameSelection(current,selected))throw Error('locations_required');ctx.planner(result.brief);close();}catch(e){error(e);}};
// Propuesta en PDF con marca (20-10-2026): el documento se maqueta aquí (proposalHtml) y lo imprime el navegador desde
// un iframe oculto; en el diálogo, «Guardar como PDF». Sin librerías ni API: el brief no sale de la pestaña.
function propuestaHtml(){if(!result)return '';const css=getComputedStyle(document.documentElement);return proposalHtml(result,{lang:language(),brand:window.ADMIRA_SITE_BRAND||{},colors:{band:css.getPropertyValue('--card').trim()||'#100c20',accent:css.getPropertyValue('--brand').trim()||'#7dffd0'}});}
function imprimir(html){return new Promise((resolve,reject)=>{const f=document.createElement('iframe');f.setAttribute('aria-hidden','true');f.style.cssText='position:fixed;right:0;bottom:0;width:0;height:0;border:0;opacity:0';
 const quitar=()=>setTimeout(()=>f.remove(),1500);
 // Las teselas del mapa y las fotos cargan dentro del documento: se espera a que estén (4 s como mucho) antes de imprimir.
 const imagenes=d=>Promise.race([Promise.all([...d.images].map(i=>i.complete?Promise.resolve():new Promise(r=>{i.onload=i.onerror=r;}))),new Promise(r=>setTimeout(r,4000))]);
 f.onload=async()=>{try{const w=f.contentWindow;await imagenes(w.document);w.addEventListener('afterprint',quitar,{once:true});w.focus();w.print();resolve();}catch(e){f.remove();reject(e);}};f.srcdoc=html;document.body.append(f);});}
$('commercial-pdf').onclick=async()=>{if(!result)return;try{await imprimir(propuestaHtml());$('commercial-status').textContent=T(...labels.pdfListo);}catch{$('commercial-status').textContent=T(...labels.pdfNo);}};
// Enviar por correo (20-10-2026): mailto con el anunciante, el contacto en copia, el asunto y el resumen; el PDF se adjunta a mano.
function correoPropuesta(){return result?proposalMailto(result,{lang:language()}):'';}
$('commercial-mail').onclick=()=>{if(!result)return;const a=document.createElement('a');a.href=correoPropuesta();a.rel='noopener';document.body.append(a);a.click();a.remove();$('commercial-status').textContent=T(...labels.mailListo);};
$('commercial-download').onclick=()=>{if(!result)return;const url=URL.createObjectURL(new Blob([proposalText(result,language())],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='propuesta-comercial.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
// anunciarAqui(id): lo mismo que «Anunciarme aquí» de la ficha, para ESE local; lo usan las tarjetas del mapa al hacer zoom (FLT-102666).
window.AdmiraComercial={lanzar:open,cerrar:close,propuestaHtml,correoPropuesta,fichaHtml,correoFicha,dictado:aplicarDictado,anunciarAqui:id=>abrirConLocal(id)};
window.addEventListener('admira:assistant-default',close);
for(const event of ['admira:lang','admira:languagechange','admiranext:lang'])window.addEventListener(event,translate);
new MutationObserver(()=>{if(selected){const current=ctx.snapshot();if(sameSelection(current,selected)){selected.circuit=current.circuit;selected.target=current.target;}}translate();}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
translate();vestirEntradas();
const query=new URLSearchParams(location.search);
if(query.get('asistente')==='comercial')open(STEPS.includes(query.get('paso'))?query.get('paso'):'brief');

$('commercial-campaigns').onclick=()=>open('brief');
$('commercial-merchants').onclick=()=>open('comercios');
const merchantForm=$('commercial-merchant-form');
merchantForm.oninput=()=>{merchant=null;$('commercial-merchant-output').hidden=true;$('commercial-merchant-actions').hidden=true;$('commercial-merchant-status').textContent='';};
merchantForm.onsubmit=e=>{e.preventDefault();try{merchant=merchantBrief(Object.fromEntries(new FormData(merchantForm)));$('commercial-merchant-output').textContent=merchantText(merchant,language());$('commercial-merchant-output').hidden=false;$('commercial-merchant-actions').hidden=false;$('commercial-merchant-status').textContent=T('Ficha lista para revisar. Continúa el alta en el portal de comercios.','Brief ready for review. Continue onboarding in the merchant portal.');}catch{$('commercial-merchant-status').textContent=T('Completa comercio, ciudad, dirección y un número entero de pantallas.','Enter business, city, address and a whole number of screens.');}};
// Ficha de captación en PDF y por correo (20-10-2026): mismo molde que la propuesta.
function fichaHtml(){if(!merchant)return '';const css=getComputedStyle(document.documentElement);return merchantHtml(merchant,{lang:language(),brand:window.ADMIRA_SITE_BRAND||{},today:today(),colors:{band:css.getPropertyValue('--card').trim()||'#100c20',accent:css.getPropertyValue('--brand').trim()||'#7dffd0'}});}
function correoFicha(){return merchant?merchantMailto(merchant,{lang:language()}):'';}
$('commercial-merchant-pdf').onclick=async()=>{if(!merchant)return;try{await imprimir(fichaHtml());$('commercial-merchant-status').textContent=T(...labels.pdfListo);}catch{$('commercial-merchant-status').textContent=T(...labels.pdfNo);}};
$('commercial-merchant-mail').onclick=()=>{if(!merchant)return;const a=document.createElement('a');a.href=correoFicha();a.rel='noopener';document.body.append(a);a.click();a.remove();$('commercial-merchant-status').textContent=T(...labels.mailShopListo);};
$('commercial-merchant-download').onclick=()=>{if(!merchant)return;const url=URL.createObjectURL(new Blob([merchantText(merchant,language())],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='comercio.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
