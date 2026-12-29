// ===== LIVROS: busca com capa, nota com meia estrela, resenha e passaporte de leitura =====
var PASS = {sel:null};
var CC = {}; COUNTRIES.forEach(function(c){ CC[c[0]] = c });
var CONT = {af:'África', as:'Ásia', eu:'Europa', na:'América do Norte', sa:'América do Sul', oc:'Oceania'};
function countryName(cc){ return CC[cc] ? CC[cc][1] : '' }
function plain(s){ return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim() }
function countryCode(name){ var p = plain(name); if(!p) return ''; var c = COUNTRIES.filter(function(x){ return plain(x[1]) === p })[0]; return c ? c[0] : null }
function fmtRating(n){ return (+n || 0).toLocaleString('pt-BR', {maximumFractionDigits:1}) }

// capa (ou um substituto com o título, quando não há imagem ou ela não carrega)
function coverPh(b){ return '<span class="cvph"><b>' + esc(b.title || '') + '</b><small>' + esc(b.author || '') + '</small></span>' }
function coverHtml(b){ return '<span class="cv">' + (b.cover ? '<img src="' + esc(b.cover) + '" alt="Capa de ' + esc(b.title || '') + '" loading="lazy" referrerpolicy="no-referrer">' : '') + coverPh(b) + '</span>' }
document.addEventListener('error', function(e){ var t = e.target; if(t && t.tagName === 'IMG' && t.parentNode && t.parentNode.classList && t.parentNode.classList.contains('cv')) t.remove() }, true);

