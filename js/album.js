// ===== álbum de fotos (caderno com colagem e adesivos) =====
// As fotos ficam no IndexedDB do aparelho (cabe muito mais que no localStorage);
// as páginas (posição de cada foto e adesivo) ficam junto com o resto dos dados.
var STK = []; for(var si = 1; si <= 38; si++) STK.push('t' + pad(si));
var AL = {pg:0, edit:false, sel:null, place:null, target:null, ink:false, tool:'pen', color:'#4A2F37', size:2.5, pen:false};
var INKC = [['#4A2F37','marrom'],['#8C5E6B','malva'],['#C98A9B','rosa'],['#FFFFFF','branco'],['#7C9A7E','verde']], INKS = [[1.5,'fina'],[2.5,'média'],[5,'grossa']];
var PHURL = {}, PH = {db:null};

function phDb(){
  if(!PH.db) PH.db = new Promise(function(res, rej){ var r = indexedDB.open('planner-fotos', 1); r.onupgradeneeded = function(){ r.result.createObjectStore('p') }; r.onsuccess = function(){ res(r.result) }; r.onerror = function(){ rej(r.error) } });
  return PH.db;
}
function phReq(mode, fn){ return phDb().then(function(db){ return new Promise(function(res, rej){ var t = db.transaction('p', mode), st = t.objectStore('p'), out = fn(st); t.oncomplete = function(){ res(out && out.result) }; t.onerror = function(){ rej(t.error) } }) }) }
function phPut(id, blob){ return phReq('readwrite', function(st){ st.put(blob, id) }) }
function phGet(id){ return phReq('readonly', function(st){ return st.get(id) }) }
function phDel(id){ return phReq('readwrite', function(st){ st.delete(id) }) }
function phKeys(){ return phReq('readonly', function(st){ return st.getAllKeys() }) }
function phUrl(id){
  if(PHURL[id]) return Promise.resolve(PHURL[id]);
  return phGet(id).then(function(b){ if(!b) return null; PHURL[id] = URL.createObjectURL(b); return PHURL[id] });
}
function fillPhotos(root){ $$('img[data-ph]', root).forEach(function(im){ if(im.getAttribute('src')) return; phUrl(im.dataset.ph).then(function(u){ if(u) im.src = u; else im.closest('.ali').classList.add('miss') }) }) }
// fotos que não estão em nenhuma página (apagadas antes do último recarregamento) saem do aparelho
function phGc(){ var used = {}; all('alb').forEach(function(p){ (p.items || []).forEach(function(it){ if(it.ph) used[it.ph] = 1 }) }); phKeys().then(function(ks){ (ks || []).forEach(function(k){ if(!used[k]) phDel(k) }) }).catch(function(){}) }
setTimeout(function(){ if(anyLoaded()) phGc() }, 8000);

function albPages(){ return all('alb').sort(function(a, b){ return (a.n || 0) - (b.n || 0) }) }
function perView(){ return innerWidth >= 900 && innerWidth > innerHeight * .9 ? 2 : 1 }

function itemHtml(it, i){
  var st = 'left:' + it.x + '%;top:' + it.y + '%;width:' + it.w + '%;z-index:' + (10 + (it.z || i));
  var sel = AL.edit && AL.sel && AL.sel.i === i;
  var inner = it.t === 'p' ? '<div class="pf" style="aspect-ratio:' + (1 / (it.ar || .75)) + '"><img data-ph="' + esc(it.ph) + '" src="' + (PHURL[it.ph] || '') + '" alt="Foto"></div><span class="tape"></span>'
    : '<img src="img/st/' + esc(it.s) + '.png" alt="" draggable="false">';
  return '<div class="ali ' + (it.t === 'p' ? 'ph' : 'sk') + (sel ? ' sel' : '') + '" style="' + st + '" data-i="' + i + '">' + inner + (sel ? '<span class="rz" data-rz aria-hidden="true"></span>' : '') + '</div>';
}
function inkD(pts){ if(!pts.length) return ''; if(pts.length < 3) return 'M' + pts[0][0] + ' ' + pts[0][1] + ' L' + pts.map(function(q){ return q[0] + ' ' + q[1] }).join(' L') + (pts.length === 1 ? ' l0.1 0' : '');
  var d = 'M' + pts[0][0] + ' ' + pts[0][1]; for(var i = 1; i < pts.length - 1; i++){ var mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2; d += ' Q' + pts[i][0] + ' ' + pts[i][1] + ' ' + mx.toFixed(1) + ' ' + my.toFixed(1) } var l = pts[pts.length - 1]; return d + ' L' + l[0] + ' ' + l[1] }
