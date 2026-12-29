// ===== DIÁRIO: reflexões, revisão semanal, retrospectiva =====
var JR = {tab:'ref', sel:null, wk:null, year:null};
var saveTimers = {};
function saveText(kind, id, base, field, value){
  var key = kind + id + field; clearTimeout(saveTimers[key]);
  saveTimers[key] = setTimeout(function(){ var o = Object.assign({}, base, get(kind, id) || {}); o[field] = value; o.id = id; tx('', function(){ put(kind, o) }, true) }, 700);
}
function flushText(){ Object.keys(saveTimers).forEach(function(k){ /* timers continuam; nada a fazer */ }) }

function renderJournal(v){
  var tabs = '<div class="tabs">' + [['ref','Reflexões'],['sem','Revisão semanal'],['ano','Retrospectiva do ano']].map(function(x){ return '<button data-act="jrTab" data-v="' + x[0] + '" class="' + (JR.tab === x[0] ? 'on' : '') + '">' + x[1] + '</button>' }).join('') + '</div>';
  if(JR.tab === 'ref') v.innerHTML = tabs + refHtml();
  else if(JR.tab === 'sem') v.innerHTML = tabs + weekReviewHtml();
  else v.innerHTML = tabs + yearHtml();
}
ACT.jrTab = function(b){ JR.tab = b.dataset.v; scheduleRender(true) };

