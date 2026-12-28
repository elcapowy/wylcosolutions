const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],cl=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches,small=()=>innerWidth<900;
const el=(t,c,p)=>{const e=document.createElement(t);if(c)e.className=c;p&&p.append(e);return e};
{const t=$('.ch.tall'),d=el('div');d.append(...t.childNodes);t.append(d)}

/* rótulos: [ancla, texto, posición x %, y %, pieza] */
const LAB={
 sistema:[['evap','Evaporador',14,16],['txv','Válvula de expansión',50,12],['cond','Condensador',85,24],['comp','Compresor',78,88],['valve','Válvula de baja',36,86]],
 despiece:[['evap','Evaporador',15,14],['txv','Expansión',56,12],['cond','Condensador',85,18],['comp','Compresor',84,82],['drier','Filtro',62,86],['sight','Visor',72,60],['valve','Válvula de servicio',34,90],['suc','Línea de baja',14,72]],
 jeringa:[['jbar','Sellador + contraste, 10 ml',22,42],['jpis','Émbolo',76,28],['jluer','Punta luer-lock',76,80]],
 conector:[['cnut','Rosca 1/4 SAE',17,74],['cball','Cierre antirretorno',80,38],['cspr','Resorte',82,56],['cluer','Entrada de la jeringa',78,15]],
 conexion:[['sjer','Jeringa',80,34],['sconn','CO K11',20,60],['svalve','Válvula de servicio',20,82],['ssuc','Línea de baja',80,88]],
 inyeccion:[['sjer','Jeringa',80,30],['sconn','CO K11',18,58],['ssuc','Hacia el compresor',80,64]],
 recorrido:[['dis','Gas caliente',52,10],['liq','Líquido',70,90],['evap','Frío, a baja presión',18,14]],
 viaje:[],
 aceite:[['oil','Aceite con K11',20,86],['mot','Motor',18,36]],
 expansion:[['needle','Paso regulado',78,40],['flare','Tuerca flare',26,16],['bul','Bulbo',18,70]],
 microfuga:[['wall','Pared del caño',17,14],['hole','Poro',72,12],['inn','Interior del caño',80,84]],
 uv:[['lkA','Curva del evaporador',22,74],['lkB','Tuerca flare',50,12]],
 verificar:[['lkA','Microfuga',20,76],['lkB','Fuga a reparar',62,12]],
 cierre:[]};
const KEY={valve:'valve',svalve:'valve',sconn:'conn',ssuc:'suc',sjer:'jer',jbar:'jer',jpis:'jer',jluer:'jer',cnut:'conn',cball:'conn',cspr:'conn',cluer:'conn',oil:'oil',mot:'comp',needle:'txv',flare:'txv',bul:'txv',lkA:'evap',lkB:'txv',hole:'gas',plug:'plug'};
const chs=$$('.ch'),names=chs.map(c=>c.dataset.plate),frame=$('.frame'),ov=$('#ov'),cv=$('#gl'),NS='http://www.w3.org/2000/svg',svg=document.createElementNS(NS,'svg');ov.append(svg);
const CO={};for(const n in LAB)CO[n]=LAB[n].map(([a,t,x,y])=>{const G=document.createElementNS(NS,'g'),l=document.createElementNS(NS,'line'),c=document.createElementNS(NS,'circle');c.setAttribute('r',3.5);G.append(l,c);svg.append(G);const s=el('span','',ov);s.textContent=t;G.style.opacity=s.style.opacity=0;return{a,x:x/100,y:y/100,G,l,c,s,k:KEY[a]||a}});

