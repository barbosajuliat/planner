// ===== navegação e inicialização =====
var NAV = [
  {r:'painel', n:'Painel', i:'home', f:renderPainel},
  {r:'agenda', n:'Agenda', i:'cal', f:renderAgenda},
  {r:'rotina', n:'Rotina', i:'clock', f:renderRoutine},
  {r:'habitos', n:'Hábitos', i:'habit', f:renderHabits},
  {r:'leitura', n:'Leitura', i:'book', f:renderReading},
  {r:'financas', n:'Finanças', i:'tag', f:renderFinancas},
  {r:'beleza', n:'Penteadeira', i:'spark', f:renderBeleza},
  {r:'album', n:'Álbum de fotos', i:'star', f:renderAlbum},
  /* diário escondido (dados guardados): {r:'diario', n:'Diário', i:'pen', f:renderJournal} */
];
function route(){ var h = location.hash.replace('#', ''); return NAV.some(function(x){ return x.r === h }) ? h : 'painel' }
function navHtml(){ if(!$('#nav')) return;
  var r = route(), due = 0;
  $('#nav').innerHTML = NAV.map(function(x){ return '<a class="nav' + (x.r === r ? ' on' : '') + '" href="#' + x.r + '" title="' + x.n + '">' + ic(x.i) + '<span class="lb">' + x.n + '</span>' + (x.r === 'curiosidades' && due ? '<span class="bd">' + due + '</span>' : '') + '</a>' }).join('');
  var main = ['hoje','agenda','rotina','habitos'], more = NAV.filter(function(x){ return main.indexOf(x.r) < 0 });
  $('#bnav').innerHTML = NAV.filter(function(x){ return main.indexOf(x.r) >= 0 }).map(function(x){ return '<button class="' + (x.r === r ? 'on' : '') + '" data-act="go" data-r="' + x.r + '">' + ic(x.i) + x.n + '</button>' }).join('') + '<button class="' + (main.indexOf(r) < 0 ? 'on' : '') + '" data-act="moreNav">' + ic('more') + 'Mais' + (due ? ' (' + due + ')' : '') + '</button>';
}
function renderView(){
  var r = route(), nav = NAV.filter(function(x){ return x.r === r })[0], v = $('#view');
  navHtml();
  var top = $('#top'); top.hidden = r === 'painel'; if(r !== 'painel') top.innerHTML = topHtml(nav); document.body.dataset.r = r;
  if(!anyLoaded()){ v.className = 'view'; v.innerHTML = '<p class="muted">Carregando seus dados…</p>'; return }
  var keep = v.scrollTop, same = v.dataset.r === r;
  v.className = 'view' + (r === 'painel' ? ' pnv' : '') + (same ? '' : ' enter'); v.dataset.r = r;
  try{ nav.f(v) }catch(e){ console.error(e); v.innerHTML = '<div class="card"><p>Algo deu errado ao mostrar esta seção.</p><pre class="small">' + esc(e.message) + '</pre></div>' }
  applyFilters(v);
  if(same) v.scrollTop = keep;
}
// filtros de busca que só escondem itens (sem redesenhar a tela)
var FLT = {};
function applyFilters(root){
  $$('[data-flt]', root).forEach(function(el){ var k = el.dataset.flt + ':' + (el.dataset.fk || 'q'); if(FLT[k] != null && el.value !== FLT[k] && document.activeElement !== el) el.value = FLT[k] });
  $$('[data-fbox]', root).forEach(function(box){
    var name = box.dataset.fbox, q = (FLT[name + ':q'] || '').trim().toLowerCase(), sub = FLT[name + ':sub'] || '', n = 0, items = $$('[data-fs]', box);
    items.forEach(function(it){ var ok = (!q || it.dataset.fs.indexOf(q) >= 0) && (!sub || it.dataset.fsub === sub); it.hidden = !ok; if(ok) n++ });
    var none = box.querySelector('[data-fnone]'); if(none) none.hidden = !(items.length && !n && (q || sub));
  });
}
function onFilter(e){ var el = e.target.closest && e.target.closest('[data-flt]'); if(!el) return; FLT[el.dataset.flt + ':' + (el.dataset.fk || 'q')] = el.value; applyFilters($('#view')) }
document.addEventListener('input', onFilter); document.addEventListener('change', onFilter);
addEventListener('hashchange', function(){ $('#view').scrollTop = 0; renderView() });
var rzT; addEventListener('resize', function(){ clearTimeout(rzT); rzT = setTimeout(function(){ if(!MODALS.length) scheduleRender() }, 200) });

