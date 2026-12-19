// Redes sociales por MES: campañas (gira Florida) + rotación. Publica vía Zernio (IG/FB) y Buffer (LinkedIn/Google Business), ver api/_lib/publicar.js.
const { redis } = require('./core');
const PUB = require('./publicar');
const SITE = 'https://wylcosolutions.com';
const KEY = PUB.hayClave() ? '1' : ''; // hay al menos un proveedor con clave
const IMG_NETS = ['instagram', 'facebook', 'linkedin', 'gmb', 'tiktok'];
const NETS = { instagram: 'Instagram', facebook: 'Facebook', linkedin: 'LinkedIn', gmb: 'Google Business', tiktok: 'TikTok', youtube: 'YouTube Shorts' };
// Decir "exclusivo/único" SOLO con contrato de exclusividad firmado (ver CLAUDE.md)
const SELLER = { en: 'K11 wholesale distributor in the USA', es: 'Distribuidor mayorista de K11 en EE.UU.' };
const TAGS = '#HVACR #HVACsupply #HVACdistributor #SupplyHouse #Refrigeration #AirConditioning #Miami #Florida #K11';
const HOUR_ET = 10;

const BANK = {
  tip1: { type: 'tip', en: 'Counter tip for your techs: if a system takes 30+ days to lose its charge, it is a micro-leak — K11 TapaFugas seals it. Losing charge faster? Repair first.', es: 'Tip de mostrador para tus técnicos: si el equipo tarda más de 30 días en perder carga, es micro-fuga y K11 TapaFugas la sella. ¿Pierde más rápido? Primero reparar.' },
  tip2: { type: 'tip', en: 'What your techs ask at the counter: K11 TapaFugas goes in through the low-side port with the system running. No evacuation, no downtime.', es: 'Lo que preguntan tus técnicos en el mostrador: K11 TapaFugas entra por el puerto de baja con el equipo andando. Sin evacuar, sin detener.' },
  tip3: { type: 'tip', en: 'Give your techs a faster way to find leaks: K11 Revela Fugas UV dye, a UV light and a few minutes of run time.', es: 'Dales a tus técnicos una forma más rápida de encontrar fugas: tinte UV K11 Revela Fugas, una linterna UV y unos minutos de funcionamiento.' },
  tip4: { type: 'tip', en: 'An easy add-on sale at the counter: K11 Sella Plus seals and lubricates flares, gaskets and O-rings, and stays flexible.', es: 'Una venta adicional fácil en el mostrador: K11 Sella Plus sella y lubrica flares, juntas y O-rings, y se mantiene flexible.' },
  case1: { type: 'case', en: 'Field case: a mini-split that ran low every summer. Micro-leak in the coil, one K11 TapaFugas 2-in-1 injection: sealed and UV-marked.', es: 'Caso de campo: un mini-split que quedaba bajo de gas cada verano. Micro-fuga en el serpentín, una inyección de K11 TapaFugas 2-en-1: sellada y marcada con UV.' },
  case2: { type: 'case', en: 'Field case: rooftop unit, leak nobody could find. K11 Revela Fugas pointed straight to a Schrader valve.', es: 'Caso de campo: equipo de techo con una fuga que nadie encontraba. K11 Revela Fugas marcó directo una válvula Schrader.' },
  case3: { type: 'case', en: 'Field case: weeping flare fitting, reassembled with K11 Sella Plus — sealant and lubricant that never hardens.', es: 'Caso de campo: flare que goteaba, rearmado con K11 Sella Plus, sellador y lubricante que no se endurece.' },
  case4: { type: 'case', en: 'Field case: slow loss on a 3-ton split, leak too small to braze. 10 ml of K11 TapaFugas, injected with the system running.', es: 'Caso de campo: pérdida lenta en un split de 3 TR, fuga demasiado chica para soldar. 10 ml de K11 TapaFugas, inyectado con el equipo andando.' },
  promo1: { type: 'promo', en: 'HVAC-R supply houses and distributors: stock K11 at your counter. Wholesale by the case, shipped from Miami.', es: 'Casas de repuestos y distribuidores HVAC-R: tengan K11 en el mostrador. Mayorista por caja, despacho desde Miami.' },
  promo2: { type: 'promo', en: 'Distributors: order K11 online by the case with live stock. Card, ACH, wire or Zelle.', es: 'Distribuidores: pidan K11 online por caja con stock en vivo. Tarjeta, ACH, transferencia o Zelle.' },
  promo3: { type: 'promo', en: 'Safety Data Sheets for every K11 product, ready for your purchasing and compliance team.', es: 'Hojas de seguridad de todos los productos K11, listas para compras y seguridad de tu empresa.', link: '/docs' },
  promo4: { type: 'promo', en: 'Resellers: send your resale certificate and we invoice K11 without sales tax.', es: 'Revendedores: manden su certificado de reventa y facturamos K11 sin sales tax.' },
  car1: { type: 'carousel', n: 8, en: 'How much K11 TapaFugas does the job need? One 10 ml syringe per 36,000 BTU. Dosing table by system size in 8 slides, and a calculator on our site so your techs skip the math.', es: '¿Cuánto K11 TapaFugas necesita el trabajo? Una jeringa de 10 ml cada 36,000 BTU. Tabla de dosis por tamaño de equipo en 8 slides, y una calculadora en nuestro sitio para que tus técnicos no hagan cuentas.', link: '/calculator' },
  car2: { type: 'carousel', n: 8, en: 'Seal it. Check it. Same visit. K11 TapaFugas 2-in-1 in 5 steps: it seals micro-leaks and marks them with a UV tracer in one injection.', es: 'Sella. Verifica. En la misma visita. K11 TapaFugas 2 en 1 en 5 pasos: sella micro-fugas y las marca con trazador UV en una sola inyección.' },
  ahr1: { type: 'promo', en: 'Next week we are visiting the AHR Expo in Chicago, January 25-27. Distributors and supply houses: want to talk K11? Message us and we will set up a time.', es: 'La semana que viene visitamos la AHR Expo en Chicago, del 25 al 27 de enero. Distribuidores y casas de repuestos: ¿quieren hablar de K11? Escríbannos y coordinamos.', link: '/distributors' },
  ahr2: { type: 'promo', en: 'We are at the AHR Expo in Chicago today. If you are walking the floor and want to talk K11, message us.', es: 'Hoy estamos en la AHR Expo de Chicago. Si andan por la feria y quieren hablar de K11, escríbannos.', link: '/distributors' },
  ahr3: { type: 'promo', en: 'Thank you, Chicago. Great conversations at the AHR Expo. Distributor orders are open by the case, shipped from Miami.', es: 'Gracias, Chicago. Muy buenas conversaciones en la AHR Expo. Los pedidos de distribuidores están abiertos por caja, con despacho desde Miami.' },
  calc1: { type: 'tip', en: 'Give your techs a shortcut: our K11 TapaFugas dose calculator. Enter the system size, get the dose. Free on our site.', es: 'Dales un atajo a tus técnicos: nuestra calculadora de dosis de K11 TapaFugas. Ingresas el tamaño del equipo y te da la dosis. Gratis en nuestro sitio.', link: '/calculator' },
  starter1: { type: 'promo', en: 'Stocking K11 for the first time? Our Starter packs mix the products your counter and your techs ask for. Message us for details.', es: '¿Primera vez con K11 en tu mostrador? Nuestros paquetes Starter combinan los productos que piden tus técnicos. Escríbenos para los detalles.', link: '/preorder' },
  feat1: { type: 'tip', en: 'No evacuation, no recovery, no downtime: K11 TapaFugas goes in through the low-side port with the system running.', es: 'Sin evacuar, sin recuperar, sin parar el equipo: K11 TapaFugas entra por el puerto de baja con el sistema en marcha.', link: '/order' },
  feat2: { type: 'tip', en: 'One 10 ml K11 TapaFugas syringe per 36,000 BTU, ready to use. A 10 ml syringe covers systems up to 3 TR (manufacturer dosing table).', es: 'Una jeringa de 10 ml de K11 TapaFugas cada 36,000 BTU, lista para usar. Una jeringa de 10 ml cubre equipos de hasta 3 TR (tabla de dosis del fabricante).', link: '/calculator' },
  feat3: { type: 'tip', en: 'K11 TapaFugas 2-in-1 seals the leak and marks it with a UV tracer in one injection. Verify before you leave the site.', es: 'K11 TapaFugas 2 en 1 sella la fuga y la marca con trazador UV en una sola inyección. Verifica antes de irte del sitio.', link: '/order' },
  feat4: { type: 'tip', en: 'Find the leak first: K11 Revela Fugas UV dye, a UV light and a few minutes of run time.', es: 'Primero encuentra la fuga: tinte UV K11 Revela Fugas, una linterna UV y unos minutos de funcionamiento.', link: '/order' },
  feat5: { type: 'tip', en: 'K11 Sella Plus seals and lubricates flares, flanges, gaskets and O-rings, and stays flexible. 35 ml bottle.', es: 'K11 Sella Plus sella y lubrica flares, bridas, juntas y O-rings, y se mantiene flexible. Frasco de 35 ml.', link: '/order' },
  feat6: { type: 'tip', en: 'One product for every job: K11 TapaFugas is compatible with all refrigerants and lubricants.', es: 'Un solo producto para cada trabajo: K11 TapaFugas es compatible con todos los refrigerantes y lubricantes.', link: '/order' },
  feat7: { type: 'promo', en: 'Safety Data Sheets ready for every K11 product, for your purchasing and compliance team.', es: 'Hojas de seguridad listas para cada producto K11, para tu equipo de compras y cumplimiento.', link: '/docs' },
  pg1: { type: 'promo', en: 'We just toured Miami-Dade supply houses: counters, demos and handshakes. Four K11 products, ready for your shelf. Pre-orders are open, 15% off until Nov 30.', es: 'Recorrimos casas de repuestos de Miami-Dade: mostradores, demos y apretones de mano. Cuatro productos K11 listos para tu estante. Preventa abierta, 15% off hasta el 30 de noviembre.', link: '/preorder' },
  pg2: { type: 'promo', en: 'Seal micro-leaks without pulling the charge. K11 TapaFugas: no recovery, no downtime. Wholesale by the case, shipped from Miami.', es: 'Sellá micro-fugas sin sacar la carga. K11 TapaFugas: sin recuperar gas, sin parar el equipo. Mayorista por caja, despacho desde Miami.', link: '/preorder' },
  pg3: { type: 'promo', en: 'One injection seals the leak and a UV tracer shows where it was. K11 TapaFugas 2-in-1 for your counter.', es: 'Una inyección sella la fuga y el trazador UV muestra dónde estaba. K11 TapaFugas 2-en-1 para tu mostrador.', link: '/preorder' },
  pg4: { type: 'promo', en: 'An easy add-on sale at the counter: K11 Sella Plus seals flares, flanges and gaskets and stays flexible. Compatible with all refrigerants. Pre-order 15% off until Nov 30.', es: 'Una venta adicional fácil en el mostrador: K11 Sella Plus sella flares, bridas y juntas y se mantiene flexible. Compatible con todos los refrigerantes. Preventa 15% off hasta el 30 de noviembre.', link: '/preorder' },
  pg5: { type: 'promo', en: 'A 1/4" SAE injection coupler for your K11 syringes. Another easy add-on at the counter.', es: 'Un acople de inyección 1/4" SAE para tus jeringas K11. Otra venta adicional fácil en el mostrador.', link: '/preorder' },
  pg6: { type: 'promo', en: '15% off K11 pre-orders until Nov 30. Reserve your cases at launch price. Full refund until your order ships. Ships from Miami.', es: '15% off en preventa K11 hasta el 30 de noviembre. Reservá tus cajas al precio de lanzamiento. Reembolso total hasta que salga tu pedido. Despacho desde Miami.', link: '/preorder' }
};
// Posts fijos por fecha (post-gira). Tienen prioridad sobre la gira y la rotación.
const FIXED = { '2026-11-20': 'pg1', '2026-11-23': 'pg2', '2026-11-25': 'pg4', '2026-11-27': 'pg6', '2026-11-30': 'pg3', '2026-12-02': 'pg5', '2026-12-21': 'car1', '2026-12-28': 'car2', '2027-01-04': 'feat1', '2027-01-06': 'feat2', '2027-01-08': 'feat3', '2027-01-11': 'feat4', '2027-01-13': 'feat5', '2027-01-15': 'feat6', '2027-01-18': 'feat7', '2027-01-20': 'pg5', '2027-01-27': 'promo1', '2027-01-22': 'ahr1', '2027-01-25': 'ahr2', '2027-01-29': 'ahr3', '2027-02-03': 'calc1', '2027-02-10': 'starter1' };
const PLAN_VER = '2026-12-18c';
const FILL = ['promo1', 'tip1', 'case4', 'promo2', 'tip3', 'case1', 'promo3', 'tip2', 'case2', 'promo4', 'tip4', 'case3'];

