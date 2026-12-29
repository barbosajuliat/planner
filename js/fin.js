// ===== finanças (o que era a "Planilha de gastos") =====
var FIN = {mo:null, cat:''};
var FORMAS = ['Pix', 'Débito', 'Dinheiro', 'Cartão dos pais'];
var CATS_OUT = ['Compras online', 'Lanches', 'Beleza', 'Roupas', 'Transporte', 'Presentes', 'Saídas', 'Outros'];
var CATS_IN = ['Presente', 'Venda', 'Mesada', 'Outros'];
function fcfg(){ return Object.assign({limits:{}, cartao:0, catsOut:CATS_OUT, catsIn:CATS_IN, colors:{}}, cfg().fin || {}) }
// marca-texto das categorias, nos tons do planner
var HL = [['#F4C6D0','rosa'],['#F6D9C4','pêssego'],['#F2E4B8','manteiga'],['#D6E4CF','sálvia'],['#D2DFEA','azul'],['#E2D6EC','lavanda'],['#E9CFE0','lilás'],['#EBD5C9','café com leite'],['#DCE8E2','menta'],['#F0D0D6','rosé'],['#E4DADC','névoa']];
function catColor(c){ var f = fcfg(); if(f.colors && f.colors[c]) return f.colors[c];
  var l = f.catsOut.concat(f.catsIn.filter(function(x){ return f.catsOut.indexOf(x) < 0 })), i = l.indexOf(c);
  if(i < 0){ i = 0; for(var k = 0; k < (c || '').length; k++) i = (i * 31 + c.charCodeAt(k)) % 997 }
  return HL[i % HL.length][0] }