let L=null,cur=-1,hot=null,ex=0,hold=false;
function labels(){const W=frame.clientWidth,H=frame.clientHeight,n=names[cur];for(const q in CO)for(const o of CO[q]){let v=0;if(q===n&&L){const i=names.indexOf(n),near=cl(1-Math.abs(L.M.sp-i)*7);v=near*L.fade*(n==='despiece'?cl((L.M.ex-.85)/.1):1);if((n==='uv'||n==='verificar'))v*=L.uv>.6?1:0;if(hot&&CO[n].some(p=>p.k===hot)&&o.k!==hot)v=0;
   if(v>0){const[px,py]=L.at(o.a),x=px*W,y=py*H,w=o.s.offsetWidth,h=o.s.offsetHeight,a=cl(o.x*W,w/2+8,W-w/2-8),b=cl(o.y*H,h/2+8,H-h/2-(b0(n)?70:8)),dx=x-a,dy=y-b,k=Math.min(1,(w/2+2)/Math.max(.01,Math.abs(dx)),1e9),k2=Math.min(1,(h/2+2)/Math.max(.01,Math.abs(dy))),f=Math.min(k,k2);
    o.s.style.transform=`translate(${a-w/2}px,${b-h/2}px)`;o.l.setAttribute('x1',a+dx*f);o.l.setAttribute('y1',b+dy*f);o.l.setAttribute('x2',x);o.l.setAttribute('y2',y);o.c.setAttribute('cx',x);o.c.setAttribute('cy',y)}}
  o.G.style.opacity=o.s.style.opacity=v}}
const b0=n=>!!$(`.ctl[data-for="${n}"]`);

/* dónde está el lector */
const ez=t=>{t=cl((t-.18)/.64);return t*t*(3-2*t)};
function where(){const H=innerHeight,s=small(),m=s?H*.76:H/2,r=chs.map(c=>c.getBoundingClientRect());for(let i=0;i<r.length-1;i++){const b=s?r[i+1].top-H*.3:r[i].bottom-Math.min(H,r[i].height)/2,a=s?r[i+1].top:r[i+1].top+Math.min(H,r[i+1].height)/2;if(m<b)return i;if(m<a)return i+ez((m-b)/(a-b))}return r.length-1}
function track(){const w=where(),c=Math.round(w);if(L)L.to(w,reduce);if(c!==cur){cur=c;point(null);const n=names[c];$$('.ctl').forEach(e=>e.classList.toggle('on',!!L&&e.dataset.for===n));if(L){L.st.tyaw=L.st.tpit=0;L.st.tzoom=1;if(n==='viaje')L.M.ride=0;if(n==='verificar'){L.M.uv=1;reset()}uvTxt()}if(c)$('#tip').style.opacity=0}
 theme();const m=innerHeight/2;let b=0;secs.forEach((s,i)=>{if(s.getBoundingClientRect().top<=m)b=i});rows.forEach((a,i)=>a.classList.toggle('on',i===b))}
const theme=()=>{const n=names[cur],inStage=chs[chs.length-1].getBoundingClientRect().bottom>innerHeight*.4;document.body.classList.toggle('uv',!!L&&inStage&&(n==='uv'||n==='verificar')&&!!L.M.uv)};

/* señalar piezas desde el texto */
let ct=0;function point(k){hot=k;L&&L.light(k);$$('.part').forEach(e=>e.classList.toggle('on',!!k&&e.dataset.part===k))}
$$('.part').forEach(e=>{const on=()=>{clearTimeout(ct);if(e.closest('.ch')===chs[cur])point(e.dataset.part)},off=()=>{ct=setTimeout(()=>point(null),110)};e.addEventListener('pointerenter',v=>v.pointerType!=='touch'&&on());e.addEventListener('pointerleave',v=>v.pointerType!=='touch'&&off());e.addEventListener('focus',()=>e.matches(':focus-visible')&&on());e.addEventListener('blur',off);e.addEventListener('click',()=>{if(matchMedia('(hover:none)').matches)hot===e.dataset.part?point(null):on()})});

