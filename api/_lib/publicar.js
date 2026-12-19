// Proveedores de publicación para el portal de redes (api/_lib/social.js).
// Cada red sale por el proveedor donde está conectada: Zernio (plan gratis: 2 cuentas, posts ilimitados)
// o Buffer (plan gratis: 3 canales, 10 posts en cola por canal). Si está en los dos, gana el preferido (DEF).
// TikTok solo sale por Buffer o Zernio. Upload-Post queda de respaldo si la red no está en ninguno de los dos.
//
// Vars Vercel: ZERNIO_API_KEY, BUFFER_API_KEY. Opcionales: BUFFER_ORG_ID (si hay más de una organización),
// BUFFER_DIAS (días de anticipación con que se cargan los posts en Buffer, default 10),
// REDES_PROVEEDOR para forzar la ruta, ej. "instagram:buffer,gmb:zernio" (si no, se elige sola por lo conectado).
const UP = 'uploadpost', ZE = 'zernio', BU = 'buffer';
const NOMBRE = { [ZE]: 'Zernio', [BU]: 'Buffer', [UP]: 'Upload-Post' };
const DEF = { instagram: ZE, facebook: ZE, linkedin: BU, gmb: BU, tiktok: BU };
const env = k => (process.env[k] || '').trim();
const key = prov => env({ [ZE]: 'ZERNIO_API_KEY', [BU]: 'BUFFER_API_KEY', [UP]: 'UPLOADPOST_API_KEY' }[prov]);
const VENTANA = () => (Number(env('BUFFER_DIAS')) || 10) * 864e5;

function forzadas() {
  const r = {};
  for (const par of env('REDES_PROVEEDOR').split(',')) { const [n, p] = par.split(':').map(x => (x || '').trim().toLowerCase()); if (n in DEF && [ZE, BU, UP].includes(p)) r[n] = p; }
  return r;
}
const UP_OK = n => n !== 'tiktok'; // Upload-Post gratis no publica en TikTok
// Proveedor sin mirar lo conectado: el forzado o el preferido si tiene clave; si no, el otro (Zernio/Buffer); si no, Upload-Post.
function proveedor(net) {
  const f = forzadas()[net]; if (f) return key(f) ? f : null;
  const pref = DEF[net], otro = pref === ZE ? BU : ZE;
  if (key(pref)) return pref; if (key(otro)) return otro; if (key(UP) && UP_OK(net)) return UP; return null;
}
const hayClave = () => !!(key(ZE) || key(BU) || key(UP));
async function json(r) { const t = await r.text(); try { return JSON.parse(t); } catch { return { message: t.slice(0, 200) }; } }
const msg = j => (j && (j.error && (j.error.message || j.error)) || j.message || '');

