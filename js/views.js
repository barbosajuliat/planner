var ACT = {}, CHG = {};

// ===== tarefas, registros, lembretes (compartilhados) =====
function taskStatus(t){ if(t.done) return 'feita'; if(t.due && t.due < today()) return 'atrasada'; return 'pendente' }
var TTYPES = ['Trabalho','Exercícios','Leitura','Revisão','Outro'];
function taskLi(t){
  var st = taskStatus(t);
  return '<div class="li' + (t.done ? ' done' : '') + '" data-fs="' + esc((t.title + ' ' + (t.notes || '') + ' ' + (t.ttype || '') + ' ' + subjName(t.subj || '')).toLowerCase()) + '" data-fsub="' + esc(t.subj || '') + '"><button class="ck' + (t.done ? ' on' : '') + '" data-act="taskToggle" data-id="' + esc(t.id) + '" aria-label="Concluir tarefa">' + (t.done ? ic('check') : '') + '</button>' +
    '<div class="t"><b>' + esc(t.title) + '</b><span>' + [t.ttype ? esc(t.ttype) : '', t.subj ? esc(subjName(t.subj)) : '', t.due ? (st === 'atrasada' ? '<span class="tag late">atrasada · ' + fmtD(t.due, {short:1}) + '</span>' : 'prazo ' + relD(t.due)) : '', t.done && t.doneAt ? 'feita ' + relD(t.doneAt) : ''].filter(Boolean).join(' · ') + '</span></div>' +
    '<button class="btn ic sm ghost" data-act="taskEdit" data-id="' + esc(t.id) + '" aria-label="Editar">' + ic('edit') + '</button></div>';
}
ACT.taskToggle = function(b){ var t = clone(get('task', b.dataset.id)); if(!t) return; t.done = !t.done; t.doneAt = t.done ? today() : null; tx(t.done ? 'Tarefa concluída' : 'Tarefa reaberta', function(){ put('task', t) }) };
ACT.taskEdit = function(b){ taskModal(get('task', b.dataset.id)) };
ACT.newTask = function(b){ taskModal(null, {due:b.dataset.due || ''}) };
function taskModal(t, preset){
  var v = t || Object.assign({title:'', subj:'', due:'', notes:'', ttype:''}, preset || {});
  var md = modal('<h2>' + (t ? 'Editar tarefa' : 'Nova tarefa') + '</h2><form><label class="f">Tarefa<input name="title" value="' + esc(v.title) + '" required></label><div class="f2"><label class="f">Matéria<select name="subj">' + subjOpts(v.subj) + '</select></label><label class="f">Prazo<input type="date" name="due" value="' + esc(v.due || '') + '"></label></div><label class="f">Tipo<select name="ttype"><option value="">—</option>' + TTYPES.map(function(x){ return '<option' + (v.ttype === x ? ' selected' : '') + '>' + x + '</option>' }).join('') + '</select></label><label class="f">Notas<textarea name="notes" style="min-height:70px">' + esc(v.notes || '') + '</textarea></label><div class="acts">' + (t ? '<button type="button" class="btn ghost dng l" data-del>' + ic('trash') + 'Excluir</button>' : '') + '<button type="button" class="btn ghost" data-close>Cancelar</button><button class="btn pri">Salvar</button></div></form>');
  if(t) md.querySelector('[data-del]').onclick = async function(){ if(await confirmDel('esta tarefa')){ tx('Tarefa excluída', function(){ del('task', t.id) }); closeModal(md.parentNode) } };
  md.querySelector('form').onsubmit = function(e){ e.preventDefault(); var n = Object.assign({}, t || {done:false}, {title:fv(md, 'title'), subj:fv(md, 'subj'), due:fv(md, 'due'), notes:fv(md, 'notes'), ttype:fv(md, 'ttype')}); tx(t ? 'Tarefa atualizada' : 'Tarefa criada', function(){ put('task', n) }); closeModal(md.parentNode) };
}
function logModal(preset, after){
  var v = Object.assign({subj:'', date:today(), min:60, note:''}, preset || {}), editing = !!v.id;
  var md = modal('<h2>' + (editing ? 'Editar registro' : 'Registrar estudo') + '</h2><form><div class="f2"><label class="f">Matéria<select name="subj" required>' + subjOpts(v.subj, 'Escolha a matéria') + '</select></label><label class="f">Data<input type="date" name="date" value="' + esc(v.date) + '" required></label></div><div class="f2"><label class="f">Horas<input type="number" name="h" min="0" max="16" value="' + Math.floor(v.min / 60) + '" inputmode="numeric"></label><label class="f">Minutos<input type="number" name="m" min="0" max="59" step="5" value="' + (v.min % 60) + '" inputmode="numeric"></label></div><label class="f">O que estudou (opcional)<input name="note" value="' + esc(v.note || '') + '"></label>' + (subjects().length ? '' : '<p class="small muted">Você ainda não tem matérias. Adicione em Estudos → Matérias.</p>') + '<div class="acts">' + (editing ? '<button type="button" class="btn ghost dng l" data-del>' + ic('trash') + 'Excluir</button>' : '') + '<button type="button" class="btn ghost" data-close>Cancelar</button><button class="btn pri">Salvar</button></div></form>');
  if(editing) md.querySelector('[data-del]').onclick = async function(){ if(await confirmDel('este registro')){ tx('Registro excluído', function(){ del('log', v.id); if(v.ev && v.key){ var e = clone(get('ev', v.ev)); if(e && e.done){ delete e.done[v.key]; put('ev', e) } } }); closeModal(md.parentNode) } };
  md.querySelector('form').onsubmit = function(e){
    e.preventDefault(); var min = (+fv(md, 'h') || 0) * 60 + (+fv(md, 'm') || 0);
    if(!fv(md, 'subj')){ toast('Escolha a matéria'); return } if(min <= 0){ toast('Informe a duração'); return }
    var l = Object.assign({}, editing ? get('log', v.id) : {}, {subj:fv(md, 'subj'), date:fv(md, 'date'), min:min, note:fv(md, 'note')});
    if(!editing){ if(v.ev){ l.ev = v.ev; l.key = v.key } }
    tx(editing ? 'Registro atualizado' : 'Estudo registrado', function(){ put('log', l); if(after) after() }); closeModal(md.parentNode);
  };
}
ACT.newLog = function(){ logModal() };
ACT.editLog = function(b){ var l = get('log', b.dataset.id); if(l) logModal(Object.assign({}, l)) };
ACT.occDone = function(b){ var o = findOcc(b.dataset.ev, b.dataset.k); if(o) toggleDone(o) };
ACT.mDay = function(b){ dayPanel(b.dataset.d) };
ACT.openOcc = function(b){ var o = findOcc(b.dataset.ev, b.dataset.k); if(o) eventModal(o) };
ACT.newEv = function(b){ eventModal(null, b && b.dataset.date ? {date:b.dataset.date} : (route() === 'agenda' ? {date:PL.date} : {})) };

// ===== HOJE =====
function examList(){
  var c = cfg(), out = [{n:'UFU', d:c.ufu || '2027-04-04', tbc:false}];
  out.push(c.enem ? {n:'ENEM', d:c.enem, tbc:!!c.enemTbc} : {n:'ENEM', d:null, tbc:true});
  return out;
}
function factPool(){ return CURIOS.concat(all('mycur')) }
function factOfDay(){
  var pool = factPool().filter(function(f){ return !get('cur', f.id) }); if(!pool.length) pool = factPool();
  var t = today(), h = 0; for(var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) >>> 0;
  return pool[h % pool.length];
}
function dueReviews(){ var t = today(); return all('cur').filter(function(c){ return !c.done && c.next && c.next <= t && factById(c.id) }) }
function factById(id){ return CURIOS.filter(function(f){ return f.id === id })[0] || get('mycur', id) }

