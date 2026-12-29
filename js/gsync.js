// ===== Google Agenda + Google Tarefas (só do planner para o Google) =====
// Cada categoria vira uma agenda no Google com a cor da categoria; sem categoria vai para "Planner".
// Os compromissos são enviados um a um (cada ocorrência), numa janela de 30 dias atrás a 180 dias à frente.
// Cada evento enviado leva uma marca privada (mps=1, k=chave, h=resumo) para o planner saber o que é dele.
var GS = {token:null, exp:0, busy:false, again:false, need:false, err:'', last:lsGet('mps:gsync:last', null), client:null, loading:null, t:null};
var GAPI = 'https://www.googleapis.com/';
var GSCOPE = 'https://www.googleapis.com/auth/calendar https://www.googleapis.com/auth/tasks';
var GTZ = (function(){ try{ return Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Sao_Paulo' }catch(e){ return 'America/Sao_Paulo' } })();
function gcfg(){ return cfg().gcal || {} }
function gOn(){ var g = gcfg(); return !!(g.on && g.clientId) }
function gHash(s){ var h = 5381; for(var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return h.toString(36) }

// ----- login (Google Identity Services) -----
function gLoadGis(){
  if(window.google && google.accounts && google.accounts.oauth2) return Promise.resolve();
  if(GS.loading) return GS.loading;
  GS.loading = new Promise(function(res, rej){ var s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = function(){ res() }; s.onerror = function(){ GS.loading = null; rej(new Error('Não consegui carregar o login do Google (sem internet?)')) }; document.head.appendChild(s) });
  return GS.loading;
}
function gTokenOk(){ return GS.token && Date.now() < GS.exp - 60000 }
// precisa de um toque da pessoa (o Google abre uma janelinha)
function gLogin(){
  var g = gcfg();
  return gLoadGis().then(function(){ return new Promise(function(res, rej){
    var c = google.accounts.oauth2.initTokenClient({client_id:g.clientId, scope:GSCOPE, callback:function(r){
      if(r && r.access_token){ GS.token = r.access_token; GS.exp = Date.now() + (+r.expires_in || 3600) * 1000; GS.need = false; GS.err = ''; gUI(); res() }
      else rej(new Error(r && r.error_description || 'O Google não autorizou'));
    }, error_callback:function(e){ rej(new Error(e && e.type === 'popup_closed' ? 'Janela do Google fechada antes de terminar' : 'Não consegui entrar no Google')) }});
    c.requestAccessToken({prompt:g.connected ? '' : 'consent'});
  }) });
}
async function gFetch(path, opt, tries){
  opt = opt || {}; tries = tries || 0;
  var r = await fetch(GAPI + path, {method:opt.method || 'GET', headers:Object.assign({Authorization:'Bearer ' + GS.token}, opt.body ? {'Content-Type':'application/json'} : {}), body:opt.body ? JSON.stringify(opt.body) : undefined});
  if(r.status === 401){ GS.token = null; GS.need = true; throw new Error('login') }
  if((r.status === 429 || r.status === 403 || r.status >= 500) && tries < 4){ var txt = r.status === 403 ? await r.clone().text() : ''; if(r.status !== 403 || /rateLimit|userRateLimit|quota/i.test(txt)){ await new Promise(function(z){ setTimeout(z, 800 * Math.pow(2, tries)) }); return gFetch(path, opt, tries + 1) } }
  if(r.status === 204) return null;
  if(r.status === 404 || r.status === 410){ var e404 = new Error('404'); e404.code = 404; throw e404 }
  if(!r.ok){ var m = ''; try{ m = (await r.json()).error.message }catch(e){} throw new Error(m || ('Google respondeu ' + r.status)) }
  return r.json();
}
async function gPool(items, n, fn){ var i = 0, errs = 0; async function w(){ while(i < items.length){ var it = items[i++]; try{ await fn(it) }catch(e){ if(e.message === 'login') throw e; errs++; console.warn(e) } } } var ws = []; for(var k = 0; k < Math.min(n, items.length); k++) ws.push(w()); await Promise.all(ws); return errs }

// ----- o que deveria estar no Google -----
function gWindow(){ var t = today(); return [addD(t, -30), addD(t, 180)] }
function gCalKey(o){ return o.cat && get('cat', o.cat) ? 'c:' + o.cat : 'none' }
function gCalSpec(key){ if(key === 'none') return {name:'Planner', color:'#6E4553'}; var c = get('cat', key.slice(2)); return {name:c.name, color:c.color || '#6E4553'} }
function gDT(k, m){ if(m >= 1440){ k = addD(k, 1); m = 0 } return k + 'T' + pad(Math.floor(m / 60)) + ':' + pad(m % 60) + ':00' }
function gEventBody(o){
  var b = {summary:o.title || '(sem título)', description:[TYPES[o.type] ? TYPES[o.type].n : '', o.subj ? subjName(o.subj) : '', o.notes || ''].filter(Boolean).join('\n'), transparency:o.allDay ? 'transparent' : 'opaque'};
  if(o.allDay){ b.start = {date:o.date}; b.end = {date:addD(o.date, 1)} }
  else { var e = Math.max(o.end || 0, (o.start || 0) + 15); b.start = {dateTime:gDT(o.date, o.start || 0), timeZone:GTZ}; b.end = {dateTime:gDT(o.date, e), timeZone:GTZ} }
  var h = gHash(JSON.stringify(b));
  b.extendedProperties = {private:{mps:'1', k:o.id + '_' + o.key, h:h}};
  return b;
}
function gDesired(){
  var w = gWindow(), by = {};
  occs(w[0], w[1], true).forEach(function(o){ var k = gCalKey(o); (by[k] = by[k] || []).push(gEventBody(o)) });
  return by;
}
function gContrast(hex){ var c = String(hex || '').replace('#', ''); if(c.length !== 6) return '#ffffff'; var r = parseInt(c.slice(0, 2), 16), g = parseInt(c.slice(2, 4), 16), b = parseInt(c.slice(4, 6), 16); return (r * 299 + g * 587 + b * 114) / 1000 > 150 ? '#2E3244' : '#ffffff' }

// ----- sincronizar -----
async function gSyncCalendars(){
  var want = gDesired();
  // agendas que o planner criou (marcadas na descrição com "mps:")
  var list = [], pt = '';
  do { var r = await gFetch('calendar/v3/users/me/calendarList?minAccessRole=owner&maxResults=250' + (pt ? '&pageToken=' + pt : '')); list = list.concat(r.items || []); pt = r.nextPageToken || '' } while(pt);
  var mine = {}; list.forEach(function(c){ var m = /^mps:(\S+)/.exec(c.description || ''); if(m) mine[m[1]] = c });
  // categorias em uso ganham agenda; nome e cor sempre iguais aos do planner
  var keys = Object.keys(want); Object.keys(mine).forEach(function(k){ if(keys.indexOf(k) < 0) keys.push(k) });
  var errs = [];
  for(var i = 0; i < keys.length; i++){ try{
    var k = keys[i], spec = (k === 'none' || get('cat', k.slice(2))) ? gCalSpec(k) : null, cal = mine[k];
    if(!spec){ want[k] = []; if(!cal) continue } // categoria apagada: esvazia a agenda (mas não apaga a agenda)
    if(!cal && (want[k] || []).length){
      var nc = await gFetch('calendar/v3/calendars', {method:'POST', body:{summary:spec.name, description:'mps:' + k + ' · criada pelo Planner', timeZone:GTZ}});
      cal = mine[k] = {id:nc.id, summary:spec.name, backgroundColor:''};
    }
    if(!cal) continue;
    if(spec && cal.summary !== spec.name) await gFetch('calendar/v3/calendars/' + encodeURIComponent(cal.id), {method:'PATCH', body:{summary:spec.name}});
    if(spec && String(cal.backgroundColor || '').toLowerCase() !== spec.color.toLowerCase()){
      // logo depois de criar, o Google às vezes ainda não colocou a agenda na lista: espera e tenta de novo
      for(var tc = 0; tc < 4; tc++){ try{ await gFetch('calendar/v3/users/me/calendarList/' + encodeURIComponent(cal.id) + '?colorRgbFormat=true', {method:'PATCH', body:{backgroundColor:spec.color, foregroundColor:gContrast(spec.color), selected:true}}); break }
        catch(e){ if(e.code !== 404) throw e; if(tc === 3) console.warn('cor fica para o próximo envio'); else await new Promise(function(z){ setTimeout(z, 1500 * (tc + 1)) }) } }
    }
    // o que já está lá
    var w = gWindow(), have = {}, ptok = '';
    do { var ev = await gFetch('calendar/v3/calendars/' + encodeURIComponent(cal.id) + '/events?privateExtendedProperty=mps%3D1&singleEvents=true&maxResults=2500&timeMin=' + encodeURIComponent(w[0] + 'T00:00:00Z') + '&timeMax=' + encodeURIComponent(addD(w[1], 2) + 'T00:00:00Z') + '&fields=items(id,extendedProperties),nextPageToken' + (ptok ? '&pageToken=' + ptok : ''));
      (ev.items || []).forEach(function(x){ var p = (x.extendedProperties || {}).private || {}; if(p.k){ if(have[p.k]) have['dup:' + x.id] = {id:x.id, dup:true}; else have[p.k] = {id:x.id, h:p.h} } }); ptok = ev.nextPageToken || '' } while(ptok);
    var ops = [], seen = {};
    (want[k] || []).forEach(function(b){ var key = b.extendedProperties.private.k, cur = have[key]; seen[key] = 1;
      if(!cur) ops.push({m:'POST', p:'', b:b}); else if(cur.h !== b.extendedProperties.private.h) ops.push({m:'PUT', p:'/' + cur.id, b:b}) });
    Object.keys(have).forEach(function(key){ if(!seen[key]) ops.push({m:'DELETE', p:'/' + have[key].id}) });
    var base = 'calendar/v3/calendars/' + encodeURIComponent(cal.id) + '/events';
    GS.prog = ops.length ? (GS.prog || 0) + ops.length : GS.prog;
    await gPool(ops, 4, async function(op){ try{ await gFetch(base + op.p, {method:op.m, body:op.b}) }catch(e){ if(e.code === 404 && op.m === 'PUT') await gFetch(base, {method:'POST', body:op.b}); else if(!(e.code === 404 && op.m === 'DELETE')) throw e } });
  }catch(e){ if(e.message === 'login') throw e; errs.push((spec ? spec.name : 'agenda') + ': ' + gMsg(e)) } }
  if(errs.length) throw new Error(errs.join(' · '));
}
async function gSyncTasks(){
  var lists = await gFetch('tasks/v1/users/@me/lists?maxResults=100'), tl = (lists.items || []).filter(function(l){ return l.title === 'Planner' })[0] || (lists.items || []).filter(function(l){ return l.title === 'My Personal Space' })[0];
  if(!tl) tl = await gFetch('tasks/v1/users/@me/lists', {method:'POST', body:{title:'Planner'}});
  else if(tl.title !== 'Planner') await gFetch('tasks/v1/users/@me/lists/' + tl.id, {method:'PATCH', body:{title:'Planner'}});
  var map = lsGet('mps:gsync:tasks', {}), have = {}, pt = '';
  do { var r = await gFetch('tasks/v1/lists/' + tl.id + '/tasks?showCompleted=true&showHidden=true&maxResults=100' + (pt ? '&pageToken=' + pt : '')); (r.items || []).forEach(function(x){ have[x.id] = x }); pt = r.nextPageToken || '' } while(pt);
  var cut = addD(today(), -30), ops = [], keep = {};
  all('task').forEach(function(t){
    if(t.done && (t.doneAt || '') < cut) return;
    var b = {title:t.title || '(sem título)', notes:[t.ttype || '', t.subj ? subjName(t.subj) : '', t.notes || ''].filter(Boolean).join(' · '), status:t.done ? 'completed' : 'needsAction'};
    if(t.due) b.due = t.due + 'T00:00:00.000Z';
    var h = gHash(JSON.stringify(b)), m = map[t.id]; keep[t.id] = 1;
    if(m && have[m.g]){ if(m.h !== h) ops.push({id:t.id, m:'PATCH', p:'/' + m.g, b:Object.assign({due:null}, b), h:h}) }
    else ops.push({id:t.id, m:'POST', p:'', b:b, h:h});
  });
  Object.keys(map).forEach(function(id){ if(!keep[id]){ if(have[map[id].g]) ops.push({id:id, m:'DELETE', p:'/' + map[id].g}); else delete map[id] } });
  await gPool(ops, 3, async function(op){
    var r = await gFetch('tasks/v1/lists/' + tl.id + '/tasks' + op.p, {method:op.m, body:op.b});
    if(op.m === 'DELETE') delete map[op.id]; else map[op.id] = {g:r.id, h:op.h};
  });
  lsSet('mps:gsync:tasks', map);
}
function gFp(){ return gHash(JSON.stringify([gWindow()[0], all('ev'), all('task'), all('cat')])) }
function gMsg(e){
  var m = String(e && e.message || e || '');
  if(/has not been used|is disabled|accessNotConfigured/i.test(m)) return /tasks/i.test(m) ? 'a Google Tasks API não está ativada no Google Cloud' : 'a Google Calendar API não está ativada no Google Cloud';
  if(/insufficient|scope/i.test(m)) return 'faltou permitir o acesso (desconecte e conecte de novo marcando Agenda e Tarefas)';
  if(/rate|quota|limit/i.test(m)) return 'o Google pediu para esperar um pouco (limite de uso); tente de novo em alguns minutos';
  if(/Failed to fetch|NetworkError|Load failed/i.test(m)) return 'sem internet no momento';
  if(m === '404') return 'o Google ainda não tinha preparado uma agenda nova; tente de novo';
  return m;
}
async function gSync(interactive){
  if(!gOn()) return;
  var fp = gFp(); if(!interactive && fp === lsGet('mps:gsync:fp', '') && !GS.err){ GS.need = false; gUI(); return }
  if(GS.busy){ GS.again = true; return }
  if(!gTokenOk()){ if(!interactive){ GS.need = true; gUI(); return } try{ await gLogin() }catch(e){ GS.err = e.message; gUI(); toast(e.message); return } }
  GS.busy = true; GS.err = ''; GS.prog = 0; gUI();
  try{
    var fails = [];
    try{ await gSyncCalendars() }catch(e){ if(e.message === 'login') throw e; fails.push('Agenda — ' + gMsg(e)) }
    try{ await gSyncTasks() }catch(e){ if(e.message === 'login') throw e; fails.push('Tarefas — ' + gMsg(e)) }
    if(fails.length) throw new Error(fails.join(' | '));
    GS.last = new Date().toISOString(); lsSet('mps:gsync:last', GS.last); lsSet('mps:gsync:fp', fp);
    if(!gcfg().connected){ var c = clone(cfg()); c.id = 'main'; c.gcal = Object.assign({}, c.gcal, {connected:true}); tx('Conectado ao Google', function(){ put('cfg', c) }, true) }
    if(interactive) toast('Enviado para o Google Agenda');
  }catch(e){ if(e.message === 'login'){ GS.need = true } else { GS.err = e.message; lsSet('mps:gsync:err', {m:e.message, at:new Date().toISOString()}); if(interactive) toast('Não deu para enviar tudo ao Google. Veja o motivo em Configurações.') } }
  GS.busy = false; gUI();
  if(GS.again){ GS.again = false; gSoon(1500) }
}
function gSoon(ms){ if(!gOn()) return; clearTimeout(GS.t); GS.t = setTimeout(function(){ gSync(false) }, ms == null ? 4000 : ms) }
// toda alteração salva no aparelho também agenda um envio ao Google
(function(){ var orig = saveLocal; saveLocal = function(){ orig.apply(this, arguments); gSoon() } })();
addEventListener('online', function(){ gSoon(1000) });
document.addEventListener('visibilitychange', function(){ if(document.visibilityState === 'visible') gSoon(1500) });

// ----- interface -----
function gStatusText(){
  if(!gOn()) return '';
  if(GS.busy) return 'Enviando ao Google…';
  if(GS.need) return 'Google: toque para enviar';
  if(GS.err) return 'Google: erro, toque para tentar';
  return GS.last ? 'Google em dia · ' + new Date(GS.last).toLocaleTimeString('pt-BR', {hour:'2-digit', minute:'2-digit'}) : 'Google: toque para enviar';
}
function gUI(){
  var el = $('#gsync'), txt = gStatusText();
  if(el){ el.hidden = !txt; el.querySelector('.lb').textContent = txt; el.querySelector('.dot').className = 'dot ' + (GS.busy ? 'busy' : GS.need || GS.err ? 'off' : '') }
  var pill = $('#gpill'); if(pill) pill.hidden = !(gOn() && (GS.need || GS.err) && route() !== 'painel' && !GS.busy);
  var st = $('[data-gstat]'); if(st) st.textContent = txt || 'Desconectado';
  var pb = $('.pn-tools [data-act=gsyncNow]'); if(pb && txt) pb.lastChild.textContent = txt;
}
ACT.gsyncNow = function(){ gSync(true) };
function gSettingsHtml(){
  var g = gcfg();
  return '<h3 style="font-size:18px;margin-top:8px">Google Agenda</h3>' +
    (gOn() ? '<p class="small muted" style="margin:0">Seus compromissos vão para o Google Agenda (uma agenda por categoria, com a cor dela) e as tarefas para o Google Tarefas, lista "Planner". Só do planner para o Google. <b data-gstat>' + esc(gStatusText()) + '</b></p>' + (GS.err ? '<p class="small" style="margin:0;color:var(--warn)">Motivo: ' + esc(GS.err) + '</p>' : '') + '<div class="row"><button type="button" class="btn sm" data-x="gnow">' + ic('repeat') + 'Enviar agora</button><button type="button" class="btn sm ghost" data-x="goff">Desconectar</button></div>'
      : '<p class="small muted" style="margin:0">Envie compromissos e tarefas automaticamente para o seu Google Agenda. Precisa de um "ID do cliente" do Google Cloud (passo a passo que a Claude te mandou).</p><div class="row" style="flex-wrap:nowrap;gap:8px"><input name="gclient" placeholder="ID do cliente (termina em .apps.googleusercontent.com)" value="' + esc(g.clientId || '') + '" autocomplete="off" style="flex:1;min-width:0"><button type="button" class="btn sm pri" data-x="gon">Conectar</button></div>');
}
function gBindSettings(md){
  var on = md.querySelector('[data-x=gon]'), off = md.querySelector('[data-x=goff]'), now = md.querySelector('[data-x=gnow]');
  if(on) on.onclick = function(){
    var id = (md.querySelector('[name=gclient]').value || '').trim();
    if(!/\.apps\.googleusercontent\.com$/.test(id)){ toast('Esse não parece um ID do cliente do Google. Ele termina em .apps.googleusercontent.com'); return }
    var c = clone(cfg()); c.id = 'main'; c.gcal = {clientId:id, on:true, connected:false}; tx('Google configurado', function(){ put('cfg', c) }, true);
    closeModal(md.parentNode); gSync(true);
  };
  if(off) off.onclick = function(){ if(GS.token && window.google && google.accounts) try{ google.accounts.oauth2.revoke(GS.token) }catch(e){} GS.token = null; GS.need = false; GS.err = '';
    var c = clone(cfg()); c.id = 'main'; c.gcal = Object.assign({}, c.gcal, {on:false, connected:false}); tx('Google desconectado (o que já foi enviado continua lá)', function(){ put('cfg', c) }); closeModal(md.parentNode); gUI() };
  if(now) now.onclick = function(){ gSync(true) };
}
document.addEventListener('DOMContentLoaded', function(){
  var s = $('#sync'); if(s && !$('#gsync')){ var b = document.createElement('button'); b.id = 'gsync'; b.className = 'sync gsync'; b.hidden = true; b.setAttribute('data-act', 'gsyncNow'); b.innerHTML = '<span class="dot"></span><span class="lb"></span>'; s.parentNode.insertBefore(b, s.nextSibling) }
  if(!$('#gpill')){ var p = document.createElement('button'); p.id = 'gpill'; p.hidden = true; p.setAttribute('data-act', 'gsyncNow'); p.innerHTML = ic('repeat') + 'Enviar ao Google'; document.body.appendChild(p) }
  setTimeout(gUI, 500);
});