function inkPath(k){ return '<path d="' + inkD(k.p) + '" stroke="' + esc(k.c) + '" stroke-width="' + k.w + '"/>' }
function pageHtml(p, side){
  if(!p) return '<div class="alp blank ' + side + '"><button class="btn" data-act="albNewPage">' + ic('plus') + 'Nova página</button></div>';
  return '<div class="alp ' + side + (AL.place ? ' placing' : '') + '" data-pg="' + esc(p.id) + '">' +
    '<input class="alt" data-title value="' + esc(p.title || '') + '" placeholder="título da página" maxlength="60" enterkeyhint="done" aria-label="Título da página">' +
    (p.items || []).map(itemHtml).join('') +
    '<svg class="ink" viewBox="0 0 300 400" preserveAspectRatio="none" aria-hidden="true">' + (p.ink || []).map(inkPath).join('') + '</svg>' +
    '<div class="aln">' + (albPages().indexOf(p) + 1) + '</div></div>';
}

function renderAlbum(v){
  var pages = albPages(), n = perView();
  if(!pages.length){
    v.innerHTML = '<div class="alb-empty pn-card"><img src="img/album.jpg" alt=""><h2 class="pn-t">seu álbum ainda está em branco</h2><p class="muted">Coloque aqui as fotos da galeria, como uma colagem. Elas ficam guardadas neste aparelho em tamanho menor, então dá para apagar da galeria depois (faça backup de vez em quando).</p><button class="btn pri" data-act="albStart">' + ic('plus') + 'Começar meu álbum</button></div>';
    return;
  }
  AL.pg = Math.max(0, Math.min(AL.pg, pages.length - 1)); if(n === 2) AL.pg -= AL.pg % 2;
  var L = pages[AL.pg], R = n === 2 ? pages[AL.pg + 1] : null;
  if(!AL.target || [L && L.id, R && R.id].indexOf(AL.target) < 0) AL.target = L.id;
  v.innerHTML = '<div class="alb' + (AL.edit ? ' editing' : '') + '">' +
    '<div class="row alb-bar"><button class="btn pri" data-act="albAddPh">' + ic('upload') + 'Adicionar fotos da galeria</button><button class="btn" data-act="albNewPage">' + ic('plus') + 'Nova página</button>' +
      '<button class="btn' + (AL.ink ? ' on' : '') + '" data-act="albInk">' + ic('pen') + (AL.ink ? 'Pronto' : 'Escrever') + '</button>' + '<button class="btn' + (AL.edit ? ' on' : '') + '" data-act="albEdit">' + ic(AL.edit ? 'check' : 'edit') + (AL.edit ? 'Pronto' : 'Editar página') + '</button><span class="grow"></span>' +
      '<button class="btn ic" data-act="albGo" data-n="-1" aria-label="Página anterior"' + (AL.pg > 0 ? '' : ' disabled') + '>' + ic('left') + '</button><span class="small muted">' + (AL.pg + 1) + (R ? '–' + (AL.pg + 2) : '') + ' de ' + pages.length + '</span><button class="btn ic" data-act="albGo" data-n="1" aria-label="Próxima página"' + (AL.pg + n < pages.length ? '' : ' disabled') + '>' + ic('right') + '</button>' +
      '<button class="btn ic ghost" data-act="albMore" aria-label="Mais opções do álbum">' + ic('more') + '</button></div>' +
    '<div class="book n' + n + '">' + pageHtml(L, 'l') + (n === 2 ? pageHtml(R, 'r') : '') + '</div>' +
    '<div class="tray pn-card">' + trayHtml() + '</div>' +
    '<input type="file" accept="image/*" multiple hidden data-phin></div>';
  fillPhotos(v); bindAlbum(v);
}

