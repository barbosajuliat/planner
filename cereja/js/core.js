// ===== utilidades, dados e contas =====
var $ = function(s, r){ return (r || document).querySelector(s) }, $$ = function(s, r){ return [].slice.call((r || document).querySelectorAll(s)) };
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c] }) }
function norm(s){ return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9%]+/g, ' ').trim() }
function uid(){ return Date.now().toString(36) + Math.random().toString(36).slice(2, 7) }
function num(v){ if(v == null || String(v).trim() === '') return null; var s = String(v).trim(); if(s.indexOf(',') >= 0 || /^[1-9]\d{0,2}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '').replace(',', '.'); var n = +s; return isFinite(n) && n >= 0 ? n : null }
function fmt(n, d){ return n == null ? '–' : (+n).toLocaleString('pt-BR', {maximumFractionDigits:d || 0}) }
function inp(n){ return n == null ? '' : String(Math.round(n * 100) / 100).replace('.', ',') }
function ymd(d){ return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2) }
function pd(s){ var a = s.split('-'); return new Date(+a[0], a[1] - 1, +a[2], 12) }
function today(){ return ymd(new Date()) }
function addD(s, n){ var d = pd(s); d.setDate(d.getDate() + n); return ymd(d) }
function dLabel(s, o){ return pd(s).toLocaleDateString('pt-BR', o) }
function dName(s){ return s === today() ? 'Hoje' : s === addD(today(), -1) ? 'Ontem' : s === addD(today(), 1) ? 'Amanhã' : dLabel(s, {weekday:'long', day:'numeric', month:'short'}).replace(/^./, function(c){ return c.toUpperCase() }) }
function isDate(s){ return /^\d{4}-\d\d-\d\d$/.test(s || '') }

var IC = {
  fast:'<path d="M13 3 5 14h6l-1 7 8-11h-6Z"/>',
  hoje:'<path d="M12 21c-4.500 0-7-3-7-6.500C5 11 7.500 9.500 12 11c4.500-1.500 7 0 7 3.500S16.500 21 12 21Z"/><path d="M12 11c0-4 1.500-6.500 5-8"/>',
  evol:'<path d="M4 20h16M6 16v-4M12 16V6M18 16v-7"/>', plus:'<path d="M12 5v14M5 12h14"/>',
  rec:'<path d="M5 10h14l-1 8a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2ZM3 10h18M9 6c0-1 1-1 1-2M14 6c0-1 1-1 1-2"/>',
  meta:'<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="3.500"/>',
  x:'<path d="m6 6 12 12M18 6 6 18"/>', left:'<path d="m14 6-6 6 6 6"/>', right:'<path d="m10 6 6 6-6 6"/>', dots:'<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3"/>',
  find:'<circle cx="11" cy="11" r="6"/><path d="m16 16 4 4"/>', code:'<path d="M4 8V5h3M17 5h3v3M20 16v3h-3M7 19H4v-3M8 9v6M11 9v6M13.500 9v6M16 9v6"/>',
  star:'<path d="m12 4 2.500 5 5.500.800-4 3.900.900 5.500L12 16.600l-4.900 2.600.900-5.500-4-3.900 5.500-.800Z"/>',
  copy:'<rect x="8" y="8" width="12" height="12" rx="2.500"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>', edit:'<path d="m5 19 1-4L16 5l3 3L9 18Z"/>', trash:'<path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13"/>', move:'<path d="M4 9h14l-3-3M20 15H6l3 3"/>', save:'<path d="M6 4h12v16l-6-4-6 4Z"/>', undo:'<path d="M8 5 4 9l4 4M4 9h10a5 5 0 0 1 0 10h-3"/>', down:'<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>', upl:'<path d="M12 16V5M7 9l5-5 5 5M5 20h14"/>', globe:'<circle cx="12" cy="12" r="8.500"/><path d="M3.500 12h17M12 3.500c5 5 5 12 0 17M12 3.500c-5 5-5 12 0 17"/>'
};
function ic(n, on){ return '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"' + (on ? ' style="fill:currentColor"' : '') + '>' + IC[n] + '</svg>' }

