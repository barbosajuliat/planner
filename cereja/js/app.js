// ===== telas =====
var UI = {tab:'hoje', date:today(), wk:0, pop:null, ringFrom:null};
var TABS = [['hoje','Hoje'],['evol','Evolução'],['+'],['rec','Receitas'],['meta','Metas']];
function render(){
  $('#tabs').innerHTML = TABS.map(function(t){ return t[0] === '+' ? '<button class="plus" data-a="pick" aria-label="Adicionar alimento">' + ic('plus') + '</button>' : '<button class="' + (t[0] === UI.tab ? 'on' : '') + '" data-a="tab" data-t="' + t[0] + '"' + (t[0] === UI.tab ? ' aria-current="page"' : '') + '>' + ic(t[0]) + t[1] + '</button>' }).join('');
  $('#view').innerHTML = {hoje:vHoje, evol:vEvol, rec:vRec, meta:vMeta}[UI.tab](); UI.pop = null;
  if(UI.tab === 'hoje') ringAnim(); if(UI.tab === 'evol') drawCharts();
}
ACT.tab = function(b){ if(b.dataset.t === 'hoje' && UI.tab === 'hoje') UI.date = today(); UI.tab = b.dataset.t; UI.ringFrom = null; render(); scrollTo(0, 0) };

