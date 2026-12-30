// ===== escolher alimento: busca, porção, alimento próprio, Open Food Facts, código de barras =====
var PK = null, FD = null, OFF = {};
function macLine(n, g){ g = (g || 100) / 100; return 'P ' + fmt(n.p * g, 1) + ' · C ' + fmt(n.c * g, 1) + ' · G ' + fmt(n.f * g, 1) }
function defPortion(f){ var u = DB.use[f.id], ps = portions(f); if(u && u.g){ var i = ps.map(function(x){ return x[0] }).indexOf(u.l); if(i >= 0) return {i:i, q:u.q} } return {i:0, q:1} }
function getFood(id){ return OFF[id] || food(id) }

// ctx: {meal, date} registra na refeição; {cb} devolve o ingrediente para quem chamou
function openPicker(ctx){
  PK = {ctx:ctx, tab:'rec', q:'', off:null};
  var meal = !ctx.cb, s = PK.s = sheet({title:meal ? 'Adicionar' : 'Adicionar ingrediente', full:true, body:
    '<div class="gap">' + (meal ? '<div class="chips" id="pkMeals"></div>' : '') +
    '<div class="fx"><label class="srch">' + ic('find') + '<input class="in" id="pkq" type="search" placeholder="Buscar alimento" aria-label="Buscar alimento" autocomplete="off" autocorrect="off" enterkeyhint="search"></label><button class="ib btn" style="width:48px;padding:0" data-a="scan" aria-label="Ler código de barras">' + ic('code') + '</button></div>' +
    (meal ? '<button class="btn sm b w" data-a="quickKcal">' + ic('fast') + 'Lançar só o valor</button>' : '') + '<div class="chips" id="pkTabs"></div><div class="rows" id="pkList" style="margin-top:-6px"></div></div>',
    foot:meal ? '<div class="grow"><b id="pkSum" class="big" style="font-size:20px"></b><span class="s m" style="display:block" id="pkLb"></span></div><button class="btn p" data-a="close">Concluir</button>' : '', onclose:function(){ PK = null }});
  var i = $('#pkq', s.el); i.oninput = function(){ PK.q = i.value; PK.off = null; pkDraw() }; i.onkeydown = function(e){ if(e.key === 'Enter'){ i.blur() } };
  pkDraw();
}
ACT.pick = function(b){ openPicker({meal:b.dataset.meal || mealNow(), date:UI.date}) };
ACT.pkMeal = function(b){ PK.ctx.meal = b.dataset.m; pkDraw() };
ACT.pkTab = function(b){ PK.tab = b.dataset.t; PK.q = ''; $('#pkq').value = ''; PK.off = null; pkDraw() };
function fRow(f){
  var d = defPortion(f), p = portions(f)[d.i], g = Math.round(p[1] * d.q * 10) / 10, sub = qtyText({g:g, l:p[0], q:d.q, liq:f.liq});
  return '<div class="fx" style="padding-right:16px;gap:0"><button class="row" data-a="food" data-id="' + esc(f.id) + '"><span class="grow"><span class="n">' + esc(f.name) + '</span><span class="d">' + (f.brand ? esc(f.brand) + ' · ' : '') + esc(sub) + '</span></span><span class="k">' + fmt(f.n.k * g / 100) + ' kcal</span></button><button class="ib" style="background:var(--rose)" data-a="quick" data-id="' + esc(f.id) + '" aria-label="Adicionar ' + esc(f.name) + '">' + ic('plus') + '</button></div>';
}
function empty(t, b){ return '<div class="empty"><p>' + t + '</p>' + (b || '') + '</div>' }
function pkDraw(){
  if(!PK) return; var meal = !PK.ctx.cb, h = '', q = PK.q.trim();
  if(meal){
    $('#pkMeals').innerHTML = MEALS.map(function(m){ return '<button class="chip' + (m[0] === PK.ctx.meal ? ' on' : '') + '" data-a="pkMeal" data-m="' + m[0] + '">' + m[1] + '</button>' }).join('');
    $('#pkSum').textContent = fmt(sumN(day(PK.ctx.date).items.filter(function(i){ return i.meal === PK.ctx.meal })).k) + ' kcal'; $('#pkLb').textContent = mealName(PK.ctx.meal) + ', ' + dName(PK.ctx.date).toLowerCase();
  }
  $('#pkTabs').hidden = !!q;
  $('#pkTabs').innerHTML = [['rec','Recentes'],['fav','Favoritos'],['receitas','Receitas'],meal && ['saved','Refeições salvas'],['meus','Meus alimentos']].filter(Boolean).map(function(t){ return '<button class="chip' + (t[0] === PK.tab ? ' on' : '') + '" data-a="pkTab" data-t="' + t[0] + '">' + t[1] + '</button>' }).join('');
  var mk = '<button class="btn sm" data-a="newFood">' + ic('plus') + 'Criar alimento</button>';
  if(q){
    var r = search(q);
    h = r.map(fRow).join('') || (PK.off ? '' : empty('Nada parecido com “' + esc(q) + '” na lista.'));
    if(PK.off) h += '<h3 style="padding:18px 20px 4px">Open Food Facts</h3>' + (PK.off === 1 ? empty('Buscando…') : typeof PK.off === 'string' ? empty(esc(PK.off)) : PK.off.map(fRow).join('') || empty('Nenhum produto encontrado. Tente com menos palavras e com os acentos.'));
    h += '<div class="chips wrap" style="margin:0;padding:16px 20px">' + (PK.off && typeof PK.off !== 'string' ? '' : '<button class="btn sm b" data-a="offSearch">' + ic('globe') + 'Buscar marcas online</button>') + mk + '</div>';
  } else {
    var l = PK.tab === 'rec' ? recents() : PK.tab === 'fav' ? DB.fav.map(food).filter(Boolean) : PK.tab === 'receitas' ? DB.recipes.map(recipeFood) : PK.tab === 'meus' ? mine().slice().reverse() : null;
    if(l) h = l.map(fRow).join('');
    if(PK.tab === 'saved') h = DB.saved.map(function(s){ return '<button class="row" data-a="useSaved" data-id="' + esc(s.id) + '"><span class="grow"><span class="n">' + esc(s.name) + '</span><span class="d">' + esc(s.items.map(function(i){ return i.name }).join(', ')) + '</span></span><span class="k">' + fmt(sumN(s.items).k) + ' kcal</span></button>' }).join('') || empty('Salve uma refeição pelo menu dela na tela Hoje e registre tudo com um toque aqui.');
    if(PK.tab === 'rec' && !h) h = '<h3 style="padding:8px 20px 2px">Para começar</h3>' + ['t3','t561','t410','t488','t53','t182','t471','t1001'].map(function(i){ return fRow(BYID[i]) }).join('');
    if(!h) h = PK.tab === 'fav' ? empty('Toque na estrela de um alimento para ele aparecer aqui.') : PK.tab === 'receitas' ? empty('Crie receitas na aba Receitas.') : empty('Cadastre o que não estiver na lista.', '<p style="margin-top:12px">' + mk + '</p>');
    else if(PK.tab === 'meus') h += '<div style="padding:16px 20px">' + mk + '</div>';
  }
  $('#pkList').innerHTML = h;
}
function deliver(f, g, l, q){
  if(OFF[f.id] && !food(f.id)) DB.foods.push({id:f.id, name:f.name, brand:f.brand, n:f.n, ps:f.ps, code:f.code, src:f.src, liq:f.liq});
  var it = mkItem(f, PK.ctx.meal, g, l, q); used(f.id, g, l, q);
  if(PK.ctx.cb){ save(); var cb = PK.ctx.cb; closePk(); cb(it); return }
  UI.pop = it.id; change(null, function(){ day(PK.ctx.date, true).items.push(it) });
  toast(f.name + ' em ' + mealName(PK.ctx.meal)); pkDraw();
}
function closePk(){ if(PK) PK.s.close() }
ACT.quick = function(b){ var f = getFood(b.dataset.id), d = defPortion(f), p = portions(f)[d.i]; deliver(f, Math.round(p[1] * d.q * 10) / 10, p[0], d.q) };
ACT.useSaved = function(b){ var s = DB.saved.filter(function(x){ return x.id === b.dataset.id })[0], c = PK.ctx; change(s.name + ' em ' + mealName(c.meal), function(){ s.items.forEach(function(i){ day(c.date, true).items.push(Object.assign({}, i, {id:uid(), meal:c.meal})) }) }, true); pkDraw() };

