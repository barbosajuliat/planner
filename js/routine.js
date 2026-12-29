// ===== ROTINA SEMANAL =====
// rt:  {id, name, ord, blocks:[{id, day(0=dom..6=sáb), start:'06:30', end:'07:30' ou '', title, tone}]}
// rtx: ajustes de um dia só, id = data: {id, skip:{blocoId:1}, mv:{blocoId:{start,end}}, add:[bloco]}
// cfg.rtActive = rotina que vale normalmente; cfg.rtSched = {id, from, until}: outra rotina por um período
var RT = {sel:null, day:null};
var TONES = {sage:['Malva', '#6E4553'], rose:['Rosa antigo', '#8C5E6B'], lav:['Rosa', '#C49AA5'], sand:['Rosé', '#E3B7C0'], ink:['Café', '#4A2F37']};
function routines(){ return all('rt').sort(function(a, b){ return (a.ord || 0) - (b.ord || 0) || (a.name || '').localeCompare(b.name || '', 'pt') }) }
function rtActiveId(){ var c = cfg(), l = routines(); if(c.rtActive && get('rt', c.rtActive)) return c.rtActive; return l[0] ? l[0].id : null }
function rtFor(k){
  var c = cfg(), s = c.rtSched;
  if(s && s.id && get('rt', s.id) && k >= (s.from || '0') && k <= (s.until || '9')) return get('rt', s.id);
  return get('rt', rtActiveId()) || null;
}
function toneC(t){ return (TONES[t] || TONES.sage)[1] }
function blkTime(b){ return b.end ? b.start + '–' + b.end : b.start }
function sortBlk(l){ return l.sort(function(a, b){ return (toMin(a.start) || 0) - (toMin(b.start) || 0) || (toMin(a.end) || 0) - (toMin(b.end) || 0) }) }
// blocos de um dia já com os ajustes "só hoje"
function dayBlocks(k){
  var r = rtFor(k), x = get('rtx', k) || {}, d = wday(k), out = [];
  if(r) (r.blocks || []).forEach(function(b){ if(b.day !== d) return; var m = (x.mv || {})[b.id]; out.push(Object.assign({}, b, m ? {start:m.start, end:m.end, moved:true} : {}, (x.skip || {})[b.id] ? {skipped:true} : {})) });
  (x.add || []).forEach(function(b){ out.push(Object.assign({}, b, {extra:true})) });
  return sortBlk(out);
}
function nowMin(){ var d = new Date(); return d.getHours() * 60 + d.getMinutes() }
// qual bloco está acontecendo agora (sem fim: vale até o próximo bloco começar)
function currentBlock(list){
  var n = nowMin(), live = list.filter(function(b){ return !b.skipped }), cur = null;
  live.forEach(function(b, i){ var s = toMin(b.start), e = b.end ? toMin(b.end) : (live[i + 1] ? toMin(live[i + 1].start) : s + 60); if(e <= s) e += 1440; if(n >= s && n < e) cur = b.id });
  return cur;
}