function renderToday(v){
  var t = today(), h = new Date().getHours();
  var hi = h < 5 ? 'Boa noite' : h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
  var ex = examList().map(function(e){ if(!e.d) return '<div class="cd"><b>nov</b><span>ENEM 2027 · data a confirmar <button class="btn sm ghost" data-act="settings" style="min-height:28px;padding:0 6px;color:var(--wine)">definir</button></span></div>'; var n = diffD(e.d, t); return '<div class="cd"><b>' + (n >= 0 ? n : '✓') + '</b><span>' + (n >= 0 ? (n === 1 ? 'dia' : 'dias') + ' para a ' + e.n : e.n + ' realizada') + ' · ' + fmtD(e.d, {short:1}) + (e.tbc ? ' (a confirmar)' : '') + '</span></div>' }).join('');
  var f = factOfDay();
  var html = '<div class="hero"><div class="greet"><div class="gfl" aria-hidden="true">' + FLOWER(pd(t).getMonth()) + '</div><div><h2>' + hi + ', Julia</h2><p>' + cap(fmtD(t, {wd:1, year:1})) + '</p></div><div class="cds">' + ex + '</div></div>' +
    '<div class="cur"><span class="k">Curiosidade do dia · ' + esc(TOPICS[f.t] || 'Minhas') + '</span><p>' + esc(f.f) + '</p></div></div>';
  // agenda do dia
  var oc = occs(t, t, true);
  var ag = oc.length ? '<div class="list tl">' + oc.map(function(o){ var canDone = true; return '<div class="li' + (o.done ? ' done' : '') + '" style="--c:' + evColor(o) + '"><span class="tm">' + (o.allDay ? 'Dia inteiro' : hm(o.start) + '–' + hm(o.end)) + '</span><span class="bar2"></span><div class="t" data-act="openOcc" data-ev="' + esc(o.id) + '" data-k="' + o.key + '" style="cursor:pointer"><b>' + esc(o.title) + '</b><span>' + esc(TYPES[o.type] ? TYPES[o.type].n : '') + (o.subj ? ' · ' + esc(subjName(o.subj)) : '') + '</span></div>' + (canDone ? '<button class="ck' + (o.done ? ' on' : '') + '" data-act="occDone" data-ev="' + esc(o.id) + '" data-k="' + o.key + '" aria-label="Marcar como feito">' + (o.done ? ic('check') : '') + '</button>' : '') + '</div>' }).join('') + '</div>' : '<p class="empty">Nada na agenda de hoje.</p>';
  // tarefas
  var tasks = all('task').filter(function(x){ return !x.done && x.due && x.due <= t }).sort(function(a, b){ return a.due < b.due ? -1 : 1 });
  var doneToday = all('task').filter(function(x){ return x.done && x.doneAt === t });
  var other = all('task').filter(function(x){ return !x.done && (!x.due || x.due > t) }).length;
  var tk = (tasks.length || doneToday.length ? '<div class="list">' + tasks.concat(doneToday).map(taskLi).join('') + '</div>' : '<p class="empty">Nenhuma tarefa para hoje.</p>') + allTasksHtml(other) +
    '<form class="quick" data-form="quickTask"><input name="q" placeholder="Nova tarefa para hoje" aria-label="Nova tarefa para hoje"><button class="btn ic pri" aria-label="Adicionar">' + ic('plus') + '</button></form>';
  // hábitos
  var hb = habits(), ws = wkStart(t);
  var hh = hb.length ? '<div class="list">' + hb.map(function(x){ var on = hOn(x, t); return '<div class="li"><button class="ck' + (on ? ' on' : '') + '" data-act="habitTog" data-id="' + esc(x.id) + '" data-d="' + t + '" aria-label="Marcar hábito">' + (on ? ic('check') : '') + '</button><div class="t"><b>' + esc(x.name) + '</b><span>' + weekCount(x, ws) + ' de ' + x.target + ' nesta semana</span></div></div>' }).join('') + '</div>' : '<p class="empty">Você ainda não criou hábitos.</p><button class="btn sm" data-act="go" data-r="habitos">Criar hábitos</button>';
  // próximos
  var up = occs(addD(t, 1), addD(t, 21), true).filter(function(o){ return o.type !== 'estudo' }).slice(0, 7);
  var tb = tbcEvents().map(tbcOcc);
  var tbh = tb.map(function(o){ return '<div class="li" data-act="openOcc" data-ev="' + esc(o.id) + '" data-k="' + o.key + '" style="cursor:pointer"><span class="sw" style="--c:' + evColor(o) + '"></span><div class="t"><b>' + esc(o.title) + '</b><span>' + MESES[pd(o.date).getMonth()] + ' de ' + pd(o.date).getFullYear() + ' · data a confirmar</span></div>' + (o.type === 'prova' ? '<span class="tag w">prova</span>' : '') + '</div>' }).join('');
  var uh = up.length || tbh ? '<div class="list">' + up.map(function(o){ return '<div class="li" data-act="openOcc" data-ev="' + esc(o.id) + '" data-k="' + o.key + '" style="cursor:pointer"><span class="sw" style="--c:' + evColor(o) + '"></span><div class="t"><b>' + esc(o.title) + '</b><span>' + cap(relD(o.date)) + (o.allDay ? '' : ' · ' + hm(o.start)) + ' · ' + esc(TYPES[o.type].n) + '</span></div>' + (o.type === 'prova' ? '<span class="tag w">prova</span>' : '') + '</div>' }).join('') + tbh + '</div>' : '<p class="empty">Nenhuma prova, prazo ou compromisso nas próximas 3 semanas.</p>';
  // lembretes
  var rm = all('rem').filter(function(r){ return !r.done }).sort(function(a, b){ return (a.date || '9') < (b.date || '9') ? -1 : 1 });
  var evr = evReminders();
  var erh = evr.map(function(x){ var o = x.o, n = diffD(o.date, t); return '<div class="li" style="--c:' + evColor(o) + '"><span class="sw" style="--c:' + evColor(o) + '"></span><div class="t" data-act="openOcc" data-ev="' + esc(o.id) + '" data-k="' + o.key + '" style="cursor:pointer"><b>' + (n === 0 ? 'Hoje' : n === 1 ? 'Amanhã' : 'Em ' + n + ' dias') + ': ' + esc(o.title) + (o.allDay ? '' : ' às ' + hm(o.start)) + '</b><span>' + cap(fmtD(o.date, {wd:1})) + ' · ' + esc(TYPES[o.type].n) + '</span></div><button class="btn sm ghost" data-act="hushRem" data-k="' + esc(x.k) + '">Dispensar</button></div>' }).join('');
  var rh = (rm.length || erh ? '<div class="list">' + erh + rm.map(function(r){ return '<div class="li"><button class="ck" data-act="remDone" data-id="' + esc(r.id) + '" aria-label="Concluir lembrete"></button><div class="t"><b>' + esc(r.text) + '</b>' + (r.date ? '<span>' + (r.date < t ? '<span class="tag late">' + fmtD(r.date, {short:1}) + '</span>' : cap(relD(r.date))) + '</span>' : '') + '</div><button class="btn ic sm ghost" data-act="remDel" data-id="' + esc(r.id) + '" aria-label="Excluir">' + ic('x') + '</button></div>' }).join('') + '</div>' : '<p class="empty">Sem lembretes.</p>') +
    '<form class="quick" data-form="quickRem"><input name="q" placeholder="Novo lembrete" aria-label="Novo lembrete"><input type="date" name="d" style="width:150px" aria-label="Data (opcional)"><button class="btn ic pri" aria-label="Adicionar">' + ic('plus') + '</button></form>';
  html += todayRoutineHtml() + '<div class="grid g3"><section class="card"><h2>Agenda de hoje<button class="btn sm" data-act="newEv" data-date="' + t + '">' + ic('plus') + 'Evento</button></h2>' + ag + '</section><section class="card"><h2>Tarefas</h2>' + tk + '</section><section class="card"><h2>Hábitos</h2>' + hh + '</section></div>' +
    '<div class="grid g2" style="margin-top:18px"><section class="card"><h2>Próximos compromissos</h2>' + uh + '</section><section class="card"><h2>Lembretes</h2>' + rh + '</section></div>';
  if(window.MPS_PWA){ var lb = lsGet('mps:lastBackup', null), has = KINDS.some(function(k){ return k !== 'cfg' && S[k].size }); var age = lb ? diffD(today(), lb) : null;
    if(has && (age === null || age >= 14)) html += '<p class="small muted" style="margin:18px 0 0;text-align:center">' + (age === null ? 'Você ainda não fez backup.' : 'Último backup há ' + age + ' dias.') + ' Seus dados ficam só neste aparelho. <button class="btn sm" data-act="doBackup" style="margin-left:6px">Fazer backup</button></p>' }
  v.innerHTML = html;
  var rl = $('[data-rtl]', v), rn = rl && rl.querySelector('.cur'); if(rn) rl.scrollLeft = Math.max(0, rn.offsetLeft - rl.offsetLeft - 16);
}
// todas as tarefas (antes ficavam na aba Estudos): abre dentro do cartão Tarefas do Hoje
var TD = {all:false};
function allTasksHtml(other){
  var tasks = all('task'); if(!tasks.length) return '';
  if(!TD.all) return '<p class="small" style="margin:8px 0 0"><button class="lnk" data-act="tdAll">' + (other ? other + ' outra' + (other > 1 ? 's' : '') + ' pendente' + (other > 1 ? 's' : '') + ' · ' : '') + 'ver todas as tarefas</button></p>';
  var pend = tasks.filter(function(x){ return taskStatus(x) === 'pendente' }).sort(function(a, b){ return (a.due || '9') < (b.due || '9') ? -1 : 1 }),
      late = tasks.filter(function(x){ return taskStatus(x) === 'atrasada' }).sort(function(a, b){ return a.due < b.due ? -1 : 1 }),
      dn = tasks.filter(function(x){ return x.done }).sort(function(a, b){ return (b.doneAt || '') < (a.doneAt || '') ? -1 : 1 }).slice(0, 50);
  var lists = {pend:pend, late:late, done:dn}, cur = lists[ST.tab] || pend;
  return '<div class="tdall"><div class="row" style="justify-content:space-between;margin:14px 0 8px"><b class="small">Todas as tarefas</b><span class="row" style="gap:4px"><button class="btn sm" data-act="newTask">' + ic('plus') + 'Tarefa</button><button class="btn sm ghost" data-act="tdAll">Fechar</button></span></div>' +
    '<div class="tabs">' + [['pend','Pendentes', pend.length],['late','Atrasadas', late.length],['done','Concluídas', dn.length]].map(function(x){ return '<button data-act="stTab" data-v="' + x[0] + '" class="' + (ST.tab === x[0] ? 'on' : '') + '">' + x[1] + ' (' + x[2] + ')</button>' }).join('') + '</div>' +
    '<input type="search" placeholder="Buscar tarefa" data-flt="tasksH" aria-label="Buscar tarefa" style="margin:8px 0">' +
    '<div data-fbox="tasksH">' + (cur.length ? '<div class="list">' + cur.map(taskLi).join('') + '</div><p class="empty" data-fnone hidden>Nenhuma tarefa encontrada.</p>' : '<p class="empty">Nada aqui.</p>') + '</div></div>';
}
ACT.tdAll = function(){ TD.all = !TD.all; scheduleRender(true) };
function evReminders(){
  var t = today(), h = cfg().hush || {}, out = [];
  occs(t, addD(t, 60), true).forEach(function(o){ var ev = get('ev', o.id); if(!ev || ev.remind == null || ev.remind === '' || o.done) return; var n = diffD(o.date, t); if(n < 0 || n > +ev.remind) return; var k = o.id + '_' + o.key; if(h[k]) return; out.push({o:o, k:k}) });
  return out.sort(function(a, b){ return a.o.date < b.o.date ? -1 : a.o.date > b.o.date ? 1 : (a.o.start || 0) - (b.o.start || 0) });
}
ACT.hushRem = function(b){ var c = clone(cfg()); c.id = 'main'; c.hush = Object.assign({}, c.hush || {}); c.hush[b.dataset.k] = today(); tx('Lembrete dispensado', function(){ put('cfg', c) }) };
ACT.doBackup = function(){ exportBackup().then(function(){ scheduleRender(true) }) };
CHG.quickTask = function(f){ var q = f.q.value.trim(); if(!q) return; tx('Tarefa criada', function(){ put('task', {title:q, due:today(), done:false, subj:''}) }); f.q.value = '' };
CHG.quickRem = function(f){ var q = f.q.value.trim(); if(!q) return; tx('Lembrete criado', function(){ put('rem', {text:q, date:f.d.value || null, done:false}) }); f.q.value = ''; f.d.value = '' };
ACT.remDone = function(b){ var r = clone(get('rem', b.dataset.id)); r.done = true; tx('Lembrete concluído', function(){ put('rem', r) }) };
ACT.remDel = function(b){ tx('Lembrete excluído', function(){ del('rem', b.dataset.id) }) };

