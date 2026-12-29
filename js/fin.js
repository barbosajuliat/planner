// ===== finanças (o que era a "Planilha de gastos") =====
var FIN = {mo:null, cat:''};
var FORMAS = ['Pix', 'Débito', 'Dinheiro', 'Cartão dos pais'];
var CATS_OUT = ['Compras online', 'Lanches', 'Beleza', 'Roupas', 'Transporte', 'Presentes', 'Saídas', 'Outros'];
var CATS_IN = ['Presente', 'Venda', 'Mesada', 'Outros'];
function fcfg(){ return Object.assign({limits:{}, cartao:0, catsOut:CATS_OUT, catsIn:CATS_IN}, cfg().fin || {}) }
function brl(v){ return (v < 0 ? '- ' : '') + 'R$ ' + Math.abs(v || 0).toLocaleString('pt-BR', {minimumFractionDigits:2, maximumFractionDigits:2}) }
function parseBRL(s){ s = String(s || '').replace(/[^\d,.-]/g, ''); if(s.indexOf(',') >= 0) s = s.replace(/\./g, '').replace(',', '.'); var n = parseFloat(s); return isFinite(n) ? Math.round(n * 100) / 100 : NaN }
function fmtIn(v){ return v ? String(v.toFixed(2)).replace('.', ',') : '' }
function finMo(){ return FIN.mo || today().slice(0, 7) }
function movsOf(mo){ return all('mov').filter(function(m){ return m.date && m.date.slice(0, 7) === mo }).sort(function(a, b){ return a.date < b.date ? 1 : a.date > b.date ? -1 : (b.upd || 0) - (a.upd || 0) }) }
function finSum(mo){
  var ms = movsOf(mo), r = {inn:0, out:0, card:0, byCat:{}};
  ms.forEach(function(m){
    if(m.kind === 'in'){ r.inn += m.val; return }
    if(m.forma === 'Cartão dos pais') r.card += m.val; else r.out += m.val;
    r.byCat[m.cat] = (r.byCat[m.cat] || 0) + m.val;
  });
  r.left = r.inn - r.out; return r;
}
function moLabel(mo){ var p = mo.split('-'); return MESES[+p[1] - 1] + ' ' + p[0] }
function moAdd(mo, n){ var d = new Date(+mo.slice(0, 4), +mo.slice(5, 7) - 1 + n, 1); return d.getFullYear() + '-' + pad(d.getMonth() + 1) }

// resumo para o painel
function finMiniHtml(){
  var mo = today().slice(0, 7), s = finSum(mo), lim = fcfg().limits, top = null;
  Object.keys(lim).forEach(function(c){ if(lim[c] > 0){ var p = (s.byCat[c] || 0) / lim[c]; if(!top || p > top.p) top = {c:c, p:p} } });
  return '<h2 class="pn-t">finanças do mês<a class="btn sm" href="#financas">Abrir</a></h2>' +
    '<div class="fin-big">' + brl(s.left) + '</div><p class="small muted" style="margin:2px 0 10px">' + (s.inn || s.out ? 'sobrou de ' + brl(s.inn) + ' que entrou em ' + MESES[+mo.slice(5) - 1] : 'Registre seus gastos e entradas em Finanças.') + '</p>' +
    (top ? '<div class="bar' + (top.p >= 1 ? ' over' : top.p >= .8 ? ' warn' : '') + '"><i style="width:' + Math.min(100, top.p * 100) + '%"></i></div><p class="small muted" style="margin:6px 0 0">' + esc(top.c) + ': ' + Math.round(top.p * 100) + '% do limite</p>' : '') +
    '<div class="row" style="margin-top:12px"><button class="btn sm" data-act="movNew" data-k="out">' + ic('plus') + 'Gasto</button><button class="btn sm" data-act="movNew" data-k="in">' + ic('plus') + 'Entrada</button></div>';
}