function hlCat(c, cls){ return c ? '<span class="mk' + (cls ? ' ' + cls : '') + '" style="--h:' + catColor(c) + '">' + esc(c) + '</span>' : '' }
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
    finMiniNotes() + '<div class="row" style="margin-top:12px"><button class="btn sm" data-act="movNew" data-k="out">' + ic('plus') + 'Gasto</button><button class="btn sm" data-act="movNew" data-k="in">' + ic('plus') + 'Entrada</button></div>';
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
    return '<button class="tr" data-act="movEdit" data-id="' + esc(m.id) + '"><span>' + fmtD(m.date, {short:1}) + '</span><span class="tt">' + esc(m.desc || m.cat) + (m.desc ? hlCat(m.cat, 'show-s') : '') + '</span><span class="hide-s">' + hlCat(m.cat) + '</span><span class="hide-s muted">' + esc(m.kind === 'in' ? 'entrada' : m.forma === 'Cartão dos pais' ? 'cartão' : m.forma || '') + '</span><span class="num ' + (m.kind === 'in' ? 'pos' : '') + '">' + (m.kind === 'in' ? '+ ' : '- ') + brl(m.val) + '</span></button>' }).join('') + '</div>'
    : '<p class="empty">' + (ms.length ? 'Nada nesta categoria.' : 'Nenhum movimento em ' + moLabel(mo) + '. Toque em "Gasto" ou "Entrada".') + '</p>';
  var chips = Object.keys(cats).length > 1 ? '<div class="row" style="gap:6px;margin-bottom:10px"><button class="chip' + (!FIN.cat ? ' on' : '') + '" data-act="finCat" data-c="">Tudo</button>' + Object.keys(cats).map(function(c){ return '<button class="chip cchip' + (FIN.cat === c ? ' on' : '') + '" style="--h:' + catColor(c) + '" data-act="finCat" data-c="' + esc(c) + '">' + esc(c) + '</button>' }).join('') + '</div>' : '';
  var limKeys = f.catsOut.filter(function(c){ return f.limits[c] > 0 });
  var lim = limKeys.length ? limKeys.map(function(c){ var u = s.byCat[c] || 0, p = u / f.limits[c];
    return '<div class="lim" style="--h:' + catColor(c) + '"><div class="row" style="justify-content:space-between">' + hlCat(c) + '<span class="small ' + (p >= 1 ? 'late' : 'muted') + '">' + brl(u) + ' de ' + brl(f.limits[c]) + '</span></div><div class="bar' + (p >= 1 ? ' over' : p >= .8 ? ' warn' : '') + '"><i style="width:' + Math.min(100, p * 100) + '%"></i></div>' + (p >= .8 && p < 1 ? '<p class="small" style="margin:2px 0 0;color:var(--warn)">Quase no limite: faltam ' + brl(f.limits[c] - u) + '</p>' : '') + '</div>' }).join('')
    : '<p class="empty">Defina quanto quer gastar no máximo por categoria. Aviso quando chegar perto.</p>';
  var metas = all('meta').sort(function(a, b){ return (a.ord || 0) - (b.ord || 0) });
  var mh = metas.length ? metas.map(function(m){ var p = Math.min(1, (m.saved || 0) / m.alvo);
    return '<button class="meta" data-act="metaEdit" data-id="' + esc(m.id) + '"><div class="row" style="justify-content:space-between"><b>' + esc(m.name) + '</b><span class="small muted">' + Math.round(p * 100) + '%</span></div><div class="bar"><i style="width:' + p * 100 + '%"></i></div><span class="small muted">' + brl(m.saved || 0) + ' de ' + brl(m.alvo) + (m.prazo ? ' · até ' + MESES[+m.prazo.slice(5, 7) - 1] + ' de ' + m.prazo.slice(0, 4) : '') + (m.mensal ? ' · ' + brl(m.mensal) + ' por mês' : '') + '</span>' + (metaPlan(m) ? '<span class="small meta-plan">' + metaPlan(m) + '</span>' : '') + '</button>' }).join('') : '<p class="empty">Viagem, CNH, um perfume… crie uma meta e acompanhe quanto já guardou.</p>';
  var wish = all('wish').filter(function(w){ return !w.bought }).sort(function(a, b){ return (a.upd || 0) - (b.upd || 0) });
  var wh = wish.length ? '<div class="pn-list">' + wish.map(function(w){ return '<button class="pn-ev" data-act="wishEdit" data-id="' + esc(w.id) + '"><span class="grow">' + esc(w.name) + (w.store ? ' <small>' + esc(w.store) + '</small>' : '') + '</span><span class="muted">' + (w.price ? brl(w.price) : '') + '</span></button>' }).join('') + '</div>' : '<p class="empty">Coloque aqui o que você quer comprar e pense uns dias antes.</p>';
  var tip = finTip(mo, s);
  var isNow = mo === today().slice(0, 7);
  v.innerHTML = '<div class="fin">' +
    '<div class="row fin-nav"><button class="btn ic" data-act="finMo" data-n="-1" aria-label="Mês anterior">' + ic('left') + '</button><h2 class="pn-t" style="margin:0;min-width:180px;text-align:center">' + moLabel(mo) + '</h2><button class="btn ic" data-act="finMo" data-n="1" aria-label="Próximo mês">' + ic('right') + '</button>' + (isNow ? '' : '<button class="btn sm ghost" data-act="finMo" data-n="0">Este mês</button>') + '<button class="btn sm" data-act="finRetro" data-m="' + mo + '">' + ic('star') + (isNow ? 'Resumo até agora' : 'Retrospectiva') + '</button><span class="grow"></span><button class="btn pri" data-act="movNew" data-k="out">' + ic('plus') + 'Gasto</button><button class="btn" data-act="movNew" data-k="in">' + ic('plus') + 'Entrada</button></div>' +
    finBanners(mo) + '<div class="fin-sum"><div class="pn-card hl"><span class="lab">sobrou</span><b>' + brl(s.left) + '</b></div><div class="pn-card"><span class="lab">entrou</span><b>' + brl(s.inn) + '</b></div><div class="pn-card"><span class="lab">saiu</span><b>' + brl(s.out) + '</b><small class="muted">Pix, débito e dinheiro</small></div>' +
      '<div class="pn-card"><span class="lab">cartão dos pais</span><b>' + brl(s.card) + '</b><small class="muted">' + (f.cartao ? 'de ' + brl(f.cartao) + ' por mês · não sai do seu dinheiro' : 'não sai do seu dinheiro') + '</small></div></div>' +
    '<div class="fin-g"><section class="pn-card"><h2 class="pn-t">movimentos<button class="btn sm" data-act="catColors">' + ic('tag') + 'Categorias</button></h2>' + chips + rows + '</section>' +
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
    '<div class="f2"><label class="f">Guardar todo mês (R$, opcional)<input name="mensal" inputmode="decimal" value="' + fmtIn(m.mensal) + '" placeholder="Ex.: 50,00"></label><label class="f">Prazo (opcional)<input type="month" name="prazo" value="' + esc((m.prazo || '').slice(0, 7)) + '"></label></div><p class="small meta-plan" data-plan style="margin:-4px 0 8px"></p><p class="small muted" style="margin:0 0 8px">Coloque o prazo para saber quanto guardar por mês, ou o valor mensal para saber quando chega lá. Com o valor mensal, todo começo de mês aparece um lembrete.</p>' +
    '<div class="acts">' + (isNew ? '' : '<button type="button" class="btn dng" data-x="del">' + ic('trash') + 'Excluir</button><span class="grow"></span>') + '<button type="button" class="btn ghost" data-close>Cancelar</button><button class="btn pri">Salvar</button></div></form>');
  var upd = function(){ var pz = fv(md, 'prazo'), t = {alvo:parseBRL(fv(md, 'alvo')), saved:parseBRL(fv(md, 'saved')) || 0, mensal:parseBRL(fv(md, 'mensal')) || 0, prazo:pz ? pz + '-01' : null, pg:m.pg}; md.querySelector('[data-plan]').innerHTML = t.alvo > 0 ? metaPlan(t) : '' };
  $$('input', md).forEach(function(i){ i.addEventListener('input', upd) }); upd();
  var ad = md.querySelector('[data-x=add]'); if(ad) ad.onclick = function(){ var v = parseBRL(fv(md, 'add')); if(!(v > 0)) return; m.saved = Math.round(((m.saved || 0) + v) * 100) / 100; metaLog(m, v); tx('Guardado na meta', function(){ put('meta', m) }); closeModal(md.parentNode); if(m.saved >= m.alvo) toast('Meta "' + m.name + '" completa. Parabéns!') };
  var dl = md.querySelector('[data-x=del]'); if(dl) dl.onclick = function(){ closeModal(md.parentNode); tx('Meta excluída', function(){ del('meta', m.id) }) };
  md.querySelector('form').onsubmit = function(e){ e.preventDefault(); var a = parseBRL(fv(md, 'alvo')); if(!(a > 0)){ toast('Coloque quanto precisa'); return }
    m.name = fv(md, 'name'); m.alvo = a; m.saved = parseBRL(fv(md, 'saved')) || 0; var ms2 = parseBRL(fv(md, 'mensal')); m.mensal = ms2 > 0 ? ms2 : 0; var pz = fv(md, 'prazo'); m.prazo = pz ? pz + '-01' : null; tx('Meta salva', function(){ put('meta', m) }); closeModal(md.parentNode) };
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

