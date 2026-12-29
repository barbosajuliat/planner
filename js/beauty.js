// ===== penteadeira: produtos de beleza =====
var BCATS = [['skincare','Skincare'],['make','Maquiagem'],['perfume','Perfume'],['banho','Banho'],['cabelo','Cabelo']];
var BST = {tenho:'Tenho', acabando:'Acabando', acabou:'Acabou', quero:'Quero ter'};
var BAG = {sim:'Sim', talvez:'Talvez', nao:'Não'};
var BPR = {alta:'Alta', media:'Média', baixa:'Baixa'};
var BZ = {cat:'', st:''};
function bcatN(k){ var c = BCATS.filter(function(x){ return x[0] === k })[0]; return c ? c[1] : 'Outros' }
var PRN = {alta:0, media:1, baixa:2};
function prodSort(a, b){ return (PRN[a.prio] == null ? 3 : PRN[a.prio]) - (PRN[b.prio] == null ? 3 : PRN[b.prio]) || (a.name || '').localeCompare(b.name || '', 'pt') }

function prodCard(p){
  return '<button class="prod st-' + esc(p.st || 'tenho') + '" data-act="prodEdit" data-id="' + esc(p.id) + '">' +
    '<span class="row" style="justify-content:space-between;flex-wrap:nowrap;gap:8px"><b class="pn">' + esc(p.name) + '</b>' + (p.prio ? '<span class="tag pr-' + p.prio + '">' + BPR[p.prio] + '</span>' : '') + '</span>' +
    (p.brand ? '<span class="small muted">' + esc(p.brand) + '</span>' : '') +
    '<span class="row" style="gap:6px;margin-top:4px"><span class="tag stt">' + BST[p.st || 'tenho'] + '</span>' + (p.again ? '<span class="tag ag-' + p.again + '">' + (p.again === 'nao' ? 'não compraria de novo' : p.again === 'sim' ? 'compraria de novo' : 'talvez compre de novo') + '</span>' : '') + '</span>' +
    (p.note ? '<span class="small muted pnote">' + esc(p.note) + '</span>' : '') + '</button>';
}
function renderBeleza(v){
  var ps = all('prod');
  var buy = ps.filter(function(p){ return (p.st === 'acabou' || p.st === 'acabando') && p.again !== 'nao' || p.st === 'quero' }).sort(prodSort);
  var list = ps.filter(function(p){ return (!BZ.cat || p.cat === BZ.cat) && (!BZ.st || (p.st || 'tenho') === BZ.st) });
  var chip = function(k, v2, lab, cur){ return '<button class="chip' + (cur === v2 ? ' on' : '') + '" data-act="bzF" data-k="' + k + '" data-v="' + v2 + '">' + lab + '</button>' };
  var cats = BCATS.concat(ps.some(function(p){ return !p.cat || !BCATS.some(function(c){ return c[0] === p.cat }) }) ? [['outros','Outros']] : []);
  var groups = (BZ.cat ? cats.filter(function(c){ return c[0] === BZ.cat }) : cats).map(function(c){
    var it = list.filter(function(p){ return c[0] === 'outros' ? (!p.cat || !BCATS.some(function(b){ return b[0] === p.cat })) : p.cat === c[0] }).sort(prodSort);
    if(!it.length && (BZ.st || !BZ.cat)) return '';
    return '<section class="pn-card"><h2 class="pn-t">' + c[1].toLowerCase() + '<button class="btn sm" data-act="prodNew" data-c="' + c[0] + '">' + ic('plus') + 'Produto</button></h2>' + (it.length ? '<div class="prods">' + it.map(prodCard).join('') + '</div>' : '<p class="empty">Nada aqui ainda.</p>') + '</section>' }).join('');
  v.innerHTML = '<div class="fin">' +
    '<div class="row" style="gap:8px"><div class="row" style="gap:6px">' + chip('cat', '', 'Tudo', BZ.cat) + BCATS.map(function(c){ return chip('cat', c[0], c[1], BZ.cat) }).join('') + '</div><span class="grow"></span><button class="btn pri" data-act="prodNew" data-c="' + (BZ.cat || 'skincare') + '">' + ic('plus') + 'Produto</button></div>' +
    '<div class="row" style="gap:6px"><span class="small muted">mostrar:</span>' + chip('st', '', 'Todos', BZ.st) + Object.keys(BST).map(function(k){ return chip('st', k, BST[k], BZ.st) }).join('') + '</div>' +
    (buy.length ? '<section class="pn-card hl2"><h2 class="pn-t">para comprar</h2><div class="pn-list">' + buy.map(function(p){ return '<button class="pn-ev" data-act="prodEdit" data-id="' + esc(p.id) + '"><span class="tm">' + (p.prio ? BPR[p.prio] : '—') + '</span><span class="grow">' + esc(p.name) + (p.brand ? ' <small>' + esc(p.brand) + '</small>' : '') + '</span><span class="small muted">' + BST[p.st] + ' · ' + bcatN(p.cat) + '</span></button>' }).join('') + '</div></section>' : '') +
    (ps.length ? groups || '<p class="empty">Nenhum produto com esse filtro.</p>' : '<section class="pn-card"><p class="empty" style="margin:0 0 10px">Coloque aqui seus produtos de skincare, maquiagem, perfume e banho. Marque quando acabarem, se compraria de novo e a prioridade; o que precisa comprar aparece numa lista no topo.</p><button class="btn pri" data-act="prodNew" data-c="skincare">' + ic('plus') + 'Primeiro produto</button></section>') +
  '</div>';
}
ACT.bzF = function(b){ BZ[b.dataset.k] = b.dataset.v; scheduleRender(true) };
function segH(name, opts, cur, none){ return '<div class="seg" data-seg="' + name + '">' + (none ? '<button type="button" data-v="" class="' + (!cur ? 'on' : '') + '">' + none + '</button>' : '') + Object.keys(opts).map(function(k){ return '<button type="button" data-v="' + k + '" class="' + (cur === k ? 'on' : '') + '">' + opts[k] + '</button>' }).join('') + '</div>' }
function prodModal(p){
  var isNew = !p.id, val = {cat:p.cat || 'skincare', st:p.st || 'tenho', again:p.again || '', prio:p.prio || ''};
  var cats = {}; BCATS.forEach(function(c){ cats[c[0]] = c[1] });
  var md = modal('<h2>' + (isNew ? 'Novo produto' : esc(p.name)) + '</h2><form>' +
    '<div class="f2"><label class="f">Produto<input name="name" value="' + esc(p.name || '') + '" placeholder="Ex.: protetor solar" required></label><label class="f">Marca<input name="brand" value="' + esc(p.brand || '') + '"></label></div>' +
    '<label class="f">Tipo</label>' + segH('cat', cats, val.cat) +
    '<label class="f">Situação</label>' + segH('st', BST, val.st) +
    '<label class="f">Compraria de novo?</label>' + segH('again', BAG, val.again, 'Ainda não sei') +
    '<label class="f">Prioridade</label>' + segH('prio', BPR, val.prio, 'Sem') +
    '<label class="f">Observação<input name="note" value="' + esc(p.note || '') + '" placeholder="Ex.: cor 02, comprar na Sephora"></label>' +
    '<div class="acts">' + (isNew ? '' : '<button type="button" class="btn dng" data-x="del">' + ic('trash') + 'Excluir</button><button type="button" class="btn" data-x="wish">' + ic('star') + 'Lista de desejos</button><span class="grow"></span>') + '<button type="button" class="btn ghost" data-close>Cancelar</button><button class="btn pri">Salvar</button></div></form>', {wide:true});
  $$('[data-seg]', md).forEach(function(g){ $$('button', g).forEach(function(b){ b.onclick = function(){ val[g.dataset.seg] = b.dataset.v; $$('button', g).forEach(function(x){ x.classList.toggle('on', x === b) }) } }) });
  var dl = md.querySelector('[data-x=del]'); if(dl) dl.onclick = function(){ closeModal(md.parentNode); tx('Produto excluído', function(){ del('prod', p.id) }) };
  var wb = md.querySelector('[data-x=wish]'); if(wb) wb.onclick = function(){ closeModal(md.parentNode); tx('Colocado na lista de desejos (Finanças)', function(){ put('wish', {name:p.name + (p.brand ? ' · ' + p.brand : ''), price:0, store:'', link:''}) }) };
  md.querySelector('form').onsubmit = function(e){ e.preventDefault(); var o = Object.assign(clone(p), val, {name:fv(md, 'name'), brand:fv(md, 'brand'), note:fv(md, 'note')}); tx(isNew ? 'Produto adicionado' : 'Produto salvo', function(){ put('prod', o) }); closeModal(md.parentNode) };
}
ACT.prodNew = function(b){ prodModal({cat:b.dataset.c}) };
ACT.prodEdit = function(b){ var p = get('prod', b.dataset.id); if(p) prodModal(clone(p)) };