function finTip(mo, s){
  var f = fcfg(), t = today(), tips = [];
  Object.keys(f.limits).forEach(function(c){ var l = f.limits[c]; if(!(l > 0)) return; var p = (s.byCat[c] || 0) / l;
    if(p >= 1) tips.push(['bronca', 'Estourou o limite de ' + c + ' (' + brl(s.byCat[c]) + ' de ' + brl(l) + '). Segura até o mês que vem, combinado?']);
    else if(p >= .8) tips.push(['direta', c + ' já está em ' + Math.round(p * 100) + '% do limite. Faltam ' + brl(l - s.byCat[c]) + '.']) });
  var wk = all('mov').filter(function(m){ return m.kind === 'out' && m.cat === 'Compras online' && diffD(t, m.date) >= 0 && diffD(t, m.date) < 7 }).length;
  if(wk >= 3) tips.push(['bronca', wk + ' compras online em 7 dias. Que tal esperar uma semana antes da próxima?']);
  var metas = all('meta').filter(function(m){ return (m.saved || 0) < m.alvo });
  if(s.left > 20 && metas.length){ var m = metas[0], q = Math.min(Math.floor(s.left * .3), m.alvo - (m.saved || 0)); tips.push(['fofa', 'Sobrou ' + brl(s.left) + ' este mês. Que tal guardar ' + brl(q) + ' na meta "' + m.name + '"?']) }
  if(s.card && f.cartao && s.card > f.cartao * .8) tips.push(['direta', 'O cartão dos seus pais já está em ' + brl(s.card) + ' de ' + brl(f.cartao) + ' este mês.']);
  var base = [['fofa', 'Antes de comprar, coloca na lista de desejos e espera uns dias. Se ainda quiser, é porque vale.'], ['fofa', 'Vendeu algo no Enjoei? Registra como entrada para ver o seu dinheiro crescer.'], ['direta', 'Guardar um pouquinho toda vez que entra dinheiro funciona melhor do que esperar sobrar no fim do mês.'], ['fofa', 'Um gasto pequeno por dia vira um gasto grande no mês. Olha a aba Lanches de vez em quando.']];
  var wn = Math.floor(diffD(t, '2026-01-05') / 7);
  return tips.length ? tips[0] : base[((wn % base.length) + base.length) % base.length];
}