// ----- seção "Rotina de hoje" no Hoje -----
function todayRoutineHtml(){
  var t = today(), r = rtFor(t);
  if(!routines().length) return '<section class="card rtcard"><h2>Rotina de hoje</h2><p class="empty" style="margin:0 0 10px">Monte uma rotina semanal (acordar, academia, estudo…) e ela aparece aqui todo dia.</p><button class="btn sm" data-act="go" data-r="rotina">' + ic('clock') + 'Montar minha rotina</button></section>';
  var l = dayBlocks(t), cur = currentBlock(l), n = nowMin(), x = get('rtx', t);
  var chips = l.length ? '<div class="rtl" data-rtl>' + l.map(function(b){ var past = (b.end ? toMin(b.end) : toMin(b.start) + 1) <= n && b.id !== cur;
    return '<button class="rtc' + (b.id === cur ? ' cur' : '') + (past ? ' past' : '') + (b.skipped ? ' skip' : '') + '" style="--c:' + toneC(b.tone) + '" data-act="rtToday" data-id="' + esc(b.id) + '"><span class="rtt">' + blkTime(b) + (b.moved ? ' · só hoje' : '') + (b.extra ? ' · só hoje' : '') + (b.skipped ? ' · pulado' : '') + '</span><b>' + esc(b.title) + '</b>' + (b.id === cur ? '<span class="rtnow">agora</span>' : '') + '</button>' }).join('') + '</div>'
    : '<p class="empty" style="margin:0">Nada na rotina de ' + DIAS[wday(t)] + '.</p>';
  return '<section class="card rtcard"><h2>Rotina de hoje<span class="row" style="gap:6px"><button class="btn sm" data-act="rtAddToday">' + ic('plus') + 'Só hoje</button></span></h2>' +
    '<p class="small muted" style="margin:-6px 0 10px">' + esc(r ? r.name : '') + (x ? ' · com ajustes de hoje · <button class="lnk" data-act="rtReset">restaurar</button>' : '') + ' · <a class="lnk" href="#rotina">editar rotina</a></p>' + chips + '</section>';
}
function rtxGet(k){ return clone(get('rtx', k)) || {id:k, skip:{}, mv:{}, add:[]} }
function rtxPut(x, label){ var empty = !Object.keys(x.skip || {}).length && !Object.keys(x.mv || {}).length && !(x.add || []).length; tx(label, function(){ if(empty) del('rtx', x.id); else put('rtx', x) }) }
ACT.rtReset = function(){ tx('Rotina de hoje restaurada', function(){ del('rtx', today()) }) };
ACT.rtToday = function(el){
  var t = today(), b = dayBlocks(t).filter(function(z){ return z.id === el.dataset.id })[0]; if(!b) return;
  var md = modal('<h2>' + esc(b.title) + '</h2><p class="muted" style="margin-top:-6px">' + blkTime(b) + ' · ' + (b.extra ? 'só hoje' : 'rotina de ' + DIAS[wday(t)]) + '</p>' +
    '<form><p class="small muted" style="margin:0 0 6px">' + (b.extra ? 'Horário' : 'Mudar o horário só hoje') + '</p><div class="f2"><label class="f">Início<input type="time" name="start" value="' + esc(b.start) + '" required></label><label class="f">Fim (opcional)<input type="time" name="end" value="' + esc(b.end || '') + '"></label></div>' +
    (b.extra ? '<label class="f">Nome<input name="title" value="' + esc(b.title) + '" required></label>' : '') +
    '<div class="acts" style="flex-wrap:wrap">' + (b.extra ? '<button type="button" class="btn ghost dng l" data-del>' + ic('trash') + 'Excluir</button>' : (b.skipped ? '<button type="button" class="btn l" data-unskip>Não pular mais</button>' : '<button type="button" class="btn l" data-skip>Pular só hoje</button>') + (b.moved ? '<button type="button" class="btn ghost" data-unmv>Voltar ao horário normal</button>' : '')) +
    '<button type="button" class="btn ghost" data-close>Cancelar</button><button class="btn pri">Salvar</button></div></form>' +
    (b.extra ? '' : '<p class="small muted" style="margin:12px 0 0">Para mudar todas as ' + DIAS[wday(t)].split('-')[0] + 's, edite na <a class="lnk" href="#rotina" data-close>aba Rotina</a>.</p>'));
  var close = function(){ closeModal(md.parentNode) };
  var sk = md.querySelector('[data-skip]'); if(sk) sk.onclick = function(){ var x = rtxGet(t); x.skip = x.skip || {}; x.skip[b.id] = 1; rtxPut(x, 'Pulado só hoje'); close() };
  var us = md.querySelector('[data-unskip]'); if(us) us.onclick = function(){ var x = rtxGet(t); delete x.skip[b.id]; rtxPut(x, 'Bloco de volta'); close() };
  var um = md.querySelector('[data-unmv]'); if(um) um.onclick = function(){ var x = rtxGet(t); delete x.mv[b.id]; rtxPut(x, 'Horário normal de volta'); close() };
  var dl = md.querySelector('[data-del]'); if(dl) dl.onclick = function(){ var x = rtxGet(t); x.add = (x.add || []).filter(function(z){ return z.id !== b.id }); rtxPut(x, 'Bloco removido'); close() };
  md.querySelector('form').onsubmit = function(e){ e.preventDefault(); var s = fv(md, 'start'), en = fv(md, 'end') || ''; if(en && toMin(en) <= toMin(s)) en = '';
    var x = rtxGet(t);
    if(b.extra){ x.add = (x.add || []).map(function(z){ return z.id === b.id ? Object.assign({}, z, {start:s, end:en, title:fv(md, 'title')}) : z }); rtxPut(x, 'Bloco de hoje atualizado') }
    else { var orig = (rtFor(t).blocks || []).filter(function(z){ return z.id === b.id })[0] || b; x.mv = x.mv || {}; if(orig.start === s && (orig.end || '') === en) delete x.mv[b.id]; else x.mv[b.id] = {start:s, end:en}; rtxPut(x, 'Horário mudado só hoje') }
    close() };
  $$('a[data-close]', md).forEach(function(a){ a.onclick = close });
};
ACT.rtAddToday = function(){
  var md = modal('<h2>Adicionar só hoje</h2><form><label class="f">O quê<input name="title" required placeholder="Ex.: Consulta, revisão extra"></label><div class="f2"><label class="f">Início<input type="time" name="start" required></label><label class="f">Fim (opcional)<input type="time" name="end"></label></div>' +
    '<p class="small muted" style="margin:0 0 6px">Cor</p>' + toneHtml('sage') + '<div class="acts"><button type="button" class="btn ghost" data-close>Cancelar</button><button class="btn pri">Adicionar</button></div></form>');
  bindTone(md);
  md.querySelector('form').onsubmit = function(e){ e.preventDefault(); var s = fv(md, 'start'), en = fv(md, 'end') || ''; if(en && toMin(en) <= toMin(s)) en = '';
    var x = rtxGet(today()); x.add = (x.add || []).concat([{id:uid(), title:fv(md, 'title'), start:s, end:en, tone:md.querySelector('[data-tone]').dataset.v}]); rtxPut(x, 'Adicionado só hoje'); closeModal(md.parentNode) };
};
function toneHtml(cur){ return '<div class="pal" data-tone data-v="' + esc(cur || 'sage') + '">' + Object.keys(TONES).map(function(k){ return '<button type="button" style="--c:' + TONES[k][1] + '" data-t="' + k + '" class="' + (k === (cur || 'sage') ? 'on' : '') + '" aria-label="' + TONES[k][0] + '" title="' + TONES[k][0] + '"></button>' }).join('') + '</div>' }
function bindTone(md){ var box = md.querySelector('[data-tone]'); $$('button', box).forEach(function(b){ b.onclick = function(){ box.dataset.v = b.dataset.t; $$('button', box).forEach(function(x){ x.classList.toggle('on', x === b) }) } }) }