// ===== lembrete mensal das metas =====
function metaLog(m, v){ m.log = (m.log || []).concat([{d:today(), v:v}]) }
function metasDue(){ var mo = today().slice(0, 7); return all('meta').filter(function(m){ return m.mensal > 0 && (m.saved || 0) < m.alvo && !(m.pg && m.pg[mo]) }).sort(function(a, b){ return (a.ord || 0) - (b.ord || 0) }) }
function retroMo(){ var t = today(), d = +t.slice(8, 10), mo = t.slice(0, 7), last = new Date(+mo.slice(0, 4), +mo.slice(5, 7), 0).getDate();
  if(d <= 7) return {mo:moAdd(mo, -1), end:true}; if(d >= last - 1) return {mo:mo, end:false}; return null }
function finBanners(mo){
  var h = '', due = metasDue(), r = retroMo();
  if(due.length) h += '<section class="pn-card fin-note"><span class="lab">lembrete de ' + MESES[+today().slice(5, 7) - 1] + '</span>' + due.map(function(m){ var v = Math.min(m.mensal, m.alvo - (m.saved || 0));
    return '<div class="row fin-due"><span class="grow">Guardar <b>' + brl(v) + '</b> para <b>' + esc(m.name) + '</b></span><button class="btn sm pri" data-act="metaPaid" data-id="' + esc(m.id) + '">' + ic('check') + 'Guardei</button><button class="btn sm ghost" data-act="metaSkip" data-id="' + esc(m.id) + '">Pular este mês</button></div>' }).join('') + '</section>';
  if(r) h += '<button class="pn-card fin-note retro-b" data-act="finRetro" data-m="' + r.mo + '"><span class="lab">' + (r.end ? 'retrospectiva pronta' : 'o mês está acabando') + '</span><span>' + (r.end ? 'Veja como foi ' + moLabel(r.mo) : 'Veja o resumo de ' + moLabel(r.mo) + ' até agora') + '</span>' + ic('right') + '</button>';
  return h;
}
function finMiniNotes(){ var due = metasDue(), r = retroMo(), h = '';
  if(due.length) h += '<a class="fin-mn" href="#financas">' + ic('bell') + '<span>Guardar ' + brl(Math.min(due[0].mensal, due[0].alvo - (due[0].saved || 0))) + ' para ' + esc(due[0].name) + (due.length > 1 ? ' e mais ' + (due.length - 1) : '') + '</span></a>';
  if(r) h += '<button class="fin-mn" data-act="finRetro" data-m="' + r.mo + '">' + ic('star') + '<span>' + (r.end ? 'Retrospectiva de ' + MESES[+r.mo.slice(5, 7) - 1] : 'Resumo do mês') + '</span></button>';
  return h }