function renderFinancas(v){
  var mo = finMo(), s = finSum(mo), f = fcfg(), ms = movsOf(mo);
  var cats = {}; ms.forEach(function(m){ cats[m.cat] = 1 });
  var list = ms.filter(function(m){ return !FIN.cat || m.cat === FIN.cat });
  var rows = list.length ? '<div class="tbl"><div class="tr th"><span>Dia</span><span>Descrição</span><span class="hide-s">Categoria</span><span class="hide-s">Forma</span><span class="num">Valor</span></div>' + list.map(function(m){
    return '<button class="tr" data-act="movEdit" data-id="' + esc(m.id) + '"><span>' + fmtD(m.date, {short:1}) + '</span><span class="tt">' + esc(m.desc || m.cat) + '</span><span class="hide-s muted">' + esc(m.cat || '') + '</span><span class="hide-s muted">' + esc(m.kind === 'in' ? 'entrada' : m.forma === 'Cartão dos pais' ? 'cartão' : m.forma || '') + '</span><span class="num ' + (m.kind === 'in' ? 'pos' : '') + '">' + (m.kind === 'in' ? '+ ' : '- ') + brl(m.val) + '</span></button>' }).join('') + '</div>'
    : '<p class="empty">' + (ms.length ? 'Nada nesta categoria.' : 'Nenhum movimento em ' + moLabel(mo) + '. Toque em "Gasto" ou "Entrada".') + '</p>';
  var chips = Object.keys(cats).length > 1 ? '<div class="row" style="gap:6px;margin-bottom:10px"><button class="chip' + (!FIN.cat ? ' on' : '') + '" data-act="finCat" data-c="">Tudo</button>' + Object.keys(cats).map(function(c){ return '<button class="chip' + (FIN.cat === c ? ' on' : '') + '" data-act="finCat" data-c="' + esc(c) + '">' + esc(c) + '</button>' }).join('') + '</div>' : '';
  var limKeys = f.catsOut.filter(function(c){ return f.limits[c] > 0 });
  var lim = limKeys.length ? limKeys.map(function(c){ var u = s.byCat[c] || 0, p = u / f.limits[c];
    return '<div class="lim"><div class="row" style="justify-content:space-between"><span>' + esc(c) + '</span><span class="small ' + (p >= 1 ? 'late' : 'muted') + '">' + brl(u) + ' de ' + brl(f.limits[c]) + '</span></div><div class="bar' + (p >= 1 ? ' over' : p >= .8 ? ' warn' : '') + '"><i style="width:' + Math.min(100, p * 100) + '%"></i></div>' + (p >= .8 && p < 1 ? '<p class="small" style="margin:2px 0 0;color:var(--warn)">Quase no limite: faltam ' + brl(f.limits[c] - u) + '</p>' : '') + '</div>' }).join('')
    : '<p class="empty">Defina quanto quer gastar no máximo por categoria. Aviso quando chegar perto.</p>';
  var metas = all('meta').sort(function(a, b){ return (a.ord || 0) - (b.ord || 0) });
  var mh = metas.length ? metas.map(function(m){ var p = Math.min(1, (m.saved || 0) / m.alvo);
    return '<button class="meta" data-act="metaEdit" data-id="' + esc(m.id) + '"><div class="row" style="justify-content:space-between"><b>' + esc(m.name) + '</b><span class="small muted">' + Math.round(p * 100) + '%</span></div><div class="bar"><i style="width:' + p * 100 + '%"></i></div><span class="small muted">' + brl(m.saved || 0) + ' de ' + brl(m.alvo) + (m.prazo ? ' · até ' + MESES[+m.prazo.slice(5, 7) - 1] + ' de ' + m.prazo.slice(0, 4) : '') + '</span></button>' }).join('') : '<p class="empty">Viagem, CNH, um perfume… crie uma meta e acompanhe quanto já guardou.</p>';
  var wish = all('wish').filter(function(w){ return !w.bought }).sort(function(a, b){ return (a.upd || 0) - (b.upd || 0) });
  var wh = wish.length ? '<div class="pn-list">' + wish.map(function(w){ return '<button class="pn-ev" data-act="wishEdit" data-id="' + esc(w.id) + '"><span class="grow">' + esc(w.name) + (w.store ? ' <small>' + esc(w.store) + '</small>' : '') + '</span><span class="muted">' + (w.price ? brl(w.price) : '') + '</span></button>' }).join('') + '</div>' : '<p class="empty">Coloque aqui o que você quer comprar e pense uns dias antes.</p>';
  var tip = finTip(mo, s);
  var isNow = mo === today().slice(0, 7);
  v.innerHTML = '<div class="fin">' +
    '<div class="row fin-nav"><button class="btn ic" data-act="finMo" data-n="-1" aria-label="Mês anterior">' + ic('left') + '</button><h2 class="pn-t" style="margin:0;min-width:180px;text-align:center">' + moLabel(mo) + '</h2><button class="btn ic" data-act="finMo" data-n="1" aria-label="Próximo mês">' + ic('right') + '</button>' + (isNow ? '' : '<button class="btn sm ghost" data-act="finMo" data-n="0">Este mês</button>') + '<span class="grow"></span><button class="btn pri" data-act="movNew" data-k="out">' + ic('plus') + 'Gasto</button><button class="btn" data-act="movNew" data-k="in">' + ic('plus') + 'Entrada</button></div>' +
    '<div class="fin-sum"><div class="pn-card hl"><span class="lab">sobrou</span><b>' + brl(s.left) + '</b></div><div class="pn-card"><span class="lab">entrou</span><b>' + brl(s.inn) + '</b></div><div class="pn-card"><span class="lab">saiu</span><b>' + brl(s.out) + '</b><small class="muted">Pix, débito e dinheiro</small></div>' +
      '<div class="pn-card"><span class="lab">cartão dos pais</span><b>' + brl(s.card) + '</b><small class="muted">' + (f.cartao ? 'de ' + brl(f.cartao) + ' por mês · não sai do seu dinheiro' : 'não sai do seu dinheiro') + '</small></div></div>' +
    '<div class="fin-g"><section class="pn-card"><h2 class="pn-t">movimentos</h2>' + chips + rows + '</section>' +
      '<div class="fin-side"><section class="pn-card"><h2 class="pn-t">limites<button class="btn sm" data-act="limEdit">' + ic('edit') + 'Editar</button></h2>' + lim + '</section>' +
      '<section class="pn-card tip"><h2 class="pn-t">dica da semana</h2><p><span class="tag ' + tip[0] + '">' + tip[0] + '</span> ' + esc(tip[1]) + '</p></section></div></div>' +
    '<div class="pn-2"><section class="pn-card"><h2 class="pn-t">metas<button class="btn sm" data-act="metaEdit">' + ic('plus') + 'Meta</button></h2>' + mh + '</section>' +
      '<section class="pn-card"><h2 class="pn-t">lista de desejos<button class="btn sm" data-act="wishEdit">' + ic('plus') + 'Desejo</button></h2>' + wh + '</section></div>' +
  '</div>';
}
ACT.finMo = function(b){ var n = +b.dataset.n; FIN.mo = n ? moAdd(finMo(), n) : null; FIN.cat = ''; scheduleRender(true) };
ACT.finCat = function(b){ FIN.cat = b.dataset.c; scheduleRender(true) };