const fmt = (d, L) => new Date(d + 'T12:00:00Z').toLocaleDateString(L === 'es' ? 'es-AR' : 'en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
function tourPosts(t) {
  const r = `${fmt(t.start, 'en')}–${fmt(t.end, 'en')}`, rs = `${fmt(t.start, 'es')} al ${fmt(t.end, 'es')}`;
  const stops = t.stops ? `\n\n${t.stops.en}` : '', stopsEs = t.stops ? `\n\n${t.stops.es}` : '';
  return {
    announce: { id: 'tour1', type: 'tour', en: `We're visiting ${t.area} supply houses ${r}. Want K11 at your counter? Book a 15-minute visit — message us or reply here.`, es: `Visitamos casas de repuestos de ${t.area} del ${rs}. ¿Querés K11 en tu mostrador? Agendá una visita de 15 minutos: escribinos o respondé acá.`, link: '/distributors' },
    demo: { id: 'tour2', type: 'tour', en: `Next week in ${t.area}: live K11 demo at your counter, SDS and wholesale terms in 15 minutes. A few slots left.`, es: `La semana que viene en ${t.area}: demo de K11 en tu mostrador, hojas de seguridad y condiciones mayoristas en 15 minutos. Quedan pocos horarios.`, link: '/distributors' },
    week: { id: 'tour3', type: 'tour', en: `This week we're in ${t.area} visiting HVAC-R supply houses.${stops}\n\nWant us to stop by? Send a message.`, es: `Esta semana estamos en ${t.area} visitando casas de repuestos HVAC-R.${stopsEs}\n\n¿Querés que pasemos? Mandanos un mensaje.`, link: '/distributors' },
    thanks: { id: 'tour4', type: 'tour', en: `Thank you, ${t.area}, for opening your counters to K11. Distributor orders are open by the case.`, es: `Gracias, ${t.area}, por abrirnos el mostrador. Los pedidos para distribuidores están abiertos, por caja.` },
    next: { id: 'tour5', type: 'tour', en: `${t.nextEn || 'Next visit coming soon.'} Want a stop at your counter? Tell us now and we'll add you to the route.`, es: `${t.nextEs || 'Pronto volvemos.'} ¿Querés que pasemos por tu mostrador? Avisanos y te sumamos a la ruta.`, link: '/distributors' }
  };
}
const CAMPAIGNS = {
  '2026-11': { name: 'Gira Florida · Miami-Dade', tour: { start: '2026-11-09', end: '2026-11-16', area: 'Miami-Dade', stops: { en: 'Tue: Doral · Wed: Hialeah · Thu: Little Havana · Fri: Kendall', es: 'Mar: Doral · Mié: Hialeah · Jue: Little Havana · Vie: Kendall' }, nextEn: 'Back in Florida in January.', nextEs: 'Volvemos a Florida en enero.' } },
  '2027-02': { name: 'Post-AHR Expo · febrero' },
  '2027-01': { name: 'Producto + AHR Expo · enero' }
};

const slots = ym => { const [y, m] = ym.split('-').map(Number), out = []; for (let d = 1; d <= 31; d++) { const dt = new Date(Date.UTC(y, m - 1, d)); if (dt.getUTCMonth() !== m - 1) break; if ([1, 3, 5].includes(dt.getUTCDay())) out.push(dt.toISOString().slice(0, 10)); } return out; };
function utcAt(day) { const d = new Date(day + 'T00:00:00Z'), m = d.getUTCMonth(), off = m > 2 && m < 10 ? 4 : 5; d.setUTCHours(HOUR_ET + off); return d.toISOString(); }
function caption(p, ym, i) {
  const link = SITE + (p.link || '/order') + `?utm_source=social&utm_medium=organic&utm_campaign=${ym}&utm_content=${i + 1}-${p.id}`;
  return `${p.en}\n\n🇪🇸 ${p.es}\n\n✅ Tested per ASHRAE 97 · RoHS compliant · OSHA/GHS Safety Data Sheets\n${SELLER.en} · ${SELLER.es}\n👉 ${link}\n\n${TAGS}`;
}
function plan(ym) {
  const days = slots(ym), c = CAMPAIGNS[ym], fixed = {};
  if (c && c.tour) {
    const t = tourPosts(c.tour), st = c.tour.start, en = c.tour.end;
    const before = days.filter(d => d < st), during = days.filter(d => d >= st && d <= en), after = days.filter(d => d > en);
    if (before.length >= 3) fixed[before[before.length - 5] || before[0]] = t.announce;
    if (before.length) fixed[before[before.length - 1]] = t.demo;
    if (during.length) fixed[during[0]] = t.week;
    if (after.length) fixed[after[0]] = t.thanks;
    if (after.length > 1) fixed[after[after.length - 1]] = t.next;
  }
  let k = (Number(ym.slice(5)) * 5) % FILL.length; // cada mes arranca en otro punto de la rotación
  return days.map((d, i) => {
    let p = fixed[d]; if (FIXED[d]) p = { id: FIXED[d], ...BANK[FIXED[d]] }; if (!p) { const id = FILL[k++ % FILL.length]; p = { id, ...BANK[id] }; }
    return { day: d, at: utcAt(d), id: p.id, type: p.type, ...(p.n ? { imgPath: `/assets/social/${p.id}/1.jpg?v=3`, img: `${SITE}/assets/social/${p.id}/1.jpg?v=3`, imgs: Array.from({ length: p.n }, (_, k) => `${SITE}/assets/social/${p.id}/${k + 1}.jpg`) } : { imgPath: `/assets/social/${p.id}.png?v=3`, img: `${SITE}/assets/social/${p.id}.png?v=3` }), text: caption(p, ym, i), nets: IMG_NETS.slice() };
  });
}
const ymOf = (d = new Date(), plus = 0) => { const ny = new Date(d.toLocaleString('en-US', { timeZone: 'America/New_York' })); ny.setDate(1); ny.setMonth(ny.getMonth() + plus); return ny.getFullYear() + '-' + String(ny.getMonth() + 1).padStart(2, '0'); };
function meses() { const s = new Set([ymOf(), ymOf(new Date(), 1), ymOf(new Date(), 2), ...Object.keys(CAMPAIGNS)]); return [...s].filter(m => m >= ymOf()).sort(); }
async function mes(ym) { const [x] = await redis([['HGET', 'k11:socialm', ym]]); if (x) { const m = JSON.parse(x); if (m.estado === 'borrador' && !m.tk) { m.tk = 1; for (const p of m.posts || []) if (Array.isArray(p.nets) && !p.nets.includes('tiktok')) p.nets.push('tiktok'); await guardar(m); } if (m.estado !== 'borrador' || m.ver === PLAN_VER) return m; const c0 = CAMPAIGNS[ym], n = { ym, name: c0 ? c0.name : 'Rotación', draft: !!(c0 && c0.draft), estado: 'borrador', posts: plan(ym), ver: PLAN_VER, tk: 1 }; await guardar(n); return n; }  const c = CAMPAIGNS[ym]; return { ym, name: c ? c.name : 'Rotación', draft: !!(c && c.draft), estado: 'borrador', posts: plan(ym), ver: PLAN_VER, tk: 1 }; }
const guardar = m => redis([['HSET', 'k11:socialm', m.ym, JSON.stringify(m)]]);

const conectadas = () => PUB.conectadas(IMG_NETS);
const estadoRedes = () => PUB.estado(IMG_NETS); // { conn, provs }

// Cuentas aliadas: solo las marcadas "ok" (aceptaron) se mencionan en cada post
const ALIADOS_INI = [
  { h: '@politecnicodemiamifl', red: 'instagram', nota: 'Escuela HVAC en español, Miami', estado: 'candidato' },
  { h: '@actipsenespanol', red: 'tiktok', nota: 'A/C tips en español', estado: 'candidato' },
  { h: '@tuguajirofavorito', red: 'tiktok', nota: 'Técnico HVAC en español', estado: 'candidato' },
  { h: '@maestrohvacr.app', red: 'tiktok', nota: 'Cursos HVAC en español', estado: 'candidato' },
  { h: '@yosbelgonzalezdieguez', red: 'tiktok', nota: 'Empresa HVAC en Miami', estado: 'candidato' },
  { h: '@carlospannorefrig', red: 'tiktok', nota: 'Técnico refrigeración en español', estado: 'candidato' }
];
async function aliados() { const [x] = await redis([['GET', 'k11:aliados']]); return x ? JSON.parse(x) : ALIADOS_INI; }
async function guardarAliados(txt) {
  const list = String(txt || '').split('\n').map(l => l.split('|').map(x => x.trim())).filter(a => a[0]).map(([h, red, nota, estado]) => ({ h, red: red || 'instagram', nota: nota || '', estado: ['ok', 'contactado', 'candidato', 'no'].includes(estado) ? estado : 'candidato' }));
  await redis([['SET', 'k11:aliados', JSON.stringify(list)]]); return list;
}
const menciones = list => list.filter(a => a.estado === 'ok' && /^@[\w.]+$/.test(a.h)).slice(0, 5).map(a => a.h).join(' ');

// Programa un post en sus redes. Devuelve el estado que queda en p (programado / error) con aviso de lo que faltó.
async function programarPost(p, text, nets, ctx, now) {
  const r = await PUB.programar(p, text, nets, ctx, now);
  p.jobs = r.jobs;
  if (r.pend.length) { p.pend = r.pend; p.final = text; } else { delete p.pend; delete p.final; }
  const algo = Object.keys(r.jobs).length || r.pend.length;
  p.estado = algo ? 'programado' : 'error';
  const avisos = r.err.map(e => { const [n, ...m] = e.split(': '); return (NETS[n] || n) + ': ' + m.join(': '); });
  if (avisos.length) p.err = avisos.join(' · '); else delete p.err;
  if (r.pend.length) p.nota = r.pend.map(n => NETS[n]).join(' y ') + ': se carga en Buffer ' + Math.round(PUB.VENTANA() / 864e5) + ' días antes'; else delete p.nota;
}
async function aprobarMes(ym) {
  const m = await mes(ym); if (m.estado === 'aprobado') return m;
  const now = Date.now(), men = menciones(await aliados());
  const ctx = await PUB.contexto(IMG_NETS); // cuentas conectadas de cada proveedor, leídas una vez
  for (const p of m.posts) {
    if (p.off) { p.estado = 'omitido'; continue; }
    if (Date.parse(p.at) < now + 10 * 60e3) { p.estado = 'vencido'; continue; }
    // Si falta alguna red sigue con las demás y lo avisa en el post.
    try { await programarPost(p, men && !p.text.includes(men) ? p.text + '\n\n' + men : p.text, p.nets, ctx, now); }
    catch (e) { p.estado = 'error'; p.err = String(e.message || e); }
  }
  m.estado = 'aprobado'; m.aprobado = new Date().toISOString(); await guardar(m); return m;
}
async function cancelarMes(ym) {
  const m = await mes(ym);
  for (const p of m.posts) { if (p.estado === 'programado') await PUB.cancelar(p); if (p.estado !== 'publicado') { delete p.estado; delete p.job; delete p.jobs; delete p.pend; delete p.final; delete p.nota; } }
  m.estado = 'borrador'; await guardar(m); return m;
}
// Cron diario (api/_lib/fn/tareas.js): carga en Buffer los posts aprobados que entraron en la ventana de días.
async function empujarPendientes(simular) {
  const now = Date.now(), out = [];
  for (const ym of meses()) {
    const m = await mes(ym); if (m.estado !== 'aprobado') continue;
    const ps = m.posts.filter(p => p.pend && p.pend.length && Date.parse(p.at) - now <= PUB.VENTANA());
    if (!ps.length) continue;
    const ctx = simular ? null : await PUB.contexto(IMG_NETS);
    for (const p of ps) {
      out.push(p.day + ' ' + p.pend.join('+'));
      if (simular) continue;
      if (Date.parse(p.at) < now + 10 * 60e3) { p.err = [p.err, p.pend.map(n => NETS[n]).join(' y ') + ': no se llegó a cargar a tiempo'].filter(Boolean).join(' · '); delete p.pend; delete p.final; delete p.nota; continue; }
      const prev = p.jobs || {}, pend = p.pend, r = await PUB.programar({ ...p, jobs: prev }, p.final || p.text, pend, ctx, now);
      p.jobs = r.jobs;
      const fallas = r.err.map(e => { const [n, ...x] = e.split(': '); return (NETS[n] || n) + ': ' + x.join(': '); });
      if (fallas.length) p.err = [p.err, ...fallas].filter(Boolean).join(' · ');
      if (r.pend.length) p.pend = r.pend; else { delete p.pend; delete p.final; delete p.nota; }
    }
    if (!simular) await guardar(m);
  }
  return out;
}
async function editarPost(ym, i, text, nets, off) {
  const m = await mes(ym), p = m.posts[i]; if (!p) throw new Error('Post no encontrado');
  if (m.estado === 'aprobado') throw new Error('Cancelá la aprobación del mes para editar');
  if (text != null) p.text = String(text).slice(0, 2200);
  if (Array.isArray(nets)) p.nets = nets.filter(n => IMG_NETS.includes(n));
  p.off = !!off; await guardar(m); return m;
}
async function regenerarMes(ym) { const c = CAMPAIGNS[ym]; const m = { ym, name: c ? c.name : 'Rotación', draft: !!(c && c.draft), estado: 'borrador', posts: plan(ym), ver: PLAN_VER, tk: 1 }; await guardar(m); return m; }

module.exports = { aliados, guardarAliados, menciones, KEY, NETS, IMG_NETS, SELLER, CAMPAIGNS, meses, mes, plan, aprobarMes, cancelarMes, editarPost, regenerarMes, conectadas, estadoRedes, empujarPendientes, proveedores: () => PUB.resumen(IMG_NETS) };
