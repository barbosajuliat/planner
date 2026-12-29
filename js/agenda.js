// ===== Agenda: ocorrências, edição e visualização =====
var TYPES = {estudo:{n:'Sessão de estudo', c:'#C49AA5'}, prova:{n:'Prova', c:'#8C5E6B'}, prazo:{n:'Prazo', c:'#4A2F37'}, compromisso:{n:'Compromisso', c:'#6E4553'}};
var EVF = ['title','type','cat','subj','notes','start','end','allDay','date'];

function evColor(o){ var c = o.cat && get('cat', o.cat); if(c) return c.color; var s = o.type === 'estudo' && o.subj && get('subj', o.subj); if(s && s.color) return s.color; return (TYPES[o.type] || TYPES.compromisso).c }

function matches(ev, k){
  var r = ev.rec; if(!r || r.freq === 'none') return k === ev.date;
  if(k < ev.date || (r.until && k > r.until)) return false;
  if(r.freq === 'daily') return true;
  if(r.freq === 'weekly' || r.freq === 'biweekly'){
    var days = r.days && r.days.length ? r.days : [wday(ev.date)];
    if(days.indexOf(wday(k)) < 0) return false;
    if(r.freq === 'biweekly'){ var w0 = diffD(addD(k, -wday(k)), addD(ev.date, -wday(ev.date))) / 7; return w0 % 2 === 0 }
    return true;
  }
  if(r.freq === 'monthly') return pd(k).getDate() === pd(ev.date).getDate();
  return false;
}
// todas as ocorrências entre a e b (inclusive)
function occs(a, b, noFilter){
  var out = [], fa = addD(a, -32), fb = addD(b, 32);
  all('ev').forEach(function(ev){
    if(ev.tbc) return;
    var r = ev.rec && ev.rec.freq !== 'none' ? ev.rec : null;
    var keys = [];
    if(!r){ if(ev.date >= fa && ev.date <= fb) keys.push(ev.date) }
    else { var s = ev.date > fa ? ev.date : fa, e = r.until && r.until < fb ? r.until : fb; for(var k = s; k <= e; k = addD(k, 1)) if(matches(ev, k)) keys.push(k) }
    keys.forEach(function(k){
      var x = ev.ex && ev.ex[k]; if(x && x.skip) return;
      var o = {id:ev.id, key:k, ev:ev, rec:!!r, date:k, title:ev.title, type:ev.type, cat:ev.cat, subj:ev.subj, notes:ev.notes, start:ev.start, end:ev.end, allDay:!!ev.allDay, done:!!(ev.done && ev.done[k])};
      if(x) EVF.forEach(function(f){ if(x[f] !== undefined) o[f] = x[f] });
      if(o.date >= a && o.date <= b) out.push(o);
    });
  });
  if(!noFilter) out = out.filter(passFilter);
  return out.sort(function(x, y){ return x.date < y.date ? -1 : x.date > y.date ? 1 : (x.allDay ? -1 : y.allDay ? 1 : x.start - y.start) });
}
function occDur(o){ return o.allDay ? 0 : Math.max(0, (o.end || 0) - (o.start || 0)) }

// filtros (preferência local)
var PREF = lsGet('mps:pref', {view:null, filt:{}});
function savePref(){ lsSet('mps:pref', PREF) }
function passFilter(o){
  var f = PREF.filt || {};
  if(f.types && f.types.length && f.types.indexOf(o.type) < 0) return false;
  if(f.cats && f.cats.length && f.cats.indexOf(o.cat || '_') < 0) return false;
  if(f.subjs && f.subjs.length && f.subjs.indexOf(o.subj || '_') < 0) return false;
  return true;
}
function tbcEvents(){ var m = today().slice(0, 7); return all('ev').filter(function(e){ return e.tbc && e.date.slice(0, 7) >= m }).sort(function(a, b){ return a.date < b.date ? -1 : 1 }) }
function tbcOcc(ev){ return {id:ev.id, key:ev.date, ev:ev, rec:false, date:ev.date, title:ev.title, type:ev.type, cat:ev.cat, subj:ev.subj, notes:ev.notes, start:540, end:600, allDay:true, done:!!(ev.done && ev.done[ev.date]), tbc:true, remind:ev.remind} }
function showTasks(){ return !(PREF.filt || {}).hideTasks }
function taskChip(t){ var s = get('subj', t.subj); return '<button class="tk' + (t.done ? ' dn' : '') + '" data-act="taskEdit" data-id="' + esc(t.id) + '" style="--c:' + esc(s && s.color || '#C49AA5') + '" title="Tarefa">' + esc(t.title) + '</button>' }
function tasksOn(d){ return showTasks() ? all('task').filter(function(t){ return t.due === d }) : [] }
function filtCount(){ var f = PREF.filt || {}; return (f.types || []).length + (f.cats || []).length + (f.subjs || []).length + (f.hideTasks ? 1 : 0) }

// ===== aplicar mudanças com escopo =====
function shiftDays(days, delta){ return (days || []).map(function(d){ return ((d + delta) % 7 + 7) % 7 }) }
function filterKeys(m, fn){ var o = {}; Object.keys(m || {}).forEach(function(k){ if(fn(k)) o[k] = m[k] }); return o }

