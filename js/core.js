// ===== utilidades =====
var $ = function(s, r){ return (r||document).querySelector(s) };
var $$ = function(s, r){ return Array.prototype.slice.call((r||document).querySelectorAll(s)) };
function esc(v){ return String(v == null ? '' : v).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c] }) }
function uid(){ return Date.now().toString(36) + Math.random().toString(36).slice(2, 8) }
function clone(o){ return o == null ? o : JSON.parse(JSON.stringify(o)) }
function pad(n){ return (n < 10 ? '0' : '') + n }
function dk(d){ return d.getFullYear() + '-' + pad(d.getMonth()+1) + '-' + pad(d.getDate()) }
function pd(k){ var p = k.split('-'); return new Date(+p[0], +p[1]-1, +p[2]) }
function today(){ return dk(new Date()) }
function addD(k, n){ var d = pd(k); d.setDate(d.getDate() + n); return dk(d) }
function diffD(a, b){ return Math.round((pd(a) - pd(b)) / 864e5) }
function wday(k){ return pd(k).getDay() }
function wkStart(k){ var ws = cfg().weekStart == null ? 1 : cfg().weekStart; var w = wday(k); return addD(k, -((w - ws + 7) % 7)) }
function monthStart(k){ return k.slice(0, 8) + '01' }
function monthEnd(k){ var d = pd(monthStart(k)); d.setMonth(d.getMonth()+1); d.setDate(0); return dk(d) }
function addM(k, n){ var d = pd(monthStart(k)); d.setMonth(d.getMonth()+n); return dk(d) }
function hm(m){ m = Math.round(m); return pad(Math.floor(m/60) % 24 === 0 && m >= 1440 ? 24 : Math.floor(m/60)) + ':' + pad(m % 60) }
function toMin(s){ if(!s) return null; var p = s.split(':'); return +p[0]*60 + +p[1] }
function hrs(min){ var h = min/60; return (Math.round(h*10)/10).toLocaleString('pt-BR') + ' h' }
function durTxt(min){ var h = Math.floor(min/60), m = Math.round(min%60); return h ? (m ? h + 'h' + pad(m) : h + 'h') : m + 'min' }
var MESES = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
var DIAS = ['domingo','segunda-feira','terça-feira','quarta-feira','quinta-feira','sexta-feira','sábado'];
var DIA3 = ['dom','seg','ter','qua','qui','sex','sáb'];
var DIA1 = ['D','S','T','Q','Q','S','S'];
function fmtD(k, o){ var d = pd(k); o = o || {}; if(o.short) return pad(d.getDate()) + '/' + pad(d.getMonth()+1); var s = d.getDate() + ' de ' + MESES[d.getMonth()]; if(o.year || d.getFullYear() !== new Date().getFullYear()) s += ' de ' + d.getFullYear(); if(o.wd) s = DIAS[d.getDay()] + ', ' + s; return s }
function relD(k){ var n = diffD(k, today()); if(n === 0) return 'hoje'; if(n === 1) return 'amanhã'; if(n === -1) return 'ontem'; if(n > 1 && n < 7) return DIAS[wday(k)].split('-')[0]; return fmtD(k, {short:1}) }
function cap(s){ return s.charAt(0).toUpperCase() + s.slice(1) }