var PROMPTS = ['O que hoje me deixou orgulhosa de mim?','Qual matéria está mais difícil agora, e por quê?','Uma coisa que aprendi esta semana e que quero guardar.','Do que eu preciso para estudar com mais calma?','Como meu corpo e minha mente estão hoje?','O que eu diria para mim mesma no dia da prova?','Um momento bom de hoje, mesmo que pequeno.','O que está tirando minha energia, e o que posso fazer com isso?','Qual hábito está fazendo diferença na minha rotina?','Um livro, filme ou ideia que mexeu comigo recentemente.','Pelo que sou grata hoje?','Se a semana fosse um capítulo, qual seria o título?','O que quero fazer diferente amanhã?','Que tipo de pessoa estou me tornando com essa rotina?'];
ACT.notePrompt = function(b){ var n = clone(get('note', b.dataset.id)); if(!n) return; var i = PROMPTS.indexOf(n.prompt), j; do { j = Math.floor(Math.random() * PROMPTS.length) } while(j === i && PROMPTS.length > 1); n.prompt = PROMPTS[j]; tx('', function(){ put('note', n) }, true); scheduleRender(true) };
ACT.notePromptOff = function(b){ var n = clone(get('note', b.dataset.id)); if(!n) return; delete n.prompt; tx('', function(){ put('note', n) }, true); scheduleRender(true) };
function notes(){ return all('note').sort(function(a, b){ return a.date < b.date ? 1 : a.date > b.date ? -1 : (b.created || 0) - (a.created || 0) }) }
function refHtml(){
  var ns = notes();
  if(JR.sel && !get('note', JR.sel)) JR.sel = null;
  var sel = JR.sel ? get('note', JR.sel) : null;
  var list = '<div class="card jl" style="padding:12px"><button class="btn pri" style="width:100%;margin-bottom:10px" data-act="noteNew">' + ic('plus') + 'Nova reflexão</button>' + (ns.length > 1 ? '<input type="search" placeholder="Buscar nas reflexões" data-flt="notes" aria-label="Buscar nas reflexões" style="margin-bottom:10px">' : '') + (ns.length ? '<div data-fbox="notes"><div class="list">' + ns.map(function(n){ var first = (n.title || (n.text || '').split('\n')[0] || n.prompt || 'Sem título').slice(0, 60); return '<div class="li' + (sel && sel.id === n.id ? ' on' : '') + '" data-fs="' + esc([n.title, n.text, n.prompt, fmtD(n.date, {wd:1, year:1})].join(' ').toLowerCase()) + '" data-act="noteSel" data-id="' + esc(n.id) + '"><div class="t"><b>' + esc(first) + '</b><span>' + cap(fmtD(n.date, {wd:1})) + '</span></div></div>' }).join('') + '</div><p class="empty" data-fnone hidden style="padding:8px">Nada encontrado.</p></div>' : '<p class="empty" style="padding:8px">Nenhuma reflexão ainda.</p>') + '</div>';
  var ed = sel ? '<div class="card jed"><div class="row" style="margin-bottom:10px"><input type="date" value="' + esc(sel.date) + '" data-chg="noteDate" data-id="' + esc(sel.id) + '" style="width:170px" aria-label="Data"><span class="grow small muted">Salva automaticamente</span><button class="btn ic sm ghost dng" data-act="noteDel" data-id="' + esc(sel.id) + '" aria-label="Excluir">' + ic('trash') + '</button></div><input class="tt" placeholder="Título (opcional)" value="' + esc(sel.title || '') + '" data-inp="note" data-f="title" data-id="' + esc(sel.id) + '" id="noteTitle">' + (sel.prompt ? '<div class="jp"><span class="small muted">Sugestão de escrita</span><h3>' + esc(sel.prompt) + '</h3><div class="row" style="gap:6px"><button class="btn sm ghost" data-act="notePrompt" data-id="' + esc(sel.id) + '">Outra sugestão</button><button class="btn sm ghost" data-act="notePromptOff" data-id="' + esc(sel.id) + '">Sem sugestão</button></div></div>' : '<button class="btn sm ghost" style="margin:0 0 8px" data-act="notePrompt" data-id="' + esc(sel.id) + '">' + ic('spark') + 'Sugestão de escrita</button>') + '<textarea placeholder="Escreva livremente…" data-inp="note" data-f="text" data-id="' + esc(sel.id) + '" id="noteText">' + esc(sel.text || '') + '</textarea></div>'
    : '<div class="card"><div class="empty big"><h3>Um espaço só seu</h3><p>Escreva reflexões livres. Tudo fica salvo de forma privada.</p><button class="btn pri" data-act="noteNew">Escrever agora</button></div></div>';
  return '<div class="jr">' + list + ed + '</div>';
}
ACT.noteNew = function(){ var n = {date:today(), title:'', text:'', created:Date.now()}; tx('Reflexão criada', function(){ put('note', n) }, true); JR.sel = n.id; scheduleRender(true); setTimeout(function(){ var t = $('#noteText'); if(t) t.focus() }, 80) };
ACT.noteSel = function(b){ JR.sel = b.dataset.id; scheduleRender(true) };
ACT.noteDel = async function(b){ if(await confirmDel('esta reflexão')){ tx('Reflexão excluída', function(){ del('note', b.dataset.id) }); JR.sel = null } };
CHG.noteDate = function(e){ var n = clone(get('note', e.dataset.id)); n.date = e.value || n.date; tx('', function(){ put('note', n) }, true) };