function applyChange(o, patch, scope, label){
  var ev = clone(get('ev', o.id)); if(!ev) return;
  var recPatch = patch.rec; delete patch.rec;
  tx(label || 'Evento atualizado', function(){
    if(!o.rec || scope === 'all-single'){
      EVF.forEach(function(f){ if(patch[f] !== undefined) ev[f] = patch[f] });
      if(recPatch) ev.rec = recPatch;
      ['tbc','remind'].forEach(function(f){ if(patch[f] !== undefined) ev[f] = patch[f] }); if(ev.tbc){ ev.rec = {freq:'none'}; ev.allDay = true }
      if(recPatch && recPatch.freq !== 'none' && (recPatch.freq === 'weekly' || recPatch.freq === 'biweekly') && (!recPatch.days || !recPatch.days.length)) ev.rec.days = [wday(ev.date)];
      put('ev', ev); return;
    }
    if(scope === 'one'){
      ev.ex = ev.ex || {}; var x = Object.assign({}, ev.ex[o.key] || {});
      EVF.forEach(function(f){ if(patch[f] !== undefined) x[f] = patch[f] });
      ev.ex[o.key] = x; put('ev', ev); return;
    }
    var delta = patch.date ? diffD(patch.date, o.date) : 0;
    if(scope === 'all' || o.key === ev.date){
      EVF.forEach(function(f){ if(f !== 'date' && patch[f] !== undefined) ev[f] = patch[f] });
      if(delta){ ev.date = addD(ev.date, delta); if(ev.rec.days) ev.rec.days = shiftDays(ev.rec.days, delta); var nd = {}; Object.keys(ev.done || {}).forEach(function(k){ nd[addD(k, delta)] = ev.done[k] }); ev.done = nd; ev.ex = {} }
      if(recPatch) ev.rec = recPatch;
      put('ev', ev); return;
    }
    // este e os próximos
    var nv = clone(ev); nv.id = uid();
    ev.rec = Object.assign({}, ev.rec, {until:addD(o.key, -1)});
    ev.ex = filterKeys(ev.ex, function(k){ return k < o.key }); ev.done = filterKeys(ev.done, function(k){ return k < o.key });
    put('ev', ev);
    EVF.forEach(function(f){ if(f !== 'date' && patch[f] !== undefined) nv[f] = patch[f] });
    nv.date = addD(o.key, delta);
    nv.ex = {}; nv.done = delta ? {} : filterKeys(nv.done, function(k){ return k >= o.key });
    if(recPatch) nv.rec = recPatch; else if(delta && nv.rec.days) nv.rec.days = shiftDays(nv.rec.days, delta);
    put('ev', nv);
  });
}
async function askScope(o, verb, allowOne){
  if(!o.rec) return 'single';
  var btns = [];
  if(allowOne !== false) btns.push({label:'Só este dia', value:'one', cls:'pri'});
  btns.push({label:'Este e os próximos', value:'future'}, {label:'Todos os eventos da série', value:'all'});
  return await ask('Evento repetido', 'Este evento se repete. ' + verb + ' vale para:', btns);
}
async function changeOcc(o, patch, label){
  var scope = await askScope(o, 'A mudança');
  if(!scope) { scheduleRender(true); return }
  applyChange(o, patch, scope === 'single' ? 'all-single' : scope, label);
}
async function deleteOcc(o){
  var ev = get('ev', o.id); if(!ev) return false;
  if(!o.rec){ if(!(await confirmDel('este evento'))) return false; tx('Evento excluído', function(){ del('ev', o.id); unlinkLogs(o.id, null) }); return true }
  var scope = await ask('Excluir evento repetido', 'Quais ocorrências você quer excluir?', [{label:'Só este dia', value:'one', cls:'dng'}, {label:'Este e os próximos', value:'future', cls:'dng'}, {label:'Todos os eventos da série', value:'all', cls:'dng'}]);
  if(!scope) return false;
  var e2 = clone(ev);
  tx('Evento excluído', function(){
    if(scope === 'all' || (scope === 'future' && o.key === ev.date)){ del('ev', ev.id); return }
    if(scope === 'one'){ e2.ex = e2.ex || {}; e2.ex[o.key] = {skip:true}; put('ev', e2); return }
    e2.rec = Object.assign({}, e2.rec, {until:addD(o.key, -1)}); put('ev', e2);
  });
  return true;
}
function unlinkLogs(evId, key){ all('log').forEach(function(l){ if(l.ev === evId && (key == null || l.key === key)) del('log', l.id) }) }

// marcar sessão de estudo como feita → registro de estudo
function toggleDone(o){
  var ev = clone(get('ev', o.id)); if(!ev) return;
  if(o.done){ tx('Sessão desmarcada', function(){ ev.done = Object.assign({}, ev.done); delete ev.done[o.key]; put('ev', ev); unlinkLogs(o.id, o.key) }); return }
  if(o.type !== 'estudo'){ tx('Concluído', function(){ ev.done = Object.assign({}, ev.done); ev.done[o.key] = true; put('ev', ev) }); return }
  logModal({subj:o.subj, date:o.date, min:occDur(o) || 60, note:o.title, ev:o.id, key:o.key}, function(){ var e3 = clone(get('ev', o.id)); e3.done = Object.assign({}, e3.done); e3.done[o.key] = true; put('ev', e3) });
}