// ===== ESTUDOS =====
var ST = {per:'semana', date:today(), tab:'pend'};
function stRange(){ return ST.per === 'semana' ? [wkStart(ST.date), addD(wkStart(ST.date), 6)] : [monthStart(ST.date), monthEnd(ST.date)] }
function studyStats(a, b){
  var m = {};
  occs(a, b, true).forEach(function(o){ if(o.type !== 'estudo') return; var k = o.subj || '_'; m[k] = m[k] || {p:0, r:0, n:0, d:0}; m[k].p += occDur(o); m[k].n++; if(o.done) m[k].d++ });
  all('log').forEach(function(l){ if(l.date < a || l.date > b) return; var k = l.subj || '_'; m[k] = m[k] || {p:0, r:0, n:0, d:0}; m[k].r += l.min });
  return m;
}
function renderStudies(v){
  var r = stRange(), m = studyStats(r[0], r[1]), subs = subjects(), t = today();
  var lab = ST.per === 'semana' ? fmtD(r[0], {short:1}) + ' – ' + fmtD(r[1], {short:1}) : cap(MESES[pd(r[0]).getMonth()]) + ' ' + pd(r[0]).getFullYear();
  var totP = 0, totR = 0; Object.keys(m).forEach(function(k){ totP += m[k].p; totR += m[k].r });
  var head = '<div class="plh"><div class="seg"><button data-act="stPer" data-v="semana" class="' + (ST.per === 'semana' ? 'on' : '') + '">Semana</button><button data-act="stPer" data-v="mes" class="' + (ST.per === 'mes' ? 'on' : '') + '">Mês</button></div><div class="row" style="gap:4px"><button class="btn ic ghost" data-act="stNav" data-n="-1" aria-label="Anterior">' + ic('left') + '</button><b style="min-width:120px;text-align:center">' + lab + '</b><button class="btn ic ghost" data-act="stNav" data-n="1" aria-label="Próximo">' + ic('right') + '</button></div><span class="grow"></span><button class="btn sm" data-act="subjMgr">Matérias</button><button class="btn sm pri" data-act="newLog">' + ic('plus') + 'Registrar estudo</button></div>';
  var stats = '<div class="stats"><div class="card stat"><b>' + hrs(totP) + '</b><span>planejadas na agenda</span></div><div class="card stat"><b>' + hrs(totR) + '</b><span>estudadas (registradas)</span></div><div class="card stat"><b>' + (totP ? Math.round(totR / totP * 100) + '%' : '—') + '</b><span>do planejado realizado</span></div></div>';
  var tb;
  if(!subs.length) tb = '<div class="empty big"><h3>Nenhuma matéria ainda</h3><p>Adicione as matérias que você estuda. Metas e prioridades ficam em branco até você definir.</p><div class="row" style="justify-content:center"><button class="btn pri" data-act="addDefaultSubj">Adicionar matérias do vestibular</button><button class="btn" data-act="subjMgr">Criar manualmente</button></div></div>';
  else {
    var mx = 1; subs.forEach(function(s){ var x = m[s.id] || {}; mx = Math.max(mx, x.p || 0, x.r || 0, (s.goal || 0) * 60 * (ST.per === 'semana' ? 1 : 4.345)) });
    tb = '<div class="subj h"><span>Matéria</span><span>Prioridade</span><span>Meta/semana</span><span class="bh">Planejado <span style="color:var(--blush2)">■</span> · realizado <span style="color:var(--wine)">■</span></span><span class="x">Sessões</span></div>' + subs.map(function(s){ var x = m[s.id] || {p:0, r:0, n:0, d:0}; var g = s.goal ? s.goal * 60 * (ST.per === 'semana' ? 1 : 4.345) : 0;
      return '<div class="subj"><span class="row" style="gap:8px;flex-wrap:nowrap"><span class="sw" style="--c:' + esc(s.color || '#ccc') + '"></span><b style="font-weight:500">' + esc(s.name) + '</b></span>' +
      '<select data-chg="subjPrio" data-id="' + esc(s.id) + '" aria-label="Prioridade de ' + esc(s.name) + '"><option value="">—</option>' + ['alta','média','baixa'].map(function(p){ return '<option' + (s.prio === p ? ' selected' : '') + '>' + p + '</option>' }).join('') + '</select>' +
      '<input type="number" min="0" step="0.5" placeholder="—" value="' + (s.goal || '') + '" data-chg="subjGoal" data-id="' + esc(s.id) + '" aria-label="Meta semanal em horas de ' + esc(s.name) + '" inputmode="decimal">' +
      '<div class="bars2"><div class="bar" title="Planejado ' + hrs(x.p) + '"><i class="p" style="width:' + (x.p / mx * 100) + '%"></i></div><div class="bar" title="Realizado ' + hrs(x.r) + '"><i style="width:' + (x.r / mx * 100) + '%"></i></div><span class="small muted">' + hrs(x.p) + ' planejadas · ' + hrs(x.r) + ' estudadas' + (g ? ' · meta ' + hrs(g) : '') + '</span></div>' +
      '<span class="x small muted">' + x.d + '/' + x.n + ' feitas</span></div>' }).join('');
    if(m._) tb += '<p class="small muted">Sem matéria: ' + hrs(m._.p) + ' planejadas · ' + hrs(m._.r) + ' estudadas</p>';
  }
  // tarefas
  var tasks = all('task'), pend = tasks.filter(function(x){ return taskStatus(x) === 'pendente' }), late = tasks.filter(function(x){ return taskStatus(x) === 'atrasada' }), dn = tasks.filter(function(x){ return x.done });
  var lists = {pend:pend.sort(function(a, b){ return (a.due || '9') < (b.due || '9') ? -1 : 1 }), late:late.sort(function(a, b){ return a.due < b.due ? -1 : 1 }), done:dn.sort(function(a, b){ return (b.doneAt || '') < (a.doneAt || '') ? -1 : 1 }).slice(0, 50)};
  var cur = lists[ST.tab];
  var tk = '<div class="tabs">' + [['pend','Pendentes', pend.length],['late','Atrasadas', late.length],['done','Concluídas', dn.length]].map(function(x){ return '<button data-act="stTab" data-v="' + x[0] + '" class="' + (ST.tab === x[0] ? 'on' : '') + '">' + x[1] + ' (' + x[2] + ')</button>' }).join('') + '</div>' + (cur.length ? '<div class="list">' + cur.map(taskLi).join('') + '</div>' : '<p class="empty">Nada aqui.</p>');
  if(all('task').length) tk = '<div class="row" style="gap:8px;margin-bottom:12px;flex-wrap:nowrap"><input type="search" placeholder="Buscar tarefa" data-flt="tasks" aria-label="Buscar tarefa" style="flex:1;min-width:0"><select data-flt="tasks" data-fk="sub" aria-label="Filtrar por matéria" style="width:auto;max-width:45%"><option value="">Todas as matérias</option>' + subs.map(function(s){ return '<option value="' + esc(s.id) + '">' + esc(s.name) + '</option>' }).join('') + '</select></div><div data-fbox="tasks">' + tk + '<p class="empty" data-fnone hidden>Nenhuma tarefa encontrada.</p></div>';
  // últimas 8 semanas
  var w0 = wkStart(t), wk = [], wmx = 1;
  for(var i = 7; i >= 0; i--){ var a = addD(w0, -7 * i), mm = studyStats(a, addD(a, 6)), sp = 0, sr = 0; Object.keys(mm).forEach(function(k){ sp += mm[k].p; sr += mm[k].r }); wk.push({a:a, p:sp, r:sr}); wmx = Math.max(wmx, sp, sr) }
  var ch8 = wk.some(function(x){ return x.p || x.r }) ? '<div class="vch">' + wk.map(function(x){ return '<div class="c" title="Semana de ' + fmtD(x.a, {short:1}) + ': ' + hrs(x.p) + ' planejadas · ' + hrs(x.r) + ' estudadas"><div class="bx"><i class="p" style="height:' + (x.p / wmx * 100) + '%"></i><i style="height:' + (x.r / wmx * 100) + '%"></i></div><b>' + (x.r ? (Math.round(x.r / 6) / 10).toLocaleString('pt-BR') : '') + '</b><span>' + fmtD(x.a, {short:1}) + '</span></div>' }).join('') + '</div><p class="small muted" style="margin:8px 0 0">Planejado <span style="color:var(--blush2)">■</span> · estudado <span style="color:var(--wine)">■</span> · o número é o total estudado na semana (em horas)</p>' : '<p class="empty">Quando houver estudos planejados ou registrados, o gráfico das últimas 8 semanas aparece aqui.</p>';
  // registros
  var logs = all('log').filter(function(l){ return l.date >= r[0] && l.date <= r[1] }).sort(function(a, b){ return a.date < b.date ? 1 : a.date > b.date ? -1 : (b.upd || 0) - (a.upd || 0) });
  var lg = logs.length ? '<div class="list">' + logs.map(function(l){ return '<div class="li"><span class="sw" style="--c:' + esc((get('subj', l.subj) || {}).color || '#ccc') + '"></span><div class="t"><b>' + esc(subjName(l.subj) || 'Sem matéria') + ' · ' + durTxt(l.min) + '</b><span>' + cap(relD(l.date)) + (l.note ? ' · ' + esc(l.note) : '') + '</span></div><button class="btn ic sm ghost" data-act="editLog" data-id="' + esc(l.id) + '" aria-label="Editar">' + ic('edit') + '</button></div>' }).join('') + '</div>' : '<p class="empty">Nenhum estudo registrado neste período. Marque sessões como feitas na agenda ou use "Registrar estudo".</p>';
  v.innerHTML = head + stats + '<section class="card" style="margin-bottom:18px"><h2>Horas por matéria</h2>' + tb + '</section><section class="card" style="margin-bottom:18px"><h2>Últimas 8 semanas</h2>' + ch8 + '</section><div class="grid g2"><section class="card"><h2>Tarefas<button class="btn sm" data-act="newTask">' + ic('plus') + 'Tarefa</button></h2>' + tk + '</section><section class="card"><h2>Registro de estudo</h2>' + lg + '</section></div>';
}
ACT.stPer = function(b){ ST.per = b.dataset.v; scheduleRender(true) };
ACT.stNav = function(b){ var n = +b.dataset.n; ST.date = ST.per === 'semana' ? addD(ST.date, 7 * n) : addM(ST.date, n); scheduleRender(true) };
ACT.stTab = function(b){ ST.tab = b.dataset.v; scheduleRender(true) };
CHG.subjPrio = function(e){ var s = clone(get('subj', e.dataset.id)); s.prio = e.value; tx('Prioridade definida', function(){ put('subj', s) }, true) };
CHG.subjGoal = function(e){ var s = clone(get('subj', e.dataset.id)); var g = parseFloat(String(e.value).replace(',', '.')); s.goal = g > 0 ? g : null; tx('Meta definida', function(){ put('subj', s) }, true) };
ACT.addDefaultSubj = function(){ var have = subjects().map(function(s){ return s.name.toLowerCase() }); tx('Matérias adicionadas', function(){ DEFAULT_SUBJ.forEach(function(n, i){ if(have.indexOf(n.toLowerCase()) < 0) put('subj', {name:n, color:PAL[i % PAL.length], ord:i, prio:'', goal:null}) }) }) };
ACT.subjMgr = function(){ subjManager() };
function subjManager(){
  var md = modal('<h2>Matérias</h2><div class="list" data-l></div><form style="margin-top:14px"><label class="f">Nova matéria<input name="name" placeholder="Ex.: Atualidades"></label>' + palHtml(PAL[subjects().length % PAL.length]) + '<div class="acts">' + (subjects().length < DEFAULT_SUBJ.length ? '<button type="button" class="btn ghost l" data-def>Adicionar as do vestibular</button>' : '') + '<button type="button" class="btn ghost" data-close>Fechar</button><button class="btn pri">Adicionar</button></div></form>');
  function list(){
    var l = md.querySelector('[data-l]'), ss = subjects();
    l.innerHTML = ss.length ? ss.map(function(s, i){ return '<div class="li"><input type="color" value="' + esc(s.color || '#cccccc') + '" data-col="' + esc(s.id) + '" aria-label="Cor"><input value="' + esc(s.name) + '" data-nm="' + esc(s.id) + '" aria-label="Nome"><button type="button" class="btn ic sm ghost" data-up="' + i + '" title="Subir"' + (i ? '' : ' disabled') + '>' + ic('up') + '</button><button type="button" class="btn ic sm ghost" data-rm="' + esc(s.id) + '" title="Excluir">' + ic('trash') + '</button></div>' }).join('') : '<p class="empty">Nenhuma matéria.</p>';
    $$('[data-col]', l).forEach(function(i){ i.onchange = function(){ var s = clone(get('subj', i.dataset.col)); s.color = i.value; tx('', function(){ put('subj', s) }, true) } });
    $$('[data-nm]', l).forEach(function(i){ i.onchange = function(){ var s = clone(get('subj', i.dataset.nm)); s.name = i.value.trim() || s.name; tx('', function(){ put('subj', s) }, true) } });
    $$('[data-up]', l).forEach(function(b){ b.onclick = function(){ var ss2 = subjects(), i = +b.dataset.up; var a = ss2[i - 1], c = ss2[i]; tx('Ordem alterada', function(){ ss2.forEach(function(s, j){ var n = clone(s); n.ord = j === i ? i - 1 : j === i - 1 ? i : j; if(n.ord !== s.ord) put('subj', n) }) }, true); list() } });
    $$('[data-rm]', l).forEach(function(b){ b.onclick = function(){ tx('Matéria excluída', function(){ del('subj', b.dataset.rm) }); list() } });
  }
  bindPal(md); list();
  var df = md.querySelector('[data-def]'); if(df) df.onclick = function(){ ACT.addDefaultSubj(); list(); df.remove() };
  md.querySelector('form').onsubmit = function(e){ e.preventDefault(); var n = fv(md, 'name'); if(!n) return; tx('Matéria criada', function(){ put('subj', {name:n, color:md.querySelector('[data-pal]').val(), ord:subjects().length, prio:'', goal:null}) }); e.target.name.value = ''; list() };
}