// ----- busca: Google Books e Open Library ao mesmo tempo -----
function httpsUrl(u){ return u ? String(u).replace(/^http:\/\//, 'https://').replace(/&edge=curl/, '') : '' }
function withTimeout(url, ms){ var c = new AbortController(); var t = setTimeout(function(){ c.abort() }, ms); return fetch(url, {signal:c.signal}).then(function(r){ clearTimeout(t); if(!r.ok) throw new Error(r.status); return r.json() }) }
function searchBooks(q){
  var g = withTimeout('https://www.googleapis.com/books/v1/volumes?q=' + encodeURIComponent(q) + '&maxResults=10&printType=books&fields=items(volumeInfo(title,subtitle,authors,publishedDate,pageCount,imageLinks))', 9000).then(function(j){
    return (j.items || []).map(function(it){ var v = it.volumeInfo || {}, im = v.imageLinks || {}; return {title:v.title || '', author:(v.authors || []).join(', '), year:(v.publishedDate || '').slice(0, 4), pages:v.pageCount || null, cover:httpsUrl(im.thumbnail || im.smallThumbnail), src:'Google Books'} });
  });
  var o = withTimeout('https://openlibrary.org/search.json?q=' + encodeURIComponent(q) + '&limit=8&fields=title,author_name,cover_i,number_of_pages_median,first_publish_year', 9000).then(function(j){
    return (j.docs || []).map(function(d){ return {title:d.title || '', author:(d.author_name || []).slice(0, 2).join(', '), year:d.first_publish_year ? String(d.first_publish_year) : '', pages:d.number_of_pages_median || null, cover:d.cover_i ? 'https://covers.openlibrary.org/b/id/' + d.cover_i + '-M.jpg' : '', src:'Open Library'} });
  });
  return Promise.allSettled([g, o]).then(function(rs){
    if(rs.every(function(r){ return r.status === 'rejected' })) throw new Error('sem conexão');
    var seen = {}, out = [];
    rs.forEach(function(r){ if(r.status === 'fulfilled') r.value.forEach(function(x){ var k = plain(x.title) + '|' + plain(x.author).split(',')[0]; if(!x.title || seen[k]) return; seen[k] = 1; out.push(x) }) });
    // com capa primeiro, mantendo a ordem de relevância
    return out.filter(function(x){ return x.cover }).concat(out.filter(function(x){ return !x.cover })).slice(0, 14);
  });
}
// reduz a foto escolhida no aparelho para não ocupar espaço demais
function shrinkImage(file){
  return new Promise(function(res, rej){
    var img = new Image(), url = URL.createObjectURL(file);
    img.onload = function(){ var w = Math.min(260, img.width), h = Math.round(img.height * w / img.width), c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(img, 0, 0, w, h); URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', .78)) };
    img.onerror = function(){ URL.revokeObjectURL(url); rej(new Error('imagem inválida')) };
    img.src = url;
  });
}


// ----- país do autor automático (Wikidata: nacionalidade; se for um país antigo, o país onde nasceu) -----
var WD = 'https://www.wikidata.org/w/api.php?format=json&origin=*&';
var WRITERS = {Q36180:1, Q6625963:1, Q49757:1, Q4853732:1, Q482980:1, Q11774202:1, Q214917:1, Q1930187:1, Q28389:1, Q18844224:1, Q1607826:1, Q15949613:1, Q3579035:1};
function wdGet(q){ var c = new AbortController(), t = setTimeout(function(){ c.abort() }, 9000); return fetch(WD + q, {signal:c.signal}).then(function(r){ clearTimeout(t); if(!r.ok) throw new Error('wd ' + r.status); return r.json() }) }
function wdVals(cl, p){ return ((cl || {})[p] || []).filter(function(x){ return x.rank !== 'deprecated' && x.mainsnak && x.mainsnak.datavalue }).sort(function(a, z){ return (z.rank === 'preferred') - (a.rank === 'preferred') }).map(function(x){ return x.mainsnak.datavalue.value }) }
function wdIds(cl, p){ return wdVals(cl, p).map(function(v){ return v && v.id }).filter(Boolean) }
async function wdIso(qids){
  if(!qids.length) return null;
  var e = (await wdGet('action=wbgetentities&props=claims&ids=' + qids.slice(0, 20).join('|'))).entities || {};
  for(var i = 0; i < qids.length; i++){ var x = e[qids[i]], iso = x && wdVals(x.claims, 'P297')[0]; if(typeof iso === 'string' && CC[iso.toUpperCase()]) return iso.toUpperCase() }
  return null;
}
async function authorCountry(name){
  name = String(name || '').split(/,|;| e | & /)[0].trim(); if(name.length < 3) return null;
  var cache = lsGet('mps:authorcc', {}), key = plain(name); if(key in cache) return cache[key];
  var ids = [];
  for(var lg of ['pt', 'en']){ var s = await wdGet('action=wbsearchentities&type=item&limit=8&language=' + lg + '&uselang=pt&search=' + encodeURIComponent(name)); ids = (s.search || []).map(function(x){ return x.id }); if(ids.length) break }
  var code = null;
  if(ids.length){
    var e = (await wdGet('action=wbgetentities&props=claims&ids=' + ids.join('|'))).entities || {};
    var hum = ids.map(function(id){ return e[id] }).filter(function(x){ return x && wdIds(x.claims, 'P31').indexOf('Q5') >= 0 });
    var pick = hum.filter(function(x){ return wdIds(x.claims, 'P106').some(function(o){ return WRITERS[o] }) })[0] || hum[0];
    if(pick){
      code = await wdIso(wdIds(pick.claims, 'P27'));
      if(!code){ var bp = wdIds(pick.claims, 'P19'); if(bp.length){ var be = (await wdGet('action=wbgetentities&props=claims&ids=' + bp[0])).entities || {}; code = await wdIso(wdIds((be[bp[0]] || {}).claims, 'P17')) } }
    }
  }
  cache[key] = code; lsSet('mps:authorcc', cache);
  return code;
}

// ----- adicionar / editar -----
function bookModal(b, preset){
  var v = b || Object.assign({title:'', author:'', country:'', cover:'', status:'lendo', pages:'', page:0, rating:0, notes:'', start:today(), end:''}, preset || {});
  var cover = v.cover || '';
  var md = modal('<h2>' + (b ? 'Editar livro' : 'Novo livro') + '</h2><form>' +
    '<div class="bsch"><label class="f">' + (b ? 'Buscar outra capa' : 'Buscar livro') + '<div class="row" style="gap:8px;flex-wrap:nowrap"><input type="search" name="q" placeholder="Título, autor ou ISBN" value="' + (b ? esc(b.title) : '') + '" enterkeyhint="search"><button type="button" class="btn" data-search>' + ic('search') + 'Buscar</button></div></label><div class="bres" data-res></div></div>' +
    '<div class="bform"><div class="bcov"><div data-cov>' + coverHtml(v) + '</div><label class="btn sm ghost" style="cursor:pointer">' + ic('upload') + 'Foto do aparelho<input type="file" accept="image/*" data-file hidden></label><button type="button" class="btn sm ghost" data-nocov' + (cover ? '' : ' hidden') + '>Remover capa</button></div><div class="bfld">' +
    '<label class="f">Título<input name="title" value="' + esc(v.title) + '" required></label><label class="f">Autor(a)<input name="author" value="' + esc(v.author || '') + '"></label>' +
    '<label class="f">País do autor (passaporte de leitura)<input name="country" list="ccList" value="' + esc(countryName(v.country)) + '" placeholder="Comece a digitar: Coreia do Sul, Japão…" autocomplete="off"><span class="small" data-ccerr hidden style="color:var(--warn)">Escolha um país da lista.</span><span class="small muted" data-ccauto hidden></span></label>' +
    '</div></div>' +
    '<div class="seg" data-st>' + Object.keys(BST).map(function(k){ return '<button type="button" data-v="' + k + '" class="' + (v.status === k ? 'on' : '') + '">' + BST[k] + '</button>' }).join('') + '</div>' +
    '<div class="f2"><label class="f">Total de páginas<input type="number" min="0" name="pages" value="' + esc(v.pages || '') + '" inputmode="numeric"></label><label class="f">Página atual<input type="number" min="0" name="page" value="' + esc(v.page || 0) + '" inputmode="numeric"></label></div>' +
    '<div class="f2"><label class="f">Início<input type="date" name="start" value="' + esc(v.start || '') + '"></label><label class="f">Término<input type="date" name="end" value="' + esc(v.end || '') + '"></label></div>' +
    '<div class="f"><span class="small muted">Sua nota</span>' + starsHtml(v.rating, 'rating', true) + '</div>' +
    '<label class="f">Resenha<textarea name="notes" placeholder="O que você achou? Personagens, frases marcantes, para quem indicaria…" style="min-height:120px">' + esc(v.notes || '') + '</textarea></label>' +
    '<datalist id="ccList">' + COUNTRIES.map(function(c){ return '<option value="' + esc(c[1]) + '">' }).join('') + '</datalist>' +
    '<div class="acts">' + (b ? '<button type="button" class="btn ghost dng l" data-del>' + ic('trash') + 'Excluir</button>' : '') + '<button type="button" class="btn ghost" data-close>Cancelar</button><button class="btn pri">Salvar</button></div></form>', {wide:true, nofocus:!!b});
  var f = md.querySelector('form'), res = md.querySelector('[data-res]'), found = [];
  var setCover = function(u){ cover = u || ''; md.querySelector('[data-cov]').innerHTML = coverHtml({cover:cover, title:fv(md, 'title') || v.title, author:fv(md, 'author') || v.author}); md.querySelector('[data-nocov]').hidden = !cover };
  var doSearch = function(){
    var q = fv(md, 'q'); if(!q) return;
    res.innerHTML = '<p class="small muted">Buscando…</p>';
    searchBooks(q).then(function(list){
      found = list;
      res.innerHTML = list.length ? '<div class="list">' + list.map(function(x, i){ return '<button type="button" class="bhit" data-i="' + i + '">' + coverHtml(x) + '<span class="t"><b>' + esc(x.title) + '</b><span>' + esc([x.author, x.year, x.pages ? x.pages + ' páginas' : ''].filter(Boolean).join(' · ')) + '</span></span></button>' }).join('') + '</div><p class="small muted" style="margin:6px 0 0">Resultados do Google Books e da Open Library. Não achou a edição? Preencha à mão e use "Foto do aparelho" para a capa.</p>'
        : '<p class="small muted">Nada encontrado. Tente outro termo ou preencha à mão.</p>';
    }).catch(function(){ res.innerHTML = '<p class="small" style="color:var(--warn)">Não consegui buscar agora (sem internet ou serviço fora do ar). Dá para preencher à mão.</p>' });
  };
  md.querySelector('[data-search]').onclick = doSearch;
  f.q.addEventListener('keydown', function(e){ if(e.key === 'Enter'){ e.preventDefault(); doSearch() } });
  res.addEventListener('click', function(e){
    var h = e.target.closest('.bhit'); if(!h) return; var x = found[+h.dataset.i]; if(!x) return;
    if(!b){ f.title.value = x.title; f.author.value = x.author; if(x.pages) f.pages.value = x.pages }
    else { if(!f.author.value) f.author.value = x.author; if(!f.pages.value && x.pages) f.pages.value = x.pages }
    setCover(x.cover); fillCountry(); res.innerHTML = '<p class="small muted">' + (x.cover ? 'Capa escolhida.' : 'Este resultado não tem capa: use "Foto do aparelho" se quiser.') + ' Confira os dados abaixo.</p>';
  });
  md.querySelector('[data-file]').onchange = function(e){ var fl = e.target.files[0]; if(!fl) return; shrinkImage(fl).then(setCover).catch(function(){ toast('Não consegui usar essa imagem') }) };
  md.querySelector('[data-nocov]').onclick = function(){ setCover('') };
  var st = v.status; $$('[data-st] button', md).forEach(function(x){ x.onclick = function(){ st = x.dataset.v; $$('[data-st] button', md).forEach(function(y){ y.classList.toggle('on', y === x) }); if(st === 'lido' && !f.end.value) f.end.value = today(); if(st === 'lido' && +fv(md, 'pages')) f.page.value = fv(md, 'pages') } });
  bindStars(md);
  // país automático: quando o autor muda e o país está vazio (ou foi preenchido automaticamente), busca e preenche; continua editável
  var ccAuto = md.querySelector('[data-ccauto]'), autoVal = null, lastAuthor = (v.author || '').trim();
  var fillCountry = function(force){
    var a = fv(md, 'author'); if(!a || (!force && a === lastAuthor && f.country.value)) return; lastAuthor = a;
    if(f.country.value && f.country.value !== autoVal) return;
    ccAuto.hidden = false; ccAuto.textContent = 'Procurando o país de ' + a + '…';
    authorCountry(a).then(function(cc){
      if(fv(md, 'author') !== a || (f.country.value && f.country.value !== autoVal)) return;
      if(cc){ autoVal = countryName(cc); f.country.value = autoVal; md.querySelector('[data-ccerr]').hidden = true; ccAuto.textContent = 'Preenchido automaticamente. Confira e mude se não estiver certo.' }
      else { if(autoVal && f.country.value === autoVal){ f.country.value = ''; autoVal = null } ccAuto.textContent = 'Não achei o país automaticamente. Escolha na lista.' }
    }).catch(function(){ ccAuto.textContent = 'Não consegui buscar o país agora. Escolha na lista.' });
  };
  f.author.addEventListener('change', function(){ fillCountry() });
  f.country.addEventListener('input', function(){ md.querySelector('[data-ccerr]').hidden = true; if(f.country.value !== autoVal){ autoVal = null; ccAuto.hidden = true } });
  if(b && !v.country && v.author) fillCountry(true);
  if(b) md.querySelector('[data-del]').onclick = async function(){ if(await confirmDel('este livro')){ tx('Livro excluído', function(){ del('book', b.id) }); closeModal(md.parentNode) } };
  f.onsubmit = function(e){
    e.preventDefault();
    var cc = countryCode(fv(md, 'country'));
    if(cc === null){ md.querySelector('[data-ccerr]').hidden = false; f.country.focus(); return }
    var n = Object.assign({}, b || {prog:{}}, {title:fv(md, 'title'), author:fv(md, 'author'), country:cc, cover:cover, status:st, pages:+fv(md, 'pages') || null, page:+fv(md, 'page') || 0, start:fv(md, 'start'), end:st === 'lido' ? fv(md, 'end') : (fv(md, 'end') || ''), rating:+md.querySelector('[data-stars]').dataset.v || 0, notes:fv(md, 'notes')});
    n.prog = Object.assign({}, n.prog); if(!b) n.base = n.page; else if(n.page !== (b.page || 0)) n.prog[st === 'lido' && n.end ? n.end : today()] = n.page;
    tx(b ? 'Livro atualizado' : 'Livro adicionado', function(){ put('book', n) }); closeModal(md.parentNode);
  };
}

// ----- ficha do livro (capa, nota, resenha) -----
function bookView(b){
  var md = modal('<div class="bview">' + coverHtml(b) + '<div><h2 style="margin-bottom:4px">' + esc(b.title) + '</h2><p class="muted" style="margin:0 0 10px">' + esc([b.author, countryName(b.country)].filter(Boolean).join(' · ')) + '</p>' +
    (b.rating ? '<div class="row" style="gap:8px;margin-bottom:8px">' + starsShow(b.rating, true) + '<b>' + fmtRating(b.rating) + '</b></div>' : '') +
    '<p class="small muted" style="margin:0">' + esc([BST[b.status], b.pages ? b.pages + ' páginas' : '', b.start ? 'início ' + fmtD(b.start, {short:1}) : '', b.end ? 'término ' + fmtD(b.end, {short:1}) : ''].filter(Boolean).join(' · ')) + '</p></div></div>' +
    '<h3 style="font-size:18px;margin:18px 0 6px">Resenha</h3>' + (b.notes ? '<div class="review">' + esc(b.notes).split(/\n+/).map(function(p){ return '<p>' + p + '</p>' }).join('') + '</div>' : '<p class="muted small">Você ainda não escreveu uma resenha.</p>') +
    '<div class="acts">' + (b.status === 'lendo' ? '<button type="button" class="btn l" data-pg>Atualizar página</button>' : '') + '<button type="button" class="btn ghost" data-close>Fechar</button><button type="button" class="btn pri" data-ed>' + ic('edit') + 'Editar</button></div>', {wide:true, nofocus:true});
  md.querySelector('[data-ed]').onclick = function(){ closeModal(md.parentNode); bookModal(get('book', b.id)) };
  var pg = md.querySelector('[data-pg]'); if(pg) pg.onclick = function(){ closeModal(md.parentNode); ACT.bookPage({dataset:{id:b.id}}) };
}
ACT.bookOpen = function(el, e){ if(e && e.target.closest('[data-act=bookPage]')) return; var b = get('book', el.dataset.id); if(b) bookView(b) };

// ----- passaporte de leitura -----
function passportHtml(bs){
  var by = {}; bs.forEach(function(b){ if(b.status === 'lido' && b.country && CC[b.country]){ (by[b.country] = by[b.country] || []).push(b) } });
  var ccs = Object.keys(by).sort(function(a, z){ return by[z].length - by[a].length || countryName(a).localeCompare(countryName(z), 'pt') });
  var in195 = ccs.filter(function(c){ return CC[c][3] }).length, conts = {}; ccs.forEach(function(c){ conts[CC[c][2]] = 1 });
  var noCc = bs.filter(function(b){ return b.status === 'lido' && !b.country }).length;
  if(PASS.sel && !by[PASS.sel]) PASS.sel = null;
  var paths = Object.keys(WORLD.paths).map(function(c){ var n = (by[c] || []).length; return '<path d="' + WORLD.paths[c] + '" class="' + (n ? (n >= 3 ? 'v v3' : 'v') : '') + (PASS.sel === c ? ' sel' : '') + '"' + (n ? ' data-act="passSel" data-cc="' + c + '"' : '') + '><title>' + esc(countryName(c) + (n ? ': ' + n + (n === 1 ? ' livro' : ' livros') : '')) + '</title></path>' }).join('');
  var sel = PASS.sel ? '<div class="psel"><div class="row" style="gap:8px"><b>' + esc(countryName(PASS.sel)) + '</b><span class="small muted">' + by[PASS.sel].length + (by[PASS.sel].length === 1 ? ' livro' : ' livros') + '</span><span class="grow"></span><button class="btn sm ghost" data-act="passSel" data-cc="">Fechar</button></div><div class="covers sm">' + by[PASS.sel].map(coverTile).join('') + '</div></div>' : '';
  return '<section class="card pass" style="margin-bottom:18px"><h2>Passaporte de leitura</h2>' +
    '<p class="pstat"><b>' + ccs.length + '</b> ' + (ccs.length === 1 ? 'país' : 'países') + ' · <b>' + (in195 / 195 * 100).toLocaleString('pt-BR', {maximumFractionDigits:1}) + '%</b> do mundo · <b>' + Object.keys(conts).length + '</b> de 6 continentes</p>' +
    '<svg class="wmap" viewBox="0 0 ' + WORLD.w + ' ' + WORLD.h + '" role="img" aria-label="Mapa-múndi com os países que você visitou pela leitura"><path d="' + WORLD.other + '"/>' + paths + '</svg>' + sel +
    (ccs.length ? '<div class="pchips">' + ccs.map(function(c){ return '<button class="chip' + (PASS.sel === c ? ' on' : '') + '" data-act="passSel" data-cc="' + c + '">' + esc(countryName(c)) + ' <span class="muted">' + by[c].length + '</span></button>' }).join('') + '</div>' : '<p class="small muted" style="margin:8px 0 0">Ao terminar um livro, informe o país do autor: ele aparece colorido no mapa.</p>') +
    (noCc ? '<p class="small muted" style="margin:8px 0 0">' + noCc + (noCc === 1 ? ' livro terminado está' : ' livros terminados estão') + ' sem país do autor. <button class="lnk" data-act="passAuto">Completar automaticamente</button> ou abra o livro e toque em Editar.</p>' : '') +
    '<p class="small muted" style="margin:6px 0 0">Conta os livros terminados. Porcentagem sobre 195 países.</p></section>';
}
ACT.passSel = function(b){ PASS.sel = b.dataset.cc && PASS.sel !== b.dataset.cc ? b.dataset.cc : null; scheduleRender(true) };
function coverTile(b){ return '<button class="ctile" data-act="bookOpen" data-id="' + esc(b.id) + '" title="' + esc(b.title) + '">' + coverHtml(b) + (b.rating ? starsShow(b.rating) : '<span class="small muted">sem nota</span>') + '</button>' }

// completa de uma vez o país dos livros terminados que ainda não têm
ACT.passAuto = async function(btn){
  var l = all('book').filter(function(b){ return b.status === 'lido' && !b.country && b.author }); if(!l.length){ toast('Os livros sem país também estão sem autor. Preencha o autor primeiro.'); return }
  btn.disabled = true; btn.textContent = 'Procurando… 0 de ' + l.length;
  var got = [], fail = 0;
  for(var i = 0; i < l.length; i++){ try{ var cc = await authorCountry(l[i].author); if(cc) got.push([l[i].id, cc]); else fail++ }catch(e){ fail++ } if(btn.isConnected) btn.textContent = 'Procurando… ' + (i + 1) + ' de ' + l.length }
  if(got.length) tx(got.length + (got.length > 1 ? ' países preenchidos' : ' país preenchido') + (fail ? ' · ' + fail + ' sem resposta' : ''), function(){ got.forEach(function(g){ var b = clone(get('book', g[0])); if(b && !b.country){ b.country = g[1]; put('book', b) } }) });
  else { toast('Não achei o país desses autores. Dá para escolher no Editar de cada livro.'); scheduleRender(true) }
};