// ----- hoje -----
var CIRC = 2 * Math.PI * 88;
function macBars(t, g, tap){ var tag = tap ? 'button' : 'div'; return '<' + tag + ' class="mac"' + (tap ? ' data-a="nutri" aria-label="Ver todos os nutrientes"' : '') + '>' + [['Proteína','p','prot'],['Carboidrato','c','carb'],['Gordura','f','fat']].map(function(m){ return '<div><span>' + m[0] + '</span><b>' + fmt(t[m[1]]) + '</b><span style="display:inline">' + (g ? ' / ' + fmt(g[m[1]]) : '') + ' g</span><div class="bar"><i style="--c:var(--' + m[2] + ');width:' + (g && g[m[1]] ? Math.min(100, t[m[1]] / g[m[1]] * 100) : 0) + '%"></i></div></div>' }).join('') + '</' + tag + '>' }
function vHoje(){
  var d = UI.date, x = day(d), g = goalFor(d), t = sumN(x.items), left = g ? g.k - Math.round(t.k) : 0, mon = addD(d, -((pd(d).getDay() + 6) % 7));
  var h = '<div class="hero"><div class="fx sb"><button class="ib" data-a="mvDay" data-n="-1" aria-label="Dia anterior">' + ic('left') + '</button><label class="press" style="position:relative;text-align:center"><h1>' + esc(dName(d)) + '</h1><input type="date" id="goDay" value="' + d + '" aria-label="Escolher data" style="position:absolute;inset:0;opacity:0;width:100%"></label><button class="ib" data-a="mvDay" data-n="1" aria-label="Próximo dia">' + ic('right') + '</button></div><div class="week">';
  for(var i = 0; i < 7; i++){ var w = addD(mon, i), wg = goalFor(w), wt = sumN(day(w).items).k; h += '<button class="' + (w === d ? 'on' : '') + '" data-a="goDay" data-d="' + w + '" aria-label="' + esc(dLabel(w, {weekday:'long', day:'numeric', month:'long'})) + '">' + dLabel(w, {weekday:'narrow'}) + '<b>' + pd(w).getDate() + '</b><i style="--w:' + (wg ? Math.min(100, wt / wg.k * 100) : wt ? 100 : 0) + '%"></i></button>' }
  h += '</div><button class="ring" data-a="nutri" data-noripple="1" aria-label="' + (g ? fmt(t.k) + ' de ' + fmt(g.k) + ' kcal' : fmt(t.k) + ' kcal') + '. Ver nutrientes"><svg viewBox="0 0 200 200"><circle class="t" cx="100" cy="100" r="88"/><circle class="v" cx="100" cy="100" r="88" stroke-dasharray="' + CIRC + '" stroke-dashoffset="' + CIRC + '" data-p="' + (g ? Math.min(1, t.k / g.k) : 0) + '"/></svg><div><b>' + fmt(g ? Math.abs(left) : t.k) + '</b><span>' + (g ? (left >= 0 ? 'kcal restantes' : 'kcal além da meta') : 'kcal registradas') + '</span>' + (g ? '<span class="m">' + fmt(t.k) + ' de ' + fmt(g.k) + '</span>' : '') + '</div></button>' + macBars(t, g, true);
  if(!g) h += '<div class="onb"><h3>Defina sua meta</h3><p class="s m" style="margin:4px 0 12px">Preencha seus dados para ver uma sugestão de calorias e macros, ou digite os números que você já tem.</p><div class="fx"><button class="btn p sm grow" data-a="profile">Calcular</button><button class="btn sm grow" data-a="goals">Digitar</button></div></div>';
  h += '</div><section class="pad">';
  h += '<button class="btn b w" style="margin-bottom:18px" data-a="quickKcal">' + ic('fast') + 'Lançar só o valor</button>';
  ALLM.forEach(function(m){
    if(m[0] === 'dia' && !x.items.some(function(i){ return i.meal === 'dia' })) return;
    var l = x.items.filter(function(i){ return i.meal === m[0] }), s = sumN(l);
    h += '<div class="meal"><div class="fx"><h2 class="grow" style="font-size:19px">' + m[1] + '</h2>' + (l.length ? '<b>' + fmt(s.k) + ' kcal</b>' : '') + '<button class="ib" style="margin-right:-10px" data-a="mealMenu" data-m="' + m[0] + '" aria-label="Opções de ' + m[1] + '">' + ic('dots') + '</button></div><div class="rows">' + l.map(function(i){ return swRow('<span class="grow"><span class="n">' + esc(i.name) + '</span><span class="d">' + esc(qtyText(i)) + '</span></span><span class="k">' + fmt(i.n.k * i.g / 100) + '</span>', {a:'editItem', hold:'itemMenu', del:'delItem', id:i.id, cls:i.id === UI.pop ? 'pop' : ''}) }).join('') + '</div>' + (m[0] === 'dia' ? '' : '<button class="add" data-a="pick" data-meal="' + m[0] + '" style="padding-right:14px">' + ic('plus') + 'Adicionar</button>') + '</div>';
  });
  h += '</section>';
  var wg2 = g && g.water, wpc = wg2 ? Math.min(100, x.water / wg2 * 100) : Math.min(100, x.water / 20);
  h += '<section class="pad"><div class="water"><div class="lv" style="--h:' + wpc + '%"></div><div class="fx sb"><div><h3>Água</h3><span class="big">' + fmt(x.water / 1000, 2) + ' L</span>' + (wg2 ? '<span> de ' + fmt(wg2 / 1000, 1) + ' L</span>' : '') + '</div><button class="ib" data-a="water" data-n="-1" aria-label="Desfazer última água"' + (x.water ? '' : ' hidden') + '>' + ic('undo') + '</button></div><div class="fx" style="margin-top:14px">' + [200,300,500].map(function(n){ return '<button class="btn sm" data-a="water" data-n="' + n + '">+' + n + ' ml</button>' }).join('') + '</div></div></section>';
  h += '<section class="pad"><div class="fx sb"><h2 style="font-size:19px">Exercícios</h2>' + (x.ex.length ? '<b>' + fmt(x.ex.reduce(function(a, e){ return a + (+e.k || 0) }, 0)) + ' kcal</b>' : '') + '</div><div class="rows">' + x.ex.map(function(e){ return swRow('<span class="grow"><span class="n">' + esc(e.name) + '</span><span class="d">' + fmt(e.min) + ' min</span></span><span class="k">' + fmt(e.k) + '</span>', {a:'editEx', hold:'editEx', del:'delEx', id:e.id}) }).join('') + '</div><button class="add" data-a="addEx" style="padding-right:14px">' + ic('plus') + 'Adicionar exercício</button>' + (x.ex.length ? '<p class="s m">Gasto estimado. Não altera sua meta, que já considera seu nível de atividade.</p>' : '') + '</section>';
  return h;
}
function ringAnim(){ var c = $('.ring .v'), p = +c.dataset.p; if(UI.ringFrom != null) c.style.strokeDashoffset = CIRC * (1 - UI.ringFrom); c.style.visibility = p ? '' : 'hidden'; c.getBoundingClientRect(); requestAnimationFrame(function(){ c.style.strokeDashoffset = CIRC * (1 - p) }); UI.ringFrom = p }
document.addEventListener('change', function(e){ if(e.target.id === 'goDay' && isDate(e.target.value)){ UI.date = e.target.value; render() } });
ACT.goDay = function(b){ UI.date = b.dataset.d; render() };
ACT.mvDay = function(b){ UI.date = addD(UI.date, +b.dataset.n); render() };
function item(id){ return day(UI.date).items.filter(function(i){ return i.id === id })[0] }
ACT.editItem = function(b){ var i = item(b.dataset.id); if(i.qk) return quickSheet(i); var f = food(i.fid); openFood({id:i.fid, name:i.name, n:i.n, ps:f ? f.ps : i.l && i.q && i.l !== 'gramas' && i.l !== 'ml' && !/^100 /.test(i.l) ? [[i.l, i.g / i.q]] : [], src:f ? f.src : '', brand:f && f.brand, liq:!!i.liq}, i) };
ACT.delItem = function(b){ var d = UI.date; change('Alimento excluído', function(){ var x = day(d, true); x.items = x.items.filter(function(i){ return i.id !== b.dataset.id }) }, true) };
ACT.itemMenu = function(b){
  var i = item(b.dataset.id), fav = DB.fav.indexOf(i.fid) >= 0; if(!i) return;
  menu(i.name, [['edit',i.qk ? 'Editar valor' : 'Editar quantidade',function(){ ACT.editItem(b) }],['copy','Duplicar',function(){ var n = Object.assign({}, i, {id:uid()}); UI.pop = n.id; change('Alimento duplicado', function(){ var l = day(UI.date).items; l.splice(l.indexOf(i) + 1, 0, n) }, true) }],['move','Mover para outra refeição',function(){ menu('Mover para', MEALS.filter(function(m){ return m[0] !== i.meal }).map(function(m){ return ['right', m[1], function(){ UI.pop = i.id; change('Movido para ' + m[1], function(){ i.meal = m[0] }, true) }] })) }]].concat(food(i.fid) ? [['star', fav ? 'Tirar dos favoritos' : 'Favoritar', function(){ change(fav ? 'Tirado dos favoritos' : 'Nos favoritos', function(){ if(fav) DB.fav.splice(DB.fav.indexOf(i.fid), 1); else DB.fav.unshift(i.fid) }) }]] : []).concat([['trash','Excluir',function(){ ACT.delItem(b) }]]));
};
ACT.mealMenu = function(b){
  var m = b.dataset.m, l = day(UI.date).items.filter(function(i){ return i.meal === m });
  menu(mealName(m), [['copy','Copiar de outro dia',function(){ copySheet(m) }]].concat(DB.saved.length ? [['rec','Usar refeição salva',function(){ openPicker({meal:m, date:UI.date}); PK.tab = 'saved'; pkDraw() }]] : []).concat(l.length ? [['save','Salvar esta refeição',function(){ nameSheet('Salvar refeição', mealName(m) + ' de sempre', function(n){ change('Refeição salva', function(){ DB.saved.push({id:uid(), name:n, items:l.map(function(i){ return Object.assign({}, i) })}) }) }) }],['trash','Limpar refeição',function(){ change('Refeição limpa', function(){ var x = day(UI.date); x.items = x.items.filter(function(i){ return i.meal !== m }) }, true) }]] : []));
};
// lança calorias (e macros, se a pessoa tiver) sem escolher alimentos
function quickSheet(it, meal){
  var m = it ? it.meal : meal || 'dia', d0 = UI.date, F = [['p','Proteína (g)'],['c','Carbo (g)'],['f','Gordura (g)']];
  var days = it ? '' : '<div class="chips wrap" style="margin:-4px 0 0;padding:0">' + [['Hoje',0],['Ontem',-1],['Anteontem',-2]].map(function(x){ return '<button class="chip press" data-qd="' + addD(today(), x[1]) + '">' + x[0] + '</button>' }).join('') + '</div>';
  var s = sheet({title:it ? 'Editar valor' : 'Lançar só o valor', body:'<div class="gap"><div class="g2"><label class="f">Dia<input type="date" id="qkD" value="' + d0 + '"></label><label class="f">Onde entra<select id="qkM">' + ALLM.map(function(x){ return '<option value="' + x[0] + '"' + (x[0] === m ? ' selected' : '') + '>' + x[1] + '</option>' }).join('') + '</select></label></div>' + days +
    '<label class="f">Calorias (kcal)<input id="qkK" inputmode="decimal" autocomplete="off" style="font-size:24px;font-weight:650;min-height:60px" value="' + (it ? inp(it.n.k) : '') + '"></label><div class="g3">' + F.map(function(x){ return '<label class="f">' + x[1] + '<input id="qk_' + x[0] + '" inputmode="decimal" autocomplete="off" value="' + (it ? inp(it.n[x[0]]) : '') + '"></label>' }).join('') + '</div><p class="s m">Os macros são opcionais. Sem eles, o dia conta só nas calorias.</p></div>',
    foot:(it ? '<button class="btn press" id="qkX">Excluir</button>' : '') + '<button class="btn p press" id="qkOk">Salvar</button>'});
  var dt = $('#qkD', s.el), mark = function(){ $$('[data-qd]', s.el).forEach(function(b){ b.classList.toggle('on', b.dataset.qd === dt.value) }) }; dt.onchange = mark; mark();
  $$('[data-qd]', s.el).forEach(function(b){ b.onclick = function(){ dt.value = b.dataset.qd; mark() } });
  if(it) $('#qkX', s.el).onclick = function(){ s.close(); ACT.delItem({dataset:{id:it.id}}) };
  $('#qkOk', s.el).onclick = function(){
    var d = dt.value, k = num($('#qkK', s.el).value), n = {k:k, fi:null, su:null, na:null}; if(!isDate(d)) return toast('Confira o dia'); if(!k || k > 20000) return toast('Informe as calorias');
    var bad = F.some(function(x){ var t = $('#qk_' + x[0], s.el).value; n[x[0]] = num(t); return t.trim() && n[x[0]] == null }); if(bad) return toast('Confira os macros');
    var o = {id:it ? it.id : uid(), fid:'', name:'Valor lançado', meal:$('#qkM', s.el).value, g:100, qk:1, n:n}; closeAll(); UI.date = d; UI.pop = o.id;
    change(fmt(k) + ' kcal em ' + dName(d).toLowerCase(), function(){ if(it){ var x = day(d0); x.items = x.items.filter(function(i){ return i.id !== it.id }) } day(d, true).items.push(o) }, true);
  };
}
ACT.quickKcal = function(){ quickSheet(null, PK && PK.ctx.meal) };
function nameSheet(title, v, cb){ var s = sheet({title:title, body:'<label class="f">Nome<input id="nmI" value="' + esc(v) + '" autocomplete="off"></label>', foot:'<button class="btn p press" id="nmOk">Salvar</button>'}); $('#nmOk', s.el).onclick = function(){ var n = $('#nmI', s.el).value.trim(); if(!n) return toast('Dê um nome'); s.close(); cb(n) } }
function copySheet(m){
  var to = UI.date, s = sheet({title:'Copiar para ' + mealName(m), full:true, body:'<label class="f">Dia de origem<input type="date" id="cpD" value="' + addD(to, -1) + '"></label><div id="cpL" style="margin-top:18px"></div>'});
  function draw(){
    var d = $('#cpD', s.el).value, x = isDate(d) ? day(d) : {items:[]};
    $('#cpL', s.el).innerHTML = ALLM.map(function(k){ var l = x.items.filter(function(i){ return i.meal === k[0] }); return l.length ? '<div class="meal"><div class="fx"><div class="grow"><h3>' + k[1] + '</h3><p class="s m">' + esc(l.map(function(i){ return i.name }).join(', ')) + ' · ' + fmt(sumN(l).k) + ' kcal</p></div><button class="btn sm press" data-k="' + k[0] + '">Copiar</button></div></div>' : '' }).join('') || empty('Nada registrado nesse dia.');
    $$('[data-k]', s.el).forEach(function(b){ b.onclick = function(){ s.close(); change('Refeição copiada', function(){ x.items.filter(function(i){ return i.meal === b.dataset.k }).forEach(function(i){ day(to, true).items.push(Object.assign({}, i, {id:uid(), meal:m})) }) }, true) } });
  }
  $('#cpD', s.el).onchange = draw; draw();
}
ACT.nutri = function(){
  var x = day(UI.date), g = goalFor(UI.date), t = sumN(x.items);
  var r = function(n, k, u, tg){ return '<dt>' + n + (t.miss[k] ? '<span class="s m" style="display:block">' + t.miss[k] + (t.miss[k] > 1 ? ' alimentos' : ' alimento') + ' sem esse dado</span>' : '') + '</dt><dd>' + fmt(t[k], k === 'k' || k === 'na' ? 0 : 1) + (tg ? ' / ' + fmt(tg) : '') + ' ' + u + '</dd>' }; g = g || {};
  sheet({title:'Nutrientes de ' + dName(UI.date).toLowerCase(), body:'<dl class="dl">' + r('Calorias','k','kcal',g.k) + r('Proteína','p','g',g.p) + r('Carboidrato','c','g',g.c) + r('Gordura','f','g',g.f) + r('Fibra','fi','g',g.fi) + r('Açúcar total','su','g') + r('Sódio','na','mg',g.na) + '</dl>' + (g.na ? '<p class="s m" style="margin-top:10px">O número do sódio é um limite diário, não algo a alcançar. A tabela TACO não informa açúcar.</p>' : '')});
};
var WL = {};
ACT.water = function(b){ var n = +b.dataset.n, d = UI.date, l = WL[d] = WL[d] || []; if(n < 0) n = -(l.pop() || Math.min(200, day(d).water)); else l.push(n); change(null, function(){ var x = day(d, true); x.water = Math.max(0, x.water + n) }) };
function exSheet(e){
  var w = lastW(), s = sheet({title:e ? 'Editar exercício' : 'Adicionar exercício', body:'<div class="gap"><label class="f">Exercício<select id="exN">' + EXS.map(function(x){ return '<option' + (e && e.name === x[0] ? ' selected' : '') + '>' + x[0] + '</option>' }).join('') + '</select></label><div class="g2"><label class="f">Minutos<input id="exM" inputmode="numeric" value="' + (e ? inp(e.min) : 30) + '"></label><label class="f">Calorias gastas<input id="exK" inputmode="numeric" value="' + (e ? inp(e.k) : '') + '"></label></div><p class="s m">' + (w ? 'Estimativa para ' + fmt(w, 1) + ' kg. Se seu relógio mostrar outro valor, digite por cima.' : 'Digite as calorias, ou preencha seu peso em Metas para o app estimar.') + '</p></div>', foot:'<button class="btn p press" id="exOk">Salvar</button>'});
  function est(){ if(w) $('#exK', s.el).value = Math.round(EXS[$('#exN', s.el).selectedIndex][1] * w * (num($('#exM', s.el).value) || 0) / 60) } if(!e) est();
  $('#exN', s.el).onchange = $('#exM', s.el).oninput = est;
  $('#exOk', s.el).onclick = function(){ var m = num($('#exM', s.el).value), k = num($('#exK', s.el).value); if(!m) return toast('Informe os minutos'); s.close(); change('Exercício salvo', function(){ var o = {id:e ? e.id : uid(), name:$('#exN', s.el).value, min:m, k:k || 0}, x = day(UI.date, true); if(e) x.ex = x.ex.map(function(y){ return y.id === e.id ? o : y }); else x.ex.push(o) }) };
}
ACT.addEx = function(){ exSheet() };
ACT.editEx = function(b){ exSheet(day(UI.date).ex.filter(function(e){ return e.id === b.dataset.id })[0]) };
ACT.delEx = function(b){ change('Exercício excluído', function(){ var x = day(UI.date); x.ex = x.ex.filter(function(e){ return e.id !== b.dataset.id }) }, true) };