function trayHtml(){
  var sel = AL.edit && AL.sel;
  if(AL.ink) return '<span class="lab">caneta</span>' + INKC.map(function(c){ return '<button class="inkc' + (AL.tool === 'pen' && AL.color === c[0] ? ' on' : '') + '" style="--c:' + c[0] + '" data-act="inkC" data-c="' + c[0] + '" aria-label="Cor ' + c[1] + '"></button>' }).join('') +
    '<span class="vsep"></span>' + INKS.map(function(z){ return '<button class="inks' + (AL.tool === 'pen' && AL.size === z[0] ? ' on' : '') + '" data-act="inkS" data-s="' + z[0] + '" aria-label="Traço ' + z[1] + '"><i style="width:' + (z[0] * 3 + 2) + 'px;height:' + (z[0] * 3 + 2) + 'px"></i></button>' }).join('') +
    '<span class="vsep"></span><button class="btn sm' + (AL.tool === 'erase' ? ' on' : '') + '" data-act="inkErase">Borracha</button><button class="btn sm ghost" data-act="inkClear">Apagar tudo</button><span class="grow small muted">' + (AL.pen ? 'A mão pode ficar apoiada na tela: só a caneta escreve.' : 'Escreva com a caneta ou com o dedo.') + '</span>';
  return AL.place ? '<span class="grow">Toque no lugar da página onde quer colar o adesivo.</span><button class="btn" data-act="albCancel">Cancelar</button>'
    : sel ? '<span class="grow">Arraste para mover. A bolinha do canto muda o tamanho.</span><button class="btn sm" data-act="albSz" data-n="-1">Menor</button><button class="btn sm" data-act="albSz" data-n="1">Maior</button><button class="btn sm" data-act="albFront">Para a frente</button><button class="btn sm dng" data-act="albDelItem">' + ic('trash') + 'Tirar</button>'
    : '<span class="lab">adesivos</span><div class="stk-row">' + STK.map(function(s){ return '<button class="stk" data-act="albStk" data-s="' + s + '" aria-label="Adesivo"><img src="img/st/' + s + '.png" alt="" loading="lazy"></button>' }).join('') + '</div>';
}
function savePage(p, label){ tx(label || '', function(){ put('alb', p) }, true) }
function pageById(id){ return get('alb', id) }