// ===== modal de evento =====
function eventModal(o, preset){
  var isNew = !o; preset = preset || {};
  var ev = isNew ? null : get('ev', o.id);
  var v = isNew ? Object.assign({title:'', type:'estudo', cat:'', subj:'', notes:'', date:today(), start:540, end:600, allDay:false, rec:{freq:'none'}}, preset) : Object.assign({}, o, {rec:clone(ev.rec || {freq:'none'})});
  var r = v.rec || {freq:'none'};
  var days = r.days && r.days.length ? r.days : [wday(v.date)];
  var md = modal(
    '<h2>' + (isNew ? 'Novo evento' : 'Editar evento') + '</h2><form>' +
    '<label class="f">Título<input name="title" value="' + esc(v.title) + '" placeholder="Ex.: Revisão de funções" required></label>' +
    '<div class="seg" data-type>' + Object.keys(TYPES).map(function(t){ return '<button type="button" data-t="' + t + '" class="' + (v.type === t ? 'on' : '') + '">' + TYPES[t].n + '</button>' }).join('') + '</div>' +
    '<div class="f2"><label class="f" data-subjrow>Matéria<select name="subj">' + subjOpts(v.subj) + '</select></label>' +
    '<label class="f">Categoria<div class="row" style="flex-wrap:nowrap"><select name="cat"><option value="">Sem categoria</option>' + cats().map(function(c){ return '<option value="' + esc(c.id) + '"' + (c.id === v.cat ? ' selected' : '') + '>' + esc(c.name) + '</option>' }).join('') + '</select><button type="button" class="btn ic" data-mcat title="Gerenciar categorias">' + ic('tag') + '</button></div></label></div>' +
    '<div class="f3"><label class="f">Data<input type="date" name="date" value="' + v.date + '" required></label>' +
    '<label class="f" data-tm>Início<input type="time" name="start" value="' + hm(v.start || 0) + '"></label>' +
    '<label class="f" data-tm>Fim<input type="time" name="end" value="' + hm(Math.min(v.end || 0, 1439)) + '"></label></div>' +
    '<div class="row" style="gap:18px"><label class="row small" style="gap:8px"><input type="checkbox" name="allDay"' + (v.allDay ? ' checked' : '') + '> Dia inteiro</label><label class="row small" style="gap:8px" data-tbcrow><input type="checkbox" name="tbc"' + (v.tbc || (ev && ev.tbc) ? ' checked' : '') + '> Só sei o mês (data a confirmar)</label></div>' +
    '<label class="f">Lembrete no app<select name="remind">' + [['','Sem lembrete'],['0','No dia'],['1','1 dia antes'],['3','3 dias antes'],['7','1 semana antes'],['14','2 semanas antes'],['30','1 mês antes']].map(function(x){ var cur = v.remind != null ? String(v.remind) : (ev && ev.remind != null ? String(ev.remind) : ''); return '<option value="' + x[0] + '"' + (cur === x[0] ? ' selected' : '') + '>' + x[1] + '</option>' }).join('') + '</select></label>' +
    '<div class="f2"><label class="f">Repetir<select name="freq">' + [['none','Não repete'],['daily','Todos os dias'],['weekly','Toda semana'],['biweekly','A cada 2 semanas'],['monthly','Todo mês']].map(function(x){ return '<option value="' + x[0] + '"' + (r.freq === x[0] ? ' selected' : '') + '>' + x[1] + '</option>' }).join('') + '</select></label>' +
    '<label class="f" data-until>Até (opcional)<input type="date" name="until" value="' + (r.until || '') + '"></label></div>' +
    '<div class="dw" data-days>' + [0,1,2,3,4,5,6].map(function(d){ return '<button type="button" data-d="' + d + '" class="' + (days.indexOf(d) >= 0 ? 'on' : '') + '" aria-label="' + DIAS[d] + '">' + DIA3[d] + '</button>' }).join('') + '</div>' +
    '<label class="f">Notas<textarea name="notes" style="min-height:70px">' + esc(v.notes || '') + '</textarea></label>' +
    (!isNew && o.type === 'estudo' ? '<div class="row"><button type="button" class="btn sm" data-done>' + ic('check') + (o.done ? 'Desmarcar sessão feita' : 'Marcar como feita e registrar') + '</button></div>' : '') +
    (!isNew && o.type !== 'estudo' ? '<div class="row"><button type="button" class="btn sm" data-done>' + ic('check') + (o.done ? 'Desmarcar concluído' : 'Marcar como concluído') + '</button></div>' : '') +
    '<div class="acts">' + (isNew ? '' : '<button type="button" class="btn ghost dng l" data-del>' + ic('trash') + 'Excluir</button>') + '<button type="button" class="btn ghost" data-close>Cancelar</button><button class="btn pri">Salvar</button></div></form>', {});
  var form = md.querySelector('form'), type = v.type;
  function sync(){
    $$('[data-type] button', md).forEach(function(b){ b.classList.toggle('on', b.dataset.t === type) });
    var tb = fv(md, 'tbc') && type !== 'estudo'; md.querySelector('[data-tbcrow]').style.display = type === 'estudo' ? 'none' : '';
    var ad = fv(md, 'allDay') || tb; $$('[data-tm]', md).forEach(function(e){ e.style.display = ad ? 'none' : '' });
    md.querySelector('[name=freq]').closest('.f2').style.display = tb ? 'none' : '';
    var fq = fv(md, 'freq'); md.querySelector('[data-days]').style.display = (!tb && (fq === 'weekly' || fq === 'biweekly')) ? '' : 'none';
    md.querySelector('[data-until]').style.visibility = fq === 'none' ? 'hidden' : '';
  }
  $$('[data-type] button', md).forEach(function(b){ b.onclick = function(){ type = b.dataset.t; if(type === 'prazo' && isNew){ md.querySelector('[name=allDay]').checked = true } sync() } });
  $$('[data-days] button', md).forEach(function(b){ b.onclick = function(){ b.classList.toggle('on') } });
  form.allDay.onchange = sync; form.freq.onchange = sync; form.tbc.onchange = sync; sync();
  md.querySelector('[data-mcat]').onclick = function(){ catManager(function(newId){ var sel = form.cat, cur = sel.value; sel.innerHTML = '<option value="">Sem categoria</option>' + cats().map(function(c){ return '<option value="' + esc(c.id) + '">' + esc(c.name) + '</option>' }).join(''); sel.value = newId || cur }) };
  var dn = md.querySelector('[data-done]'); if(dn) dn.onclick = function(){ closeModal(md.parentNode); toggleDone(o) };
  var dl = md.querySelector('[data-del]'); if(dl) dl.onclick = async function(){ var ok = await deleteOcc(o); if(ok) closeModal(md.parentNode) };
  form.onsubmit = async function(e){
    e.preventDefault();
    var tbc = !!fv(md, 'tbc') && type !== 'estudo', rem = fv(md, 'remind');
    var st = toMin(fv(md, 'start')) || 0, enRaw = toMin(fv(md, 'end')), en = enRaw || 0; if(enRaw == null) en = Math.min(1440, st + 60); else if(en === 0 && st > 0) en = 1440; else if(en === 1439) en = 1440; if(en <= st) en = Math.min(1440, st + 60);
    if(tbc){ st = 540; en = 600; md.querySelector('[name=allDay]').checked = true; md.querySelector('[name=freq]').value = 'none' }
    if(!fv(md, 'allDay') && en <= st){ toast('O fim precisa ser depois do início'); return }
    var fq = fv(md, 'freq'), dd = $$('[data-days] button.on', md).map(function(b){ return +b.dataset.d });
    var nrec = fq === 'none' ? {freq:'none'} : {freq:fq, until:fv(md, 'until') || null, days:(fq === 'weekly' || fq === 'biweekly') ? (dd.length ? dd : [wday(fv(md, 'date'))]) : null};
    var nv = {title:fv(md, 'title') || 'Sem título', type:type, cat:fv(md, 'cat') || '', subj:fv(md, 'subj') || '', notes:fv(md, 'notes'), date:fv(md, 'date'), start:st, end:en, allDay:fv(md, 'allDay')};
    if(isNew || !o.rec){ nv.tbc = tbc; nv.remind = rem }
    else if(rem !== (ev.remind == null ? '' : String(ev.remind))){ var e0 = clone(ev); e0.remind = rem; tx('Lembrete atualizado', function(){ put('ev', e0) }, true) }
    if(isNew){ nv.rec = nrec; nv.ex = {}; nv.done = {}; tx('Evento criado', function(){ put('ev', nv) }); closeModal(md.parentNode); return }
    var oo = Object.assign({}, o, {tbc:!!ev.tbc, remind:ev.remind == null ? '' : String(ev.remind)});
    var patch = {}; Object.keys(nv).forEach(function(f){ if(nv[f] !== oo[f] && !(nv[f] === '' && !oo[f])) patch[f] = nv[f] });
    var norm = function(r){ if(!r || r.freq === 'none') return 'none'; return JSON.stringify([r.freq, r.until || null, (r.freq === 'weekly' || r.freq === 'biweekly') ? (r.days && r.days.length ? r.days.slice().sort() : [wday(ev.date)]) : null]) };
    var recChanged = norm(nrec) !== norm(ev.rec);
    if(recChanged) patch.rec = nrec;
    closeModal(md.parentNode);
    if(!Object.keys(patch).length) return;
    if(!o.rec){ applyChange(o, patch, 'all-single'); return }
    var scope = await askScope(o, 'A mudança', !recChanged);
    if(!scope) return;
    applyChange(o, patch, scope);
  };
}