// delegação de eventos
document.addEventListener('click', function(e){
  var b = e.target.closest('[data-act]'); if(!b) return;
  var f = ACT[b.dataset.act]; if(!f) return;
  if(b.tagName === 'A') return; e.preventDefault(); f(b, e);
});
document.addEventListener('change', function(e){ var el = e.target.closest('[data-chg]'); if(el && CHG[el.dataset.chg]) CHG[el.dataset.chg](el, e) });
document.addEventListener('input', function(e){ var el = e.target.closest('[data-inp]'); if(el) saveText(el.dataset.inp, el.dataset.id, el.dataset.inp === 'note' ? {} : {}, el.dataset.f, el.value) });
document.addEventListener('submit', function(e){ var f = e.target.closest('[data-form]'); if(f){ e.preventDefault(); CHG[f.dataset.form](f) } });

ACT.go = function(b){ location.hash = b.dataset.r };
ACT.undo = function(){ undo() };
ACT.moreNav = function(){
  var md = modal('<h2>Mais</h2><div class="list">' + NAV.slice(4).map(function(x){ return '<a class="nav" href="#' + x.r + '" data-close>' + ic(x.i) + '<span>' + x.n + '</span></a>' }).join('') + '<button class="nav" data-close data-act="settings">' + ic('more') + '<span>Configurações</span></button></div>', {nofocus:true});
  $$('a', md).forEach(function(a){ a.onclick = function(){ closeModal(md.parentNode) } });
};
// agenda
ACT.plNav = function(b){ var n = +b.dataset.n, v = plView(); PL.date = v === 'mes' ? addM(PL.date, n) : addD(PL.date, (v === 'semana' ? 7 : 1) * n); scheduleRender(true) };
ACT.plToday = function(){ PL.date = today(); PL.scroll = null; scheduleRender(true) };
ACT.plView = function(b){ PL.view = b.dataset.v; PREF.view = b.dataset.v; savePref(); scheduleRender(true) };
ACT.plGoDay = function(b){ PL.date = b.dataset.d; PL.view = 'dia'; scheduleRender(true) };
ACT.plFilter = function(){ filterModal() };
ACT.catMgr = function(){ catManager(function(){ scheduleRender(true) }) };