// ===== HÁBITOS =====
var HB = {wk:null, mo:null};
function hOn(h, d){ return !!((h.checks && h.checks[d]) || (h.auto === 'leitura' && pagesOnDay(d) > 0)) }
// calendário mensal genérico: cell(d) devolve o HTML de dentro de cada dia
function calGrid(ms, cell){
  var ws = cfg().weekStart == null ? 1 : cfg().weekStart, me = monthEnd(ms), first = wkStart(ms), h = '';
  for(var i = 0; i < 7; i++) h += '<span class="cw">' + DIA3[(ws + i) % 7] + '</span>';
  for(var d = first; d <= me || wday(d) !== ws; d = addD(d, 1)) h += d < ms || d > me ? '<span></span>' : cell(d);
  return '<div class="mcal">' + h + '</div>';
}
function vbars(items, mx, fmt){ return '<div class="vch sm">' + items.map(function(x){ return '<div class="c" title="' + esc(x.tt) + '"><div class="bx"><i style="height:' + (x.v / (mx || 1) * 100) + '%"></i></div><b>' + (x.v ? fmt(x.v) : '') + '</b><span>' + x.l + '</span></div>' }).join('') + '</div>' }
function habits(){ return all('habit').filter(function(h){ return !h.archived }).sort(function(a, b){ return (a.ord || 0) - (b.ord || 0) || (a.upd || 0) - (b.upd || 0) }) }
function weekCount(h, ws){ var n = 0; for(var i = 0; i < 7; i++) if(hOn(h, addD(ws, i))) n++; return n }
ACT.habitTog = function(b){ var h = clone(get('habit', b.dataset.id)); h.checks = h.checks || {}; var d = b.dataset.d; if(!h.checks[d] && hOn(h, d)){ toast('Marcado sozinho: você registrou páginas neste dia'); return } if(h.checks[d]) delete h.checks[d]; else h.checks[d] = true; tx(h.checks[d] ? 'Hábito marcado' : 'Hábito desmarcado', function(){ put('habit', h) }, true) };
function renderHabits(v){
  var t = today(), ws = HB.wk || wkStart(t), hb = habits(), days = [0,1,2,3,4,5,6].map(function(i){ return addD(ws, i) });
  var head = '<div class="plh"><div class="row" style="gap:4px"><button class="btn ic ghost" data-act="hbNav" data-n="-1" aria-label="Semana anterior">' + ic('left') + '</button><b style="min-width:140px;text-align:center">' + fmtD(ws, {short:1}) + ' – ' + fmtD(days[6], {short:1}) + '</b><button class="btn ic ghost" data-act="hbNav" data-n="1" aria-label="Próxima semana">' + ic('right') + '</button>' + (ws !== wkStart(t) ? '<button class="btn sm" data-act="hbNow">Esta semana</button>' : '') + '</div><span class="grow"></span><button class="btn sm pri" data-act="habitNew">' + ic('plus') + 'Novo hábito</button></div>';
  if(!hb.length){ v.innerHTML = head + '<section class="card"><div class="empty big"><h3>Seus hábitos aparecem aqui</h3><p>Crie um hábito e defina quantas vezes por semana quer praticá-lo. O histórico mostra as semanas em que você cumpriu a meta, sem sequências que zeram.</p><button class="btn pri" data-act="habitNew">Criar primeiro hábito</button></div></section>'; return }
  var grid = '<div class="hb h"><span class="hn" style="text-align:left">Hábito</span>' + days.map(function(d){ return '<span' + (d === t ? ' style="color:var(--wine);font-weight:600"' : '') + '>' + DIA3[wday(d)] + '<br>' + pd(d).getDate() + '</span>' }).join('') + '<span class="hc">Semana</span></div>' +
    hb.map(function(h){ var n = weekCount(h, ws), met = n >= h.target;
      return '<div class="hb"><span class="hn row" style="gap:6px;flex-wrap:nowrap"><b style="font-weight:500;cursor:pointer" data-act="habitEdit" data-id="' + esc(h.id) + '">' + esc(h.name) + '</b><span class="small muted">· ' + h.target + 'x/sem</span></span>' + days.map(function(d){ var on = hOn(h, d); return '<button class="hd' + (on ? ' on' : '') + (d > t ? ' fut' : '') + '" data-act="habitTog" data-id="' + esc(h.id) + '" data-d="' + d + '" aria-label="' + esc(h.name) + ' em ' + fmtD(d) + '" aria-pressed="' + on + '">' + (on ? ic('check') : '') + '</button>' }).join('') + '<span class="hc small" style="text-align:center;color:' + (met ? 'var(--wine)' : 'var(--mute)') + ';font-weight:' + (met ? 600 : 400) + '">' + n + ' de ' + h.target + (met ? ' ✓' : '') + '</span></div>' }).join('');
  var hist = hb.map(function(h){
    var since = h.since || t, cells = '', met = 0, tot = 0;
    for(var w = 11; w >= 0; w--){ var s = addD(wkStart(t), -7 * w); var n = weekCount(h, s); var valid = addD(s, 6) >= wkStart(since); if(valid && w > 0){ tot++; if(n >= h.target) met++ } cells += '<i class="' + (n >= h.target ? 'met' : '') + '" title="Semana de ' + fmtD(s, {short:1}) + ': ' + n + ' de ' + h.target + '">' + (n && n < h.target ? '<b style="height:' + (n / h.target * 100) + '%"></b>' : '') + '</i>' }
    var mo = HB.mo || monthStart(t), w8 = [], cnt = 0;
    for(var j = 7; j >= 0; j--){ var s8 = addD(wkStart(t), -7 * j); w8.push({v:weekCount(h, s8), l:fmtD(s8, {short:1}), tt:'Semana de ' + fmtD(s8, {short:1}) + ': ' + weekCount(h, s8) + ' de ' + h.target}) }
    var cal = calGrid(mo, function(d){ var on = hOn(h, d); if(on) cnt++; return '<button class="mday' + (on ? ' on' : '') + (d === t ? ' td' : '') + (d > t ? ' fut' : '') + '" data-act="habitTog" data-id="' + esc(h.id) + '" data-d="' + d + '" aria-label="' + esc(h.name) + ' em ' + fmtD(d) + '" aria-pressed="' + on + '">' + pd(d).getDate() + '</button>' });
    return '<section class="card hcard"><h3>' + esc(h.name) + (h.auto === 'leitura' ? ' <span class="tag">automático pela leitura</span>' : '') + '</h3><p class="small muted" style="margin:2px 0 10px">' + (tot ? 'Meta cumprida em ' + met + ' de ' + tot + ' semana' + (tot > 1 ? 's' : '') + ' completas (últimas 12)' : 'Primeira semana em andamento') + ' · ' + cnt + ' dia' + (cnt === 1 ? '' : 's') + ' em ' + MESES[pd(mo).getMonth()] + '</p>' + cal + '<p class="small muted" style="margin:14px 0 4px">Dias por semana · últimas 8 semanas (meta ' + h.target + ')</p>' + vbars(w8, 7, function(x){ return x }) + '<div class="hist" style="margin-top:12px" title="Últimas 12 semanas">' + cells + '</div></section>' }).join('');
  var mo = HB.mo || monthStart(t);
  var mnav = '<div class="row" style="gap:4px"><button class="btn ic ghost" data-act="hbMo" data-n="-1" aria-label="Mês anterior">' + ic('left') + '</button><b style="min-width:130px;text-align:center">' + cap(MESES[pd(mo).getMonth()]) + ' ' + pd(mo).getFullYear() + '</b><button class="btn ic ghost" data-act="hbMo" data-n="1" aria-label="Próximo mês">' + ic('right') + '</button></div>';
  v.innerHTML = head + '<section class="card" style="margin-bottom:18px"><h2>Semana</h2>' + grid + '</section><div class="plh" style="margin-top:6px"><h2 style="font-size:22px;margin:0">Histórico</h2><span class="grow"></span>' + mnav + '</div><p class="small muted" style="margin:-4px 0 12px">Toque num dia do calendário para marcar ou desmarcar. Os quadradinhos são as últimas 12 semanas: cheio quando a meta foi cumprida, parcial quando houve progresso.</p><div class="hcards">' + hist + '</div>';
}
ACT.hbNav = function(b){ HB.wk = addD(HB.wk || wkStart(today()), 7 * +b.dataset.n); scheduleRender(true) };
ACT.hbNow = function(){ HB.wk = null; scheduleRender(true) };
ACT.hbMo = function(b){ HB.mo = addM(HB.mo || monthStart(today()), +b.dataset.n); scheduleRender(true) };
ACT.habitNew = function(){ habitModal() };
ACT.habitEdit = function(b){ habitModal(get('habit', b.dataset.id)) };
function habitModal(h){
  var md = modal('<h2>' + (h ? 'Editar hábito' : 'Novo hábito') + '</h2><form><label class="f">Hábito<input name="name" value="' + esc(h ? h.name : '') + '" required placeholder="Ex.: Ler 20 páginas"></label><label class="f">Meta semanal (vezes por semana)<select name="target">' + [1,2,3,4,5,6,7].map(function(n){ return '<option' + ((h ? h.target : 3) === n ? ' selected' : '') + '>' + n + '</option>' }).join('') + '</select></label><label class="row small" style="gap:8px"><input type="checkbox" name="auto"' + (h && h.auto === 'leitura' ? ' checked' : '') + '> Marcar sozinho nos dias em que eu registrar páginas</label><div class="acts">' + (h ? '<button type="button" class="btn ghost dng l" data-del>' + ic('trash') + 'Excluir</button>' : '') + '<button type="button" class="btn ghost" data-close>Cancelar</button><button class="btn pri">Salvar</button></div></form>');
  if(h) md.querySelector('[data-del]').onclick = async function(){ if(await confirmDel('este hábito e o histórico dele')){ tx('Hábito excluído', function(){ del('habit', h.id) }); closeModal(md.parentNode) } };
  md.querySelector('form').onsubmit = function(e){ e.preventDefault(); var n = Object.assign({}, h || {checks:{}, since:today(), ord:all('habit').length}, {name:fv(md, 'name'), target:+fv(md, 'target'), auto:fv(md, 'auto') ? 'leitura' : ''}); tx(h ? 'Hábito atualizado' : 'Hábito criado', function(){ put('habit', n) }); closeModal(md.parentNode) };
}