function bindAlbum(v){
  var fin = $('[data-phin]', v); if(fin) fin.onchange = function(){ var fs = Array.from(fin.files || []); fin.value = ''; if(fs.length) addPhotos(fs) };
  $$('[data-title]', v).forEach(function(el){ el.onchange = el.onblur = function(){ var p = clone(pageById(el.closest('.alp').dataset.pg)); var t = el.value.trim().slice(0, 60); if(t !== (p.title || '')){ p.title = t; savePage(p) } }; el.onkeydown = function(e){ if(e.key === 'Enter'){ e.preventDefault(); el.blur() } } });
  $$('.alp[data-pg]', v).forEach(function(pg){
    pg.addEventListener('pointerdown', function(e){ AL.target = pg.dataset.pg;
      if(e.target.closest('[data-title]')) return;
      if(e.pointerType === 'pen') AL.pen = true;
      if(!AL.place && !AL.edit && (AL.ink || e.pointerType === 'pen')){ if(AL.ink && AL.pen && e.pointerType === 'touch') return; e.preventDefault(); inkStroke(e, pg); return }
      if(AL.place){ e.preventDefault(); var r = pg.getBoundingClientRect(), w = 20, x = (e.clientX - r.left) / r.width * 100 - w / 2, y = (e.clientY - r.top) / r.height * 100 - w * r.width / r.height / 2;
        var p = clone(pageById(pg.dataset.pg)); p.items = p.items || []; p.items.push({t:'s', s:AL.place, x:clamp(x, -5, 95), y:clamp(y, -5, 95), w:w, z:p.items.length}); AL.place = null; savePage(p, 'Adesivo colado'); return }
      var el = e.target.closest('.ali');
      if(!AL.edit){ if(el) longPress(e, pg, +el.dataset.i); return }
      if(e.target.closest('[data-title]')) return;
      if(!el){ if(AL.sel){ AL.sel = null; scheduleRender(true) } return }
      e.preventDefault(); var i = +el.dataset.i;
      if(!AL.sel || AL.sel.pg !== pg.dataset.pg || AL.sel.i !== i){ AL.sel = {pg:pg.dataset.pg, i:i}; $$('.ali.sel', v).forEach(function(x){ x.classList.remove('sel'); var h = x.querySelector('[data-rz]'); if(h) h.remove() }); el.classList.add('sel'); el.insertAdjacentHTML('beforeend', '<span class="rz" data-rz aria-hidden="true"></span>'); refreshTray() }
      dragItem(e, pg, el, i, !!e.target.closest('[data-rz]'));
    });
  });
}
function inkStroke(e, pg){
  var r = pg.getBoundingClientRect(), svg = pg.querySelector('.ink'), erase = AL.tool === 'erase' || (e.buttons & 32), pts = [], path = null, p = clone(pageById(pg.dataset.pg)), gone = false;
  p.ink = p.ink || [];
  function pt(ev){ return [Math.round((ev.clientX - r.left) / r.width * 3000) / 10, Math.round((ev.clientY - r.top) / r.height * 4000) / 10] }
  function rub(q){ var n = p.ink.length; p.ink = p.ink.filter(function(k){ return !k.p.some(function(a){ return Math.abs(a[0] - q[0]) < 6 + k.w && Math.abs(a[1] - q[1]) < 6 + k.w }) }); if(p.ink.length !== n){ gone = true; svg.innerHTML = p.ink.map(inkPath).join('') } }
  if(erase) rub(pt(e)); else { pts.push(pt(e)); path = document.createElementNS('http://www.w3.org/2000/svg', 'path'); path.setAttribute('stroke', AL.color); path.setAttribute('stroke-width', AL.size); svg.appendChild(path); path.setAttribute('d', inkD(pts)) }
  try{ pg.setPointerCapture(e.pointerId) }catch(_){}
  function mv(ev){ if(ev.pointerId !== e.pointerId) return; var evs = ev.getCoalescedEvents ? ev.getCoalescedEvents() : [ev]; (evs.length ? evs : [ev]).forEach(function(x){ var q = pt(x);
    if(erase){ rub(q); return } var l = pts[pts.length - 1]; if(Math.abs(q[0] - l[0]) + Math.abs(q[1] - l[1]) >= .8) pts.push(q) }); if(!erase) path.setAttribute('d', inkD(pts)) }
  function up(ev){ if(ev.pointerId !== e.pointerId) return; pg.removeEventListener('pointermove', mv); pg.removeEventListener('pointerup', up); pg.removeEventListener('pointercancel', up);
    if(erase){ if(gone) savePage(p, 'Apagado') } else { p.ink.push({c:AL.color, w:AL.size, p:pts}); savePage(p) } }
  pg.addEventListener('pointermove', mv); pg.addEventListener('pointerup', up); pg.addEventListener('pointercancel', up);
}
ACT.albInk = function(){ AL.ink = !AL.ink; AL.edit = false; AL.sel = null; AL.place = null; if(AL.ink && AL.tool === 'erase') AL.tool = 'pen'; scheduleRender(true); setTimeout(function(){ var t = $('.tray'); if(t && t.scrollIntoView) t.scrollIntoView({block:'nearest', behavior:'smooth'}); if(AL.ink) toast('Caneta pronta: escolha a cor e escreva na folha') }, 80) };
ACT.inkC = function(b){ AL.color = b.dataset.c; AL.tool = 'pen'; refreshTray() };
ACT.inkS = function(b){ AL.size = +b.dataset.s; AL.tool = 'pen'; refreshTray() };
ACT.inkErase = function(){ AL.tool = AL.tool === 'erase' ? 'pen' : 'erase'; refreshTray() };
ACT.inkClear = async function(){ var p = pageById(AL.target); if(!p || !(p.ink || []).length) return; if(!await ask('Apagar todos os desenhos desta página?', 'Fotos e adesivos ficam. Dá para desfazer.', [{label:'Apagar desenhos', value:true, cls:'dng'}])) return; var q = clone(p); q.ink = []; tx('Desenhos apagados', function(){ put('alb', q) }) };
function clamp(v, a, b){ return Math.max(a, Math.min(b, v)) }
function refreshTray(){ var t = $('.tray'); if(t) t.innerHTML = trayHtml() }
function dragItem(e, pg, el, i, resize){
  var r = pg.getBoundingClientRect(), p = clone(pageById(pg.dataset.pg)), it = p.items[i], sx = e.clientX, sy = e.clientY, ox = it.x, oy = it.y, ow = it.w, moved = false;
  try{ el.setPointerCapture(e.pointerId) }catch(_){}
  function mv(ev){ var dx = (ev.clientX - sx) / r.width * 100, dy = (ev.clientY - sy) / r.height * 100; if(Math.abs(dx) + Math.abs(dy) > .4) moved = true;
    if(resize){ it.w = clamp(ow + dx, 6, 100); el.style.width = it.w + '%' } else { it.x = clamp(ox + dx, -it.w / 2, 100 - it.w / 2); it.y = clamp(oy + dy, -5, 95); el.style.left = it.x + '%'; el.style.top = it.y + '%' } }
  function up(){ el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); if(moved) savePage(p) }
  el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
}
function longPress(e, pg, i){
  var sx = e.clientX, sy = e.clientY, done = false;
  var t = setTimeout(function(){ done = true; off(); var p = pageById(pg.dataset.pg), it = p && p.items[i]; if(!it) return;
    ask(it.t === 'p' ? 'Tirar esta foto da página?' : 'Tirar este adesivo?', 'Dá para desfazer logo depois.', [{label:'Tirar', value:true, cls:'dng'}]).then(function(ok){ if(!ok) return; var q = clone(p); q.items.splice(i, 1); tx(it.t === 'p' ? 'Foto tirada' : 'Adesivo tirado', function(){ put('alb', q) }) }) }, 650);
  function mv(ev){ if(Math.abs(ev.clientX - sx) + Math.abs(ev.clientY - sy) > 10) off() }
  function off(){ clearTimeout(t); pg.removeEventListener('pointermove', mv); pg.removeEventListener('pointerup', off); pg.removeEventListener('pointercancel', off) }
  pg.addEventListener('pointermove', mv); pg.addEventListener('pointerup', off); pg.addEventListener('pointercancel', off);
  pg.addEventListener('contextmenu', function(ev){ ev.preventDefault() }, {once:true});
}