function movModal(m){
  var f = fcfg(), isNew = !m.id, kind = m.kind || 'out';
  var opts = function(k){ return (k === 'in' ? f.catsIn : f.catsOut).map(function(c){ return '<option' + (c === m.cat ? ' selected' : '') + '>' + esc(c) + '</option>' }).join('') };
  var md = modal('<h2>' + (isNew ? (kind === 'in' ? 'Nova entrada' : 'Novo gasto') : 'Movimento') + '</h2><form>' +
    '<div class="seg" data-kind><button type="button" data-v="out" class="' + (kind === 'out' ? 'on' : '') + '">Gasto</button><button type="button" data-v="in" class="' + (kind === 'in' ? 'on' : '') + '">Entrada</button></div>' +
    '<div class="f2"><label class="f">Valor (R$)<input name="val" inputmode="decimal" placeholder="0,00" value="' + fmtIn(m.val) + '" required></label><label class="f">Dia<input type="date" name="date" value="' + esc(m.date || today()) + '"></label></div>' +
    '<label class="f">Descrição<input name="desc" value="' + esc(m.desc || '') + '" placeholder="Ex.: hidratante, venda no Enjoei"></label>' +
    '<div class="f2"><label class="f">Categoria<select name="cat">' + opts(kind) + '</select></label><label class="f" data-forma' + (kind === 'in' ? ' hidden' : '') + '>Forma de pagamento<select name="forma">' + FORMAS.map(function(x){ return '<option' + (x === (m.forma || 'Pix') ? ' selected' : '') + '>' + x + '</option>' }).join('') + '</select></label></div>' +
    '<div class="acts">' + (isNew ? '' : '<button type="button" class="btn dng" data-x="del">' + ic('trash') + 'Excluir</button><span class="grow"></span>') + '<button type="button" class="btn ghost" data-close>Cancelar</button><button class="btn pri">Salvar</button></div></form>');
  $$('[data-kind] button', md).forEach(function(b){ b.onclick = function(){ kind = b.dataset.v; $$('[data-kind] button', md).forEach(function(x){ x.classList.toggle('on', x === b) }); md.querySelector('[name=cat]').innerHTML = opts(kind); md.querySelector('[data-forma]').hidden = kind === 'in' } });
  var dl = md.querySelector('[data-x=del]'); if(dl) dl.onclick = function(){ closeModal(md.parentNode); tx('Movimento excluído', function(){ del('mov', m.id) }) };
  md.querySelector('form').onsubmit = function(e){ e.preventDefault(); var val = parseBRL(fv(md, 'val'));
    if(!(val > 0)){ toast('Coloque um valor maior que zero'); return }
    var o = Object.assign(clone(m), {kind:kind, val:val, date:fv(md, 'date') || today(), desc:fv(md, 'desc'), cat:fv(md, 'cat'), forma:kind === 'in' ? '' : fv(md, 'forma')});
    tx(isNew ? (kind === 'in' ? 'Entrada registrada' : 'Gasto registrado') : 'Movimento salvo', function(){ put('mov', o) }); closeModal(md.parentNode) };
}
ACT.movNew = function(b){ movModal({kind:b.dataset.k}) };
ACT.movEdit = function(b){ var m = get('mov', b.dataset.id); if(m) movModal(clone(m)) };