// ----- revisão semanal -----
function weekReviewHtml(){
  var t = today(), ws = JR.wk || wkStart(addD(t, -0)), we = addD(ws, 6), nws = addD(ws, 7);
  var m = studyStats(ws, we), subs = subjects(), tp = 0, tr = 0; Object.keys(m).forEach(function(k){ tp += m[k].p; tr += m[k].r });
  var oc = occs(ws, we, true), sess = oc.filter(function(o){ return o.type === 'estudo' }), sDone = sess.filter(function(o){ return o.done }).length;
  var tDone = all('task').filter(function(x){ return x.done && x.doneAt >= ws && x.doneAt <= we });
  var pTasks = all('task').filter(function(x){ return !x.done && x.due && x.due <= we }).sort(function(a, b){ return a.due < b.due ? -1 : 1 });
  var pSess = sess.filter(function(o){ return !o.done && o.date <= (t < we ? t : we) });
  var wr = get('wr', ws) || {};
  var head = '<div class="plh"><div class="row" style="gap:4px"><button class="btn ic ghost" data-act="wrNav" data-n="-1" aria-label="Semana anterior">' + ic('left') + '</button><b style="min-width:150px;text-align:center">' + fmtD(ws, {short:1}) + ' – ' + fmtD(we, {short:1}) + '</b><button class="btn ic ghost" data-act="wrNav" data-n="1" aria-label="Próxima semana">' + ic('right') + '</button></div></div>';
  var mx = 1; Object.keys(m).forEach(function(k){ mx = Math.max(mx, m[k].p, m[k].r) });
  var rows = subs.filter(function(s){ return m[s.id] }).map(function(s){ var x = m[s.id]; return '<div class="hbar"><span>' + esc(s.name) + '</span><div class="bars2"><div class="bar"><i class="p" style="width:' + (x.p / mx * 100) + '%"></i></div><div class="bar"><i style="width:' + (x.r / mx * 100) + '%"></i></div></div><span class="small muted">' + hrs(x.r) + ' / ' + hrs(x.p) + '</span></div>' }).join('');
  var pend = (pTasks.length || pSess.length) ? '<div class="list">' + pTasks.map(function(x){ return '<div class="li"><div class="t"><b>' + esc(x.title) + '</b><span>Tarefa · prazo ' + fmtD(x.due, {short:1}) + (x.subj ? ' · ' + esc(subjName(x.subj)) : '') + '</span></div><button class="btn sm" data-act="mvTask" data-id="' + esc(x.id) + '" data-to="' + nws + '">' + ic('arrow') + 'Próxima semana</button></div>' }).join('') + pSess.map(function(o){ return '<div class="li"><div class="t"><b>' + esc(o.title) + '</b><span>Sessão de estudo · ' + DIA3[wday(o.date)] + ' ' + fmtD(o.date, {short:1}) + (o.subj ? ' · ' + esc(subjName(o.subj)) : '') + '</span></div><button class="btn sm" data-act="mvSess" data-ev="' + esc(o.id) + '" data-k="' + o.key + '">' + ic('arrow') + 'Próxima semana</button></div>' }).join('') + '</div><div class="row" style="margin-top:10px"><button class="btn sm" data-act="mvAll" data-ws="' + ws + '">Mover todas para a próxima semana</button></div>' : '<p class="empty">Nenhuma pendência nesta semana.</p>';
  return head + '<div class="stats"><div class="card stat"><b>' + hrs(tr) + '</b><span>estudadas de ' + hrs(tp) + ' planejadas</span></div><div class="card stat"><b>' + sDone + '/' + sess.length + '</b><span>sessões de estudo feitas</span></div><div class="card stat"><b>' + tDone.length + '</b><span>tarefas concluídas</span></div></div>' +
    '<div class="grid g2" style="margin-bottom:18px"><section class="card"><h2>Planejado × realizado</h2>' + (rows || '<p class="empty">Sem sessões ou registros de estudo nesta semana.</p>') + (rows ? '<p class="small muted" style="margin:8px 0 0"><span style="color:var(--blush2)">■</span> planejado · <span style="color:var(--wine)">■</span> realizado</p>' : '') + '</section><section class="card"><h2>Pendências</h2>' + pend + '</section></div>' +
    '<section class="card"><h2>Reflexão da semana</h2><div class="grid g2"><label class="f">Como foi a semana?<textarea data-inp="wr" data-f="refl" data-id="' + ws + '" id="wrRefl">' + esc(wr.refl || '') + '</textarea></label><label class="f">O que levo para a próxima semana<textarea data-inp="wr" data-f="next" data-id="' + ws + '" id="wrNext">' + esc(wr.next || '') + '</textarea></label></div><p class="small muted" style="margin:8px 0 0">Salva automaticamente.</p><div class="row" style="margin-top:14px"><span class="grow"></span><button class="btn pri" data-act="planNext" data-d="' + nws + '">' + ic('cal') + 'Planejar a próxima semana</button></div></section>';
}
ACT.planNext = function(b){ PL.date = b.dataset.d; PL.view = 'semana'; PL.scroll = null; location.hash = 'agenda' };
ACT.wrNav = function(b){ JR.wk = addD(JR.wk || wkStart(today()), 7 * +b.dataset.n); scheduleRender(true) };
function moveTaskDue(x, nws){ var n = clone(x); var d = addD(x.due, 7); if(d < nws) d = nws; n.due = d; put('task', n) }
ACT.mvTask = function(b){ var x = get('task', b.dataset.id); tx('Tarefa movida para a próxima semana', function(){ moveTaskDue(x, b.dataset.to) }) };
ACT.mvSess = function(b){ var o = findOcc(b.dataset.ev, b.dataset.k); if(!o) return; applyChange(o, {date:addD(o.date, 7)}, o.rec ? 'one' : 'all-single', 'Sessão movida para a próxima semana') };
ACT.mvAll = function(b){
  var ws = b.dataset.ws, we = addD(ws, 6), nws = addD(ws, 7), t = today();
  var ts = all('task').filter(function(x){ return !x.done && x.due && x.due <= we });
  var ss = occs(ws, we, true).filter(function(o){ return o.type === 'estudo' && !o.done && o.date <= (t < we ? t : we) });
  tx('Pendências movidas para a próxima semana', function(){ ts.forEach(function(x){ moveTaskDue(x, nws) }); ss.forEach(function(o){ var fresh = findOcc(o.id, o.key) || o; applyChange(fresh, {date:addD(o.date, 7)}, o.rec ? 'one' : 'all-single') }) });
};