function metaMark(id, how){ var m = clone(get('meta', id)); if(!m) return; var mo = today().slice(0, 7), v = Math.min(m.mensal, m.alvo - (m.saved || 0));
  m.pg = Object.assign({}, m.pg || {}); m.pg[mo] = how;
  if(how === 'ok'){ m.saved = Math.round(((m.saved || 0) + v) * 100) / 100; metaLog(m, v) }
  tx(how === 'ok' ? 'Guardado ' + brl(v) + ' em "' + m.name + '"' : 'Lembrete pulado este mês', function(){ put('meta', m) });
  if(how === 'ok' && m.saved >= m.alvo) toast('Meta "' + m.name + '" completa. Parabéns!') }
ACT.metaPaid = function(b){ metaMark(b.dataset.id, 'ok') };
ACT.metaSkip = function(b){ metaMark(b.dataset.id, 'skip') };

// ===== categorias: criar, renomear, excluir e escolher a cor =====
ACT.catColors = function(){
  var f = fcfg(), used = {};
  all('mov').forEach(function(m){ if(m.cat) used[(m.kind === 'in' ? 'in:' : 'out:') + m.cat] = (used[(m.kind === 'in' ? 'in:' : 'out:') + m.cat] || 0) + 1 });
  var mk = function(k, c){ return {k:k, orig:c, name:c, color:(f.colors || {})[c] || catColor(c), del:false} };
  var L = f.catsOut.map(function(c){ return mk('out', c) }).concat(f.catsIn.map(function(c){ return mk('in', c) }));
  Object.keys(used).forEach(function(key){ var k = key.slice(0, key.indexOf(':')), c = key.slice(key.indexOf(':') + 1); if(!L.some(function(x){ return x.k === k && x.orig === c })) L.push(mk(k, c)) });
  var md = modal('<h2>Categorias</h2><p class="small muted" style="margin-top:-6px">Mude o nome, a cor ou exclua. Ao renomear, os movimentos antigos mudam junto; ao excluir, eles vão para "Outros".</p><div data-list></div><div class="acts"><button type="button" class="btn ghost" data-close>Cancelar</button><button type="button" class="btn pri" data-x="ok">Salvar</button></div>', {wide:true});
  var box = md.querySelector('[data-list]');
  var rowH = function(x, i){ var n = used[x.k + ':' + x.orig] || 0, fixed = x.orig === 'Outros';
    return '<div class="ccrow' + (x.del ? ' del' : '') + '" data-i="' + i + '"><span class="ccdot" style="background:' + x.color + '"></span><input class="ccname" data-n value="' + esc(x.name) + '" maxlength="30"' + (x.del ? ' disabled' : '') + (fixed ? ' readonly title="Outros sempre existe"' : '') + '>' +
      '<span class="small muted ccn">' + (n ? n + ' mov.' : '') + '</span>' +
      (x.del ? '<button type="button" class="btn sm ghost" data-undo>Desfazer</button>' : '<span class="ccsw">' + HL.map(function(h){ return '<button type="button" class="sw' + (h[0] === x.color ? ' on' : '') + '" style="background:' + h[0] + '" data-v="' + h[0] + '" aria-label="' + h[1] + '"></button>' }).join('') + '</span>' + (fixed ? '<span class="ccx"></span>' : '<button type="button" class="btn ic sm ccx" data-del aria-label="Excluir">' + ic('trash') + '</button>')) + '</div>' };
  var draw = function(){ box.innerHTML = [['out', 'Gastos'], ['in', 'Entradas']].map(function(g){
    return '<h3 class="rt-h">' + g[1].toLowerCase() + '</h3><div class="ccl">' + L.map(function(x, i){ return x.k === g[0] ? rowH(x, i) : '' }).join('') + '</div><div class="row ccadd"><input data-new="' + g[0] + '" placeholder="Nova categoria de ' + (g[0] === 'in' ? 'entrada' : 'gasto') + '" maxlength="30"><button type="button" class="btn sm" data-add="' + g[0] + '">' + ic('plus') + 'Adicionar</button></div>' }).join('');
    $$('.ccrow', box).forEach(function(r){ var x = L[+r.dataset.i];
      r.querySelector('[data-n]').oninput = function(e){ x.name = e.target.value };
      $$('.sw', r).forEach(function(b){ b.onclick = function(){ x.color = b.dataset.v; $$('.sw', r).forEach(function(y){ y.classList.toggle('on', y === b) }); r.querySelector('.ccdot').style.background = x.color } });
      var d = r.querySelector('[data-del]'); if(d) d.onclick = function(){ if(x.orig == null) L.splice(+r.dataset.i, 1); else x.del = true; draw() };
      var u = r.querySelector('[data-undo]'); if(u) u.onclick = function(){ x.del = false; draw() } });
    $$('[data-add]', box).forEach(function(b){ var inp = box.querySelector('[data-new="' + b.dataset.add + '"]');
      var go = function(){ var v = inp.value.trim(); if(!v) return; if(L.some(function(x){ return x.k === b.dataset.add && !x.del && x.name.trim().toLowerCase() === v.toLowerCase() })){ toast('Essa categoria já existe'); return }
        var n = L.filter(function(x){ return x.k === b.dataset.add }).length, c = {k:b.dataset.add, orig:null, name:v, color:HL[(L.length) % HL.length][0], del:false};
        var oi = -1; L.forEach(function(x, i){ if(x.k === b.dataset.add && x.orig === 'Outros') oi = i });
        if(oi >= 0) L.splice(oi, 0, c); else L.push(c); draw(); var ni = box.querySelector('[data-new="' + b.dataset.add + '"]'); if(ni) ni.focus() };
      b.onclick = go; inp.onkeydown = function(e){ if(e.key === 'Enter'){ e.preventDefault(); go() } } }) };
  draw();
  md.querySelector('[data-x=ok]').onclick = function(){
    var bad = '', seen = {};
    L.forEach(function(x){ if(x.del) return; x.name = x.name.trim(); if(!x.name) bad = 'Toda categoria precisa de um nome'; var key = x.k + ':' + x.name.toLowerCase(); if(seen[key]) bad = 'Tem duas categorias "' + x.name + '"'; seen[key] = 1 });
    if(bad){ toast(bad); return }
    var nf = clone(fcfg()), cols = {}, lim = {}, ren = {};
    ['out', 'in'].forEach(function(k){ var l = L.filter(function(x){ return x.k === k && !x.del }).map(function(x){ return x.name }); if(l.indexOf('Outros') < 0) l.push('Outros'); nf[k === 'in' ? 'catsIn' : 'catsOut'] = l });
    L.forEach(function(x){ if(x.orig != null) ren[x.k + ':' + x.orig] = x.del ? 'Outros' : x.name; if(!x.del) cols[x.name] = x.color;
      if(x.k === 'out' && !x.del && x.orig != null && nf.limits[x.orig] > 0) lim[x.name] = nf.limits[x.orig] });
    nf.colors = cols; nf.limits = lim;
    var ch = all('mov').filter(function(m){ var to = ren[(m.kind === 'in' ? 'in:' : 'out:') + m.cat]; return to && to !== m.cat });
    tx('Categorias salvas', function(){
      ch.forEach(function(m){ var o = clone(m); o.cat = ren[(m.kind === 'in' ? 'in:' : 'out:') + m.cat]; put('mov', o) });
      put('cfg', Object.assign({}, cfg(), {fin:nf, id:'main'})) });
    if(FIN.cat && !nf.catsOut.concat(nf.catsIn).some(function(c){ return c === FIN.cat })) FIN.cat = '';
    closeModal(md.parentNode) };
};