ACT.limEdit = function(){
  var f = fcfg();
  var md = modal('<h2>Limites por mês</h2><p class="small muted" style="margin-top:-6px">Deixe em branco para não ter limite. Aviso quando passar de 80%.</p><form><div class="lims">' +
    f.catsOut.map(function(c, i){ return '<label class="row lrow"><span class="grow">' + esc(c) + '</span><input name="l' + i + '" inputmode="decimal" placeholder="sem limite" value="' + fmtIn(f.limits[c]) + '" style="width:130px"></label>' }).join('') + '</div>' +
    '<label class="f" style="margin-top:6px">Nova categoria de gasto<input name="nc" placeholder="Ex.: Livros"></label>' +
    '<label class="f">Valor mensal do cartão dos pais (opcional)<input name="cartao" inputmode="decimal" value="' + fmtIn(f.cartao) + '" placeholder="0,00"></label>' +
    '<div class="acts"><button type="button" class="btn ghost" data-close>Cancelar</button><button class="btn pri">Salvar</button></div></form>');
  md.querySelector('form').onsubmit = function(e){ e.preventDefault(); var lim = {};
    f.catsOut.forEach(function(c, i){ var v = parseBRL(fv(md, 'l' + i)); if(v > 0) lim[c] = v });
    var cats = f.catsOut.slice(), nc = fv(md, 'nc'); if(nc && cats.indexOf(nc) < 0) cats.splice(cats.length - 1, 0, nc);
    var cart = parseBRL(fv(md, 'cartao'));
    setCfg({fin:Object.assign({}, f, {limits:lim, catsOut:cats, cartao:cart > 0 ? cart : 0})}, 'Limites salvos'); closeModal(md.parentNode) };
};