// ----- porção -----
function sumBox(n, g){ var x = g / 100, rest = [['Fibra', n.fi, 'g'],['Açúcar', n.su, 'g'],['Sódio', n.na, 'mg']];
  return '<div class="sum"><span class="big">' + fmt(n.k * x) + ' kcal</span><div class="mac">' + [['Proteína',n.p],['Carboidrato',n.c],['Gordura',n.f]].map(function(m){ return '<div><span>' + m[0] + '</span><b>' + fmt(m[1] * x, 1) + ' g</b></div>' }).join('') + '</div></div><p class="s m" style="margin:10px 2px 0">' + rest.map(function(r){ return r[0] + ': ' + (r[1] == null ? 'sem dado' : fmt(r[1] * x, 1) + ' ' + r[2]) }).join(' · ') + '</p>' }
function openFood(f, item){
  var d = defPortion(f), ps = portions(f);
  if(item){ var k = ps.map(function(x){ return x[0] }).indexOf(item.l); d = k >= 0 && Math.abs(ps[k][1] * item.q - item.g) < .6 ? {i:k, q:item.q} : {i:ps.length - 1, q:item.g}; }
  FD = {f:f, i:d.i, q:d.q, item:item, meal:item ? item.meal : PK && PK.ctx.meal};
  var canFav = !!food(f.id) || !!OFF[f.id];
  FD.s = sheet({title:f.name, head:(canFav ? '<button class="ib" data-a="fav" id="fdFav" aria-label="Favorito"></button>' : ''), body:'<div class="gap"><p class="s m" style="margin-top:-6px">' + (f.brand ? esc(f.brand) + ' · ' : '') + esc(f.src || '') + '</p><div class="chips" id="fdP"></div><div class="qty"><button class="btn" data-a="fdStep" data-d="-1" aria-label="Diminuir">−</button><input class="in" id="fdQ" inputmode="decimal" aria-label="Quantidade" autocomplete="off"><button class="btn" data-a="fdStep" data-d="1" aria-label="Aumentar">+</button></div><p class="s m" id="fdG" style="text-align:center;margin-top:-6px"></p><div id="fdN" aria-live="polite"></div>' + (item ? '<div class="chips" id="fdM"></div>' : '') + (f.own ? '<button class="act" data-a="editFood" data-id="' + esc(f.id) + '">' + ic('edit') + 'Editar este alimento</button>' : '') + '</div>',
    foot:(item ? '<button class="btn" data-a="fdDel">Excluir</button>' : '') + '<button class="btn p" data-a="fdOk">' + (item ? 'Salvar' : 'Adicionar') + '</button>', onclose:function(){ FD = null }});
  $('#fdQ').oninput = function(){ FD.q = num(this.value) || 0; fdDraw(true) }; $('#fdQ').onfocus = function(){ this.select() };
  fdDraw(); if(canFav) favDraw();
}
function fdG(){ return Math.round(portions(FD.f)[FD.i][1] * FD.q * 10) / 10 }
function fdDraw(typing){
  var ps = portions(FD.f), g = fdG();
  $('#fdP').innerHTML = ps.map(function(p, i){ return '<button class="chip' + (i === FD.i ? ' on' : '') + '" data-a="fdPort" data-i="' + i + '">' + esc(p[0]) + (i < ps.length - 2 ? ' · ' + fmt(p[1], 1) + (FD.f.liq ? ' ml' : ' g') : '') + '</button>' }).join('');
  if(!typing) $('#fdQ').value = inp(FD.q); $('#fdG').textContent = 'Total: ' + fmt(g, 1) + (FD.f.liq ? ' ml' : ' g'); $('#fdN').innerHTML = sumBox(FD.f.n, g);
  if($('#fdM')) $('#fdM').innerHTML = MEALS.map(function(m){ return '<button class="chip' + (m[0] === FD.meal ? ' on' : '') + '" data-a="fdMeal" data-m="' + m[0] + '">' + m[1] + '</button>' }).join('');
  $('[data-a=fdOk]', FD.s.el).disabled = !g;
}
function favDraw(){ var on = DB.fav.indexOf(FD.f.id) >= 0, b = $('#fdFav'); b.innerHTML = ic('star', on); b.setAttribute('aria-pressed', on) }
ACT.food = function(b){ openFood(getFood(b.dataset.id)) };
ACT.fdPort = function(b){ var g = fdG(), ps = portions(FD.f), n = +b.dataset.i; if(n === FD.i) return; FD.i = n; FD.q = ps[n][1] === 1 ? g || 100 : 1; fdDraw() };
ACT.fdStep = function(b){ var st = portions(FD.f)[FD.i][1] === 1 ? 10 : .5; FD.q = Math.max(st, Math.round((FD.q + st * b.dataset.d) * 100) / 100); fdDraw() };
ACT.fdMeal = function(b){ FD.meal = b.dataset.m; fdDraw() };
ACT.fav = function(){ var f = FD.f, i = DB.fav.indexOf(f.id); if(i >= 0) DB.fav.splice(i, 1); else { if(OFF[f.id] && !food(f.id)) DB.foods.push({id:f.id, name:f.name, brand:f.brand, n:f.n, ps:f.ps, code:f.code, src:f.src, liq:f.liq}); DB.fav.unshift(f.id) } save(); favDraw(); pkDraw() };
ACT.fdOk = function(){
  var g = fdG(), l = portions(FD.f)[FD.i][0], q = FD.q, f = FD.f, it = FD.item, m = FD.meal; if(!g || g > 20000) return toast('Confira a quantidade'); FD.s.close();
  if(!it) return deliver(f, g, l, q);
  UI.pop = it.id; change('Alteração salva', function(){ it.g = g; it.l = l; it.q = q; it.meal = m });
};
ACT.fdDel = function(){ var id = FD.item.id; FD.s.close(); ACT.delItem({dataset:{id:id}}) };