// ===== ícones (traço fino) =====
var IC = {
 home:'<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>',
 cal:'<rect x="3" y="4.5" width="18" height="16.5" rx="3"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/>',
 study:'<path d="M2 8.5 12 4l10 4.5-10 4.5z"/><path d="M6 10.5V16c0 1.5 2.7 3 6 3s6-1.5 6-3v-5.5"/><path d="M22 8.5V14"/>',
 habit:'<circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.8 2.8L16.5 9.5"/>',
 book:'<path d="M4 4.5A1.5 1.5 0 0 1 5.5 3H20v15H5.5A1.5 1.5 0 0 0 4 19.5z"/><path d="M4 19.5A1.5 1.5 0 0 0 5.5 21H20v-3"/>',
 spark:'<path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/><circle cx="12" cy="12" r="3"/>',
 pen:'<path d="M15.5 4.5l4 4L8 20H4v-4z"/><path d="M13.5 6.5l4 4"/>',
 plus:'<path d="M12 5v14M5 12h14"/>', x:'<path d="M6 6l12 12M18 6 6 18"/>', check:'<path d="m5 12.5 4.5 4.5L19 7.5"/>',
 left:'<path d="m15 5-7 7 7 7"/>', right:'<path d="m9 5 7 7-7 7"/>', undo:'<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
 trash:'<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>', edit:'<path d="M15.5 4.5l4 4L8 20H4v-4z"/>',
 filter:'<path d="M3 5h18l-7 8.5V19l-4 2v-7.5z"/>', repeat:'<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>',
 search:'<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>', upload:'<path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M5 15v4h14v-4"/>', star:'<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/>', more:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', bell:'<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 21h4"/>',
 film:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4M17 9h4M3 15h4M17 15h4"/>', down:'<path d="M12 4v12M6 11l6 6 6-6M5 21h14"/>', up:'<path d="M12 20V8M6 13l6-6 6 6M5 3h14"/>',
 tag:'<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8" r="1.2"/>', arrow:'<path d="M5 12h14M13 6l6 6-6 6"/>'
};
function ic(n, cls){ return '<svg class="i' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true">' + IC[n] + '</svg>' }

// ===== dados =====
var KINDS = ['cfg','ev','cat','subj','task','log','habit','book','media','cur','mycur','rem','note','wr','yr','rt','rtx','mov','meta','wish','alb','sav','prod'];
var S = {}; KINDS.forEach(function(k){ S[k] = new Map() });
var STORE = {mode:'loading', db:null, uid:null, loaded:{}, pending:0, error:null};
var LS_KEY = 'mps:data:v1';

function all(k){ return Array.from(S[k].values()) }
function get(k, id){ return S[k].get(id) }
function cfg(){ return S.cfg.get('main') || {} }

function lsGet(key, def){ try{ var v = localStorage.getItem(key); return v ? JSON.parse(v) : def }catch(e){ return def } }
function lsSet(key, v){ try{ localStorage.setItem(key, JSON.stringify(v)) }catch(e){} }

async function initStore(){
  var db = null, uidv = null;
  if(window.claude && typeof window.claude.use === 'function'){
    try{
      db = await window.claude.use('db');
      var u = await window.claude.use('user');
      uidv = u ? await u.id() : null;
    }catch(e){ db = null }
  }
  if(db && uidv){
    STORE.mode = 'remote'; STORE.db = db; STORE.uid = uidv;
    var timer = setTimeout(function(){ if(!allLoaded()){ STORE.slow = true; syncUI() } }, 10000);
    KINDS.forEach(function(k){
      colRef(k).onSnapshot(function(snap){
        var first = !STORE.loaded[k];
        if(first){
          snap.docs.forEach(function(d){ if(!busyKey(k, d.id)) S[k].set(d.id, Object.assign({}, d.data(), {id:d.id})) });
        } else {
          snap.docChanges().forEach(function(ch){
            var id = ch.doc.id; if(busyKey(k, id)) return;
            if(ch.type === 'removed') S[k].delete(id); else S[k].set(id, Object.assign({}, ch.doc.data(), {id:id}));
          });
        }
        if(!snap.metadata.fromCache) STORE.loaded[k] = 'full'; else if(!STORE.loaded[k]) STORE.loaded[k] = 'cache';
        if(allLoaded()){ clearTimeout(timer); STORE.slow = false }
        syncUI(); scheduleRender();
      }, function(err){ STORE.error = err && err.code; syncUI() });
    });
  } else {
    STORE.mode = 'local';
    var data = lsGet(LS_KEY, {});
    KINDS.forEach(function(k){ (data[k] || []).forEach(function(o){ S[k].set(o.id, o) }); STORE.loaded[k] = 'full' });
    syncUI(); scheduleRender();
  }
}
function allLoaded(){ return KINDS.every(function(k){ return STORE.loaded[k] === 'full' }) }
function anyLoaded(){ return KINDS.every(function(k){ return !!STORE.loaded[k] }) }
function colRef(k){ return STORE.db.doc('data/users/' + STORE.uid + '/' + k).collection('items') }

var pend = {}, busy = {};
function busyKey(k, id){ var key = k + '/' + id; return !!(busy[key] || pend[key]) }
function persist(k, id, val){
  if(STORE.mode === 'local'){ saveLocal(); return }
  if(STORE.mode !== 'remote') return;
  var key = k + '/' + id; pend[key] = {k:k, id:id, val:val};
  if(!busy[key]) flush(key);
}
async function flush(key){
  busy[key] = true; STORE.pending++; syncUI();
  while(pend[key]){
    var p = pend[key]; delete pend[key];
    var body = p.val ? clone(p.val) : null; if(body) delete body.id;
    for(var tries = 0; tries < 2; tries++){
      try{ if(body) await colRef(p.k).doc(p.id).set(body); else await colRef(p.k).doc(p.id).delete(); STORE.error = null; break }
      catch(e){
        var c = e && e.code;
        if(c === 'unavailable' && tries === 0){ await new Promise(function(r){ setTimeout(r, 600 + Math.random()*800) }); continue }
        STORE.error = c || 'erro';
        if(c === 'quota_exceeded') toast('Limite de armazenamento atingido. Exporte um backup e apague itens antigos.');
        else toast('Não foi possível salvar uma alteração (' + (c || 'erro') + ').');
        break;
      }
    }
  }
  busy[key] = false; STORE.pending--; syncUI();
}
var lsT = null;
function saveLocal(){ clearTimeout(lsT); lsT = setTimeout(function(){ var o = {}; KINDS.forEach(function(k){ o[k] = all(k) }); try{ localStorage.setItem(LS_KEY, JSON.stringify(o)) }catch(e){ toast('Não foi possível salvar: o armazenamento do navegador está cheio ou bloqueado. Exporte um backup.') } }, 200) }

// ===== transações e desfazer =====
var UNDO = [], CUR_TX = null;
function rawPut(k, obj){ if(obj){ S[k].set(obj.id, obj) } persist(k, obj.id, obj) }
function rawDel(k, id){ S[k].delete(id); persist(k, id, null) }
function rec(k, id, after){
  var before = S[k].has(id) ? clone(S[k].get(id)) : null;
  if(after){ after = clone(after); after.id = id; after.upd = Date.now(); S[k].set(id, after) } else S[k].delete(id);
  persist(k, id, after);
  if(CUR_TX) CUR_TX.ops.push({k:k, id:id, before:before, after:after});
}
function put(k, obj){ if(!obj.id) obj.id = uid(); var own = !CUR_TX; if(own) CUR_TX = {label:'', ops:[]}; rec(k, obj.id, obj); if(own) endTx(null, true); return obj }
function del(k, id){ var own = !CUR_TX; if(own) CUR_TX = {label:'', ops:[]}; rec(k, id, null); if(own) endTx(null, true) }
function tx(label, fn, quiet){
  var outer = CUR_TX; if(outer){ fn(); return }
  CUR_TX = {label:label, ops:[]};
  try{ fn() } finally { endTx(label, quiet) }
}
function endTx(label, quiet){
  var t = CUR_TX; CUR_TX = null;
  if(t && t.ops.length){ t.label = label || t.label; UNDO.push(t); if(UNDO.length > 80) UNDO.shift(); if(label && !quiet) toast(label, true); undoUI() }
  scheduleRender();
}
function undo(){
  var t = UNDO.pop(); if(!t){ toast('Nada para desfazer'); return }
  t.ops.slice().reverse().forEach(function(o){ if(o.before){ S[o.k].set(o.id, clone(o.before)); persist(o.k, o.id, clone(o.before)) } else { S[o.k].delete(o.id); persist(o.k, o.id, null) } });
  toast('Desfeito: ' + (t.label || 'última alteração').toLowerCase()); undoUI(); scheduleRender(true);
}
function undoUI(){ var b = $('#undoBtn'); if(b) b.disabled = !UNDO.length }
function setCfg(patch, label){ var c = Object.assign({}, cfg(), patch, {id:'main'}); tx(label || 'Configurações salvas', function(){ put('cfg', c) }, !label) }

// ===== render agendado =====
var renderPending = false, deferRender = false;
function scheduleRender(force){
  if(renderPending) return; renderPending = true;
  requestAnimationFrame(function(){
    renderPending = false;
    var a = document.activeElement;
    if(!force && a && $('#view').contains(a) && /INPUT|TEXTAREA|SELECT/.test(a.tagName) && a.type !== 'checkbox'){ deferRender = true; return }
    if(window.DRAG && DRAG.active){ deferRender = true; return }
    deferRender = false; renderView(); syncUI();
  });
}
document.addEventListener('focusout', function(){ if(deferRender) setTimeout(function(){ if(deferRender) scheduleRender() }, 50) });

function syncUI(){
  var el = $('#sync'); if(!el) return;
  var d = el.querySelector('.dot'), l = el.querySelector('.lb'), cls = '', txt = '';
  if(STORE.mode === 'loading'){ cls = 'busy'; txt = 'Conectando…' }
  else if(STORE.mode === 'local'){ cls = window.MPS_PWA ? '' : 'off'; txt = window.MPS_PWA ? 'Salvo neste aparelho' : 'Só neste aparelho' }
  else if(STORE.error){ cls = 'off'; txt = 'Erro ao sincronizar' }
  else if(STORE.pending){ cls = 'busy'; txt = 'Salvando…' }
  else if(!allLoaded()){ cls = 'busy'; txt = STORE.slow ? 'Sem conexão — dados podem estar desatualizados' : 'Sincronizando…' }
  else { txt = 'Sincronizado' }
  d.className = 'dot ' + cls; l.textContent = txt; el.title = txt;
  var b = $('#banner');
  if(b){
    var msg = (STORE.mode === 'local' && !window.MPS_PWA) ? 'Você está no modo local: os dados ficam só neste navegador. Entre na sua conta Claude para salvar e sincronizar entre aparelhos.' : (STORE.slow && !allLoaded() ? 'Não foi possível falar com o servidor ainda. Você pode ver o que já estava salvo; as mudanças serão enviadas quando a conexão voltar.' : '');
    if(b.dataset.m !== msg){ b.dataset.m = msg; b.innerHTML = msg ? '<div class="banner">' + esc(msg) + '</div>' : '' }
  }
}

// ===== toast =====
var toastT = null;
function toast(msg, withUndo){
  var l = $('#toast'); if(l) l.remove();
  var t = document.createElement('div'); t.className = 'toast'; t.id = 'toast'; t.setAttribute('role','status');
  t.innerHTML = '<span>' + esc(msg) + '</span>' + (withUndo ? '<button type="button">Desfazer</button>' : '');
  if(withUndo) t.querySelector('button').onclick = function(){ t.remove(); undo() };
  document.body.appendChild(t); clearTimeout(toastT); toastT = setTimeout(function(){ t.remove() }, withUndo ? 6000 : 3500);
}

// ===== modais =====
var MODALS = [];
function modal(html, opts){
  opts = opts || {};
  var ov = document.createElement('div'); ov.className = 'ov';
  ov.innerHTML = '<div class="md' + (opts.wide ? ' wide' : '') + '" role="dialog" aria-modal="true">' + html + '</div>';
  $('#layer').appendChild(ov); MODALS.push(ov);
  var md = ov.firstChild;
  ov.addEventListener('pointerdown', function(e){ ov._down = e.target === ov });
  ov.addEventListener('click', function(e){ if(e.target === ov && ov._down) closeModal(ov) });
  $$('[data-close]', md).forEach(function(b){ b.onclick = function(){ closeModal(ov) } });
  var f = md.querySelector('input:not([type=checkbox]):not([type=hidden]),textarea,select');
  if(f && !opts.nofocus && matchMedia('(pointer:fine)').matches) setTimeout(function(){ f.focus() }, 30);
  ov.close = function(){ closeModal(ov) };
  if(opts.onClose) ov._onClose = opts.onClose;
  return md;
}
function closeModal(ov){ ov = ov || MODALS[MODALS.length-1]; if(!ov) return; MODALS = MODALS.filter(function(m){ return m !== ov }); ov.remove(); if(ov._onClose) ov._onClose(); if(deferRender) scheduleRender() }
document.addEventListener('keydown', function(e){
  if(e.key === 'Escape' && MODALS.length){ closeModal(); return }
  if((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey){
    var a = document.activeElement; if(a && /INPUT|TEXTAREA/.test(a.tagName)) return;
    e.preventDefault(); undo();
  }
});
function ask(title, text, buttons){
  return new Promise(function(res){
    var md = modal('<h2>' + esc(title) + '</h2>' + (text ? '<p class="muted" style="margin-top:-6px">' + esc(text) + '</p>' : '') + '<div class="acts" style="flex-direction:column;align-items:stretch">' + buttons.map(function(b, i){ return '<button type="button" class="btn ' + (b.cls || '') + '" data-i="' + i + '">' + esc(b.label) + '</button>' }).join('') + '<button type="button" class="btn ghost" data-i="-1">Cancelar</button></div>', {nofocus:true, onClose:function(){ res(null) }});
    $$('[data-i]', md).forEach(function(b){ b.onclick = function(){ var i = +b.dataset.i; var ov = md.parentNode; ov._onClose = null; closeModal(ov); res(i < 0 ? null : buttons[i].value) } });
  });
}
function confirmDel(what){ return ask('Excluir ' + what + '?', 'Você pode desfazer logo em seguida.', [{label:'Excluir', value:true, cls:'dng'}]) }
function fv(md, name){ var e = md.querySelector('[name="' + name + '"]'); if(!e) return null; if(e.type === 'checkbox') return e.checked; return e.value.trim() }

// paleta de cores para categorias e matérias
var PAL = ['#4A2F37','#6E4553','#8C5E6B','#C49AA5','#F2CFD5','#D6B1BB','#CFDBE7','#9EBDB8','#E0DABA','#C6C5DD','#EEE3DF','#9CABC8','#8E89A3','#2F1A2B'];
function palHtml(cur){ return '<div class="pal" data-pal>' + PAL.map(function(c){ return '<button type="button" style="--c:' + c + '" data-c="' + c + '" class="' + (c === cur ? 'on' : '') + '" aria-label="Cor ' + c + '"></button>' }).join('') + '<input type="color" value="' + esc(cur || PAL[0]) + '" aria-label="Outra cor"></div>' }
function bindPal(md, onPick){
  var box = md.querySelector('[data-pal]'); if(!box) return;
  var inp = box.querySelector('input');
  $$('button', box).forEach(function(b){ b.onclick = function(){ $$('button', box).forEach(function(x){ x.classList.remove('on') }); b.classList.add('on'); inp.value = b.dataset.c; if(onPick) onPick(b.dataset.c) } });
  inp.oninput = function(){ $$('button', box).forEach(function(x){ x.classList.remove('on') }); if(onPick) onPick(inp.value) };
  box.val = function(){ return inp.value };
}
var STARP = '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/>';
// estrela com preenchimento parcial (f de 0 a 1): permite meia estrela
function starIcon(f, small){ return '<span class="st5' + (small ? ' s' : '') + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + STARP + '</svg><span class="st5f" style="width:' + Math.round(f * 100) + '%"><svg viewBox="0 0 24 24" aria-hidden="true">' + STARP + '</svg></span></span>' }
function starFill(n, i){ return Math.max(0, Math.min(1, (+n || 0) - i + 1)) }
function starsHtml(n, name, half){ n = +n || 0; var s = '<div class="stars" data-stars="' + (name || 'rating') + '" data-v="' + n + '" data-half="' + (half ? 1 : 0) + '" role="group" aria-label="Nota">'; for(var i = 1; i <= 5; i++) s += '<button type="button" data-s="' + i + '" aria-label="' + i + ' estrela' + (i > 1 ? 's' : '') + (half ? ' (toque na metade esquerda para meia estrela)' : '') + '">' + starIcon(starFill(n, i)) + '</button>'; return s + '<span class="stv">' + (n ? n.toLocaleString('pt-BR') : '') + '</span></div>' }
function bindStars(md){ $$('[data-stars]', md).forEach(function(box){ var half = box.dataset.half === '1';
  var paint = function(v){ box.dataset.v = v; $$('button', box).forEach(function(x){ x.querySelector('.st5f').style.width = Math.round(starFill(v, +x.dataset.s) * 100) + '%' }); var l = box.querySelector('.stv'); if(l) l.textContent = v ? v.toLocaleString('pt-BR') : '' };
  $$('button', box).forEach(function(b){ b.onclick = function(e){ var v = +b.dataset.s; if(half && e.clientX){ var r = b.getBoundingClientRect(); if(e.clientX - r.left < r.width / 2) v -= .5 } if(+box.dataset.v === v) v = 0; paint(v) } });
  box.addEventListener('keydown', function(e){ var st = half ? .5 : 1, v = +box.dataset.v; if(e.key === 'ArrowRight' || e.key === 'ArrowUp'){ e.preventDefault(); paint(Math.min(5, v + st)) } else if(e.key === 'ArrowLeft' || e.key === 'ArrowDown'){ e.preventDefault(); paint(Math.max(0, v - st)) } });
}) }
function starsShow(n, big){ n = +n || 0; if(!n) return ''; var s = ''; for(var i = 1; i <= 5; i++) s += starIcon(starFill(n, i), !big); return '<span class="sts" role="img" aria-label="' + n.toLocaleString('pt-BR') + ' de 5 estrelas">' + s + '</span>' }

// matérias e categorias
function subjects(){ return all('subj').sort(function(a, b){ return (a.ord || 0) - (b.ord || 0) || a.name.localeCompare(b.name) }) }
function subjName(id){ var s = get('subj', id); return s ? s.name : '' }
function subjOpts(sel, none){ return '<option value="">' + (none || 'Sem matéria') + '</option>' + subjects().map(function(s){ return '<option value="' + esc(s.id) + '"' + (s.id === sel ? ' selected' : '') + '>' + esc(s.name) + '</option>' }).join('') }
function cats(){ return all('cat').sort(function(a, b){ return a.name.localeCompare(b.name) }) }
var DEFAULT_SUBJ = ['Matemática','Física','Química','Biologia','História','Geografia','Filosofia','Sociologia','Português','Literatura','Redação','Inglês/Espanhol'];
