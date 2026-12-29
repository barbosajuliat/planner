// ===== painel (página inicial em estilo caderno) =====
var SECS = [
  {r:'agenda', n:'Agenda', img:'agenda'},
  {r:'rotina', n:'Rotina', img:'rotina'},
  {r:'habitos', n:'Hábitos', img:'habitos'},
  {r:'leitura', n:'Leitura', img:'leitura'},
  {r:'financas', n:'Finanças', img:'financas'},
  {r:'beleza', n:'Penteadeira', img:'beleza'},
  {href:'vision/', n:'Vision Board', img:'vision'}
];
var BOW = '<svg class="bow" viewBox="0 0 70 22" aria-hidden="true"><path d="M35 11c-5-7-13-7-13 0s8 7 13 0c5-7 13-7 13 0s-8 7-13 0"/><path d="M33 12l-6 8M37 12l6 8"/><path d="M2 11c4-6 9-6 10 0 1 4-4 4-4 1M68 11c-4-6-9-6-10 0-1 4 4 4 4 1"/></svg>';
var GEAR = '<svg class="i" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>';
var DOW_L = ['D','S','T','Q','Q','S','S'];

function secImg(r){ var s = SECS.filter(function(x){ return x.r === r })[0]; return s ? 'img/' + s.img + '.jpg' : r === 'album' ? 'img/album.jpg' : null }

// barra do topo das seções: voltar ao painel + título
function topHtml(nav){
  var im = secImg(nav.r);
  return '<button class="btn back" data-act="go" data-r="painel">' + ic('left') + '<span>voltar ao painel</span></button>' +
    (im ? '<img class="tthumb" src="' + im + '" alt="">' : '') + '<h1 id="ttl">' + nav.n + '</h1>' +
    '<button class="btn ic ghost" id="undoBtn" data-act="undo" title="Desfazer" aria-label="Desfazer"' + (UNDO.length ? '' : ' disabled') + '>' + ic('undo') + '</button>' +
    '<button class="btn ic ghost" data-act="settings" aria-label="Configurações">' + GEAR + '</button>';
}

function miniCal(t){
  var ms = monthStart(t), d0 = pd(ms), y = d0.getFullYear(), m = d0.getMonth(), last = new Date(y, m + 1, 0).getDate();
  var ws = cfg().weekStart == null ? 1 : cfg().weekStart, lead = (d0.getDay() - ws + 7) % 7;
  var me = addD(ms, last - 1), has = {};
  try{ occs(ms, me, true).forEach(function(o){ has[o.date] = 1 }) }catch(e){}
  var h = '<div class="mc-h">' + MESES[m] + ' ' + y + '</div><div class="mc-g">';
  for(var i = 0; i < 7; i++) h += '<b>' + DOW_L[(ws + i) % 7] + '</b>';
  for(i = 0; i < lead; i++) h += '<span></span>';
  for(i = 1; i <= last; i++){ var k = dk(new Date(y, m, i)); h += '<button class="' + (k === t ? 'td' : '') + (has[k] ? ' ev' : '') + '" data-act="pnDay" data-d="' + k + '" aria-label="' + fmtD(k) + '">' + i + '</button>' }
  return h + '</div>';
}
ACT.pnDay = function(b){ PL.date = b.dataset.d; PL.view = 'dia'; location.hash = 'agenda' };

function clockHtml(){ var d = new Date(); return '<div class="clk"><div><b data-ch>' + pad(d.getHours()) + '</b><span>horas</span></div><div><b data-cm>' + pad(d.getMinutes()) + '</b><span>' + DIAS[d.getDay()].split('-')[0] + '</span></div></div>' }
setInterval(function(){ var h = $('[data-ch]'), m = $('[data-cm]'); if(!h) return; var d = new Date(); h.textContent = pad(d.getHours()); m.textContent = pad(d.getMinutes()) }, 15000);

