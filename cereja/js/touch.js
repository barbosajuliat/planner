// ===== toque: afundar, onda, deslizar, segurar; folhas e avisos =====
var ACT = {}, noClick = 0;
(function(){
  var down = null, g = null, held = false;
  function lift(){ if(down){ var d = down; down = null; setTimeout(function(){ d.classList.remove('dn') }, 60) } }
  document.addEventListener('touchstart', function(){}, {passive:true});
  document.addEventListener('pointerdown', function(e){
    if(e.button) return; var b = e.target.closest('[data-a],.press'); if(!b || b.disabled) return;
    down = b; b.classList.add('dn');
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches && !b.dataset.noripple){
      var r = b.getBoundingClientRect(), s = document.createElement('span'), i = document.createElement('i'); s.className = 'rp'; i.style.left = e.clientX - r.left + 'px'; i.style.top = e.clientY - r.top + 'px'; i.style.setProperty('--z', Math.ceil(Math.max(r.width, r.height) / 9)); s.appendChild(i); b.appendChild(s); setTimeout(function(){ s.remove() }, 600);
    }
    var row = e.target.closest('.sw .row');
    if(row){ g = {row:row, x:e.clientX, y:e.clientY, base:+row.dataset.x || 0, id:e.pointerId}; g.t = setTimeout(function(){ if(!g || g.mv) return; held = true; lift(); row.classList.add('hold'); setTimeout(function(){ row.classList.remove('hold') }, 350); var f = ACT[row.dataset.hold]; g = null; if(f) f(row) }, 450) }
    if(!e.target.closest('.sw')) closeSwipes();
  });
  document.addEventListener('pointermove', function(e){
    if(!g || e.pointerId !== g.id){ return }
    var dx = e.clientX - g.x, dy = e.clientY - g.y;
    if(!g.mv){ if(Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)){ clearTimeout(g.t); g = null; lift(); return } if(Math.abs(dx) < 10) return; g.mv = true; clearTimeout(g.t); lift(); closeSwipes(g.row); g.row.classList.add('drag'); try{ g.row.setPointerCapture(e.pointerId) }catch(_){} }
    var x = Math.min(0, g.base + dx); g.cur = x; g.row.style.transform = 'translateX(' + x + 'px)'; g.row.parentNode.classList.toggle('full', -x > g.row.offsetWidth * .55);
  });
  function end(e){
    if(held){ held = false; noClick = Date.now() } lift(); if(!g || e.pointerId !== g.id) return; clearTimeout(g.t); var s = g; g = null; if(!s.mv) return;
    noClick = Date.now(); s.row.classList.remove('drag');
    if(e.type === 'pointercancel'){ setX(s.row, 0); return }
    if(-s.cur > s.row.offsetWidth * .55){ s.row.style.transform = 'translateX(-110%)'; setTimeout(function(){ ACT[s.row.dataset.del](s.row) }, 200) } else setX(s.row, s.cur < -45 ? -100 : 0);
  }
  document.addEventListener('pointerup', end); document.addEventListener('pointercancel', end);
  function setX(row, x){ row.dataset.x = x; row.style.transform = x ? 'translateX(' + x + 'px)' : ''; row.parentNode.classList.remove('full') }
  window.closeSwipes = function(but){ $$('.sw .row').forEach(function(r){ if(r !== but && +r.dataset.x) setX(r, 0) }) };
  document.addEventListener('contextmenu', function(e){ if(e.target.closest('.sw')) e.preventDefault() });
  document.addEventListener('click', function(e){
    var b = e.target.closest('[data-a]'); if(!b) return;
    if(Date.now() - noClick < 400){ e.preventDefault(); return }
    if(b.classList.contains('row') && +b.dataset.x){ setX(b, 0); return }
    if(ACT[b.dataset.a]) ACT[b.dataset.a](b, e);
  });
})();
// linha que desliza (excluir) e aceita toque longo (opções)
function swRow(inner, o){ return '<div class="sw"><button class="del" data-a="' + o.del + '" data-id="' + esc(o.id) + '" tabindex="-1" aria-hidden="true">Excluir</button><button class="row' + (o.cls ? ' ' + o.cls : '') + '" data-a="' + o.a + '" data-hold="' + o.hold + '" data-del="' + o.del + '" data-id="' + esc(o.id) + '">' + inner + '</button></div>' }

var toT;
function toast(msg, undo){ var t = $('#toast'); t.innerHTML = '<span>' + esc(msg) + '</span>' + (undo ? '<button class="press">Desfazer</button>' : ''); t.classList.add('on'); if(undo) $('button', t).onclick = function(){ t.classList.remove('on'); undo() }; clearTimeout(toT); toT = setTimeout(function(){ t.classList.remove('on') }, undo ? 5000 : 2800) }

var SHEETS = [];
function sheet(o){
  var bk = document.createElement('div'), from = document.activeElement; bk.className = 'bk';
  bk.innerHTML = '<div class="sh' + (o.full ? ' full' : '') + '" role="dialog" aria-modal="true" tabindex="-1" aria-label="' + esc(o.title) + '"><header><h2>' + esc(o.title) + '</h2>' + (o.head || '') + '<button class="ib" data-a="close" aria-label="Fechar">' + ic('x') + '</button></header><div class="body">' + o.body + '</div>' + (o.foot ? '<footer>' + o.foot + '</footer>' : '') + '</div>';
  $('#sheets').appendChild(bk); document.body.style.overflow = 'hidden';
  var s = {el:bk, body:$('.body', bk), onclose:o.onclose, close:function(){ var i = SHEETS.indexOf(s); if(i < 0) return; SHEETS.splice(i, 1); bk.classList.add('out'); setTimeout(function(){ bk.remove() }, 230); if(!SHEETS.length) document.body.style.overflow = ''; if(s.onclose) s.onclose(); if(from && from.isConnected) from.focus({preventScroll:true}) }};
  bk.addEventListener('click', function(e){ if(e.target === bk) s.close() });
  SHEETS.push(s); $('.sh', bk).focus({preventScroll:true}); return s;
}
function closeAll(){ SHEETS.slice().reverse().forEach(function(s){ s.close() }) }
ACT.close = function(){ var s = SHEETS[SHEETS.length - 1]; if(s) s.close() };
document.addEventListener('keydown', function(e){
  var s = SHEETS[SHEETS.length - 1]; if(!s) return;
  if(e.key === 'Escape') s.close();
  if(e.key === 'Tab'){ var f = $$('button:not([tabindex="-1"]),input,select', s.el).filter(function(x){ return x.offsetParent }); if(!f.length) return; var a = f[0], z = f[f.length - 1], c = document.activeElement; if(e.shiftKey && (c === a || !s.el.contains(c) || c === $('.sh', s.el))){ e.preventDefault(); z.focus() } else if(!e.shiftKey && c === z){ e.preventDefault(); a.focus() } }
});
function menu(title, list){ var s = sheet({title:title, body:list.map(function(x, i){ return '<button class="act press" data-i="' + i + '">' + ic(x[0]) + esc(x[1]) + '</button>' }).join('')}); $$('[data-i]', s.el).forEach(function(b){ b.onclick = function(){ s.close(); list[+b.dataset.i][2]() } }); return s }