// ===== categorias =====
function catManager(onDone){
  var md = modal('<h2>Categorias</h2><div class="list" data-l></div><form style="margin-top:14px"><label class="f">Nova categoria<input name="name" placeholder="Ex.: Simulados"></label>' + palHtml(PAL[0]) + '<div class="acts"><button type="button" class="btn ghost" data-close>Fechar</button><button class="btn pri">Adicionar</button></div></form>', {onClose:function(){ onDone && onDone(md._new) }});
  function list(){
    var l = md.querySelector('[data-l]'), cs = cats();
    l.innerHTML = cs.length ? cs.map(function(c){ return '<div class="li"><button type="button" class="catsw" style="--c:' + esc(c.color) + '" data-col="' + esc(c.id) + '" aria-label="Mudar a cor de ' + esc(c.name) + '"></button><input value="' + esc(c.name) + '" data-nm="' + esc(c.id) + '" aria-label="Nome"><button type="button" class="btn ic sm ghost" data-rm="' + esc(c.id) + '" title="Excluir">' + ic('trash') + '</button></div>' }).join('') : '<p class="empty">Nenhuma categoria ainda. Crie as suas abaixo.</p>';
    $$('[data-col]', l).forEach(function(i){ i.onclick = function(){
      var c0 = get('cat', i.dataset.col), pm = modal('<h2>Cor de ' + esc(c0.name) + '</h2>' + palHtml(c0.color) + '<div class="acts"><button type="button" class="btn ghost" data-close>Pronto</button></div>');
      bindPal(pm, function(col){ var c = clone(get('cat', i.dataset.col)); c.color = col; tx('Cor alterada', function(){ put('cat', c) }, true); i.style.setProperty('--c', col) });
    } });
    $$('[data-nm]', l).forEach(function(i){ i.onchange = function(){ var c = clone(get('cat', i.dataset.nm)); c.name = i.value.trim() || c.name; tx('Categoria renomeada', function(){ put('cat', c) }, true) } });
    $$('[data-rm]', l).forEach(function(b){ b.onclick = function(){ tx('Categoria excluída', function(){ del('cat', b.dataset.rm) }); list() } });
  }
  bindPal(md); list();
  md.querySelector('form').onsubmit = function(e){ e.preventDefault(); var n = fv(md, 'name'); if(!n) return; var c = {name:n, color:md.querySelector('[data-pal]').val()}; tx('Categoria criada', function(){ put('cat', c) }); md._new = c.id; e.target.name.value = ''; list() };
}