// ----- alimento próprio -----
function foodForm(o){
  o = o || {}; var n = o.n || {}, p = (o.ps || [])[0] || [], fl = function(id, lb, v, ph){ return '<label class="f">' + lb + '<input id="nf_' + id + '" ' + (id === 'name' || id === 'brand' || id === 'pl' ? '' : 'inputmode="decimal" ') + 'autocomplete="off" value="' + esc(v == null ? '' : v) + '" placeholder="' + (ph || '') + '"></label>' };
  var s = sheet({title:o.id ? 'Editar alimento' : 'Criar alimento', full:true, body:'<div class="gap">' + (o.msg ? '<p class="note">' + esc(o.msg) + '</p>' : '') + fl('name', 'Nome', o.name) + fl('brand', 'Marca (opcional)', o.brand) +
    '<div class="g2"><label class="f">Os valores abaixo são por<select id="nf_base"><option value="100">100 g ou 100 ml</option><option value="p">1 porção</option></select></label><label class="f">Medido em<select id="nf_liq"><option value="">gramas</option><option value="1"' + (o.liq ? ' selected' : '') + '>ml</option></select></label></div>' +
    '<div class="g2">' + fl('pl', 'Nome da porção', p[0], '1 unidade') + fl('pg', 'Peso da porção (g ou ml)', inp(p[1]), '30') + '</div>' +
    '<div class="g2">' + fl('k', 'Calorias (kcal)', inp(n.k)) + fl('p', 'Proteína (g)', inp(n.p)) + fl('c', 'Carboidrato (g)', inp(n.c)) + fl('f', 'Gordura total (g)', inp(n.f)) + fl('fi', 'Fibra (g)', inp(n.fi)) + fl('su', 'Açúcar (g)', inp(n.su)) + fl('na', 'Sódio (mg)', inp(n.na)) + '</div><p class="s m">Fibra, açúcar e sódio são opcionais.</p></div>',
    foot:(o.id ? '<button class="btn press" id="nfDel">Excluir</button>' : '') + '<button class="btn p press" id="nfOk">Salvar</button>'});
  var v = function(k){ return num($('#nf_' + k, s.el).value) };
  $('#nfOk', s.el).onclick = function(){
    var name = $('#nf_name', s.el).value.trim(), pg = v('pg'), byP = $('#nf_base', s.el).value === 'p'; if(!name) return toast('Dê um nome ao alimento'); if(v('k') == null) return toast('Informe as calorias'); if(byP && !pg) return toast('Informe o peso da porção');
    var x = byP ? 100 / pg : 1, nn = {}; NK.forEach(function(k){ var y = v(k); nn[k] = y == null ? (k === 'p' || k === 'c' || k === 'f' ? 0 : null) : Math.round(y * x * 100) / 100 });
    var lim = 905; if(nn.k > lim || nn.p + nn.c + nn.f > 105) return toast('Os valores passam do possível para 100 g. Confira os números.');
    var r = {id:o.id || 'm' + uid(), name:name, brand:$('#nf_brand', s.el).value.trim(), n:nn, ps:pg ? [[$('#nf_pl', s.el).value.trim() || '1 porção', pg]] : [], code:o.code || '', src:o.src || 'Meu alimento', liq:!!$('#nf_liq', s.el).value};
    if(o.id) DB.foods = DB.foods.map(function(f){ return f.id === o.id ? r : f }); else DB.foods.push(r);
    save(); s.close(); render(); if(PK){ pkDraw(); openFood(food(r.id)) } else toast('Alimento salvo');
  };
  if(o.id) $('#nfDel', s.el).onclick = function(){ s.close(); change('Alimento excluído. O que já foi registrado continua no diário.', function(){ DB.foods = DB.foods.filter(function(f){ return f.id !== o.id }); DB.fav = DB.fav.filter(function(f){ return f !== o.id }); delete DB.use[o.id] }, true); pkDraw() };
}
ACT.newFood = function(){ foodForm({name:PK ? PK.q.trim() : ''}) };
ACT.editFood = function(b){ var f = food(b.dataset.id); if(FD) FD.s.close(); foodForm(f.own) };