/* controles */
const push=$('#push'),dn=e=>{if(!L)return;if(L.M.inj>=1)L.M.inj=0;hold=true;if(e.pointerId!=null)try{push.setPointerCapture(e.pointerId)}catch{}},up=()=>{hold=false};
push.addEventListener('pointerdown',dn);['pointerup','pointercancel','lostpointercapture','blur','keyup'].forEach(t=>push.addEventListener(t,up));push.addEventListener('contextmenu',e=>e.preventDefault());push.addEventListener('keydown',e=>{if((e.key===' '||e.key==='Enter')&&!e.repeat){e.preventDefault();dn(e)}});
$('#pz').onclick=e=>{L.M.run=!L.M.run;e.target.textContent=L.M.run?'Pausar':'Seguir'};
$('#spd').oninput=e=>{L.M.rate=Math.pow(4,(e.target.value-50)/50)};
const seal=()=>{const v=+$('#sl').value;if(L)L.M.seal=v/100;$('#slo').textContent=v<30?'Pierde':v<90?'Pierde menos':'Sellado'};$('#sl').oninput=seal;
const uvTxt=()=>{const u=L.M.uv;$('#uvb').textContent=u?'Ver con luz común':'Prender luz UV';$('#uvo').textContent=u?'Luz UV':'Luz común: no se ve nada'};
$('#uvb').onclick=()=>{L.M.uv=L.M.uv?0:1;uvTxt();theme()};
const reset=()=>{L.M.clean=0;$('#cln').textContent='Limpiar los puntos';$('#clo').textContent='Dos puntos brillan'};
$('#cln').onclick=()=>{if(L.M.clean>0)reset();else{L.M.clean=.01;$('#cln').textContent='Empezar de nuevo'}};

/* viaje por dentro */
const HUD={"port": ["Válvula de baja", "Entrás con el gas frío de succión."], "comp": ["Compresor", "Sube la presión. Parte del producto queda en el aceite."], "dis": ["Descarga", "Gas caliente, a alta presión."], "cond": ["Condensador", "El gas suelta calor y se hace líquido."], "liq": ["Línea de líquido", "Líquido tibio, a alta presión."], "drier": ["Filtro secador", "Retiene humedad y partículas."], "sight": ["Visor", "La ventana por donde mira el técnico."], "txv": ["Válvula de expansión", "El paso más angosto. Cae la presión."], "evap": ["Evaporador", "Mezcla fría que toma calor."], "leak": ["Microfuga", "El producto se acumula y cierra el poro."], "suc": ["Línea de baja", "De vuelta al compresor, y otra vuelta más."]};
const vz=$('#vz'),vp=$('#vp'),go=v=>{L.M.go=v;vz.textContent=v?'Pausar':'Seguir'};let hs='';vz.onclick=()=>go(!L.M.go);vp.oninput=()=>{L.M.ride=Math.min(.9995,vp.value/1000)};
function ride(){const p=L.pov;if(frame.classList.contains('pov')!==p){frame.classList.toggle('pov',p);$('#hud').hidden=$('#map').hidden=!p}if(!p)return;const k=L.station();if(k!==hs){hs=k;$('#hs').textContent=HUD[k][0];$('#ht').textContent=HUD[k][1]}if(document.activeElement!==vp||L.M.go)vp.value=Math.round(L.M.ride*1000)}