// ===== filtros =====
function filterModal(){
  var f = PREF.filt || {};
  function grp(title, key, items){ return '<div><p class="small muted" style="margin:0 0 6px">' + title + '</p><div class="row" data-g="' + key + '">' + items.map(function(it){ return '<button type="button" class="chip' + ((f[key] || []).indexOf(it[0]) >= 0 ? ' on' : '') + '" data-v="' + esc(it[0]) + '"><span class="sw" style="--c:' + it[2] + '"></span>' + esc(it[1]) + '</button>' }).join('') + '</div></div>' }
  var md = modal('<h2>Filtrar agenda</h2><form>' +
    grp('Tipos', 'types', Object.keys(TYPES).map(function(t){ return [t, TYPES[t].n, TYPES[t].c] })) +
    grp('Categorias', 'cats', [['_', 'Sem categoria', '#ddd']].concat(cats().map(function(c){ return [c.id, c.name, c.color] }))) +
    grp('Matérias', 'subjs', [['_', 'Sem matéria', '#ddd']].concat(subjects().map(function(s){ return [s.id, s.name, s.color || '#ccc'] }))) +
    '<label class="row small" style="gap:8px"><input type="checkbox" name="showTasks"' + (f.hideTasks ? '' : ' checked') + '> Mostrar tarefas na agenda (no dia do prazo)</label>' +
    '<p class="small muted" style="margin:0">Sem nada marcado num grupo, tudo daquele grupo aparece.</p><div class="acts"><button type="button" class="btn ghost l" data-clear>Limpar filtros</button><button class="btn pri">Aplicar</button></div></form>');
  $$('.chip', md).forEach(function(c){ c.onclick = function(){ c.classList.toggle('on') } });
  md.querySelector('[data-clear]').onclick = function(){ PREF.filt = {}; savePref(); closeModal(md.parentNode); scheduleRender(true) };
  md.querySelector('form').onsubmit = function(e){ e.preventDefault(); var nf = {hideTasks:!fv(md, 'showTasks')}; $$('[data-g]', md).forEach(function(g){ nf[g.dataset.g] = $$('.chip.on', g).map(function(c){ return c.dataset.v }) }); PREF.filt = nf; savePref(); closeModal(md.parentNode); scheduleRender(true) };
}