// ===== configurações e backup =====
ACT.settings = function(){
  var c = cfg(), ws = c.weekStart == null ? 1 : c.weekStart;
  var md = modal('<h2>Configurações</h2><form>' +
    '<h3 style="font-size:18px">Provas</h3><div class="f2"><label class="f">Vestibular UFU<input type="date" name="ufu" value="' + esc(c.ufu || '2027-04-04') + '"></label><label class="f">ENEM 2027<input type="date" name="enem" value="' + esc(c.enem || '') + '"></label></div><label class="row small" style="gap:8px"><input type="checkbox" name="enemTbc"' + (c.enem ? (c.enemTbc ? ' checked' : '') : ' checked') + '> Data do ENEM ainda a confirmar</label>' +
    '<h3 style="font-size:18px;margin-top:8px">Semana</h3><div class="seg" data-ws><button type="button" data-v="1" class="' + (ws === 1 ? 'on' : '') + '">Começa na segunda</button><button type="button" data-v="0" class="' + (ws === 0 ? 'on' : '') + '">Começa no domingo</button></div>' +
    '<h3 style="font-size:18px;margin-top:8px">Organização</h3><div class="row"><button type="button" class="btn sm" data-x="cats">' + ic('tag') + 'Categorias da agenda</button><button type="button" class="btn sm" data-x="subj">' + ic('study') + 'Matérias</button></div>' +
    '<h3 style="font-size:18px;margin-top:8px">Cópia de segurança</h3><p class="small muted" style="margin:0">Seus dados ficam salvos só neste aparelho. Faça backup de vez em quando para não perder nada e para levar seus dados a outro aparelho.' + (lsGet('mps:lastBackup', null) ? ' Último backup: ' + fmtD(lsGet('mps:lastBackup'), {year:1}) + '.' : ' Você ainda não fez nenhum backup.') + ' O backup baixa um arquivo com tudo; importar junta o arquivo com o que já existe.</p><div class="row"><button type="button" class="btn sm" data-x="exp">' + ic('down') + 'Exportar backup</button><label class="btn sm" style="cursor:pointer">' + ic('up') + 'Importar backup<input type="file" accept=".json,application/json" data-x="imp" style="display:none"></label></div>' +
    gSettingsHtml() +
    '<p class="small muted" style="margin:6px 0 0">Versão 6.5 · metas mensais, retrospectiva e cores nas finanças</p>' +
    '<div class="acts"><button type="button" class="btn ghost" data-close>Cancelar</button><button class="btn pri">Salvar</button></div></form>');
  var wsv = ws; $$('[data-ws] button', md).forEach(function(b){ b.onclick = function(){ wsv = +b.dataset.v; $$('[data-ws] button', md).forEach(function(x){ x.classList.toggle('on', x === b) }) } });
  gBindSettings(md);
  md.querySelector('[data-x=cats]').onclick = function(){ catManager() };
  md.querySelector('[data-x=subj]').onclick = function(){ subjManager() };
  md.querySelector('[data-x=exp]').onclick = exportBackup;
  md.querySelector('[data-x=imp]').onchange = function(e){ var f = e.target.files[0]; if(f) importBackup(f); e.target.value = '' };
  md.querySelector('form').onsubmit = function(e){ e.preventDefault(); setCfg({ufu:fv(md, 'ufu') || '2027-04-04', enem:fv(md, 'enem') || null, enemTbc:fv(md, 'enemTbc'), weekStart:wsv}, 'Configurações salvas'); closeModal(md.parentNode) };
};
function backupJson(){ var o = {app:'my-personal-space', v:1, exported:new Date().toISOString(), data:{}}; KINDS.forEach(function(k){ o.data[k] = all(k) }); return JSON.stringify(o, null, 1) }
async function exportBackup(){
  var json = backupJson(), name = 'my-personal-space-backup-' + today() + '.json';
  try{
    var dl = window.claude && window.claude.use ? await window.claude.use('downloads') : null;
    if(dl){ await dl.save({filename:name, data:json, mimeType:'application/json'}); toast('Backup exportado'); return }
  }catch(e){ if(e && e.code === 'declined'){ return } }
  try{ var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([json], {type:'application/json'})); a.download = name; document.body.appendChild(a); a.click(); a.remove(); lsSet('mps:lastBackup', today()); toast('Backup baixado: ' + name); return }catch(e){}
  var md = modal('<h2>Backup</h2><p class="small muted" style="margin-top:-6px">Se o download não começou, copie o texto abaixo e guarde num arquivo .json.</p><textarea readonly style="min-height:200px;font-size:12px">' + esc(json) + '</textarea><div class="acts"><button type="button" class="btn" data-cp>Copiar</button><button type="button" class="btn pri" data-close>Fechar</button></div>', {nofocus:true});
  md.querySelector('[data-cp]').onclick = function(){ navigator.clipboard.writeText(json).then(function(){ toast('Copiado') }, function(){ md.querySelector('textarea').select() }) };
}
function importBackup(file){
  var r = new FileReader();
  r.onload = async function(){
    var o; try{ o = JSON.parse(r.result) }catch(e){ toast('Arquivo inválido'); return }
    if(!o || o.app !== 'my-personal-space' || !o.data){ toast('Este arquivo não é um backup do Planner'); return }
    var n = 0; KINDS.forEach(function(k){ n += (o.data[k] || []).length });
    var ok = await ask('Importar backup?', 'O arquivo tem ' + n + ' itens de ' + (o.exported || '').slice(0, 10) + '. Itens iguais serão substituídos pela versão do arquivo; o resto é mantido. Dá para desfazer.', [{label:'Importar', value:true, cls:'pri'}]);
    if(!ok) return;
    tx('Backup importado (' + n + ' itens)', function(){ KINDS.forEach(function(k){ (o.data[k] || []).forEach(function(it){ if(!it || !it.id) return; if(k === 'cfg' && it.id === 'main'){ var c = Object.assign({}, cfg()); Object.keys(it).forEach(function(x){ if(x !== 'fin') c[x] = it[x] }); if(it.fin) c.fin = Object.assign({}, c.fin || {}, it.fin); put('cfg', c) } else put(k, it) }) }) });
    MODALS.slice().forEach(function(m){ closeModal(m) });
  };
  r.readAsText(file);
}

// hot reload: guarda estado de navegação
try{ if(window.claude && window.claude.hot){ window.claude.hot.snapshot(function(){ return {pl:{date:PL.date, view:PL.view}, st:ST, jr:{tab:JR.tab, sel:JR.sel}} }) } }catch(e){}
function boot(d){ d = d || {}; if(d.pl){ PL.date = d.pl.date || PL.date; PL.view = d.pl.view || null } if(d.st) Object.assign(ST, d.st); if(d.jr) Object.assign(JR, d.jr); renderView(); initStore() }
try{ if(window.claude && window.claude.hot && window.claude.hot.ready) window.claude.hot.ready(boot); else boot(window.claude && window.claude.hot && window.claude.hot.data) }catch(e){ boot() }
// atualiza "agora" e o dia a cada minuto
var lastDay = today(); setInterval(function(){ if(today() !== lastDay){ lastDay = today(); scheduleRender() } else if(route() === 'painel' && !MODALS.length && new Date().getMinutes() % 5 === 0){ scheduleRender() } else if(route() === 'agenda' && !DRAG){ var n = $('.now'); if(n){ var d = new Date(); n.style.top = ((d.getHours() * 60 + d.getMinutes()) / 60 * 48) + 'px' } } }, 60000);