// ===== LEITURA =====
var RD = {tab:'livros', kind:'', month:null};
var BST = {lendo:'Lendo', quero:'Quero ler', lido:'Terminados'};
var MK = {filme:'Filme', serie:'Série', doc:'Documentário'}, MST = {vendo:'Assistindo', quero:'Quero ver', visto:'Vistos'};
// páginas lidas por dia, a partir do histórico de página atual (prog) e da página inicial (base)
function dailyPages(b){
  var p = b.prog || {}, prev = b.base || 0, out = {};
  Object.keys(p).sort().forEach(function(k){ var n = p[k] - prev; if(n > 0) out[k] = n; prev = p[k] });
  return out;
}
function pagesIn(b, a, z){ var dp = dailyPages(b), n = 0; for(var k in dp) if(k >= a && k <= z) n += dp[k]; return n }
function pagesByDay(){ var m = {}; all('book').forEach(function(b){ var dp = dailyPages(b); for(var k in dp) m[k] = (m[k] || 0) + dp[k] }); return m }
function pagesOnDay(d){ return pagesByDay()[d] || 0 }
// define quantas páginas foram lidas num dia: ajusta esse dia e desloca os registros seguintes
function setDaily(b, d, n){
  var p = Object.assign({}, b.prog || {}), ks = Object.keys(p).sort(), prev = b.base || 0;
  ks.forEach(function(k){ if(k < d) prev = p[k] });
  var old = p[d] != null ? Math.max(0, p[d] - prev) : 0, diff = n - old;
  if(!diff) return b;
  if(n === 0 && p[d] != null) delete p[d]; else p[d] = prev + n;
  ks.forEach(function(k){ if(k > d) p[k] += diff });
  var x = Object.assign({}, b, {prog:p}); x.page = Math.max(0, (b.page || 0) + diff); if(x.pages) x.page = Math.min(x.pages, x.page);
  return x;
}
ACT.rdDay = function(b){
  var d = b.dataset.d, bs = all('book').filter(function(x){ return x.status === 'lendo' || (x.prog && x.prog[d] != null) || dailyPages(x)[d] });
  if(!bs.length){ toast('Adicione um livro em "Lendo" para registrar páginas'); return }
  var md = modal('<h2>' + cap(fmtD(d, {wd:1})) + '</h2><form><p class="small muted" style="margin:-6px 0 0">Quantas páginas você leu neste dia?</p>' + bs.map(function(x){ return '<label class="f">' + esc(x.title) + '<input type="number" min="0" name="b_' + esc(x.id) + '" value="' + (dailyPages(x)[d] || '') + '" placeholder="0" inputmode="numeric"></label>' }).join('') + '<div class="acts"><button type="button" class="btn ghost" data-close>Cancelar</button><button class="btn pri">Salvar</button></div></form>');
  md.querySelector('form').onsubmit = function(e){ e.preventDefault(); var ch = bs.map(function(x){ return setDaily(x, d, Math.max(0, +fv(md, 'b_' + x.id) || 0)) }).filter(function(x, i){ return x !== bs[i] }); closeModal(md.parentNode); if(ch.length) tx('Páginas registradas', function(){ ch.forEach(function(x){ put('book', x) }) }) };
};
function renderReading(v){
  var t = today(), ms = RD.month || monthStart(t), me = monthEnd(ms), c = cfg(), g = c.readGoal || {};
  var tabs = '<div class="plh"><div class="seg"><button data-act="rdTab" data-v="livros" class="' + (RD.tab === 'livros' ? 'on' : '') + '">Livros</button><button data-act="rdTab" data-v="tela" class="' + (RD.tab === 'tela' ? 'on' : '') + '">Filmes, séries e documentários</button></div><div class="row" style="gap:4px"><button class="btn ic ghost" data-act="rdNav" data-n="-1" aria-label="Mês anterior">' + ic('left') + '</button><b style="min-width:130px;text-align:center">' + cap(MESES[pd(ms).getMonth()]) + ' ' + pd(ms).getFullYear() + '</b><button class="btn ic ghost" data-act="rdNav" data-n="1" aria-label="Próximo mês">' + ic('right') + '</button></div><span class="grow"></span>' + (RD.tab === 'livros' ? '<button class="btn sm" data-act="rdGoal">Meta do mês</button><button class="btn sm pri" data-act="bookNew">' + ic('plus') + 'Livro</button>' : '<button class="btn sm pri" data-act="mediaNew">' + ic('plus') + 'Adicionar</button>') + '</div>';
  if(RD.tab === 'livros'){
    var bs = all('book'), pages = bs.reduce(function(s, b){ return s + pagesIn(b, ms, me) }, 0);
    var fin = bs.filter(function(b){ return b.status === 'lido' && b.end && b.end >= ms && b.end <= me });
    var rated = fin.filter(function(b){ return b.rating }), avg = rated.length ? (rated.reduce(function(s, b){ return s + b.rating }, 0) / rated.length) : 0;
    var st = '<div class="stats"><div class="card stat"><b>' + pages + '</b><span>páginas lidas' + (g.pages ? ' de ' + g.pages + ' (meta)' : '') + '</span>' + (g.pages ? '<div class="bar" style="margin-top:8px"><i style="width:' + Math.min(100, pages / g.pages * 100) + '%"></i></div>' : '') + '</div><div class="card stat"><b>' + fin.length + '</b><span>livros terminados' + (g.books ? ' de ' + g.books + ' (meta)' : '') + '</span>' + (g.books ? '<div class="bar" style="margin-top:8px"><i style="width:' + Math.min(100, fin.length / g.books * 100) + '%"></i></div>' : '') + '</div><div class="card stat"><b>' + (avg ? avg.toLocaleString('pt-BR', {maximumFractionDigits:1}) : '—') + '</b><span>avaliação média dos terminados</span></div><div class="card stat"><b>' + bs.filter(function(b){ return b.status === 'lendo' }).length + '</b><span>em leitura agora</span></div></div>';
    var pbd = pagesByDay(), rd = 0, mxd = 1; for(var k in pbd) if(k >= ms && k <= me){ rd++; mxd = Math.max(mxd, pbd[k]) }
    var rcal = calGrid(ms, function(d){ var n = pbd[d] || 0; return '<button class="mday' + (n ? ' on' : '') + (d === t ? ' td' : '') + '" data-act="rdDay" data-d="' + d + '" aria-label="' + fmtD(d) + ': ' + n + ' páginas"' + (n ? ' style="--a:' + (.35 + .65 * n / mxd).toFixed(2) + '"' : '') + '>' + pd(d).getDate() + (n ? '<small>' + n + '</small>' : '') + '</button>' });
    var yr = pd(ms).getFullYear(), ym = [], ymx = 0;
    for(var mi = 0; mi < 12; mi++){ var a = yr + '-' + pad(mi + 1) + '-01', z = monthEnd(a), sm = 0; for(var k2 in pbd) if(k2 >= a && k2 <= z) sm += pbd[k2]; ym.push({v:sm, l:MESES[mi].slice(0, 3), tt:cap(MESES[mi]) + ': ' + sm + ' páginas'}); ymx = Math.max(ymx, sm) }
    var rsec = '<div class="grid g2" style="margin-bottom:22px"><section class="card"><h2>Páginas por dia</h2><p class="small muted" style="margin:-6px 0 10px">Toque num dia para registrar páginas. ' + rd + ' dia' + (rd === 1 ? '' : 's') + ' com leitura' + (rd ? ' · ' + Math.round(pages / rd) + ' páginas por dia de leitura' : '') + '</p>' + rcal + '</section><section class="card"><h2>Páginas por mês · ' + yr + '</h2>' + (ymx ? vbars(ym, ymx, function(x){ return x }) : '<p class="empty">Registre páginas para ver o gráfico do ano.</p>') + '</section></div>';
    var sec = function(k){ var l = bs.filter(function(b){ return (BST[b.status] ? b.status : 'quero') === k }).sort(function(a, b){ return k === 'lido' ? ((b.end || '') < (a.end || '') ? -1 : 1) : (b.upd || 0) - (a.upd || 0) });
      var head = '<section style="margin-bottom:22px"><h2 style="font-size:22px;margin-bottom:12px">' + BST[k] + ' <span class="muted small" style="font-family:var(--sans)">' + l.length + '</span></h2>';
      if(k === 'lido') return head + (l.length ? '<div class="covers">' + l.map(coverTile).join('') + '</div>' : '<p class="empty">Nenhum livro aqui.</p>') + '</section>';
      return head + (l.length ? '<div class="bk">' + l.map(function(b){ var pc = b.pages ? Math.min(100, Math.round((b.page || 0) / b.pages * 100)) : 0;
        return '<div class="bkc bkr" data-act="bookOpen" data-id="' + esc(b.id) + '">' + coverHtml(b) + '<div class="bki"><h3>' + esc(b.title) + '</h3><span class="small muted">' + esc([b.author, countryName(b.country)].filter(Boolean).join(' · ')) + '</span>' + (k === 'lendo' ? '<div class="bar"><i style="width:' + pc + '%"></i></div><div class="row small muted"><span class="grow">Página ' + (b.page || 0) + (b.pages ? ' de ' + b.pages + ' · ' + pc + '%' : '') + '</span><button class="btn sm" data-act="bookPage" data-id="' + esc(b.id) + '">Atualizar página</button></div>' : '') + (k === 'lido' ? '<div class="row small muted">' + starsShow(b.rating) + '<span>' + (b.end ? 'terminado ' + fmtD(b.end, {short:1}) : '') + '</span></div>' : '') + (b.notes ? '<span class="small muted" style="display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">' + esc(b.notes) + '</span>' : '') + '</div></div>' }).join('') + '</div>' : '<p class="empty">Nenhum livro aqui.</p>') + '</section>' };
    v.innerHTML = tabs + st + passportHtml(bs) + (bs.length ? rsec : '') + (bs.length ? sec('lendo') + sec('quero') + sec('lido') : '<section class="card"><div class="empty big"><h3>Sua estante está vazia</h3><p>Adicione o que está lendo, o que quer ler e o que já terminou.</p><button class="btn pri" data-act="bookNew">Adicionar livro</button></div></section>');
  } else {
    var ms2 = all('media'), seen = ms2.filter(function(x){ return x.status === 'visto' && x.end && x.end >= ms && x.end <= me });
    var st2 = '<div class="stats">' + Object.keys(MK).map(function(k){ return '<div class="card stat"><b>' + seen.filter(function(x){ return x.kind === k }).length + '</b><span>' + (k === 'filme' ? 'filmes vistos' : k === 'serie' ? 'séries terminadas' : 'documentários vistos') + ' no mês</span></div>' }).join('') + '</div>';
    var fl = '<div class="row" style="margin-bottom:14px"><button class="chip' + (!RD.kind ? ' on' : '') + '" data-act="rdKind" data-v="">Todos</button>' + Object.keys(MK).map(function(k){ return '<button class="chip' + (RD.kind === k ? ' on' : '') + '" data-act="rdKind" data-v="' + k + '">' + MK[k] + 's</button>' }).join('') + '</div>';
    var list = ms2.filter(function(x){ return !RD.kind || x.kind === RD.kind });
    var sec2 = function(k){ var l = list.filter(function(x){ return x.status === k }).sort(function(a, b){ return (b.end || '') + (b.upd || 0) < (a.end || '') + (a.upd || 0) ? -1 : 1 }); return '<section style="margin-bottom:22px"><h2 style="font-size:22px;margin-bottom:12px">' + MST[k] + ' <span class="muted small" style="font-family:var(--sans)">' + l.length + '</span></h2>' + (l.length ? '<div class="bk">' + l.map(function(x){ return '<div class="bkc" data-act="mediaEdit" data-id="' + esc(x.id) + '"><span class="tag">' + MK[x.kind] + '</span><h3>' + esc(x.title) + '</h3>' + (x.kind === 'serie' && (x.season || x.ep) ? '<span class="small muted">' + (x.season ? 'Temporada ' + x.season : '') + (x.ep ? ' · episódio ' + x.ep : '') + '</span>' : '') + (k === 'visto' ? '<div class="row small muted">' + starsShow(x.rating) + '<span>' + (x.end ? fmtD(x.end, {short:1}) : '') + '</span></div>' : '') + (x.notes ? '<span class="small muted" style="display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">' + esc(x.notes) + '</span>' : '') + '</div>' }).join('') + '</div>' : '<p class="empty">Nada aqui.</p>') + '</section>' };
    v.innerHTML = tabs + st2 + fl + (ms2.length ? sec2('vendo') + sec2('quero') + sec2('visto') : '<section class="card"><div class="empty big"><h3>Nada adicionado ainda</h3><p>Guarde filmes, séries e documentários que quer ver ou já viu, com notas e avaliações.</p><button class="btn pri" data-act="mediaNew">Adicionar</button></div></section>');
  }
}
ACT.rdTab = function(b){ RD.tab = b.dataset.v; scheduleRender(true) };
ACT.rdKind = function(b){ RD.kind = b.dataset.v; scheduleRender(true) };
ACT.rdNav = function(b){ RD.month = addM(RD.month || monthStart(today()), +b.dataset.n); scheduleRender(true) };
ACT.rdGoal = function(){ var g = cfg().readGoal || {}; var md = modal('<h2>Meta mensal de leitura</h2><form><p class="small muted" style="margin:-6px 0 0">Deixe em branco o que não quiser medir.</p><div class="f2"><label class="f">Livros por mês<input type="number" min="0" name="books" value="' + (g.books || '') + '" inputmode="numeric"></label><label class="f">Páginas por mês<input type="number" min="0" name="pages" value="' + (g.pages || '') + '" inputmode="numeric"></label></div><div class="acts"><button type="button" class="btn ghost" data-close>Cancelar</button><button class="btn pri">Salvar</button></div></form>'); md.querySelector('form').onsubmit = function(e){ e.preventDefault(); setCfg({readGoal:{books:+fv(md, 'books') || null, pages:+fv(md, 'pages') || null}}, 'Meta de leitura salva'); closeModal(md.parentNode) } };
ACT.bookNew = function(){ bookModal() };
ACT.bookEdit = function(b, e){ if(e && e.target.closest('[data-act=bookPage]')) return; bookModal(get('book', b.dataset.id)) };
ACT.bookPage = function(b){
  var bk = get('book', b.dataset.id);
  var md = modal('<h2>' + esc(bk.title) + '</h2><form><label class="f">Em que página você está?<input type="number" name="p" min="0" ' + (bk.pages ? 'max="' + bk.pages + '"' : '') + ' value="' + (bk.page || 0) + '" inputmode="numeric"></label><div class="acts"><button type="button" class="btn ghost" data-close>Cancelar</button><button class="btn pri">Salvar</button></div></form>');
  md.querySelector('form').onsubmit = async function(e){ e.preventDefault(); var p = +fv(md, 'p') || 0, n = clone(bk); n.page = p; n.prog = Object.assign({}, n.prog); n.prog[today()] = p; closeModal(md.parentNode);
    if(n.pages && p >= n.pages){ var fin = await ask('Terminou o livro?', 'Você chegou à última página.', [{label:'Sim, marcar como terminado', value:true, cls:'pri'}, {label:'Ainda não', value:false}]); if(fin){ n.status = 'lido'; n.end = today() } }
    tx('Página atualizada', function(){ put('book', n) }) };
};
ACT.mediaNew = function(){ mediaModal() };
ACT.mediaEdit = function(b){ mediaModal(get('media', b.dataset.id)) };
function mediaModal(x){
  var v = x || {title:'', kind:RD.kind || 'filme', status:'quero', rating:0, notes:'', season:'', ep:'', end:''};
  var md = modal('<h2>' + (x ? 'Editar' : 'Adicionar') + '</h2><form><label class="f">Título<input name="title" value="' + esc(v.title) + '" required></label><div class="f2"><label class="f">Tipo<select name="kind">' + Object.keys(MK).map(function(k){ return '<option value="' + k + '"' + (v.kind === k ? ' selected' : '') + '>' + MK[k] + '</option>' }).join('') + '</select></label><label class="f">Situação<select name="status">' + Object.keys(MST).map(function(k){ return '<option value="' + k + '"' + (v.status === k ? ' selected' : '') + '>' + MST[k].replace(/s$/, '') + '</option>' }).join('') + '</select></label></div><div class="f3" data-ser><label class="f">Temporada<input type="number" min="0" name="season" value="' + esc(v.season || '') + '" inputmode="numeric"></label><label class="f">Episódio<input type="number" min="0" name="ep" value="' + esc(v.ep || '') + '" inputmode="numeric"></label><span></span></div><label class="f">Visto em<input type="date" name="end" value="' + esc(v.end || '') + '"></label><div class="f"><span class="small muted">Avaliação</span>' + starsHtml(v.rating) + '</div><label class="f">Notas<textarea name="notes">' + esc(v.notes || '') + '</textarea></label><div class="acts">' + (x ? '<button type="button" class="btn ghost dng l" data-del>' + ic('trash') + 'Excluir</button>' : '') + '<button type="button" class="btn ghost" data-close>Cancelar</button><button class="btn pri">Salvar</button></div></form>');
  bindStars(md);
  var f = md.querySelector('form'); var sy = function(){ md.querySelector('[data-ser]').style.display = f.kind.value === 'serie' ? '' : 'none'; if(f.status.value === 'visto' && !f.end.value) f.end.value = today() }; f.kind.onchange = sy; f.status.onchange = sy; sy();
  if(x) md.querySelector('[data-del]').onclick = async function(){ if(await confirmDel('este item')){ tx('Item excluído', function(){ del('media', x.id) }); closeModal(md.parentNode) } };
  f.onsubmit = function(e){ e.preventDefault(); var n = Object.assign({}, x || {}, {title:fv(md, 'title'), kind:fv(md, 'kind'), status:fv(md, 'status'), season:fv(md, 'season'), ep:fv(md, 'ep'), end:fv(md, 'end'), rating:+md.querySelector('[data-stars]').dataset.v || 0, notes:fv(md, 'notes')}); tx(x ? 'Item atualizado' : 'Item adicionado', function(){ put('media', n) }); closeModal(md.parentNode) };
}