function newPage(){ var ps = albPages(); return put('alb', {n:(ps.length ? (ps[ps.length - 1].n || 0) + 1 : 0), title:'', items:[]}) }
ACT.albStart = function(){ tx('Álbum criado', function(){ newPage(); newPage() }, true); AL.pg = 0 };
ACT.albNewPage = function(){ var p; tx('Página criada', function(){ p = newPage() }); var ps = albPages(); AL.pg = ps.indexOf(get('alb', p.id)); AL.target = p.id; scheduleRender(true) };
ACT.albGo = function(b){ AL.pg += +b.dataset.n * perView(); AL.sel = null; scheduleRender(true) };
ACT.albEdit = function(){ AL.edit = !AL.edit; AL.ink = false; AL.sel = null; AL.place = null; scheduleRender(true) };
ACT.albStk = function(b){ AL.place = b.dataset.s; AL.ink = false; AL.sel = null; scheduleRender(true) };
ACT.albCancel = function(){ AL.place = null; scheduleRender(true) };
ACT.albAddPh = function(){ var i = $('[data-phin]'); if(i) i.click() };
function selItem(){ if(!AL.sel) return null; var p = pageById(AL.sel.pg); return p && p.items[AL.sel.i] ? clone(p) : null }
ACT.albSz = function(b){ var p = selItem(); if(!p) return; var it = p.items[AL.sel.i]; it.w = clamp(it.w * (+b.dataset.n > 0 ? 1.15 : 1 / 1.15), 6, 100); savePage(p) };
ACT.albFront = function(b){ var p = selItem(); if(!p) return; var top = 0; p.items.forEach(function(x){ top = Math.max(top, x.z || 0) }); p.items[AL.sel.i].z = top + 1; savePage(p) };
ACT.albDelItem = function(){ var p = selItem(); if(!p) return; var it = p.items.splice(AL.sel.i, 1)[0]; AL.sel = null; tx(it.t === 'p' ? 'Foto tirada' : 'Adesivo tirado', function(){ put('alb', p) }) };
ACT.albMore = function(){
  var cur = pageById(AL.target);
  var md = modal('<h2>Álbum</h2><div class="list">' +
    '<button class="nav" data-x="bk">' + ic('down') + '<span>Baixar backup das fotos</span></button>' +
    '<label class="nav" style="cursor:pointer">' + ic('upload') + '<span>Restaurar backup das fotos</span><input type="file" accept=".json,application/json" hidden data-x="rs"></label>' +
    (cur ? '<button class="nav" data-x="delpg" style="color:var(--warn)">' + ic('trash') + '<span>Excluir a página ' + (albPages().indexOf(cur) + 1) + (cur.title ? ' (' + esc(cur.title) + ')' : '') + '</span></button>' : '') +
    '</div><p class="small muted">As fotos ficam só neste aparelho. O backup normal (em Configurações) guarda as páginas; este aqui guarda as fotos.</p><div class="acts"><button class="btn ghost" data-close>Fechar</button></div>');
  md.querySelector('[data-x=bk]').onclick = function(){ closeModal(md.parentNode); photoBackup() };
  md.querySelector('[data-x=rs]').onchange = function(e){ var f = e.target.files[0]; if(f){ closeModal(md.parentNode); photoRestore(f) } };
  var dp = md.querySelector('[data-x=delpg]'); if(dp) dp.onclick = async function(){ closeModal(md.parentNode); if(await confirmDel('esta página')) tx('Página excluída', function(){ del('alb', cur.id) }) };
};