// ── Zernio (https://zernio.com/api/v1, Bearer) ──
const ZNET = { instagram: 'instagram', facebook: 'facebook', linkedin: 'linkedin', gmb: 'googlebusiness', tiktok: 'tiktok' };
async function z(path, method = 'GET', body) {
  const r = await fetch('https://zernio.com/api/v1/' + path, { method, headers: { Authorization: 'Bearer ' + key(ZE), 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const j = await json(r);
  if (!r.ok) throw new Error('Zernio: ' + (msg(j) || r.status));
  return j;
}
async function zCuentas() { // red → accountId
  const j = await z('accounts'), arr = j.accounts || j.data || (Array.isArray(j) ? j : []), out = {};
  for (const n of Object.keys(ZNET)) { const a = arr.find(x => String(x.platform || '').toLowerCase() === ZNET[n] && x.isActive !== false); if (a) out[n] = a._id || a.id; }
  return out;
}
async function zProgramar(nets, text, imgs, at, cuentas) {
  const platforms = nets.map(n => ({ platform: ZNET[n], accountId: cuentas[n], ...(n === 'gmb' ? { customMedia: imgs.slice(0, 1).map(url => ({ type: 'image', url })) } : {}) }));
  const j = await z('posts', 'POST', { content: text, scheduledFor: at, timezone: 'UTC', platforms, mediaItems: imgs.map(url => ({ type: 'image', url })) });
  const id = (j.post && (j.post._id || j.post.id)) || j._id || j.id;
  if (!id) throw new Error('Zernio no devolvió el id del post');
  return id;
}

// ── Buffer (GraphQL en https://api.buffer.com, Bearer) ──
const BNET = { instagram: 'instagram', facebook: 'facebook', linkedin: 'linkedin', gmb: 'googlebusiness', tiktok: 'tiktok' };
async function bq(query, variables) {
  const r = await fetch('https://api.buffer.com', { method: 'POST', headers: { Authorization: 'Bearer ' + key(BU), 'Content-Type': 'application/json' }, body: JSON.stringify({ query, variables }) });
  const j = await json(r);
  if (!r.ok || (j.errors && j.errors.length)) throw new Error('Buffer: ' + ((j.errors && j.errors[0] && j.errors[0].message) || msg(j) || r.status));
  return j.data || {};
}
async function bOrg() {
  if (env('BUFFER_ORG_ID')) return env('BUFFER_ORG_ID');
  const d = await bq('query { account { organizations { id } } }'), o = d.account && d.account.organizations && d.account.organizations[0];
  if (!o) throw new Error('Buffer: la cuenta no tiene organización');
  return o.id;
}
async function bCanales(org) { // red → channelId
  const d = await bq(`query { channels(input: { organizationId: ${JSON.stringify(org)} }) { id service name } }`), out = {};
  for (const n of Object.keys(BNET)) { const c = (d.channels || []).find(x => String(x.service || '').toLowerCase() === BNET[n]); if (c) out[n] = c.id; }
  return out;
}
async function bSubir(url, org) { // Buffer pide la imagen guardada en sus servidores: la descarga desde la URL pública
  const r = await fetch('https://uploads.buffer.com/uploads/url', { method: 'POST', headers: { Authorization: 'Bearer ' + key(BU), 'Content-Type': 'application/json', Prefer: 'wait=30' }, body: JSON.stringify({ url, metadata: { name: url.split('/').pop().split('?')[0], organizationId: org } }) });
  const j = await json(r);
  if (!r.ok || !j.id) throw new Error('Buffer (imagen): ' + (msg(j) || r.status));
  if (j.status === 'failed') throw new Error('Buffer no pudo procesar la imagen ' + url);
  return j.id;
}
const B_CREAR = `mutation CrearPost($input: CreatePostInput!) { createPost(input: $input) { __typename ... on PostActionSuccess { post { id } } ... on MutationError { message } } }`;
async function bProgramar(net, text, imgs, at, org, canal) {
  const fotos = net === 'gmb' ? imgs.slice(0, 1) : imgs, ids = [];
  for (const u of fotos) ids.push(await bSubir(u, org));
  const input = { channelId: canal, text: net === 'gmb' ? text.slice(0, 1500) : text, schedulingType: 'automatic', mode: 'customScheduled', dueAt: at, assets: ids.map(id => ({ image: { id } })) };
  if (net === 'gmb') input.metadata = { google: { type: 'whats_new' } };
  if (net === 'tiktok') { input.text = text.slice(0, 2200); input.metadata = { tiktok: { title: text.split('\n')[0].slice(0, 90) } }; } // TikTok: carrusel de fotos
  const d = await bq(B_CREAR, { input }), c = d.createPost || {};
  if (c.message || !c.post) throw new Error('Buffer: ' + (c.message || 'no devolvió el post'));
  return c.post.id;
}
async function bBorrar(id) {
  const d = await bq(`mutation Borrar($input: DeletePostInput!) { deletePost(input: $input) { __typename ... on MutationError { message } } }`, { input: { id } });
  if (d.deletePost && d.deletePost.message) throw new Error('Buffer: ' + d.deletePost.message);
}

// ── Upload-Post (respaldo, mismo flujo que antes) ──
const UP_NET = { instagram: 'instagram', facebook: 'facebook', linkedin: 'linkedin', gmb: 'google_business' };
const UP_USER = env('UPLOADPOST_USER') || 'wylco';
async function up(path, method, form) {
  const r = await fetch('https://api.upload-post.com/api/' + path, { method, headers: { Authorization: 'Apikey ' + key(UP) }, body: form });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.success === false) throw new Error(j.error || j.message || ('Upload-Post ' + r.status));
  return j;
}
async function upConectadas() {
  const j = await up('uploadposts/users', 'GET'), ps = j.profiles || j.users || [];
  const p = ps.find(x => x.username === UP_USER) || ps[0]; if (!p) return [];
  const sa = p.social_accounts || {};
  return Object.keys(UP_NET).filter(k => sa[UP_NET[k]] && (typeof sa[UP_NET[k]] !== 'object' || Object.keys(sa[UP_NET[k]]).length));
}
async function upProgramar(nets, text, imgs, at, ext) {
  const f = new FormData();
  f.append('user', UP_USER);
  for (const n of nets) f.append('platform[]', UP_NET[n]);
  for (const u of imgs) f.append('photos[]', u);
  f.append('title', text);
  f.append('scheduled_date', at);
  f.append('external_id', ext);
  if (env('UPLOADPOST_FB_PAGE')) f.append('facebook_page_id', env('UPLOADPOST_FB_PAGE'));
  if (env('UPLOADPOST_LI_PAGE')) f.append('target_linkedin_page_id', env('UPLOADPOST_LI_PAGE'));
  return (await up('upload_photos', 'POST', f)).job_id;
}

// ── Contexto: cuentas conectadas de cada proveedor, leídas una vez por operación ──
// ctx.prov[red] = proveedor que la publica (donde está conectada); ctx.con[red] = si está conectada.
async function contexto(nets) {
  const ctx = { con: {}, falla: {}, prov: {} }, f = forzadas();
  const leer = [ZE, BU, UP].filter(p => key(p) && (p !== UP || nets.some(n => UP_OK(n))));
  await Promise.all(leer.map(async p => {
    try {
      if (p === ZE) ctx.zCuentas = await zCuentas();
      if (p === BU) { ctx.org = await bOrg(); ctx.bCanales = await bCanales(ctx.org); }
      if (p === UP) ctx.upNets = await upConectadas();
    } catch (e) { ctx.falla[p] = String(e.message || e); }
  }));
  const tiene = (p, n) => !!key(p) && !ctx.falla[p] && (p === ZE ? !!(ctx.zCuentas || {})[n] : p === BU ? !!(ctx.bCanales || {})[n] : UP_OK(n) && (ctx.upNets || []).includes(n));
  for (const n of nets) {
    const pref = DEF[n], otro = pref === ZE ? BU : ZE;
    const p = f[n] || [pref, otro, UP].find(x => tiene(x, n)) || proveedor(n);
    ctx.prov[n] = p || null;
    ctx.con[n] = !!p && tiene(p, n);
  }
  return ctx;
}

// Estado para el portal: redes conectadas (null si no se pudo leer ningún proveedor) y quién publica cada una.
async function estado(nets) {
  if (!hayClave()) return { conn: null, provs: resumen(nets) };
  const ctx = await contexto(nets), usados = new Set(Object.values(ctx.prov).filter(Boolean));
  const provs = nets.map(n => ({ net: n, prov: ctx.prov[n], nombre: NOMBRE[ctx.prov[n]] || 'sin proveedor' }));
  if (usados.size && [...usados].every(p => ctx.falla[p])) return { conn: null, provs };
  return { conn: nets.filter(n => ctx.con[n]), provs };
}
async function conectadas(nets) { return (await estado(nets)).conn; }
function resumen(nets) { return nets.map(n => ({ net: n, prov: proveedor(n), nombre: NOMBRE[proveedor(n)] || 'sin proveedor' })); }

// Programa un post. Buffer solo recibe posts dentro de la ventana (su cola gratis es de 10 por canal);
// los demás quedan en p.pend y los carga el cron diario (empujar).
async function programar(p, text, nets, ctx, ahora = Date.now()) {
  const imgs = p.imgs || [p.img.split('?')[0]], jobs = p.jobs || {}, pend = [], err = [];
  const porProv = {};
  for (const n of nets) { const pr = (ctx.prov || {})[n] !== undefined ? ctx.prov[n] : proveedor(n); if (!pr) { err.push(n + ': sin proveedor'); continue; } if (ctx.falla[pr]) { err.push(n + ': ' + ctx.falla[pr]); continue; } if (!ctx.con[n]) { err.push(n + ': sin conectar en ' + NOMBRE[pr]); continue; } (porProv[pr] = porProv[pr] || []).push(n); }
  if (porProv[ZE]) { try { jobs.zernio = await zProgramar(porProv[ZE], text, imgs, p.at, ctx.zCuentas); } catch (e) { porProv[ZE].forEach(n => err.push(n + ': ' + e.message)); } }
  if (porProv[UP]) { try { jobs.uploadpost = await upProgramar(porProv[UP], text, imgs, p.at, 'k11-' + p.day + '-' + p.id); } catch (e) { porProv[UP].forEach(n => err.push(n + ': ' + e.message)); } }
  if (porProv[BU]) {
    jobs.buffer = jobs.buffer || {};
    for (const n of porProv[BU]) {
      if (Date.parse(p.at) - ahora > VENTANA()) { pend.push(n); continue; }
      try { jobs.buffer[n] = await bProgramar(n, text, imgs, p.at, ctx.org, ctx.bCanales[n]); } catch (e) { err.push(n + ': ' + e.message); }
    }
    if (!Object.keys(jobs.buffer).length) delete jobs.buffer;
  }
  return { jobs, pend, err };
}
async function cancelar(p) {
  const j = p.jobs || {};
  if (j.zernio) { try { await z('posts/' + j.zernio, 'DELETE'); } catch {} }
  for (const id of Object.values(j.buffer || {})) { try { await bBorrar(id); } catch {} }
  for (const id of [j.uploadpost, p.job].filter(Boolean)) { try { await up('uploadposts/schedule/' + id, 'DELETE'); } catch {} }
}

module.exports = { NOMBRE, proveedor, hayClave, contexto, estado, conectadas, resumen, programar, cancelar, VENTANA };