var FRASES = ['Tudo o que eu quero já é meu.', 'Beauty and brains.', 'IDGAF: ignoro o que não soma.', 'Paciência com quem eu amo.', 'Metas específicas, passos de verdade.', 'Estudo consciente e realista, um dia de cada vez.', 'Psicologia na federal: já é meu.', 'Girl, whatever.', 'Angelic.', 'Back to focusing on me.', 'Cuidar de mim também é prioridade.', 'Gentileza com os outros e comigo.'];
function phraseOfDay(){ var t = today(), h = 7; for(var i = 0; i < t.length; i++) h = (h * 33 + t.charCodeAt(i)) >>> 0; return FRASES[h % FRASES.length] }
function renderPainel(v){
  var t = today(), hr = new Date().getHours();
  var hi = hr < 5 ? 'Boa noite' : hr < 12 ? 'Bom dia' : hr < 18 ? 'Boa tarde' : 'Boa noite';
  var ufu = examList()[0], dd = ufu.d ? diffD(ufu.d, t) : null;
  var sub = cap(fmtD(t, {wd:1})) + (dd != null && dd >= 0 ? ' · ' + (dd === 0 ? 'hoje é a prova da UFU' : 'faltam ' + dd + ' dias para a UFU') : '');
  var f = factOfDay(), gtxt = typeof gStatusText === 'function' ? gStatusText() : '';
  var tiles = SECS.map(function(s){ return '<a class="tile' + (s.href ? ' wide' : '') + '" href="' + (s.href || '#' + s.r) + '"><img src="img/' + s.img + '.jpg" alt="" loading="lazy"><span>' + s.n + '</span></a>' }).join('');
  // lembretes
  var we = addD(wkStart(t), 6);
  var rm = all('rem').filter(function(r){ return !r.done && (!r.date || r.date <= we) }).sort(function(a, b){ return (a.date || '9') < (b.date || '9') ? -1 : 1 });
  var rh = (rm.length ? '<div class="pn-list">' + rm.map(function(r){ return '<div class="pn-li"><button class="ck" data-act="remDone" data-id="' + esc(r.id) + '" aria-label="Concluir lembrete"></button><span class="grow">' + esc(r.text) + (r.date ? ' <small class="' + (r.date < t ? 'late' : '') + '">' + (r.date < t ? fmtD(r.date, {short:1}) : relD(r.date)) + '</small>' : '') + '</span><button class="btn ic sm ghost" data-act="remDel" data-id="' + esc(r.id) + '" aria-label="Excluir lembrete">' + ic('x') + '</button></div>' }).join('') + '</div>' : '<p class="empty">Nada para lembrar esta semana.</p>') +
    '<form class="quick" data-form="quickRem"><input name="q" placeholder="Novo lembrete" aria-label="Novo lembrete"><input type="hidden" name="d" value=""><button class="btn ic pri" aria-label="Adicionar">' + ic('plus') + '</button></form>';
  // agenda de hoje
  var oc = occs(t, t, true);
  var ag = oc.length ? '<div class="pn-list">' + oc.map(function(o){ return '<button class="pn-ev" data-act="openOcc" data-ev="' + esc(o.id) + '" data-k="' + o.key + '" style="--c:' + evColor(o) + '"><span class="tm">' + (o.allDay ? 'dia todo' : hm(o.start)) + '</span><span class="grow' + (o.done ? ' dn' : '') + '">' + esc(o.title) + '</span></button>' }).join('') + '</div>' : '<p class="empty">Nada marcado para hoje.</p>';
  // tarefas
  var tasks = all('task').filter(function(x){ return !x.done && x.due && x.due <= t }).sort(function(a, b){ return a.due < b.due ? -1 : 1 });
  var doneToday = all('task').filter(function(x){ return x.done && x.doneAt === t });
  var other = all('task').filter(function(x){ return !x.done && (!x.due || x.due > t) }).length;
  var tk = (tasks.length || doneToday.length ? '<div class="list">' + tasks.concat(doneToday).map(taskLi).join('') + '</div>' : '<p class="empty">Nenhuma tarefa para hoje.</p>') + allTasksHtml(other) +
    '<form class="quick" data-form="quickTask"><input name="q" placeholder="Nova tarefa para hoje" aria-label="Nova tarefa para hoje"><button class="btn ic pri" aria-label="Adicionar">' + ic('plus') + '</button></form>';
  // hábitos de hoje
  var hb = habits();
  var hh = hb.length ? '<div class="pn-hb">' + hb.map(function(x){ var on = hOn(x, t); return '<button class="pn-hbb' + (on ? ' on' : '') + '" data-act="habitTog" data-id="' + esc(x.id) + '" data-d="' + t + '" aria-pressed="' + on + '"><span class="ck' + (on ? ' on' : '') + '">' + (on ? ic('check') : '') + '</span>' + esc(x.name) + '</button>' }).join('') + '</div>' : '<p class="empty">Crie seus hábitos na seção Hábitos.</p>';
  // próximos
  var up = occs(addD(t, 1), addD(t, 14), true).filter(function(o){ return o.type !== 'estudo' }).slice(0, 5);
  var uh = up.length ? '<div class="pn-list">' + up.map(function(o){ return '<button class="pn-ev" data-act="openOcc" data-ev="' + esc(o.id) + '" data-k="' + o.key + '" style="--c:' + evColor(o) + '"><span class="tm">' + fmtD(o.date, {short:1}) + '</span><span class="grow">' + esc(o.title) + '</span></button>' }).join('') + '</div>' : '<p class="empty">Nada nas próximas duas semanas.</p>';

  var h = '<div class="pn">' +
    '<div class="pn-cover" role="img" aria-label="Renda rosa"></div>' +
    '<div class="pn-wrap">' +
      '<div class="pn-head"><img class="pn-pf" src="img/perfil.jpg" alt="Ilustração de uma menina de cabelo longo com os braços cruzados"><div class="grow"><h1>' + hi + ', Julia</h1><p>' + esc(sub) + '</p></div>' +
        '<div class="pn-tools">' + (gtxt ? '<button class="btn sm" data-act="gsyncNow">' + ic('repeat') + esc(gtxt) + '</button>' : '') +
        '<button class="btn ic ghost" id="undoBtn" data-act="undo" aria-label="Desfazer"' + (UNDO.length ? '' : ' disabled') + '>' + ic('undo') + '</button>' +
        '<button class="btn ic ghost" data-act="settings" aria-label="Configurações">' + GEAR + '</button></div></div>' +
      '<div class="pn-idx">' + BOW + '<b>' + esc(phraseOfDay()) + '</b></div>' +
      '<div class="pn-grid">' +
        '<div class="pn-l"><a class="tile tall" href="#album"><img src="img/album.jpg" alt=""><span>álbum de fotos' + ic('right') + '</span></a>' +
          '<section class="pn-card curc"><button class="curb" data-act="curOpen" data-id="' + esc(f.id) + '"><span class="lab">curiosidade do dia · ' + esc(TOPICS[f.t] || 'minhas') + '</span><span class="cur-t">' + esc(f.f) + '</span><span class="small lnk2">saber mais' + (get('sav', f.id) ? ' · salva' : '') + '</span></button>' + (all('sav').length ? '<button class="lnk small" data-act="curSaved">curiosidades salvas (' + all('sav').length + ')</button>' : '') + '</section></div>' +
        '<div class="pn-c"><h2 class="pn-t">minhas seções</h2><div class="tiles">' + tiles + '</div></div>' +
        '<div class="pn-r">' + clockHtml() + '<section class="pn-card"><div class="lab">lembretes da semana</div>' + rh + '</section><section class="pn-card mc">' + miniCal(t) + '</section></div>' +
      '</div>' +
      '<div class="pn-div">' + BOW + '</div>' +
      todayRoutineHtml() +
      '<div class="pn-3">' +
        '<section class="pn-card"><h2 class="pn-t">hoje na agenda<button class="btn sm" data-act="newEv" data-date="' + t + '">' + ic('plus') + 'Evento</button></h2>' + ag + '</section>' +
        '<section class="pn-card"><h2 class="pn-t">tarefas</h2>' + tk + '</section>' +
        '<section class="pn-card">' + finMiniHtml() + '</section>' +
      '</div>' +
      '<div class="pn-2">' +
        '<section class="pn-card"><h2 class="pn-t">hábitos de hoje</h2>' + hh + '</section>' +
        '<section class="pn-card"><h2 class="pn-t">próximos compromissos</h2>' + uh + '</section>' +
      '</div>';
  if(window.MPS_PWA){ var lb = lsGet('mps:lastBackup', null), age = lb ? diffD(today(), lb) : null;
    if(age === null || age >= 14) h += '<p class="small muted pn-bk">' + (age === null ? 'Você ainda não fez backup.' : 'Último backup há ' + age + ' dias.') + ' Seus dados ficam só neste aparelho. <button class="btn sm ghost" data-act="settings">Fazer backup</button></p>' }
  v.innerHTML = h + '</div></div>';
  var rl = $('[data-rtl]', v), rn = rl && rl.querySelector('.cur'); if(rn) rl.scrollLeft = Math.max(0, rn.offsetLeft - rl.offsetLeft - 16);
}