var MEALS = [['cafe','Café da manhã'],['almoco','Almoço'],['lanche','Lanche'],['jantar','Jantar']];
var ALLM = [['dia','Dia todo']].concat(MEALS); // 'dia': total lançado de uma vez, sem separar por refeição
function mealName(m){ return (ALLM.filter(function(x){ return x[0] === m })[0] || MEALS[0])[1] }
function mealNow(){ var h = new Date().getHours(); return h >= 4 && h < 11 ? 'cafe' : h >= 11 && h < 15 ? 'almoco' : h >= 15 && h < 18 ? 'lanche' : 'jantar' }

// nutrientes por 100 g: k kcal, p proteína, c carboidrato, f gordura, fi fibra, su açúcar (g), na sódio (mg)
var NK = ['k','p','c','f','fi','su','na'];
var KEY = 'cereja:v1', DB;
function fresh(){ return {v:1, profile:null, goals:[], days:{}, foods:[], fav:[], use:{}, recipes:[], saved:[], body:[]} }
function isObj(o){ return !!o && typeof o === 'object' && !Array.isArray(o) }
function clean(o){
  var f = fresh(); if(!isObj(o)) return f;
  Object.keys(f).forEach(function(k){ if(o[k] != null && Array.isArray(o[k]) === Array.isArray(f[k]) && typeof o[k] === (k === 'v' ? 'number' : 'object')) f[k] = o[k] });
  Object.keys(f.days).forEach(function(d){ var x = f.days[d]; if(!isDate(d) || !isObj(x)){ delete f.days[d]; return } x.items = (Array.isArray(x.items) ? x.items : []).filter(function(i){ return isObj(i) && isObj(i.n) && i.g > 0 }); x.ex = (Array.isArray(x.ex) ? x.ex : []).filter(isObj); x.water = +x.water || 0 });
  f.foods = f.foods.filter(function(x){ return isObj(x) && isObj(x.n) }); f.recipes = f.recipes.filter(function(x){ return isObj(x) && Array.isArray(x.ings) }); f.saved = f.saved.filter(function(x){ return isObj(x) && Array.isArray(x.items) });
  f.goals = f.goals.filter(function(x){ return isObj(x) && isDate(x.from) && x.k > 0 }); f.body = f.body.filter(function(x){ return isObj(x) && isDate(x.d) });
  return f;
}
function load(){ try{ DB = clean(JSON.parse(localStorage.getItem(KEY))) }catch(e){ DB = fresh() } }
function save(){ try{ localStorage.setItem(KEY, JSON.stringify(DB)); return true }catch(e){ toast('Não consegui salvar: o espaço do navegador acabou. Exporte um backup em Metas.'); return false } }
load();
function day(d, make){ var x = DB.days[d]; if(!x){ x = {items:[], water:0, ex:[]}; if(make) DB.days[d] = x } return x }
// executa uma mudança, salva, redesenha e oferece desfazer
function change(msg, fn, undo){ var prev = undo ? JSON.stringify(DB) : null; fn(); save(); render(); if(msg) toast(msg, prev && function(){ DB = clean(JSON.parse(prev)); save(); render() }) }
addEventListener('storage', function(e){ if(e.key === KEY){ load(); render() } });