ACT.metaEdit = function(b){
  var m = b.dataset.id ? clone(get('meta', b.dataset.id)) : {name:'', alvo:0, saved:0, ord:all('meta').length}, isNew = !m.id;
  var md = modal('<h2>' + (isNew ? 'Nova meta' : esc(m.name)) + '</h2><form>' +
    (isNew ? '' : '<div class="row" style="flex-wrap:nowrap"><input name="add" inputmode="decimal" placeholder="Quanto guardou agora? (R$)"><button type="button" class="btn pri" data-x="add">' + ic('plus') + 'Guardar</button></div><hr class="sep">') +
    '<label class="f">Nome<input name="name" value="' + esc(m.name) + '" placeholder="Ex.: Viagem para Portugal" required></label>' +
    '<div class="f2"><label class="f">Quanto precisa (R$)<input name="alvo" inputmode="decimal" value="' + fmtIn(m.alvo) + '" required></label><label class="f">Já guardou (R$)<input name="saved" inputmode="decimal" value="' + fmtIn(m.saved) + '"></label></div>' +
    '<label class="f">Prazo (opcional)<input type="month" name="prazo" value="' + esc((m.prazo || '').slice(0, 7)) + '"></label>' +
    '<div class="acts">' + (isNew ? '' : '<button type="button" class="btn dng" data-x="del">' + ic('trash') + 'Excluir</button><span class="grow"></span>') + '<button type="button" class="btn ghost" data-close>Cancelar</button><button class="btn pri">Salvar</button></div></form>');
  var ad = md.querySelector('[data-x=add]'); if(ad) ad.onclick = function(){ var v = parseBRL(fv(md, 'add')); if(!(v > 0)) return; m.saved = Math.round(((m.saved || 0) + v) * 100) / 100; tx('Guardado na meta', function(){ put('meta', m) }); closeModal(md.parentNode); if(m.saved >= m.alvo) toast('Meta "' + m.name + '" completa. Parabéns!') };
  var dl = md.querySelector('[data-x=del]'); if(dl) dl.onclick = function(){ closeModal(md.parentNode); tx('Meta excluída', function(){ del('meta', m.id) }) };
  md.querySelector('form').onsubmit = function(e){ e.preventDefault(); var a = parseBRL(fv(md, 'alvo')); if(!(a > 0)){ toast('Coloque quanto precisa'); return }
    m.name = fv(md, 'name'); m.alvo = a; m.saved = parseBRL(fv(md, 'saved')) || 0; var pz = fv(md, 'prazo'); m.prazo = pz ? pz + '-01' : null; tx('Meta salva', function(){ put('meta', m) }); closeModal(md.parentNode) };
};

ACT.wishEdit = function(b){
  var w = b.dataset.id ? clone(get('wish', b.dataset.id)) : {name:'', price:0, store:'', link:''}, isNew = !w.id;
  var md = modal('<h2>' + (isNew ? 'Novo desejo' : esc(w.name)) + '</h2><form>' +
    '<label class="f">O que é<input name="name" value="' + esc(w.name) + '" required></label>' +
    '<div class="f2"><label class="f">Preço (R$)<input name="price" inputmode="decimal" value="' + fmtIn(w.price) + '"></label><label class="f">Loja<input name="store" value="' + esc(w.store || '') + '" placeholder="Sephora, Amazon…"></label></div>' +
    '<label class="f">Link (opcional)<input name="link" type="url" value="' + esc(w.link || '') + '" placeholder="https://"></label>' +
    (w.link ? '<p style="margin:0"><a href="' + esc(w.link) + '" target="_blank" rel="noopener">Abrir na loja</a></p>' : '') +
    '<div class="acts">' + (isNew ? '' : '<button type="button" class="btn dng" data-x="del">' + ic('trash') + 'Excluir</button><button type="button" class="btn" data-x="buy">' + ic('check') + 'Comprei</button><span class="grow"></span>') + '<button type="button" class="btn ghost" data-close>Cancelar</button><button class="btn pri">Salvar</button></div></form>');
  var dl = md.querySelector('[data-x=del]'); if(dl) dl.onclick = function(){ closeModal(md.parentNode); tx('Desejo excluído', function(){ del('wish', w.id) }) };
  var by = md.querySelector('[data-x=buy]'); if(by) by.onclick = function(){ closeModal(md.parentNode); w.bought = today(); tx('Marcado como comprado', function(){ put('wish', w) }, true); movModal({kind:'out', val:w.price, desc:w.name, cat:'Compras online'}) };
  md.querySelector('form').onsubmit = function(e){ e.preventDefault(); w.name = fv(md, 'name'); w.price = parseBRL(fv(md, 'price')) || 0; w.store = fv(md, 'store'); w.link = fv(md, 'link'); tx('Desejo salvo', function(){ put('wish', w) }); closeModal(md.parentNode) };
};