// redimensiona e guarda as fotos escolhidas da galeria
function shrink(file){
  return new Promise(function(res, rej){
    var url = URL.createObjectURL(file), im = new Image();
    im.onload = function(){ var M = 1400, s = Math.min(1, M / Math.max(im.naturalWidth, im.naturalHeight)), w = Math.round(im.naturalWidth * s), h = Math.round(im.naturalHeight * s);
      var c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(im, 0, 0, w, h); URL.revokeObjectURL(url);
      c.toBlob(function(b){ b ? res({blob:b, ar:h / w}) : rej(new Error('blob')) }, 'image/jpeg', .82) };
    im.onerror = function(){ URL.revokeObjectURL(url); rej(new Error('img')) };
    im.src = url;
  });
}
async function addPhotos(files){
  try{ if(navigator.storage && navigator.storage.persist) navigator.storage.persist() }catch(e){}
  var pid = AL.target || (albPages()[AL.pg] || {}).id; if(!pid) return;
  toast('Guardando ' + files.length + (files.length > 1 ? ' fotos…' : ' foto…'));
  var add = [], fail = 0;
  for(var i = 0; i < files.length; i++){
    try{ var r = await shrink(files[i]), id = 'ph' + uid(); await phPut(id, r.blob); PHURL[id] = URL.createObjectURL(r.blob); add.push({id:id, ar:r.ar}) }catch(e){ fail++ }
  }
  if(!add.length){ toast('Não consegui abrir essas fotos.'); return }
  var p = clone(pageById(pid)); p.items = p.items || []; var base = p.items.filter(function(x){ return x.t === 'p' }).length;
  add.forEach(function(a, k){ var j = base + k, w = a.ar > 1.1 ? 34 : 42; p.items.push({t:'p', ph:a.id, ar:a.ar, w:w, x:6 + (j % 2) * 48, y:8 + (Math.floor(j / 2) % 3) * 28, z:p.items.length}) });
  tx(add.length + (add.length > 1 ? ' fotos coladas' : ' foto colada') + (fail ? ' (' + fail + ' não abriram)' : ''), function(){ put('alb', p) });
  if(!AL.edit){ AL.edit = true; scheduleRender(true); setTimeout(function(){ toast('Arraste as fotos para arrumar. Toque em "Pronto" quando terminar.') }, 1200) }
}
async function photoBackup(){
  var used = []; albPages().forEach(function(p){ (p.items || []).forEach(function(it){ if(it.ph) used.push(it.ph) }) });
  if(!used.length){ toast('Ainda não tem fotos no álbum'); return }
  toast('Preparando o backup das fotos…');
  var out = {app:'planner-fotos', v:1, exported:new Date().toISOString(), photos:{}};
  for(var i = 0; i < used.length; i++){ var b = await phGet(used[i]); if(b) out.photos[used[i]] = await new Promise(function(r){ var fr = new FileReader(); fr.onload = function(){ r(fr.result) }; fr.readAsDataURL(b) }) }
  var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(out)], {type:'application/json'})); a.download = 'planner-fotos-' + today() + '.json'; document.body.appendChild(a); a.click(); a.remove();
  toast('Backup das fotos baixado');
}
function photoRestore(file){
  var r = new FileReader();
  r.onload = async function(){ var o; try{ o = JSON.parse(r.result) }catch(e){ toast('Arquivo inválido'); return }
    if(!o || o.app !== 'planner-fotos' || !o.photos){ toast('Este arquivo não é um backup de fotos do Planner'); return }
    var n = 0; for(var id in o.photos){ try{ var b = await (await fetch(o.photos[id])).blob(); await phPut(id, b); delete PHURL[id]; n++ }catch(e){} }
    toast(n + ' fotos restauradas'); scheduleRender(true) };
  r.readAsText(file);
}