// ===== CURIOSIDADES =====
var INT = [1, 3, 7, 16, 35, 90];
var CU = {topic:'all', reveal:false};
ACT.curSave = function(b){ var id = b.dataset.id; if(get('cur', id)) return; tx('Salva: primeira revisão amanhã', function(){ put('cur', {id:id, step:0, next:addD(today(), INT[0]), saved:today(), hist:[], done:false}) }) };
ACT.curUnsave = function(b){ tx('Removida das revisões', function(){ del('cur', b.dataset.id) }) };
ACT.curReveal = function(){ CU.reveal = true; scheduleRender(true) };
ACT.curAnswer = function(b){
  var c = clone(get('cur', b.dataset.id)), ok = b.dataset.ok === '1', i = c.step || 0;
  c.hist = (c.hist || []).concat([{d:today(), ok:ok, step:i}]);
  if(ok){ var ni = i + 1; if(ni >= INT.length){ c.done = true; c.next = null; c.step = INT.length } else { c.step = ni; c.next = addD(today(), INT[ni]) } }
  else { var bi = Math.max(0, i - 1); c.step = bi; c.next = addD(today(), INT[bi]) }
  CU.reveal = false;
  tx(ok ? (c.done ? 'Aprendida! Ciclo de revisões completo' : 'Próxima revisão em ' + INT[c.step] + ' dia' + (INT[c.step] > 1 ? 's' : '')) : 'Volta em ' + INT[c.step] + ' dia' + (INT[c.step] > 1 ? 's' : ''), function(){ put('cur', c) });
};
ACT.curNote = function(b){
  var c = get('cur', b.dataset.id), f = factById(b.dataset.id); if(!c) return;
  var md = modal('<h2>Minha nota</h2><form><p class="small muted" style="margin:-6px 0 0">' + esc(f ? f.f : '') + '</p><label class="f">Sua anotação, ligação com a matéria, onde ouviu falar…<textarea name="note">' + esc(c.note || '') + '</textarea></label><div class="acts"><button type="button" class="btn ghost" data-close>Cancelar</button><button class="btn pri">Salvar</button></div></form>');
  md.querySelector('form').onsubmit = function(e){ e.preventDefault(); var n = Object.assign({}, get('cur', c.id) || c, {note:fv(md, 'note')}); closeModal(md.parentNode); tx('Nota salva', function(){ put('cur', n) }) };
};
ACT.curTopic = function(b){ CU.topic = b.dataset.v; scheduleRender(true) };
ACT.curNew = function(){ myCurModal() };
ACT.curEdit = function(b){ myCurModal(get('mycur', b.dataset.id)) };
function myCurModal(x){
  var v = x || {t:'cult', f:'', q:'', a:''};
  var md = modal('<h2>' + (x ? 'Editar curiosidade' : 'Nova curiosidade') + '</h2><form><label class="f">Tema<select name="t">' + Object.keys(TOPICS).map(function(k){ return '<option value="' + k + '"' + (v.t === k ? ' selected' : '') + '>' + TOPICS[k] + '</option>' }).join('') + '</select></label><label class="f">Curiosidade<textarea name="f" required>' + esc(v.f) + '</textarea></label><label class="f">Pergunta para a revisão<input name="q" value="' + esc(v.q) + '" required></label><label class="f">Resposta<input name="a" value="' + esc(v.a) + '" required></label><div class="acts">' + (x ? '<button type="button" class="btn ghost dng l" data-del>' + ic('trash') + 'Excluir</button>' : '') + '<button type="button" class="btn ghost" data-close>Cancelar</button><button class="btn pri">Salvar</button></div></form>');
  if(x) md.querySelector('[data-del]').onclick = async function(){ if(await confirmDel('esta curiosidade')){ tx('Curiosidade excluída', function(){ del('mycur', x.id); if(get('cur', x.id)) del('cur', x.id) }); closeModal(md.parentNode) } };
  md.querySelector('form').onsubmit = function(e){ e.preventDefault(); var n = Object.assign({}, x || {id:'u' + uid()}, {t:fv(md, 't'), f:fv(md, 'f'), q:fv(md, 'q'), a:fv(md, 'a')}); var save = !x && md.querySelector('[name=f]'); tx(x ? 'Curiosidade atualizada' : 'Curiosidade criada e salva para revisar', function(){ put('mycur', n); if(!x) put('cur', {id:n.id, step:0, next:addD(today(), INT[0]), saved:today(), hist:[], done:false}) }); closeModal(md.parentNode) };
}
function renderCurios(v){
  var due = dueReviews(), t = today(), rv = '';
  if(due.length){
    var c = due[0], f = factById(c.id);
    rv = '<section class="rv"><div class="row"><span class="small" style="color:var(--wine)">Revisão ' + (Math.min(c.step, 5) + 1) + ' de 6 · ' + esc(TOPICS[f.t] || '') + '</span><span class="grow"></span><span class="small muted">' + due.length + ' para hoje</span></div><p class="q">' + esc(f.q) + '</p>' +
      (CU.reveal ? '<div class="card" style="box-shadow:none;margin-bottom:14px"><b style="font-weight:600">' + esc(f.a) + '</b><p class="small muted" style="margin:8px 0 0">' + esc(f.f) + '</p>' + (c.note ? '<div class="cnote"><b>Minha nota</b>' + esc(c.note) + '</div>' : '') + '</div><div class="row"><button class="btn pri" data-act="curAnswer" data-id="' + esc(c.id) + '" data-ok="1">' + ic('check') + 'Lembrei</button><button class="btn" data-act="curAnswer" data-id="' + esc(c.id) + '" data-ok="0">Não lembrei</button></div>' : '<button class="btn pri" data-act="curReveal">Mostrar resposta</button>') + '</section>';
  }
  var saved = all('cur'), learned = saved.filter(function(c){ return c.done }).length;
  var head = '<div class="plh"><div class="row">' + [['all','Todas']].concat(Object.keys(TOPICS).map(function(k){ return [k, TOPICS[k]] })).concat([['saved','Salvas'],['mine','Minhas']]).map(function(x){ return '<button class="chip' + (CU.topic === x[0] ? ' on' : '') + '" data-act="curTopic" data-v="' + x[0] + '">' + x[1] + '</button>' }).join('') + '</div><span class="grow"></span><span class="small muted">' + saved.length + ' salvas · ' + learned + ' aprendidas</span><button class="btn sm pri" data-act="curNew">' + ic('plus') + 'Minha curiosidade</button></div>';
  var pool = factPool().filter(function(f){ if(CU.topic === 'all') return true; if(CU.topic === 'saved') return !!get('cur', f.id); if(CU.topic === 'mine') return !!get('mycur', f.id); return f.t === CU.topic });
  var cards = pool.length ? '<div class="bk" style="grid-template-columns:repeat(auto-fill,minmax(280px,1fr))">' + pool.map(function(f){ var c = get('cur', f.id), mine = !!get('mycur', f.id);
    return '<div class="cc"><span class="tag">' + esc(TOPICS[f.t] || '') + (mine ? ' · minha' : '') + '</span><p>' + esc(f.f) + '</p>' + (f.s ? '<span class="small muted">Ref.: ' + esc(f.s) + '</span>' : '') + (c && c.note ? '<div class="cnote"><b>Minha nota</b>' + esc(c.note) + '</div>' : '') + '<div class="row">' + (c ? (c.done ? '<span class="tag w">Aprendida</span>' : '<span class="small muted">Próxima revisão: ' + (c.next <= t ? 'hoje' : relD(c.next)) + '</span>') + '<span class="grow"></span><button class="btn sm ghost" data-act="curNote" data-id="' + esc(f.id) + '">' + (c.note ? 'Editar nota' : 'Minha nota') + '</button><button class="btn sm ghost" data-act="curUnsave" data-id="' + esc(f.id) + '">Remover</button>' : '<button class="btn sm" data-act="curSave" data-id="' + esc(f.id) + '">Salvar para revisar</button>') + (mine ? '<button class="btn ic sm ghost" data-act="curEdit" data-id="' + esc(f.id) + '" aria-label="Editar">' + ic('edit') + '</button>' : '') + '</div></div>' }).join('') + '</div>' : '<p class="empty">' + (CU.topic === 'mine' ? 'Você ainda não adicionou curiosidades próprias.' : CU.topic === 'saved' ? 'Nenhuma curiosidade salva ainda.' : 'Nada aqui.') + '</p>';
  v.innerHTML = rv + head + '<p class="small muted" style="margin:-4px 0 14px">As curiosidades salvas voltam como perguntas depois de 1, 3, 7, 16, 35 e 90 dias. "Não lembrei" volta um intervalo, sem recomeçar do zero.</p>' + cards;
}