// ===== render da agenda =====
var PL = {date:today(), view:null};
function plView(){ return PL.view || PREF.view || (innerWidth < 700 ? 'dia' : 'semana') }
function renderAgenda(v){
  var view = plView(), d = PL.date, from, to, title;
  if(view === 'mes'){ from = monthStart(d); to = monthEnd(d); title = cap(MESES[pd(d).getMonth()]) + ' de ' + pd(d).getFullYear() }
  else if(view === 'semana'){ from = wkStart(d); to = addD(from, 6); var a = pd(from), b = pd(to); title = a.getMonth() === b.getMonth() ? a.getDate() + '–' + b.getDate() + ' de ' + MESES[b.getMonth()] : a.getDate() + ' de ' + MESES[a.getMonth()].slice(0,3) + ' – ' + b.getDate() + ' de ' + MESES[b.getMonth()].slice(0,3) }
  else { from = to = d; title = cap(fmtD(d, {wd:1})) }
  var fc = filtCount();
  var head = '<div class="plh"><div class="row" style="gap:4px"><button class="btn ic ghost" data-act="plNav" data-n="-1" aria-label="Anterior">' + ic('left') + '</button><button class="btn sm" data-act="plToday">Hoje</button><button class="btn ic ghost" data-act="plNav" data-n="1" aria-label="Próximo">' + ic('right') + '</button></div><h2>' + esc(title) + '</h2><span class="grow"></span>' +
    '<div class="seg">' + [['dia','Dia'],['semana','Semana'],['mes','Mês']].map(function(x){ return '<button data-act="plView" data-v="' + x[0] + '" class="' + (view === x[0] ? 'on' : '') + '">' + x[1] + '</button>' }).join('') + '</div>' +
    '<button class="btn sm' + (fc ? ' pri' : '') + '" data-act="plFilter">' + ic('filter') + 'Filtrar' + (fc ? ' (' + fc + ')' : '') + '</button><button class="btn sm" data-act="catMgr">' + ic('tag') + 'Categorias</button><button class="btn sm pri" data-act="newEv">' + ic('plus') + 'Novo</button></div>';
  v.className = 'view fill' + (v.classList.contains('enter') ? ' enter' : '');
  var list = occs(addD(from, -7), addD(to, 7));
  var tb = view === 'mes' ? tbcEvents().filter(function(e){ return e.date.slice(0, 7) === d.slice(0, 7) }) : [];
  var tbh = tb.length ? '<div class="row" style="margin:-4px 0 10px">' + tb.map(function(e){ return '<button class="chip on" data-act="openOcc" data-ev="' + esc(e.id) + '" data-k="' + e.date + '"><span class="sw" style="--c:' + evColor(e) + '"></span>' + esc(e.title) + ' · data a confirmar</button>' }).join('') + '</div>' : '';
  if(view === 'mes') v.innerHTML = head + tbh + '<div class="mwrap">' + monthPanel(d) + monthHtml(d, list) + '</div>';
  else v.innerHTML = head + weekHtml(view === 'dia' ? [d] : [0,1,2,3,4,5,6].map(function(i){ return addD(from, i) }), list);
  var sc = $('#wkScroll', v);
  if(sc){ sc.scrollTop = PL.scroll != null ? PL.scroll : 7 * 48 - 12; sc.onscroll = function(){ PL.scroll = sc.scrollTop } }
  bindDrag(v);
  if(!all('ev').length && !$('.ev,.mch,.ad', v)){ /* agenda vazia: o próprio grid convida a tocar */ }
}
function layoutDay(items){
  items.sort(function(a, b){ return a.start - b.start || b.end - a.end });
  var groups = [], cur = [], end = -1;
  items.forEach(function(o){ if(o.start >= end && cur.length){ groups.push(cur); cur = [] } cur.push(o); end = Math.max(end, Math.max(o.end, o.start + 20)) });
  if(cur.length) groups.push(cur);
  groups.forEach(function(g){ var cols = []; g.forEach(function(o){ var placed = false; for(var i = 0; i < cols.length; i++){ if(cols[i] <= o.start){ cols[i] = Math.max(o.end, o.start + 20); o._c = i; placed = true; break } } if(!placed){ o._c = cols.length; cols.push(Math.max(o.end, o.start + 20)) } }); g.forEach(function(o){ o._n = cols.length }) });
}
function evBlock(o){
  var H = 48, top = o.start / 60 * H, h = Math.max(20, (o.end - o.start) / 60 * H - 2);
  var w = 100 / o._n, l = o._c * w;
  return '<div class="ev' + (o.done ? ' dn' : '') + '" data-ev="' + esc(o.id) + '" data-k="' + o.key + '" style="top:' + top + 'px;height:' + h + 'px;left:calc(' + l + '% + 2px);width:calc(' + w + '% - 4px);--c:' + evColor(o) + '" tabindex="0">' +
    '<b>' + (o.rec ? '<svg class="i" viewBox="0 0 24 24" style="width:11px;height:11px;margin-right:3px;vertical-align:-1px">' + IC.repeat + '</svg>' : '') + esc(o.title) + '</b>' + (h > 34 ? '<span>' + hm(o.start) + '–' + hm(o.end) + (o.subj && h > 52 ? ' · ' + esc(subjName(o.subj)) : '') + '</span>' : '') + '<i class="rs"></i></div>';
}
function weekHtml(days, list){
  var t = today(), n = days.length;
  var h = '<div class="wk" style="--n:' + n + '"><div class="wkr wkh"><div></div>' + days.map(function(d){ var x = pd(d); return '<div class="' + (d === t ? 'td' : '') + '"><button data-act="plGoDay" data-d="' + d + '">' + DIA3[x.getDay()] + '<b>' + x.getDate() + '</b></button></div>' }).join('') + '</div>';
  h += '<div class="wkr wka"><div>dia todo</div>' + days.map(function(d){ return '<div data-ad="' + d + '">' + list.filter(function(o){ return o.allDay && o.date === d }).map(function(o){ return '<div class="ad' + (o.done ? ' dn' : '') + '" data-ev="' + esc(o.id) + '" data-k="' + o.key + '" style="--c:' + evColor(o) + '">' + esc(o.title) + '</div>' }).join('') + tasksOn(d).map(taskChip).join('') + '</div>' }).join('') + '</div>';
  h += '<div class="wks" id="wkScroll"><div class="wkr wkb"><div class="hrs">' + Array.from({length:24}, function(_, i){ return '<div>' + (i ? pad(i) + ':00' : '') + '</div>' }).join('') + '</div>';
  var nowM = new Date().getHours() * 60 + new Date().getMinutes();
  days.forEach(function(d){
    var items = list.filter(function(o){ return !o.allDay && o.date === d }).map(function(o){ return Object.assign({}, o) });
    layoutDay(items);
    h += '<div class="col' + (d === t ? ' td' : '') + '" data-d="' + d + '">' + items.map(evBlock).join('') + (d === t ? '<div class="now" style="top:' + (nowM / 60 * 48) + 'px"></div>' : '') + '</div>';
  });
  return h + '</div></div></div>';
}
// página ilustrada do mês: flor do mês + nome em letra cursiva (a flor só se desenha quando o mês muda)
var FLSEEN = '';
function monthPanel(d){
  var m = pd(d).getMonth(), y = pd(d).getFullYear(), key = y + '-' + m, anim = FLSEEN !== key; FLSEEN = key;
  return '<aside class="mpan' + (anim ? ' anim' : '') + '"><span class="mvert">' + pad(m + 1) + '/' + y + '</span><div class="mfl">' + FLOWER(m) + '</div><div class="mtt"><h2 class="mscript">' + cap(MESES[m]) + '</h2><span class="mfn">' + FLNAMES[m] + ' · flor do mês</span></div></aside>';
}
function monthHtml(d, list){
  var ms = monthStart(d), start = wkStart(ms), t = today(), mon = pd(d).getMonth();
  var ws = cfg().weekStart == null ? 1 : cfg().weekStart;
  var h = '<div class="mo"><div class="r">' + [0,1,2,3,4,5,6].map(function(i){ return '<div class="wd">' + DIA3[(i + ws) % 7] + '</div>' }).join('') + '</div>';
  var lim = innerWidth < 700 ? 2 : 3;
  for(var w = 0; w < 6; w++){
    h += '<div class="r">';
    for(var i = 0; i < 7; i++){
      var k = addD(start, w * 7 + i), its = list.filter(function(o){ return o.date === k }), tks = tasksOn(k), ne = its.length, nt = tks.length;
      // um bloquinho lilás por dia; tocar abre o painel com os compromissos do dia
      var pill = ne || nt ? '<button class="mpill' + (ne ? '' : ' tk') + '" data-act="mDay" data-d="' + k + '" aria-label="' + (ne ? ne + (ne > 1 ? ' compromissos' : ' compromisso') : '') + (ne && nt ? ' e ' : '') + (nt ? nt + (nt > 1 ? ' tarefas' : ' tarefa') : '') + '"><b>' + (ne || nt) + '</b><span>' + (ne ? (ne > 1 ? 'compromissos' : 'compromisso') : (nt > 1 ? 'tarefas' : 'tarefa')) + '</span></button>' + (ne && nt ? '<span class="mtk">+' + nt + (nt > 1 ? ' tarefas' : ' tarefa') + '</span>' : '') : '';
      h += '<div class="mc' + (pd(k).getMonth() !== mon ? ' out' : '') + (k === t ? ' td' : '') + '" data-md="' + k + '"><button class="mn" data-act="plGoDay" data-d="' + k + '">' + pd(k).getDate() + '</button>' + pill + '</div>';
    }
    h += '</div>';
  }
  return h + '</div>';
}
function findOcc(id, key){
  var ev = get('ev', id); if(!ev) return null;
  if(ev.tbc) return tbcOcc(ev);
  var x = ev.ex && ev.ex[key] || {}, d = x.date || key;
  return occs(addD(d, -1), addD(d, 1), true).filter(function(o){ return o.id === id && o.key === key })[0] || null;
}