// ----- aba Rotina -----
function renderRoutine(v){
  var l = routines(), t = today(), c = cfg();
  if(!l.length){ v.innerHTML = '<section class="card"><div class="empty big"><h3>Sua rotina semanal</h3><p>Monte um modelo da semana: segunda acordar 06:30, academia 07:00–08:00, estudo 14:00–17:00… Ele aparece no Hoje todo dia, e dá para ajustar só um dia sem mexer no modelo. Você pode ter várias rotinas, como "Semana de aula" e "Férias".</p><div class="row" style="justify-content:center"><button class="btn pri" data-act="rtNew">' + ic('plus') + 'Criar minha primeira rotina</button></div></div></section>'; return }
  if(!RT.sel || !get('rt', RT.sel)) RT.sel = (rtFor(t) || l[0]).id;
  var r = get('rt', RT.sel), act = rtActiveId(), s = c.rtSched && get('rt', c.rtSched.id) && c.rtSched.until >= t ? c.rtSched : null, nowR = rtFor(t);
  var tabs = '<div class="plh"><div class="seg rtseg">' + l.map(function(x){ return '<button data-act="rtSel" data-id="' + esc(x.id) + '" class="' + (x.id === RT.sel ? 'on' : '') + '">' + esc(x.name) + (nowR && x.id === nowR.id ? '<span class="rtdot" title="Valendo agora"></span>' : '') + '</button>' }).join('') + '</div><button class="btn sm" data-act="rtNew">' + ic('plus') + 'Nova rotina</button></div>';
  var st = '';
  if(nowR && r.id === nowR.id) st = '<span class="tag w">Valendo agora' + (s && s.id === r.id ? ' até ' + fmtD(s.until, {short:1}) + ', depois volta para ' + esc((get('rt', act) || {}).name || '') : '') + '</span>';
  else if(s && s.id === r.id) st = '<span class="tag">Programada de ' + fmtD(s.from, {short:1}) + ' até ' + fmtD(s.until, {short:1}) + '</span>';
  var bar = '<div class="row rtbar">' + st + (r.id !== act ? '<button class="btn sm" data-act="rtUse">' + (nowR && nowR.id === r.id ? 'Tornar a principal' : 'Usar esta rotina') + '</button>' : '') + '<button class="btn sm" data-act="rtPeriod">' + ic('cal') + (s && s.id === r.id ? 'Mudar período' : 'Usar por um período') + '</button>' + (s ? '<button class="btn sm ghost" data-act="rtUnsched">Cancelar período</button>' : '') + '<span class="grow"></span><button class="btn ic sm ghost" data-act="rtRen" title="Renomear rotina" aria-label="Renomear rotina">' + ic('edit') + '</button><button class="btn ic sm ghost" data-act="rtDup" title="Duplicar rotina" aria-label="Duplicar rotina">' + ic('repeat') + '</button><button class="btn ic sm ghost dng" data-act="rtDel" title="Excluir rotina" aria-label="Excluir rotina">' + ic('trash') + '</button></div>';
  var ws = c.weekStart == null ? 1 : c.weekStart, days = [0,1,2,3,4,5,6].map(function(i){ return (i + ws) % 7 }), td = wday(t);
  if(RT.day == null) RT.day = td;
  var phone = innerWidth < 700;
  var dsel = phone ? '<div class="seg rtdays">' + days.map(function(d){ return '<button data-act="rtDay" data-d="' + d + '" class="' + (d === RT.day ? 'on' : '') + '">' + DIA3[d] + '</button>' }).join('') + '</div>' : '';
  var col = function(d){ var bl = sortBlk((r.blocks || []).filter(function(b){ return b.day === d }));
    return '<div class="rtcol' + (d === td ? ' td' : '') + '"><div class="rth"><b>' + cap(DIAS[d].split('-')[0]) + '</b><button class="btn ic sm ghost" data-act="rtCopy" data-d="' + d + '" title="Copiar este dia para outros" aria-label="Copiar ' + DIAS[d] + ' para outros dias"' + (bl.length ? '' : ' disabled') + '>' + ic('repeat') + '</button></div>' +
      bl.map(function(b){ return '<button class="rtb" style="--c:' + toneC(b.tone) + '" data-act="rtBlk" data-id="' + esc(b.id) + '"><span class="rtt">' + blkTime(b) + '</span><b>' + esc(b.title) + '</b></button>' }).join('') +
      '<button class="rtadd" data-act="rtBlkNew" data-d="' + d + '">' + ic('plus') + 'Bloco</button></div>' };
  v.innerHTML = tabs + bar + dsel + '<div class="rtweek' + (phone ? ' one' : '') + '">' + (phone ? col(RT.day) : days.map(col).join('')) + '</div>' +
    '<p class="small muted" style="margin:14px 0 0">Mudanças aqui valem para todas as semanas. Para ajustar só um dia, toque no bloco na tela Hoje.</p>';
}
ACT.rtSel = function(b){ RT.sel = b.dataset.id; scheduleRender(true) };
ACT.rtDay = function(b){ RT.day = +b.dataset.d; scheduleRender(true) };
function rtNameModal(title, val, cb){
  var md = modal('<h2>' + title + '</h2><form><label class="f">Nome da rotina<input name="name" value="' + esc(val || '') + '" required placeholder="Ex.: Semana de aula, Férias, Semana de provas"></label><div class="acts"><button type="button" class="btn ghost" data-close>Cancelar</button><button class="btn pri">Salvar</button></div></form>');
  md.querySelector('form').onsubmit = function(e){ e.preventDefault(); cb(fv(md, 'name')); closeModal(md.parentNode) };
}
ACT.rtNew = function(){ rtNameModal('Nova rotina', routines().length ? '' : 'Semana de aula', function(nm){ var first = !routines().length, o = {id:uid(), name:nm, ord:routines().length, blocks:[]}; tx('Rotina criada', function(){ put('rt', o); if(first){ var c = Object.assign({}, cfg(), {id:'main', rtActive:o.id}); put('cfg', c) } }); RT.sel = o.id }) };
ACT.rtRen = function(){ var r = get('rt', RT.sel); rtNameModal('Renomear rotina', r.name, function(nm){ var o = clone(r); o.name = nm; tx('Rotina renomeada', function(){ put('rt', o) }) }) };
ACT.rtDup = function(){ var r = get('rt', RT.sel); rtNameModal('Duplicar rotina', r.name + ' (cópia)', function(nm){ var o = {id:uid(), name:nm, ord:routines().length, blocks:(r.blocks || []).map(function(b){ return Object.assign({}, b, {id:uid()}) })}; tx('Rotina duplicada', function(){ put('rt', o) }); RT.sel = o.id }) };
ACT.rtDel = async function(){ var r = get('rt', RT.sel); if(!(await confirmDel('a rotina "' + r.name + '"'))) return;
  tx('Rotina excluída', function(){ del('rt', r.id); var c = Object.assign({}, cfg(), {id:'main'}); if(c.rtActive === r.id) c.rtActive = (routines()[0] || {}).id || null; if(c.rtSched && c.rtSched.id === r.id) c.rtSched = null; put('cfg', c) }); RT.sel = null };