// ----- retrospectiva -----
function yearHtml(){
  var y = JR.year || new Date().getFullYear(), a = y + '-01-01', z = y + '-12-31', yr = get('yr', String(y)) || {};
  var m = studyStats(a, z), subs = subjects(), tp = 0, tr = 0; Object.keys(m).forEach(function(k){ tp += m[k].p; tr += m[k].r });
  var mx = 1; subs.forEach(function(s){ if(m[s.id]) mx = Math.max(mx, m[s.id].r) });
  var oc = occs(a, z, true), provas = oc.filter(function(o){ return o.type === 'prova' }).length, sess = oc.filter(function(o){ return o.type === 'estudo' }), sd = sess.filter(function(o){ return o.done }).length;
  var tasks = all('task').filter(function(x){ return x.done && x.doneAt >= a && x.doneAt <= z }).length;
  var books = all('book').filter(function(b){ return b.status === 'lido' && b.end >= a && b.end <= z }).sort(function(p, q){ return p.end < q.end ? -1 : 1 });
  var pages = all('book').reduce(function(s, b){ return s + pagesIn(b, a, z) }, 0);
  var media = all('media').filter(function(x){ return x.status === 'visto' && x.end >= a && x.end <= z });
  var hb = all('habit').map(function(h){ var met = 0, tot = 0; for(var w = wkStart(a); w <= z && w <= today(); w = addD(w, 7)){ if(addD(w, 6) < (h.since || a)) continue; tot++; if(weekCount(h, w) >= h.target) met++ } return {n:h.name, met:met, tot:tot} }).filter(function(h){ return h.tot });
  var ns = all('note').filter(function(n){ return n.date >= a && n.date <= z }).length;
  var fav = books.filter(function(b){ return b.rating >= 4 }).map(function(b){ return {t:b.title, s:'Livro' + (b.author ? ' · ' + b.author : ''), r:b.rating} }).concat(media.filter(function(x){ return x.rating >= 4 }).map(function(x){ return {t:x.title, s:MK[x.kind], r:x.rating} })).sort(function(p, q){ return q.r - p.r });
  var favH = '<section class="card yr" style="margin-bottom:18px"><h3>Favoritos do ano</h3>' + (fav.length ? '<div class="list">' + fav.map(function(f){ return '<div class="li"><div class="t"><b>' + esc(f.t) + '</b><span>' + esc(f.s) + '</span></div>' + starsShow(f.r) + '</div>' }).join('') + '</div>' : '<p class="empty">Livros, filmes, séries e documentários que você avaliar com 4 ou 5 estrelas aparecem aqui.</p>') + '</section>';
  var cu = all('cur').filter(function(c){ return c.saved >= a && c.saved <= z }), cl = cu.filter(function(c){ return c.done }).length;
  var hours = subs.filter(function(s){ return m[s.id] && m[s.id].r }).sort(function(p, q){ return m[q.id].r - m[p.id].r }).map(function(s){ return '<div class="hbar"><span>' + esc(s.name) + '</span><div class="bar"><i style="width:' + (m[s.id].r / mx * 100) + '%;background:' + esc(s.color || 'var(--wine)') + '"></i></div><span class="small muted">' + hrs(m[s.id].r) + '</span></div>' }).join('');
  return '<div class="plh"><div class="row" style="gap:4px"><button class="btn ic ghost" data-act="yrNav" data-n="-1" aria-label="Ano anterior">' + ic('left') + '</button><h2 style="min-width:80px;text-align:center">' + y + '</h2><button class="btn ic ghost" data-act="yrNav" data-n="1" aria-label="Próximo ano">' + ic('right') + '</button></div></div>' +
    '<div class="stats yr"><div class="card stat"><b>' + hrs(tr) + '</b><span>estudadas de ' + hrs(tp) + ' planejadas</span></div><div class="card stat"><b>' + sd + '</b><span>sessões de estudo feitas</span></div><div class="card stat"><b>' + tasks + '</b><span>tarefas concluídas</span></div><div class="card stat"><b>' + provas + '</b><span>provas na agenda</span></div><div class="card stat"><b>' + books.length + '</b><span>livros terminados · ' + pages + ' páginas</span></div><div class="card stat"><b>' + media.length + '</b><span>filmes, séries e docs vistos</span></div><div class="card stat"><b>' + ns + '</b><span>reflexões escritas</span></div><div class="card stat"><b>' + cl + '/' + cu.length + '</b><span>curiosidades aprendidas</span></div></div>' +
    '<div class="grid g2 yr" style="margin-bottom:18px"><section class="card"><h3>Horas estudadas por matéria</h3>' + (hours || '<p class="empty">Nenhum estudo registrado neste ano.</p>') + '</section><section class="card"><h3>Hábitos · semanas com meta cumprida</h3>' + (hb.length ? hb.map(function(h){ return '<div class="hbar"><span>' + esc(h.n) + '</span><div class="bar"><i style="width:' + (h.met / h.tot * 100) + '%"></i></div><span class="small muted">' + h.met + ' de ' + h.tot + '</span></div>' }).join('') : '<p class="empty">Sem hábitos acompanhados neste ano.</p>') + '</section></div>' +
    '<div class="grid g2 yr" style="margin-bottom:18px"><section class="card"><h3>Livros terminados</h3>' + (books.length ? '<div class="list">' + books.map(function(b){ return '<div class="li"><div class="t"><b>' + esc(b.title) + '</b><span>' + esc(b.author || '') + ' · ' + fmtD(b.end, {short:1}) + '</span></div>' + starsShow(b.rating) + '</div>' }).join('') + '</div>' : '<p class="empty">Nenhum ainda.</p>') + '</section><section class="card"><h3>Filmes, séries e documentários</h3>' + (media.length ? '<div class="list">' + media.map(function(x){ return '<div class="li"><div class="t"><b>' + esc(x.title) + '</b><span>' + MK[x.kind] + '</span></div>' + starsShow(x.rating) + '</div>' }).join('') + '</div>' : '<p class="empty">Nenhum ainda.</p>') + '</section></div>' + favH +
    '<section class="card yr"><h3>Minha retrospectiva</h3><div class="grid g3"><label class="f">Momentos marcantes<textarea data-inp="yr" data-f="high" data-id="' + y + '" id="yrHigh">' + esc(yr.high || '') + '</textarea></label><label class="f">O que aprendi<textarea data-inp="yr" data-f="learn" data-id="' + y + '" id="yrLearn">' + esc(yr.learn || '') + '</textarea></label><label class="f">Para o próximo ano<textarea data-inp="yr" data-f="next" data-id="' + y + '" id="yrNext">' + esc(yr.next || '') + '</textarea></label></div><p class="small muted" style="margin:8px 0 0">Salva automaticamente.</p></section>';
}
ACT.yrNav = function(b){ JR.year = (JR.year || new Date().getFullYear()) + +b.dataset.n; scheduleRender(true) };