// ----- evolução -----
var MS = [['w','Peso','kg'],['waist','Cintura','cm'],['hip','Quadril','cm'],['arm','Braço','cm'],['thigh','Coxa','cm']];
function wkDays(){ var t = today(), m = addD(t, -((pd(t).getDay() + 6) % 7) + UI.wk * 7), a = []; for(var i = 0; i < 7; i++) a.push(addD(m, i)); return a }
function vEvol(){
  var ds = wkDays(), on = ds.filter(function(d){ return day(d).items.length }), n = on.length, t = sumN([].concat.apply([], on.map(function(d){ return day(d).items }))), g = goalFor(ds[6] > today() ? today() : ds[6]), av = {}; av.k = n ? t.k / n : 0;
  // dias com valor lançado sem macros ficam fora da média de macros
  var part = false; ['p','c','f'].forEach(function(k){ var full = on.filter(function(d){ return day(d).items.every(function(i){ return i.n[k] != null }) }); if(full.length < n) part = true; av[k] = full.length ? full.reduce(function(a, d){ return a + sumN(day(d).items)[k] }, 0) / full.length : n ? null : 0 });
  var mk = UI.ms || 'w', mm = MS.filter(function(x){ return x[0] === mk })[0], bd = DB.body.slice().sort(function(a, b){ return a.d < b.d ? 1 : -1 });
  return '<div class="hero"><h1>Evolução</h1><div class="fx sb" style="margin-top:8px"><button class="ib" style="margin-left:-10px" data-a="wk" data-n="-1" aria-label="Semana anterior">' + ic('left') + '</button><b>' + dLabel(ds[0], {day:'numeric', month:'short'}) + ' a ' + dLabel(ds[6], {day:'numeric', month:'short'}) + '</b><button class="ib" style="margin-right:-10px" data-a="wk" data-n="1" aria-label="Próxima semana"' + (UI.wk >= 0 ? ' disabled style="opacity:.3"' : '') + '>' + ic('right') + '</button></div>' +
    '<p style="margin:6px 0 14px"><span class="big">' + (n ? fmt(av.k) : '–') + '</span> kcal por dia, em média<span class="s m" style="display:block">' + (n ? n + (n > 1 ? ' dias registrados' : ' dia registrado') : 'Nenhum dia registrado nesta semana') + '</span></p><svg class="chart" id="chW" height="190" role="img" aria-label="Calorias por dia na semana"></svg><p class="tip" id="tipW">Toque em um dia para ver os números.</p><h3 style="margin:10px 0 10px">Média de macros por dia</h3>' + macBars(av, g) + (part ? '<p class="s m" style="margin-top:10px">A média considera só os dias com macros completos.</p>' : '') + '</div>' +
    '<section class="pad"><div class="fx sb"><h2>Peso e medidas</h2><button class="btn sm" data-a="addBody">' + ic('plus') + 'Registrar</button></div><div class="chips" style="margin-top:12px">' + MS.map(function(x){ return '<button class="chip' + (x[0] === mk ? ' on' : '') + '" data-a="ms" data-k="' + x[0] + '">' + x[1] + '</button>' }).join('') + '</div><div id="bodyC">' + (bd.filter(function(x){ return x[mk] }).length ? '<svg class="chart" id="chB" height="220" role="img" aria-label="Evolução: ' + mm[1] + '" style="margin-top:12px"></svg><p class="s m tip" id="tipB">' + (mk === 'w' ? 'Pontos: cada registro. Linha: tendência, que suaviza as variações do dia a dia.' : 'Toque em um ponto para ver o valor.') + '</p>' : empty('Registre ' + (mk === 'w' ? 'seu peso' : 'essa medida') + ' para começar o gráfico.')) + '</div><div class="rows">' + bd.slice(0, UI.allB ? 999 : 5).map(function(x){ return swRow('<span class="grow"><span class="n">' + esc(dName(x.d)) + '</span><span class="d">' + (MS.slice(1).filter(function(k){ return x[k[0]] }).map(function(k){ return k[1] + ' ' + fmt(x[k[0]], 1) }).join(' · ')) + '</span></span><span class="k">' + (x.w ? fmt(x.w, 1) + ' kg' : '') + '</span>', {a:'editBody', hold:'editBody', del:'delBody', id:x.d}) }).join('') + '</div>' + (bd.length > 5 && !UI.allB ? '<button class="add" data-a="allB">Ver todos os ' + bd.length + '</button>' : '') + '</section>';
}
ACT.wk = function(b){ UI.wk = Math.min(0, UI.wk + +b.dataset.n); render() }; ACT.ms = function(b){ UI.ms = b.dataset.k; render() }; ACT.allB = function(){ UI.allB = true; render() };
function niceTop(v){ var p = Math.pow(10, Math.floor(Math.log10(v))), r = [1,1.5,2,3,4,5,6,8,10]; for(var i = 0; i < r.length; i++) if(r[i] * p >= v) return r[i] * p; return v }
function drawCharts(){
  var s = $('#chW'), W = s.clientWidth, H = 190, ds = wkDays(), b = 164, ks = ds.map(function(d){ return Math.round(sumN(day(d).items).k) }), gs = ds.map(function(d){ return goalFor(d) }), g = gs[6], top = niceTop(Math.max.apply(null, ks.concat(g ? g.k * 1.08 : 1000))), L = 44, cw = (W - L) / 7, y = function(v){ return b - v / top * (b - 24) }, h = '';
  [0, top / 2, top].forEach(function(v){ h += '<line x1="' + L + '" x2="' + W + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="#eabccb"/><text x="' + (L - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + fmt(v) + '</text>' });
  ds.forEach(function(d, i){ var x = L + cw * i + cw / 2, w = Math.min(24, cw - 8), t = y(ks[i]), r = Math.min(4, (b - t) / 2); if(ks[i]) h += '<path d="M' + (x - w / 2) + ' ' + b + 'V' + (t + r) + 'q0 -' + r + ' ' + r + ' -' + r + 'h' + (w - 2 * r) + 'q' + r + ' 0 ' + r + ' ' + r + 'V' + b + 'Z" fill="#4c0220"/>'; h += '<text x="' + x + '" y="183" text-anchor="middle">' + esc(dLabel(d, {weekday:'short'}).replace('.', '')) + '</text>' });
  if(g){ var yy = y(g.k); h += '<line x1="' + L + '" x2="' + W + '" y1="' + yy + '" y2="' + yy + '" stroke="#7a4a5c" stroke-width="1.500" stroke-dasharray="6 4"/><text x="' + W + '" y="' + (yy - 6) + '" text-anchor="end" style="paint-order:stroke;stroke:#f9d8e1;stroke-width:4px;font-weight:600">Meta ' + fmt(g.k) + '</text>' }
  s.innerHTML = h + ds.map(function(d, i){ return '<rect data-i="' + i + '" x="' + (L + cw * i) + '" y="0" width="' + cw + '" height="' + H + '" fill="transparent"/>' }).join('');
  s.onclick = s.onpointermove = function(e){ var i = e.target.dataset.i; if(i == null) return; var t = sumN(day(ds[i]).items), l = dLabel(ds[i], {weekday:'long', day:'numeric'}); $('#tipW').innerHTML = '<b>' + esc(l[0].toUpperCase() + l.slice(1)) + ':</b> ' + (ks[i] ? fmt(ks[i]) + ' kcal' + (gs[i] ? ' de ' + fmt(gs[i].k) : '') + '. ' + (t.miss.p || t.miss.c || t.miss.f ? 'Macros incompletos neste dia.' : macLine(t) + ' g') : 'nada registrado') };
  var c = $('#chB'); if(!c) return;
  var k = UI.ms || 'w', un = MS.filter(function(x){ return x[0] === k })[0][2], P = DB.body.filter(function(x){ return x[k] }).sort(function(a, z){ return a.d < z.d ? -1 : 1 }).slice(-90), T = [], tr = null, pv = null;
  P.forEach(function(p){ var dt = pv ? (pd(p.d) - pd(pv)) / 864e5 : 0; tr = tr == null ? p[k] : tr + (p[k] - tr) * (1 - Math.pow(.9, Math.max(1, dt))); pv = p.d; T.push(tr) });
  var vs = P.map(function(p){ return p[k] }), lo = Math.floor(Math.min.apply(null, vs) - .5), hi = Math.ceil(Math.max.apply(null, vs) + .5); if((hi - lo) % 2) hi++;
  var x0 = +pd(P[0].d), x1 = +pd(P[P.length - 1].d), cW = c.clientWidth, X = function(d){ return x1 === x0 ? (L + cW) / 2 : L + 6 + (pd(d) - x0) / (x1 - x0) * (cW - L - 14) }, Y = function(v){ return 184 - (v - lo) / (hi - lo) * 168 }; h = '';
  [lo, (lo + hi) / 2, hi].forEach(function(v){ h += '<line x1="' + L + '" x2="' + cW + '" y1="' + Y(v) + '" y2="' + Y(v) + '" stroke="#f0dde3"/><text x="' + (L - 8) + '" y="' + (Y(v) + 4) + '" text-anchor="end">' + fmt(v, 1) + '</text>' });
  var so = {day:'numeric', month:'short'}; h += x1 === x0 ? '<text x="' + X(P[0].d) + '" y="210" text-anchor="middle">' + dLabel(P[0].d, so) + '</text>' : '<text x="' + L + '" y="210">' + dLabel(P[0].d, so) + '</text><text x="' + cW + '" y="210" text-anchor="end">' + dLabel(P[P.length - 1].d, so) + '</text>';
  if(P.length > 1) h += '<path fill="none" stroke="#4c0220" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" d="M' + P.map(function(p, i){ return X(p.d) + ' ' + Y(k === 'w' ? T[i] : p[k]) }).join('L') + '"/>';
  h += P.map(function(p){ return '<circle cx="' + X(p.d) + '" cy="' + Y(p[k]) + '" r="4.500" fill="#6f93bb" stroke="#fff" stroke-width="2"/>' }).join(''); c.innerHTML = h;
  c.onclick = c.onpointermove = function(e){ var px = e.clientX - c.getBoundingClientRect().left, bi = 0; P.forEach(function(p, i){ if(Math.abs(X(p.d) - px) < Math.abs(X(P[bi].d) - px)) bi = i }); $('#tipB').innerHTML = '<b>' + esc(dLabel(P[bi].d, {day:'numeric', month:'long'})) + ':</b> ' + fmt(P[bi][k], 1) + ' ' + un + (k === 'w' ? '. Tendência: ' + fmt(T[bi], 1) + ' kg' : '') };
}
function bodySheet(o){
  var s = sheet({title:'Peso e medidas', body:'<div class="gap"><label class="f">Data<input type="date" id="bd_d" max="' + today() + '" value="' + (o ? o.d : today()) + '"></label><div class="g2">' + MS.map(function(m){ return '<label class="f">' + m[1] + ' (' + m[2] + ')<input inputmode="decimal" autocomplete="off" id="bd_' + m[0] + '" value="' + (o ? inp(o[m[0]]) : '') + '"></label>' }).join('') + '</div><p class="s m">Preencha só o que você mediu.</p></div>', foot:'<button class="btn p press" id="bdOk">Salvar</button>'});
  $('#bdOk', s.el).onclick = function(){
    var d = $('#bd_d', s.el).value, r = {d:d}, any = false; if(!isDate(d) || d > today()) return toast('Confira a data'); MS.forEach(function(m){ var v = num($('#bd_' + m[0], s.el).value); if(v){ r[m[0]] = v; any = true } });
    if(!any) return toast('Preencha pelo menos um valor'); if(r.w && (r.w < 25 || r.w > 400)) return toast('Confira o peso'); s.close();
    change('Medidas salvas', function(){ var old = !o && DB.body.filter(function(x){ return x.d === d })[0]; DB.body = DB.body.filter(function(x){ return x.d !== d && !(o && x.d === o.d) }); DB.body.push(Object.assign({}, old || {}, r)) });
  };
}
ACT.addBody = function(){ bodySheet() }; ACT.editBody = function(b){ bodySheet(DB.body.filter(function(x){ return x.d === b.dataset.id })[0]) };
ACT.delBody = function(b){ change('Registro excluído', function(){ DB.body = DB.body.filter(function(x){ return x.d !== b.dataset.id }) }, true) };

// ----- receitas -----
function vRec(){
  return '<div class="hero"><h1>Receitas</h1><p style="margin:6px 0 16px">Junte os ingredientes e registre por porção.</p><button class="btn p" data-a="newRec">' + ic('plus') + 'Nova receita</button></div><section class="pad"><div class="rows">' + (DB.recipes.map(function(r){ var f = recipeFood(r); return swRow('<span class="grow"><span class="n">' + esc(r.name) + '</span><span class="d">' + fmt(r.y) + (r.y > 1 ? ' porções' : ' porção') + ' de ' + fmt(f.ps[0][1]) + ' g · ' + macLine(f.n, f.ps[0][1]) + '</span></span><span class="k">' + fmt(f.n.k * f.ps[0][1] / 100) + ' kcal</span>', {a:'editRec', hold:'recMenu', del:'delRec', id:r.id}) }).join('') || empty('Suas receitas aparecem aqui, com as calorias de uma porção.')) + '</div></section>' +
    '<section class="pad"><h2>Refeições salvas</h2><div class="rows" style="margin-top:6px">' + (DB.saved.map(function(s){ return swRow('<span class="grow"><span class="n">' + esc(s.name) + '</span><span class="d">' + esc(s.items.map(function(i){ return i.name }).join(', ')) + '</span></span><span class="k">' + fmt(sumN(s.items).k) + ' kcal</span>', {a:'renSaved', hold:'renSaved', del:'delSaved', id:s.id}) }).join('') || empty('Na tela Hoje, abra o menu de uma refeição e toque em Salvar esta refeição.')) + '</div></section>';
}
function recSheet(r){
  var w = r ? JSON.parse(JSON.stringify(r)) : {id:uid(), name:'', y:1, w:null, ings:[]};
  var s = sheet({title:r ? 'Editar receita' : 'Nova receita', full:true, body:'<div class="gap"><label class="f">Nome<input id="rcN" autocomplete="off" value="' + esc(w.name) + '"></label><div class="g2"><label class="f">Rende (porções)<input id="rcY" inputmode="decimal" value="' + inp(w.y) + '"></label><label class="f">Peso pronta, em g<input id="rcW" inputmode="decimal" placeholder="Opcional" value="' + inp(w.w) + '"></label></div><p class="s m">O peso pronta melhora a conta quando a receita perde ou ganha água no fogo.</p><h3>Ingredientes</h3><div class="rows" id="rcL" style="margin-top:-8px"></div><button class="add press" id="rcA">' + ic('plus') + 'Adicionar ingrediente</button><div id="rcT"></div></div>', foot:'<button class="btn p press" id="rcOk">Salvar receita</button>'});
  function pull(){ w.name = $('#rcN', s.el).value.trim(); w.y = num($('#rcY', s.el).value) || 0; w.w = num($('#rcW', s.el).value) }
  function draw(){ pull(); $('#rcL', s.el).innerHTML = w.ings.map(function(i, n){ return '<div class="fx" style="padding:6px 10px 6px 20px"><span class="grow"><span class="n">' + esc(i.name) + '</span><br><span class="s m">' + esc(qtyText(i)) + ' · ' + fmt(i.n.k * i.g / 100) + ' kcal</span></span><button class="ib press" data-x="' + n + '" aria-label="Tirar ' + esc(i.name) + '">' + ic('trash') + '</button></div>' }).join('');
    $$('[data-x]', s.el).forEach(function(b){ b.onclick = function(){ w.ings.splice(+b.dataset.x, 1); draw() } });
    if(w.ings.length && w.y){ var f = recipeFood(w); $('#rcT', s.el).innerHTML = '<p class="s m" style="margin-bottom:8px">Uma porção, cerca de ' + fmt(f.ps[0][1]) + ' g</p>' + sumBox(f.n, f.ps[0][1]) } else $('#rcT', s.el).innerHTML = '' }
  $('#rcY', s.el).oninput = $('#rcW', s.el).oninput = draw; draw();
  $('#rcA', s.el).onclick = function(){ openPicker({cb:function(i){ w.ings.push(i); draw() }}) };
  $('#rcOk', s.el).onclick = function(){ pull(); if(!w.name) return toast('Dê um nome à receita'); if(!w.ings.length) return toast('Adicione pelo menos um ingrediente'); if(!w.y) return toast('Informe quantas porções rende'); s.close(); change('Receita salva', function(){ DB.recipes = DB.recipes.filter(function(x){ return x.id !== w.id }); DB.recipes.unshift(w) }) };
}
function rec(id){ return DB.recipes.filter(function(r){ return r.id === id })[0] }
ACT.newRec = function(){ recSheet() }; ACT.editRec = function(b){ recSheet(rec(b.dataset.id)) };
ACT.delRec = function(b){ change('Receita excluída', function(){ DB.recipes = DB.recipes.filter(function(r){ return r.id !== b.dataset.id }); DB.fav = DB.fav.filter(function(f){ return f !== 'r' + b.dataset.id }) }, true) };
ACT.recMenu = function(b){ var r = rec(b.dataset.id); menu(r.name, [['plus','Registrar uma porção em ' + mealName(mealNow()),function(){ var f = recipeFood(r), i = mkItem(f, mealNow(), f.ps[0][1], '1 porção', 1); used(f.id, i.g, i.l, 1); change('Registrada em ' + mealName(i.meal) + ' de hoje', function(){ day(today(), true).items.push(i) }, true) }],['edit','Editar',function(){ recSheet(r) }],['copy','Duplicar',function(){ change('Receita duplicada', function(){ var n = JSON.parse(JSON.stringify(r)); n.id = uid(); n.name += ' (cópia)'; DB.recipes.unshift(n) }, true) }],['trash','Excluir',function(){ ACT.delRec(b) }]]) };
ACT.renSaved = function(b){ var s = DB.saved.filter(function(x){ return x.id === b.dataset.id })[0]; nameSheet('Renomear refeição', s.name, function(n){ change('Nome salvo', function(){ s.name = n }) }) };
ACT.delSaved = function(b){ change('Refeição salva excluída', function(){ DB.saved = DB.saved.filter(function(s){ return s.id !== b.dataset.id }) }, true) };

// ----- metas -----
function vMeta(){
  var g = goalFor(today()), p = DB.profile, w = lastW();
  return '<div class="hero"><h1>Metas</h1>' + (g ? '<p style="margin:10px 0 14px"><span class="big" style="font-size:42px">' + fmt(g.k) + '</span> kcal por dia</p><div class="g3">' + [['Proteína',g.p],['Carboidrato',g.c],['Gordura',g.f]].map(function(m){ return '<div><span class="s">' + m[0] + '</span><br><b style="font-size:20px">' + fmt(m[1]) + ' g</b></div>' }).join('') + '</div><button class="btn p w" style="margin-top:18px" data-a="goals">Editar metas</button>' : '<p style="margin:8px 0 16px">Calcule uma sugestão com seus dados ou digite os números que você já tem.</p><div class="fx"><button class="btn p grow" data-a="profile">Calcular</button><button class="btn grow" style="background:#fff" data-a="goals">Digitar</button></div>') + '</div>' +
    '<section class="pad">' + (g ? '<dl class="dl"><dt>Água</dt><dd>' + (g.water ? fmt(g.water / 1000, 1) + ' L' : '–') + '</dd><dt>Fibra</dt><dd>' + (g.fi ? fmt(g.fi) + ' g' : '–') + '</dd><dt>Sódio, no máximo</dt><dd>' + (g.na ? fmt(g.na) + ' mg' : '–') + '</dd></dl>' : '') +
    (p ? '<button class="act" data-a="profile">' + ic('meta') + '<span class="grow">Recalcular com meus dados<span class="s m" style="display:block;font-weight:400">' + fmt(p.h) + ' cm, ' + fmt(w, 1) + ' kg, ' + (AIMS.filter(function(a){ return a[0] === p.aim })[0] || [])[1].toLowerCase() + '</span></span>' + ic('right') + '</button>' : '') + '</section>' +
    '<section class="pad"><h2>Seus dados</h2><p class="s m" style="margin:6px 0 8px">Tudo fica só neste aparelho. No iPhone, o app da Tela de Início e o Safari guardam dados separados, então use sempre o mesmo. Faça um backup de vez em quando.</p><button class="act" data-a="exp">' + ic('down') + 'Exportar backup</button><button class="act" data-a="imp">' + ic('upl') + 'Importar backup</button></section>' +
    '<section class="pad"><p class="s m">Alimentos: Tabela TACO, 4ª edição (NEPA/UNICAMP), itens comuns com valores médios aproximados e produtos do Open Food Facts (licença ODbL). Medidas caseiras, gasto em exercícios e metas são estimativas e não substituem orientação de um nutricionista.</p></section>';
}
ACT.profile = function(){
  var p = DB.profile || {sex:'f', act:1.375, aim:'manter'}, w = lastW(), opt = function(l, v){ return l.map(function(x){ return '<option value="' + x[0] + '"' + (String(x[0]) === String(v) ? ' selected' : '') + '>' + x[1] + (x[2] ? ': ' + x[2].toLowerCase() : '') + '</option>' }).join('') };
  var s = sheet({title:'Seus dados', full:true, body:'<div class="gap"><div class="g2"><label class="f">Nascimento<input type="date" id="pfB" max="' + today() + '" value="' + esc(p.birth || '') + '"></label><label class="f">Sexo (para a fórmula)<select id="pfS">' + opt([['f','Feminino'],['m','Masculino']], p.sex) + '</select></label><label class="f">Altura (cm)<input id="pfH" inputmode="decimal" value="' + inp(p.h) + '"></label><label class="f">Peso (kg)<input id="pfW" inputmode="decimal" value="' + inp(w) + '"></label></div><label class="f">Atividade física<select id="pfA">' + opt(ACTS, p.act) + '</select></label><label class="f">Objetivo<select id="pfO">' + opt(AIMS, p.aim) + '</select></label><p class="s m">O cálculo não vale para gestação ou amamentação. Nesses casos, siga a orientação de quem acompanha você.</p><div id="pfR" aria-live="polite"></div></div>', foot:'<button class="btn p press" id="pfOk" disabled>Usar esta meta</button>'}), res;
  function draw(){
    var h = num($('#pfH', s.el).value), kg = num($('#pfW', s.el).value), b = $('#pfB', s.el).value; if(h && h < 3) h *= 100; res = null;
    var d = {birth:b, sex:$('#pfS', s.el).value, h:h, w:kg, act:+$('#pfA', s.el).value, aim:$('#pfO', s.el).value}, ok = isDate(b) && b < today() && age(b) < 110 && h >= 100 && h <= 250 && kg >= 25 && kg <= 400;
    if(ok) res = calc(d); if(res && !res.err) res.pf = d;
    $('#pfR', s.el).innerHTML = !res ? '' : res.err ? '<p class="note">' + esc(res.err) + '</p>' : '<div class="gap"><div class="sum"><span class="s">Sugestão</span><br><span class="big">' + fmt(res.k) + ' kcal</span><div class="mac">' + [['Proteína',res.p],['Carboidrato',res.c],['Gordura',res.f]].map(function(m){ return '<div><span>' + m[0] + '</span><b>' + fmt(m[1]) + ' g</b></div>' }).join('') + '</div></div>' + res.notes.map(function(n){ return '<p class="note">' + esc(n) + '</p>' }).join('') + '<p class="s m">Gasto diário estimado: ' + fmt(res.tdee) + ' kcal. Você pode ajustar os números depois.</p></div>';
    $('#pfOk', s.el).disabled = !res || !!res.err; $('#pfOk', s.el).style.opacity = !res || res.err ? .4 : 1;
  }
  $$('input,select', s.el).forEach(function(i){ i.addEventListener('input', draw); i.addEventListener('change', draw) }); draw();
  $('#pfOk', s.el).onclick = function(){ if(!res || res.err) return; s.close(); change('Meta definida: ' + fmt(res.k) + ' kcal', function(){ var d = res.pf, t = today(), b = DB.body.filter(function(x){ return x.d === t })[0]; if(lastW() !== d.w || !DB.body.length){ if(b) b.w = d.w; else DB.body.push({d:t, w:d.w}) } DB.profile = d; setGoal({k:res.k, p:res.p, c:res.c, f:res.f, fi:res.fi, na:res.na, water:res.water}) }) };
};
ACT.goals = function(){
  var g = goalFor(today()) || {water:2000, fi:25, na:2000}, F = [['k','Calorias (kcal)'],['p','Proteína (g)'],['c','Carboidrato (g)'],['f','Gordura (g)'],['water','Água (ml)'],['fi','Fibra (g)'],['na','Sódio máximo (mg)']];
  var s = sheet({title:'Editar metas', body:'<div class="gap"><div class="g2">' + F.map(function(x){ return '<label class="f">' + x[1] + '<input inputmode="decimal" autocomplete="off" id="gl_' + x[0] + '" value="' + inp(g[x[0]]) + '"></label>' }).join('') + '</div><div id="glM"></div><p class="s m">A mudança vale de hoje em diante. Os dias anteriores mantêm a meta da época.</p></div>', foot:'<button class="btn p press" id="glOk">Salvar</button>'}), v = function(k){ return num($('#gl_' + k, s.el).value) || 0 };
  function draw(){ var k = v('k'), m = v('p') * 4 + v('c') * 4 + v('f') * 9, h = ''; if(k && m && Math.abs(m - k) > 50) h += '<p class="note">Esses macros somam ' + fmt(m) + ' kcal, e a meta é ' + fmt(k) + '.</p>'; if(k && k < 1200) h += '<p class="note" style="margin-top:8px">Metas abaixo de 1.200 kcal costumam não cobrir os nutrientes do dia. Use só com acompanhamento profissional.</p>'; $('#glM', s.el).innerHTML = h }
  $$('input', s.el).forEach(function(i){ i.oninput = draw }); draw();
  $('#glOk', s.el).onclick = function(){ var o = {}; F.forEach(function(x){ o[x[0]] = v(x[0]) }); if(o.k < 800 || o.k > 10000) return toast('A meta precisa ficar entre 800 e 10.000 kcal'); s.close(); change('Metas salvas', function(){ setGoal(o) }) };
};
ACT.exp = function(){
  var n = 'cereja-backup-' + today() + '.json', b = new Blob([JSON.stringify({app:'cereja', exported:new Date().toISOString(), data:DB})], {type:'application/json'}), f; try{ f = new File([b], n, {type:'application/json'}) }catch(e){}
  function dl(){ var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = n; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){ URL.revokeObjectURL(a.href) }, 9e3); toast('Backup exportado') }
  if(f && matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({files:[f]})) navigator.share({files:[f]}).catch(function(e){ if(e.name !== 'AbortError') dl() }); else dl();
};
ACT.imp = function(){
  var i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json'; i.style.display = 'none'; document.body.appendChild(i);
  i.onchange = function(){ var f = i.files[0]; i.remove(); if(!f) return; f.text().then(function(t){ var o = JSON.parse(t); if(!o || o.app !== 'cereja' || !isObj(o.data)) throw 0; var c = clean(o.data), n = Object.keys(c.days).length, s = sheet({title:'Importar backup?', body:'<p>O arquivo tem ' + n + (n === 1 ? ' dia registrado' : ' dias registrados') + '. Ele substitui tudo o que está no app agora.</p>', foot:'<button class="btn" data-a="close">Cancelar</button><button class="btn p press" id="imOk">Substituir</button>'}); $('#imOk', s.el).onclick = function(){ s.close(); change('Backup importado', function(){ DB = c }, true) } }).catch(function(){ toast('Este arquivo não é um backup do Cereja') }) }; i.click();
};

render();
var lastDay = today(); function tick(){ var t = today(); if(t !== lastDay){ if(UI.date === lastDay) UI.date = t; lastDay = t; if(!SHEETS.length) render() } } setInterval(tick, 30000); document.addEventListener('visibilitychange', tick);
var rzT, rzW = innerWidth; addEventListener('resize', function(){ if(innerWidth === rzW) return; rzW = innerWidth; clearTimeout(rzT); rzT = setTimeout(render, 150) });
if('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(function(){});
if(navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function(){});