// ----- Open Food Facts (só quando a pessoa pede; envia apenas o termo ou o código) -----
var OF = 'code,product_name,product_name_pt,brands,nutriments,serving_size,serving_quantity,quantity';
function offFood(p){
  var n = p.nutriments || {}, g = function(k){ var v = n[k + '_100g']; return v == null || v === '' || !isFinite(+v) || +v < 0 ? null : +v }, k = g('energy-kcal'), nm = p.product_name_pt || p.product_name;
  if(k == null && g('energy') != null) k = g('energy') / 4.184; if(!nm || !p.code) return null;
  var na = g('sodium'), sq = +p.serving_quantity, liq = /\d\s*(ml|l|cl)\b/i.test(p.quantity || '') || /\d\s*ml\b/i.test(p.serving_size || ''), br = Array.isArray(p.brands) ? p.brands[0] : String(p.brands || '').split(',')[0];
  return {id:'o' + String(p.code).replace(/\D/g, ''), code:String(p.code), name:String(nm).trim(), brand:String(br || '').replace(/^[a-z]{2}:(.*)$/, function(_, t){ return t.replace(/-/g, ' ').replace(/(^| )\S/g, function(c){ return c.toUpperCase() }) }).trim(), n:{k:k == null ? null : Math.round(k * 10) / 10, p:g('proteins') || 0, c:g('carbohydrates') || 0, f:g('fat') || 0, fi:g('fiber'), su:g('sugars'), na:na == null ? null : Math.round(na * 1000)}, ps:sq > 0 && sq < 2000 ? [['1 porção', sq]] : [], src:'Open Food Facts', liq:liq};
}
function getJ(u){ var c = new AbortController(), t = setTimeout(function(){ c.abort() }, 12000); return fetch(u, {signal:c.signal, credentials:'omit', referrerPolicy:'no-referrer'}).then(function(r){ if(!r.ok && r.status !== 404) throw Error(r.status); return r.json() }).finally(function(){ clearTimeout(t) }) }
ACT.offSearch = function(){
  var q = PK.q.trim(), me = PK, e = encodeURIComponent(q.replace(/[^\p{L}\p{N}%]+/gu, ' ').replace(/\b(AND|OR|NOT)\b/g, function(w){ return w.toLowerCase() }) + ' countries:"en:brazil"'); if(!norm(q)) return; if(!navigator.onLine){ PK.off = 'Sem internet agora. A lista do app continua funcionando.'; return pkDraw() }
  PK.off = 1; pkDraw();
  getJ('https://search.openfoodfacts.org/search?q=' + e + '&page_size=40&langs=pt&fields=' + OF).then(function(j){ return j.hits || [] })
    .then(function(l){ l = l.map(offFood).filter(function(f){ return f && f.n.k != null }); l.forEach(function(f){ OFF[f.id] = f }); if(PK === me && PK.q.trim() === q){ PK.off = l; pkDraw() } })
    .catch(function(){ if(PK === me && PK.q.trim() === q){ PK.off = 'O Open Food Facts não respondeu. Tente de novo em instantes.'; pkDraw() } });
};
function byCode(code){
  code = String(code).replace(/\D/g, ''); if(code.length < 8 || code.length > 14) return toast('O código precisa ter de 8 a 14 números');
  var z = function(c){ return String(c || '').replace(/^0+/, '') }, own = mine().filter(function(f){ return f.code && z(f.code) === z(code) })[0]; if(own) return openFood(own);
  var blank = function(m){ foodForm({code:code, msg:m}) };
  if(!navigator.onLine) return blank('Sem internet para consultar o código ' + code + '. Copie os valores do rótulo e, na próxima leitura, ele já aparece.');
  toast('Procurando o produto…');
  getJ('https://world.openfoodfacts.org/api/v2/product/' + code + '.json?fields=' + OF).then(function(j){
    var f = j && j.product && offFood(Object.assign({code:code}, j.product)); if(!PK) return;
    if(f && f.n.k != null){ OFF[f.id] = f; openFood(f) } else if(f) foodForm({code:code, name:f.name, brand:f.brand, liq:f.liq, msg:'O produto existe no Open Food Facts, mas sem as calorias. Complete com os dados do rótulo.'}); else blank('O código ' + code + ' não está no Open Food Facts. Copie os valores do rótulo e, na próxima leitura, ele já aparece.');
  }).catch(function(){ if(PK) blank('O Open Food Facts não respondeu. Você pode copiar os valores do rótulo ou tentar de novo depois.') });
}