// ===== retrospectiva do mês =====
function finRetroHtml(mo){
  var s = finSum(mo), pm = moAdd(mo, -1), p = finSum(pm), ms = movsOf(mo), outs = ms.filter(function(m){ return m.kind === 'out' }), f = fcfg();
  var now = mo === today().slice(0, 7), name = MESES[+mo.slice(5, 7) - 1], pname = MESES[+pm.slice(5, 7) - 1];
  var head = '<span class="lab">' + (now ? 'resumo até agora' : 'retrospectiva') + '</span><h2 style="margin-top:4px">' + esc(name.charAt(0).toUpperCase() + name.slice(1)) + ' ' + mo.slice(0, 4) + '</h2>';
  if(!ms.length) return head + '<p class="empty">Nenhum movimento registrado neste mês.</p>';
  var tot = outs.reduce(function(a, m){ return a + m.val }, 0);
  var cats = Object.keys(s.byCat).sort(function(a, b){ return s.byCat[b] - s.byCat[a] });
  var big = outs.slice().sort(function(a, b){ return b.val - a.val })[0];
  var days = now ? +today().slice(8, 10) : new Date(+mo.slice(0, 4), +mo.slice(5, 7), 0).getDate();
  var cmp = '';
  if(p.out + p.card > 0){ var d = (s.out + s.card) / (p.out + p.card) - 1; cmp = Math.abs(d) < .03 ? 'Você gastou quase o mesmo que em ' + pname + '.' : 'Você gastou ' + Math.round(Math.abs(d) * 100) + '% ' + (d < 0 ? 'menos' : 'mais') + ' que em ' + pname + '.' }
  var lk = Object.keys(f.limits).filter(function(c){ return f.limits[c] > 0 }), over = lk.filter(function(c){ return (s.byCat[c] || 0) > f.limits[c] });
  var saved = 0, mt = all('meta').map(function(m){ var v = (m.log || []).filter(function(l){ return l.d.slice(0, 7) === mo }).reduce(function(a, l){ return a + l.v }, 0); saved += v; return {m:m, v:v} });
  var formas = {}; outs.forEach(function(m){ var k = m.forma || 'Pix'; formas[k] = (formas[k] || 0) + m.val });
  var msg = s.left > 0 ? (saved > 0 ? 'Sobrou dinheiro e você ainda guardou para as suas metas. Mês caprichado.' : 'Fechou no azul. Que tal separar uma parte para uma meta?') : 'Saiu mais do que entrou. Sem drama: o próximo mês é uma página nova.';
  return head +
    '<div class="rt-sum"><div><span class="lab">entrou</span><b>' + brl(s.inn) + '</b></div><div><span class="lab">saiu</span><b>' + brl(s.out) + '</b></div><div class="rt-hl"><span class="lab">sobrou</span><b>' + brl(s.left) + '</b></div>' + (s.card ? '<div><span class="lab">cartão dos pais</span><b>' + brl(s.card) + '</b></div>' : '') + '</div>' +
    (cmp ? '<p>' + cmp + '</p>' : '') +
    (cats.length ? '<h3 class="rt-h">para onde foi o dinheiro</h3>' + cats.map(function(c){ var v = s.byCat[c], pc = tot ? v / tot : 0; return '<div class="rt-bar"><span class="rt-l">' + hlCat(c) + '</span><span class="rt-t"><i style="width:' + Math.max(2, pc * 100) + '%;background:' + catColor(c) + '"></i></span><span class="rt-v">' + brl(v) + ' <small class="muted">' + Math.round(pc * 100) + '%</small></span></div>' }).join('') : '') +
    '<div class="rt-facts">' +
      (big ? '<div><span class="lab">maior gasto</span><b>' + brl(big.val) + '</b><small class="muted">' + esc(big.desc || big.cat) + ' · ' + fmtD(big.date, {short:1}) + '</small></div>' : '') +
      '<div><span class="lab">média por dia</span><b>' + brl(tot / days) + '</b><small class="muted">' + outs.length + ' gasto' + (outs.length === 1 ? '' : 's') + ' em ' + days + ' dias</small></div>' +
      (lk.length ? '<div><span class="lab">limites</span><b>' + (lk.length - over.length) + ' de ' + lk.length + '</b><small class="muted">' + (over.length ? 'passou em ' + esc(over.join(', ')) : 'todos respeitados') + '</small></div>' : '') +
      '<div><span class="lab">guardado nas metas</span><b>' + brl(saved) + '</b><small class="muted">' + mt.filter(function(x){ return x.v > 0 }).map(function(x){ return esc(x.m.name) }).join(', ') + '</small></div>' +
    '</div>' +
    (Object.keys(formas).length > 1 ? '<p class="small muted">Formas de pagamento: ' + Object.keys(formas).map(function(k){ return esc(k) + ' ' + brl(formas[k]) }).join(' · ') + '</p>' : '') +
    (mt.length ? '<h3 class="rt-h">metas</h3>' + mt.map(function(x){ var pc = Math.min(1, (x.m.saved || 0) / x.m.alvo); return '<div class="rt-bar"><span class="rt-l">' + esc(x.m.name) + '</span><span class="rt-t"><i style="width:' + pc * 100 + '%"></i></span><span class="rt-v">' + Math.round(pc * 100) + '%' + (x.v ? ' <small class="muted">+' + brl(x.v) + '</small>' : '') + '</span></div>' }).join('') : '') +
    (now ? '' : '<p class="rt-msg">' + msg + '</p>');
}
ACT.finRetro = function(b){ modal(finRetroHtml(b.dataset.m) + '<div class="acts"><button class="btn pri" data-close>Fechar</button></div>', {wide:true}) };