// ===== alimentos =====
var BASE = FOODS.map(function(r){ var o = {id:'t' + r[0], name:r[1], cat:r[2], n:{k:r[3], p:r[4], c:r[5], f:r[6], fi:r[7], su:r[8], na:r[9]}, ps:r[11], raw:r[12], src:r[0] > 1000 ? 'Valor médio aproximado' : 'Tabela TACO', liq:r[2] === 'bebida'}; o.q = norm(r[1]); o.qa = o.q + ' ' + norm(r[10]); return o });
// os mais comuns do dia a dia sobem na busca
var TOP = {}; 't3 t561 t567 t410 t408 t488 t490 t1031 t53 t52 t140 t182 t179 t1001 t1003 t377 t326 t91 t88 t129 t222 t226 t239 t163 t448 t463 t461 t471 t7 t260 t261 t1004 t1005 t157 t78 t317 t1029'.split(' ').forEach(function(i){ TOP[i] = 1 });
var BYID = {}; BASE.forEach(function(f){ BYID[f.id] = f });
function sumN(list){ var t = {miss:{}}; NK.forEach(function(k){ t[k] = 0; t.miss[k] = 0 }); list.forEach(function(i){ NK.forEach(function(k){ if(i.n[k] == null) t.miss[k]++; else t[k] += i.n[k] * i.g / 100 }) }); return t }
function recipeFood(r){
  var s = sumN(r.ings), raw = r.ings.reduce(function(a, i){ return a + i.g }, 0), w = r.w || raw || 1, n = {};
  NK.forEach(function(k){ n[k] = s.miss[k] && !s[k] ? null : s[k] / w * 100 });
  return {id:'r' + r.id, name:r.name, n:n, ps:[['1 porção', Math.round(w / (r.y || 1) * 10) / 10]], src:'Minha receita', recipe:r};
}
function mine(){ return DB.foods.map(function(f){ return {id:f.id, name:f.name, brand:f.brand, n:f.n, ps:f.ps || [], src:f.src || 'Meu alimento', code:f.code, own:f, liq:f.liq} }) }
function allOwn(){ return DB.recipes.map(recipeFood).concat(mine()) }
function food(id){ return BYID[id] || allOwn().filter(function(f){ return f.id === id })[0] }
function portions(f){ var u = f.liq ? ' ml' : ' g'; return (f.ps || []).concat([['100' + u, 100], [f.liq ? 'ml' : 'gramas', 1]]) }
function search(q){
  var t = norm(q).split(' ').filter(Boolean), out = []; if(!t.length) return out;
  function add(f, name, all, bonus){
    var pad = ' ' + all, words = name.split(' '); if(!t.every(function(x){ return pad.indexOf(' ' + x) >= 0 || (x.length > 3 && pad.indexOf(x) >= 0) })) return;
    var s = bonus + (name.indexOf(t.join(' ')) === 0 ? 40 : 0) + t.reduce(function(a, x){ return a + (words.indexOf(x) >= 0 ? 12 : (' ' + name).indexOf(' ' + x) >= 0 ? 7 : 0) }, 0) + ((f.ps || []).length ? 14 : 0) - (f.raw ? 12 : 0) + (TOP[f.id] ? 45 : 0) - words.length + Math.min(20, ((DB.use[f.id] || {}).c || 0) * 4) + (DB.fav.indexOf(f.id) >= 0 ? 15 : 0);
    out.push([s, f]);
  }
  allOwn().forEach(function(f){ var n = norm(f.name); add(f, n, n + ' ' + norm(f.brand), 25) });
  BASE.forEach(function(f){ add(f, f.q, f.qa, 0) });
  return out.sort(function(a, b){ return b[0] - a[0] }).slice(0, 60).map(function(x){ return x[1] });
}
function recents(){ return Object.keys(DB.use).sort(function(a, b){ return DB.use[b].t - DB.use[a].t }).map(food).filter(Boolean).slice(0, 40) }
function used(id, g, l, q){ var u = DB.use[id] || {c:0}; DB.use[id] = {c:u.c + 1, t:Date.now(), g:g, l:l, q:q} }
function qtyText(i){ if(i.qk) return i.n.p == null && i.n.c == null && i.n.f == null ? 'Só calorias' : [['P','p'],['C','c'],['G','f']].filter(function(m){ return i.n[m[1]] != null }).map(function(m){ return m[0] + ' ' + fmt(i.n[m[1]], 1) }).join(' · ') + ' g'; var u = i.liq ? ' ml' : ' g', g = fmt(i.g, 1) + u; if(!i.l || i.l === 'gramas' || i.l === 'ml' || /^100 /.test(i.l)) return g; return (i.q === 1 ? i.l : /^1 /.test(i.l) ? fmt(i.q, 2) + ' × ' + i.l.slice(2) : fmt(i.q, 2) + ' × ' + i.l.toLowerCase()) + ' (' + g + ')' }
function mkItem(f, meal, g, l, q){ var n = {}; NK.forEach(function(k){ n[k] = f.n[k] == null ? null : Math.round(f.n[k] * 100) / 100 }); return {id:uid(), fid:f.id, name:f.name, meal:meal, g:g, l:l, q:q, n:n, liq:f.liq ? 1 : 0} }