// ===== arrastar, redimensionar e tocar =====
var DRAG = null;
document.addEventListener('touchmove', function(e){ if(DRAG && (DRAG.active || DRAG.pen)) e.preventDefault() }, {passive:false});
document.addEventListener('contextmenu', function(e){ if(e.target.closest && e.target.closest('.ev,.mch,.ad,.col')) e.preventDefault() });
function bindDrag(v){
  var area = $('.wk', v) || $('.mo', v); if(!area) return;
  area.addEventListener('pointerdown', onDown);
}
function onDown(e){
  if(e.button > 0) return;
  var el = e.target.closest('.ev,.mch,.ad');
  if(!el){
    if(e.target.closest('button')) return;
    var col = e.target.closest('.col'), mc = e.target.closest('.mc'), adc = e.target.closest('[data-ad]');
    if(col || mc || adc){ var T = {x:e.clientX, y:e.clientY, t:Date.now(), col:col, mc:mc, ad:adc}; var up = function(u){ window.removeEventListener('pointerup', up); if(Math.hypot(u.clientX - T.x, u.clientY - T.y) > 8 || Date.now() - T.t > 700) return; if(T.col){ var r = T.col.getBoundingClientRect(); var m = Math.floor((u.clientY - r.top) / 48 * 2) * 30; m = Math.max(0, Math.min(1410, m)); eventModal(null, {date:T.col.dataset.d, start:m, end:Math.min(1440, m + 60)}) } else if(T.ad) eventModal(null, {date:T.ad.dataset.ad, allDay:true, type:'prazo', start:540, end:600}); else if(T.mc.querySelector('.mpill')) dayPanel(T.mc.dataset.md); else eventModal(null, {date:T.mc.dataset.md}) }; window.addEventListener('pointerup', up) }
    return;
  }
  var o = findOcc(el.dataset.ev, el.dataset.k); if(!o) return;
  var mode = el.classList.contains('ad') ? 'tap' : el.classList.contains('mch') ? 'month' : (e.target.classList.contains('rs') ? 'resize' : 'move');
  DRAG = {el:el, o:o, mode:mode, x:e.clientX, y:e.clientY, id:e.pointerId, type:e.pointerType, active:false, pen:e.pointerType === 'pen' && mode !== 'tap', t:Date.now()};
  var sc = $('#wkScroll');
  if(mode === 'move' || mode === 'resize'){ var r = el.getBoundingClientRect(); DRAG.grab = (e.clientY - r.top) / 48 * 60 }
  if(e.pointerType === 'touch' && mode !== 'tap') DRAG.timer = setTimeout(function(){ if(DRAG && !DRAG.active) startDrag() }, 380);
  window.addEventListener('pointermove', onMove); window.addEventListener('pointerup', onUp); window.addEventListener('pointercancel', onCancel);
}
function startDrag(){
  var D = DRAG; D.active = true; if(navigator.vibrate) try{ navigator.vibrate(8) }catch(e){}
  D.el.classList.add('lift');
  var g = D.el.cloneNode(true); g.classList.remove('lift'); g.classList.add('ghost'); D.ghost = g;
  if(D.mode === 'month'){ var r = D.el.getBoundingClientRect(); g.style.width = r.width + 'px'; g.style.left = r.left + 'px'; g.style.top = r.top + 'px'; document.body.appendChild(g); D.off = {x:D.x - r.left, y:D.y - r.top} }
  else { g.style.left = '2px'; g.style.width = 'calc(100% - 4px)'; D.el.parentNode.appendChild(g) }
  D.loop = requestAnimationFrame(autoScroll);
}
function autoScroll(){
  var D = DRAG; if(!D || !D.active) return;
  var sc = $('#wkScroll');
  if(sc && D.cy != null){ var r = sc.getBoundingClientRect(); if(D.cy < r.top + 40) sc.scrollTop -= 8; else if(D.cy > r.bottom - 40) sc.scrollTop += 8; if(D.cx != null) dragTo(D.cx, D.cy) }
  D.loop = requestAnimationFrame(autoScroll);
}
function onMove(e){
  var D = DRAG; if(!D || e.pointerId !== D.id) return;
  var dist = Math.hypot(e.clientX - D.x, e.clientY - D.y);
  if(!D.active){
    if(D.type === 'touch'){ if(dist > 8){ clearTimeout(D.timer); cleanup() } return }
    if(D.mode === 'tap') return;
    if(dist > 4) startDrag(); else return;
  }
  e.preventDefault(); D.cx = e.clientX; D.cy = e.clientY; dragTo(e.clientX, e.clientY);
}
function dragTo(x, y){
  var D = DRAG, o = D.o;
  if(D.mode === 'month'){
    D.ghost.style.left = (x - D.off.x) + 'px'; D.ghost.style.top = (y - D.off.y) + 'px';
    var t = document.elementFromPoint(x, y), mc = t && t.closest('.mc');
    $$('.mc.over').forEach(function(c){ if(c !== mc) c.classList.remove('over') }); if(mc) mc.classList.add('over'); D.target = mc && mc.dataset.md; return;
  }
  var cols = $$('.col'), col = null;
  cols.forEach(function(c){ var r = c.getBoundingClientRect(); if(x >= r.left && x < r.right) col = c });
  if(D.mode === 'resize') col = D.el.parentNode;
  if(!col) return;
  var r = col.getBoundingClientRect(), m = (y - r.top) / 48 * 60;
  var dur = o.end - o.start, st, en;
  if(D.mode === 'move'){ st = Math.round((m - D.grab) / 15) * 15; st = Math.max(0, Math.min(1440 - dur, st)); en = st + dur }
  else { st = o.start; en = Math.round(m / 15) * 15; en = Math.max(st + 15, Math.min(1440, en)) }
  if(D.ghost.parentNode !== col) col.appendChild(D.ghost);
  D.ghost.style.top = (st / 60 * 48) + 'px'; D.ghost.style.height = Math.max(20, (en - st) / 60 * 48 - 2) + 'px';
  var sp = D.ghost.querySelector('span'); if(sp) sp.textContent = hm(st) + '–' + hm(en);
  D.res = {date:col.dataset.d, start:st, end:en};
}
function onUp(e){
  var D = DRAG; if(!D || e.pointerId !== D.id) return;
  clearTimeout(D.timer);
  if(!D.active){ var quick = Math.hypot(e.clientX - D.x, e.clientY - D.y) < 8; cleanup(); if(quick) eventModal(D.o); return }
  var o = D.o, res = D.res, tgt = D.target; cleanup();
  var patch = {};
  if(D.mode === 'month'){ if(tgt && tgt !== o.date) patch.date = tgt }
  else if(res){ if(res.date !== o.date) patch.date = res.date; if(res.start !== o.start) patch.start = res.start; if(res.end !== o.end) patch.end = res.end }
  if(!Object.keys(patch).length){ scheduleRender(true); if(D.type === 'touch' && Date.now() - D.t < 1200 && !res && !tgt) eventModal(o); return }
  changeOcc(o, patch, D.mode === 'resize' ? 'Duração alterada' : 'Evento movido');
}
function onCancel(){ if(DRAG && DRAG.active){ cleanup(); scheduleRender(true) } else cleanup() }
function cleanup(){
  var D = DRAG; if(!D) return;
  clearTimeout(D.timer); cancelAnimationFrame(D.loop);
  if(D.ghost) D.ghost.remove(); if(D.el) D.el.classList.remove('lift'); $$('.mc.over').forEach(function(c){ c.classList.remove('over') });
  window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onCancel);
  DRAG = null; if(deferRender) scheduleRender();
}