// ===== estimativa da meta: quanto por mês até o prazo, ou quando chega com o valor mensal =====
function moIdx(mo){ return +mo.slice(0, 4) * 12 + (+mo.slice(5, 7) - 1) }
function metaPlan(m){
  var falta = Math.round((m.alvo - (m.saved || 0)) * 100) / 100; if(!(m.alvo > 0)) return '';
  if(falta <= 0) return 'Meta completa.';
  var mo = today().slice(0, 7), start = m.pg && m.pg[mo] === 'ok' ? moAdd(mo, 1) : mo, out = [];
  var mlab = function(x){ return MESES[+x.slice(5, 7) - 1] + ' de ' + x.slice(0, 4) };
  if(m.prazo){ var n = moIdx(m.prazo.slice(0, 7)) - moIdx(start) + 1;
    if(n <= 0) out.push('O prazo já passou; faltam ' + brl(falta) + '.');
    else out.push('Para chegar até ' + mlab(m.prazo) + ': guarde <b>' + brl(Math.ceil(falta / n * 100) / 100) + ' por mês</b> (' + n + (n === 1 ? ' mês' : ' meses') + ').') }
  if(m.mensal > 0){ var k = Math.ceil(falta / m.mensal - 1e-9), end = moAdd(start, k - 1);
    var ok = !m.prazo || moIdx(end) <= moIdx(m.prazo.slice(0, 7));
    out.push('Guardando ' + brl(m.mensal) + ' por mês, você chega lá em <b>' + mlab(end) + '</b> (' + k + (k === 1 ? ' mês' : ' meses') + ')' + (m.prazo ? (ok ? ', dentro do prazo.' : ', depois do prazo.') : '.')) }
  return out.join(' ');
}