ACT.rtUse = function(){ var c = Object.assign({}, cfg(), {id:'main', rtActive:RT.sel}); if(c.rtSched && c.rtSched.id !== RT.sel && c.rtSched.from <= today()) c.rtSched = null; tx('Rotina "' + get('rt', RT.sel).name + '" valendo', function(){ put('cfg', c) }) };
ACT.rtUnsched = function(){ var c = Object.assign({}, cfg(), {id:'main', rtSched:null}); tx('Período cancelado', function(){ put('cfg', c) }) };
ACT.rtPeriod = function(){
  var r = get('rt', RT.sel), s = cfg().rtSched || {}, back = get('rt', rtActiveId()), t = today();
  var md = modal('<h2>Usar "' + esc(r.name) + '" por um período</h2><form><div class="f2"><label class="f">De<input type="date" name="from" value="' + esc(s.id === r.id ? s.from : t) + '" required></label><label class="f">Até<input type="date" name="until" value="' + esc(s.id === r.id ? s.until : '') + '" required></label></div>' +
    '<p class="small muted" style="margin:0">Depois volta sozinha para ' + (back && back.id !== r.id ? '"' + esc(back.name) + '"' : 'a rotina principal') + '.</p>' + (back && back.id === r.id ? '<p class="small" style="color:var(--warn);margin:6px 0 0">Esta já é a rotina principal. Escolha antes qual rotina deve valer depois do período, usando "Usar esta rotina" nela.</p>' : '') +
    '<div class="acts"><button type="button" class="btn ghost" data-close>Cancelar</button><button class="btn pri"' + (back && back.id === r.id ? ' disabled' : '') + '>Salvar</button></div></form>');
  md.querySelector('form').onsubmit = function(e){ e.preventDefault(); var f = fv(md, 'from'), u = fv(md, 'until'); if(u < f){ toast('A data final vem antes da inicial.'); return }
    var c = Object.assign({}, cfg(), {id:'main', rtSched:{id:r.id, from:f, until:u}}); tx('Período programado', function(){ put('cfg', c) }); closeModal(md.parentNode) };
};
function blockModal(b, day){
  var r = get('rt', RT.sel), isNew = !b;
  var md = modal('<h2>' + (isNew ? 'Novo bloco' : 'Editar bloco') + '</h2><form><label class="f">O quê<input name="title" value="' + esc(b ? b.title : '') + '" required placeholder="Ex.: Acordar, Academia, Estudo"></label>' +
    '<div class="f2"><label class="f">Início<input type="time" name="start" value="' + esc(b ? b.start : '') + '" required></label><label class="f">Fim (opcional)<input type="time" name="end" value="' + esc(b ? b.end || '' : '') + '"></label></div>' +
    (isNew ? '<p class="small muted" style="margin:0 0 6px">Dias</p><div class="dw" data-days>' + [1,2,3,4,5,6,0].map(function(d){ return '<button type="button" data-d="' + d + '" class="' + (d === day ? 'on' : '') + '" aria-label="' + DIAS[d] + '">' + DIA3[d] + '</button>' }).join('') + '</div>' : '') +
    '<p class="small muted" style="margin:12px 0 6px">Cor</p>' + toneHtml(b ? b.tone : 'sage') +
    '<div class="acts">' + (isNew ? '' : '<button type="button" class="btn ghost dng l" data-del>' + ic('trash') + 'Excluir</button>') + '<button type="button" class="btn ghost" data-close>Cancelar</button><button class="btn pri">Salvar</button></div></form>');
  bindTone(md);
  $$('[data-days] button', md).forEach(function(x){ x.onclick = function(){ x.classList.toggle('on') } });
  var dl = md.querySelector('[data-del]'); if(dl) dl.onclick = function(){ var o = clone(r); o.blocks = o.blocks.filter(function(z){ return z.id !== b.id }); tx('Bloco excluído', function(){ put('rt', o) }); closeModal(md.parentNode) };
  md.querySelector('form').onsubmit = function(e){ e.preventDefault();
    var s = fv(md, 'start'), en = fv(md, 'end') || '', tone = md.querySelector('[data-tone]').dataset.v, nm = fv(md, 'title');
    if(en && toMin(en) <= toMin(s)){ toast('O fim precisa ser depois do início (ou deixe em branco).'); return }
    var o = clone(r); o.blocks = o.blocks || [];
    if(isNew){ var ds = $$('[data-days] button.on', md).map(function(x){ return +x.dataset.d }); if(!ds.length){ toast('Escolha pelo menos um dia.'); return }
      ds.forEach(function(d){ o.blocks.push({id:uid(), day:d, title:nm, start:s, end:en, tone:tone}) }); tx(ds.length > 1 ? 'Bloco adicionado em ' + ds.length + ' dias' : 'Bloco adicionado', function(){ put('rt', o) }) }
    else { o.blocks = o.blocks.map(function(z){ return z.id === b.id ? Object.assign({}, z, {title:nm, start:s, end:en, tone:tone}) : z }); tx('Bloco atualizado', function(){ put('rt', o) }) }
    closeModal(md.parentNode) };
}
ACT.rtBlkNew = function(b){ blockModal(null, +b.dataset.d) };
ACT.rtBlk = function(el){ var r = get('rt', RT.sel), b = (r.blocks || []).filter(function(z){ return z.id === el.dataset.id })[0]; if(b) blockModal(b, b.day) };
ACT.rtCopy = function(el){
  var d = +el.dataset.d, r = get('rt', RT.sel), src = (r.blocks || []).filter(function(b){ return b.day === d });
  var md = modal('<h2>Copiar ' + DIAS[d] + '</h2><p class="muted" style="margin-top:-6px">' + src.length + ' bloco' + (src.length > 1 ? 's' : '') + '. Os dias escolhidos ficam iguais a ' + DIAS[d] + ' (o que já existia neles é substituído).</p><form><div class="dw" data-days>' + [1,2,3,4,5,6,0].filter(function(x){ return x !== d }).map(function(x){ return '<button type="button" data-d="' + x + '" aria-label="' + DIAS[x] + '">' + DIA3[x] + '</button>' }).join('') + '</div><div class="acts"><button type="button" class="btn ghost" data-close>Cancelar</button><button class="btn pri">Copiar</button></div></form>');
  $$('[data-days] button', md).forEach(function(x){ x.onclick = function(){ x.classList.toggle('on') } });
  md.querySelector('form').onsubmit = function(e){ e.preventDefault(); var ds = $$('[data-days] button.on', md).map(function(x){ return +x.dataset.d }); if(!ds.length){ toast('Escolha pelo menos um dia.'); return }
    var o = clone(r); o.blocks = (o.blocks || []).filter(function(b){ return ds.indexOf(b.day) < 0 });
    ds.forEach(function(x){ src.forEach(function(b){ o.blocks.push(Object.assign({}, b, {id:uid(), day:x})) }) });
    tx('Dia copiado para ' + ds.length + (ds.length > 1 ? ' dias' : ' dia'), function(){ put('rt', o) }); closeModal(md.parentNode) };
};