// painel do dia (visão Mês)
function dayPanel(k){
  var its = occs(k, k).sort(function(a, b){ return (b.allDay ? 1 : 0) - (a.allDay ? 1 : 0) || (a.start || 0) - (b.start || 0) }), tks = tasksOn(k);
  var md = modal('<h2>' + cap(fmtD(k, {wd:1})) + '</h2>' +
    (its.length ? '<div class="list dpl">' + its.map(function(o){ return '<button class="li dpi' + (o.done ? ' done' : '') + '" data-act="openOcc" data-close data-ev="' + esc(o.id) + '" data-k="' + o.key + '" style="--c:' + evColor(o) + '"><span class="tm">' + (o.allDay ? 'Dia todo' : hm(o.start) + '–' + hm(o.end)) + '</span><span class="bar2"></span><span class="t"><b>' + esc(o.title) + '</b><span>' + esc(TYPES[o.type] ? TYPES[o.type].n : '') + (o.subj ? ' · ' + esc(subjName(o.subj)) : '') + '</span></span></button>' }).join('') + '</div>' : '') +
    (tks.length ? '<p class="small muted" style="margin:14px 0 4px">Tarefas</p><div class="list">' + tks.map(function(t){ return '<button class="li dpi" data-act="taskEdit" data-close data-id="' + esc(t.id) + '" style="--c:var(--champ2)"><span class="bar2"></span><span class="t"><b' + (t.done ? ' style="text-decoration:line-through"' : '') + '>' + esc(t.title) + '</b><span>' + (t.done ? 'feita' : 'tarefa') + '</span></span></button>' }).join('') + '</div>' : '') +
    '<div class="acts"><button type="button" class="btn ghost l" data-act="plGoDay" data-close data-d="' + k + '">Ver o dia</button><button type="button" class="btn ghost" data-close>Fechar</button><button type="button" class="btn pri" data-act="newEv" data-close data-date="' + k + '">' + ic('plus') + 'Novo</button></div>');
}