// ===== metas =====
function goalFor(d){ var g = null; DB.goals.forEach(function(x){ if(x.from <= d && (!g || x.from >= g.from)) g = x }); return g || DB.goals.slice().sort(function(a, b){ return a.from < b.from ? -1 : 1 })[0] || null }
function setGoal(g){ var t = today(); g.from = t; DB.goals = DB.goals.filter(function(x){ return x.from !== t }); DB.goals.push(g) }
function age(b){ var n = new Date(), d = pd(b), a = n.getFullYear() - d.getFullYear(); if(n.getMonth() < d.getMonth() || (n.getMonth() === d.getMonth() && n.getDate() < d.getDate())) a--; return a }
var ACTS = [[1.2,'Quase nenhuma','Sentada a maior parte do dia'],[1.375,'Leve','Exercício 1 a 3 vezes por semana'],[1.55,'Moderada','Exercício 3 a 5 vezes por semana'],[1.725,'Alta','Exercício 6 a 7 vezes por semana']];
var AIMS = [['perder','Perder peso'],['manter','Manter o peso'],['ganhar','Ganhar massa']];
// 18 anos ou mais: Mifflin-St Jeor × atividade. 14 a 17 anos: equações EER (IOM, 2005), sempre para manutenção.
function calc(p){
  var a = age(p.birth), h = p.h, w = p.w, fem = p.sex === 'f', ai = Math.max(0, [1.2,1.375,1.55,1.725].indexOf(+p.act)), aim = p.aim, notes = [], tdee, bmr = 0;
  if(a < 14) return {err:'A estimativa automática vale a partir dos 14 anos. Antes disso, a meta deve vir de um pediatra ou nutricionista.'};
  if(a < 18){
    var m = h / 100, pa = (fem ? [1,1.16,1.31,1.56] : [1,1.13,1.26,1.42])[ai];
    tdee = fem ? 135.3 - 30.8 * a + pa * (10 * w + 934 * m) + 25 : 88.5 - 61.9 * a + pa * (26.7 * w + 903 * m) + 25;
    if(aim !== 'manter') notes.push('Antes dos 18 anos o corpo ainda está em fase de crescimento, então a sugestão é a energia para manter. Para mudar o peso, converse com um nutricionista.'); aim = 'manter';
  } else { bmr = 10 * w + 6.25 * h - 5 * a + (fem ? -161 : 5); tdee = bmr * [1.2,1.375,1.55,1.725][ai] }
  if(aim === 'perder' && w / Math.pow(h / 100, 2) < 18.5){ aim = 'manter'; notes.push('Seu peso já está abaixo da faixa de referência para a altura, então a sugestão é a energia para manter. Vale conversar com um nutricionista.') }
  var k = aim === 'perder' ? tdee * .85 : aim === 'ganhar' ? tdee * 1.1 : tdee;
  if(aim === 'perder' && k < bmr){ k = bmr; notes.push('A sugestão não desce abaixo do gasto do seu corpo em repouso.') }
  k = Math.round(k / 10) * 10;
  var pr = Math.round(Math.min(w * (aim === 'manter' ? 1.4 : 1.8), k * .3 / 4)), f = Math.round(k * .3 / 9), c = Math.round((k - pr * 4 - f * 9) / 4);
  return {k:k, p:pr, c:c, f:f, fi:25, na:2000, water:Math.min(3500, Math.round(w * 35 / 100) * 100), tdee:Math.round(tdee), notes:notes};
}
function lastW(){ var b = DB.body.filter(function(x){ return x.w }).sort(function(a, b){ return a.d < b.d ? 1 : -1 })[0]; return b ? b.w : DB.profile && DB.profile.w }
var EXS = [['Caminhada leve',3],['Caminhada rápida',4.3],['Corrida leve',8.3],['Corrida forte',11],['Musculação',5],['Bicicleta',7],['Natação',6],['Dança',5.5],['Pilates',3],['Ioga',2.5],['Funcional ou HIIT',8],['Futebol',7],['Vôlei',4],['Elíptico',5],['Outro',4]];