// ----- câmera -----
var ZX;
function zx(){ return ZX || (ZX = new Promise(function(ok, no){ var s = document.createElement('script'); s.src = 'vendor/zxing-reader.js'; s.onload = function(){ ZXingWASM.setZXingModuleOverrides({locateFile:function(p, x){ return /\.wasm$/.test(p) ? new URL('vendor/zxing_reader.wasm', document.baseURI).href : x + p }}); ok(ZXingWASM) }; s.onerror = function(){ ZX = null; no(Error('leitor')) }; document.head.appendChild(s) })) }
var FM = {formats:['EAN13','EAN8','UPCA','UPCE'], tryHarder:true, maxNumberOfSymbols:1};
function decode(src){ return zx().then(function(z){ return z.readBarcodes(src, FM) }).then(function(r){ r = r.filter(function(x){ return x.isValid !== false && x.text }); return r[0] && r[0].text }) }
ACT.scan = function(){
  var st, stop = false, s = sheet({title:'Código de barras', body:'<div class="gap"><div class="cam"><video playsinline muted autoplay></video></div><p class="s m" id="cmMsg" role="status">Aponte para o código e segure firme.</p><label class="btn press">Usar uma foto<input type="file" accept="image/*" id="cmF" hidden></label><form class="fx" id="cmForm"><label class="f grow">Ou digite os números<input id="cmC" inputmode="numeric" autocomplete="off"></label><button class="btn p press" style="align-self:end">Buscar</button></form></div>', onclose:function(){ stop = true; if(st) st.getTracks().forEach(function(t){ t.stop() }) }});
  var v = $('video', s.el), msg = function(t){ var m = $('#cmMsg', s.el); if(m) m.textContent = t }, done = function(c){ if(stop) return; s.close(); byCode(c) };
  $('#cmForm', s.el).onsubmit = function(e){ e.preventDefault(); var c = $('#cmC', s.el).value.replace(/\D/g, ''); if(c.length < 8 || c.length > 14) return toast('O código precisa ter de 8 a 14 números'); done(c) };
  $('#cmF', s.el).onchange = function(){ var f = this.files[0]; this.value = ''; if(!f) return; msg('Lendo a foto…'); decode(f).then(function(c){ if(c) done(c); else msg('Não encontrei um código nessa foto. Tente mais de perto e com boa luz.') }, function(){ msg('Não consegui ler essa foto. Digite os números abaixo do código.') }) };
  if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia){ $('.cam', s.el).hidden = true; return msg('A câmera não está disponível aqui. Use uma foto ou digite os números.') }
  navigator.mediaDevices.getUserMedia({video:{facingMode:'environment', width:{ideal:1280}}, audio:false}).then(function(x){
    if(stop){ x.getTracks().forEach(function(t){ t.stop() }); return } st = x; v.srcObject = x; v.play().catch(function(){});
    var cv = document.createElement('canvas'), cx = cv.getContext('2d', {willReadFrequently:true}), last = '';
    (function tick(){
      if(stop) return; if(v.readyState < 2) return setTimeout(tick, 150);
      var w = Math.min(1280, v.videoWidth), h = Math.round(v.videoHeight * w / v.videoWidth); cv.width = w; cv.height = h; cx.drawImage(v, 0, 0, w, h);
      decode(cx.getImageData(0, 0, w, h)).then(function(c){ if(c && c === last) return done(c); last = c || last; setTimeout(tick, 120) }, function(){ msg('O leitor não carregou. Digite os números abaixo do código.') });
    })();
  }).catch(function(){ $('.cam', s.el).hidden = true; msg('Sem acesso à câmera. Libere nos Ajustes do iPhone, use uma foto ou digite os números.') });
};