/* girar y acercar */
{const ps=new Map();let gap=0;frame.addEventListener('pointerdown',e=>{if(!L||e.button||e.target.closest('.ctl'))return;ps.set(e.pointerId,[e.clientX,e.clientY]);if(e.pointerType==='mouse')frame.setPointerCapture(e.pointerId);frame.classList.add('held');gap=0});
 frame.addEventListener('pointermove',e=>{const p=ps.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];p[0]=e.clientX;p[1]=e.clientY;if(ps.size===1){L.st.tyaw+=dx*.007;L.st.tpit=cl(L.st.tpit+dy*.005,-1,1);$('#tip').style.opacity=0}else{const[a,b]=[...ps.values()],g=Math.hypot(a[0]-b[0],a[1]-b[1]);if(gap)zoom(g/gap);gap=g}});
 const end=e=>{ps.delete(e.pointerId);gap=0;if(!ps.size)frame.classList.remove('held')};['pointerup','pointercancel','lostpointercapture'].forEach(t=>frame.addEventListener(t,end));
 const zoom=k=>{L.st.tzoom=cl(L.st.tzoom*k,.7,4)};frame.addEventListener('wheel',e=>{if(!L||!(e.ctrlKey||e.metaKey))return;e.preventDefault();zoom(Math.exp(-e.deltaY*.01))},{passive:false});frame.addEventListener('dblclick',e=>{if(L&&!e.target.closest('.ctl'))L.st.tzoom=L.st.tzoom>1.4?1:2});
 frame.addEventListener('keydown',e=>{if(!L||e.target!==frame)return;const a={ArrowLeft:-.2,ArrowRight:.2}[e.key];if(a){e.preventDefault();L.st.tyaw+=a}else if(e.key==='+'||e.key==='=')zoom(1.3);else if(e.key==='-')zoom(.77)})}

/* dosis */
const nf=n=>n.toLocaleString('es-AR');function dose(){const t=+$('#tr').value,n=Math.ceil(t/3);$('#trn').textContent=`${n} ${n>1?'jeringas':'jeringa'}, ${n*10} ml`;$('#tre').textContent=`${nf(t)} TR = ${nf(t*12000)} BTU/h, unas ${nf(Math.round(t*3024/100)*100)} frigorías/h.`;$('#boxes').innerHTML='<img src="/k11-por-dentro/img/caja.webp" alt="">'.repeat(n)}$('#tr').oninput=dose;dose();

/* índice */
const secs=[...chs,...$$('.band')],rows=secs.map(s=>{if(!s.id)s.id=s.dataset.plate;const a=el('a','',el('li','',$('#toc')));a.href='#'+s.id;el('span','',a).textContent=s.dataset.n;a.setAttribute('aria-label',s.dataset.n);return a});

let lt=0;function tick(now){requestAnimationFrame(tick);const dt=Math.min(.05,(now-lt)/1000||0);lt=now;if(!L||document.hidden)return;const r=chs[1].getBoundingClientRect(),H=innerHeight,a=small()?cl((H*.8-r.top)/(H*.5)):cl((H*.45-r.top)/(H*.9));ex+=(a-ex)*(reduce?1:1-Math.exp(-dt*8));L.M.ex=ex;
 L.M.press=hold&&L.M.inj<1;if(L.M.press)L.M.inj=Math.min(1,L.M.inj+dt*.24);{const m=L.M.inj,t=m>=1?'10 ml: listo':(m*10).toFixed(1).replace('.',',')+' ml';if($('#ml').textContent!==t)$('#ml').textContent=t}
 const c=L.M.clean;if(c>0){const t=c<1?'Limpiando':c<3.3?'Controlando de nuevo':'Volvió uno: hay que repararlo';if($('#clo').textContent!==t)$('#clo').textContent=t}
 if(frame.getBoundingClientRect().bottom<0)return;L.draw(dt);labels();ride()}
addEventListener('scroll',track,{passive:true});addEventListener('resize',track);track();
try{const m=await import('./scene.js');await Promise.race([document.fonts.load('700 92px "Barlow Semi Condensed"'),new Promise(r=>setTimeout(r,1500))]).catch(()=>{});L=m.create(cv,names);L.M.run=!reduce;L.M.map=$('#map');go(!reduce);if(reduce)$('#pz').textContent='Seguir';const fit=()=>{L.size(frame.clientWidth,frame.clientHeight);L.draw(0);labels()};L.to(where(),true);new ResizeObserver(fit).observe(frame);cur=-1;track();$('#tip').textContent='Arrastrá para girar';requestAnimationFrame(tick);window.__L=L;window.__lab=()=>{labels();ride()}}
catch(e){console.warn(e);$('#tip').textContent='Tu navegador no pudo abrir el modelo 3D. El texto está completo igual.'}