// curiosidade: explicação maior, salvar e pesquisar depois
function curFact(id){ return factById(id) || (get('sav', id) && get('sav', id).f ? get('sav', id) : null) }
function curModal(id){
  var f = curFact(id); if(!f) return; var x = CURX[f.id] || ['', ''], sv = !!get('sav', f.id), q = x[1] || f.f.split(' ').slice(0, 8).join(' ');
  var md = modal('<span class="lab">' + esc(TOPICS[f.t] || 'curiosidade') + '</span><h2 style="margin-top:6px">' + esc(f.f) + '</h2>' +
    (x[0] ? '<p style="line-height:1.6">' + esc(x[0]) + '</p>' : '') + (f.s ? '<p class="small muted">Fonte: ' + esc(f.s) + '</p>' : '') +
    '<div class="row"><a class="btn sm" href="https://www.google.com/search?q=' + encodeURIComponent(q) + '" target="_blank" rel="noopener">' + ic('search') + 'Pesquisar no Google</a><a class="btn sm" href="https://pt.wikipedia.org/w/index.php?search=' + encodeURIComponent(q) + '" target="_blank" rel="noopener">' + ic('book') + 'Wikipédia</a></div>' +
    '<div class="acts"><button type="button" class="btn ghost" data-close>Fechar</button><button type="button" class="btn ' + (sv ? '' : 'pri') + '" data-x="sv">' + ic(sv ? 'check' : 'star') + (sv ? 'Salva (tirar)' : 'Salvar para depois') + '</button></div>');
  md.querySelector('[data-x=sv]').onclick = function(){ closeModal(md.parentNode);
    if(sv) tx('Curiosidade tirada das salvas', function(){ del('sav', f.id) });
    else tx('Curiosidade salva', function(){ put('sav', {id:f.id, t:f.t, f:f.f, s:f.s || '', at:today()}) }) };
}
ACT.curOpen = function(b){ curModal(b.dataset.id) };
ACT.curSaved = function(){
  var l = all('sav').sort(function(a, b){ return (b.at || '') < (a.at || '') ? -1 : 1 });
  var md = modal('<h2>Curiosidades salvas</h2>' + (l.length ? '<div class="pn-list">' + l.map(function(s){ return '<button class="pn-ev" data-id="' + esc(s.id) + '"><span class="tm">' + fmtD(s.at, {short:1}) + '</span><span class="grow">' + esc(s.f) + '</span></button>' }).join('') + '</div>' : '<p class="empty">Nada salvo.</p>') + '<div class="acts"><button class="btn ghost" data-close>Fechar</button></div>', {wide:true});
  $$('[data-id]', md).forEach(function(b){ b.onclick = function(){ closeModal(md.parentNode); curModal(b.dataset.id) } });
};
