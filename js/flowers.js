// ===== flores do mês (ilustrações próprias, desenhadas em código) =====
// Cada traço tem pathLength=1 para a animação "desenhar" (stroke-dashoffset 1 → 0) e depois ganhar cor.
var FLNAMES = ['Cravo', 'Violeta', 'Narciso', 'Flor de cerejeira', 'Lírio-do-vale', 'Rosa', 'Esporinha', 'Papoula', 'Áster', 'Cosmos', 'Crisântemo', 'Camélia'];
var FLOWER = (function(){
  var C = {leaf:'#93A28C', leafS:'#3F4F40', stem:'#4D6150', branch:'#6B4A4F',
    rose:['#BA71A2', '#7E2A53'], blush:['#ECD0EC', '#A35E8E'], lav:['#9A6A9A', '#502A50'], butter:['#E8C46F', '#8A6420'],
    coral:['#C9677E', '#7E2A53'], white:['#FFFFFF', '#7A6676'], bronze:['#D6A66A', '#7A5226'], cream:['#F0DDB6', '#8E6F45'], dark:['#502A50', '#2F1A2B']};
  var out, d0, step;
  function n(x){ return Math.round(x * 10) / 10 }
  function P(d, fill, stroke, w, tr, cls){
    out.push('<path pathLength="1" class="dr' + (cls ? ' ' + cls : '') + '" style="--d:@' + d0 + 's" d="' + d + '" fill="' + (fill || 'none') + '" stroke="' + stroke + '" stroke-width="' + (w || 1.1) + '"' + (tr ? ' transform="' + tr + '"' : '') + '/>');
    d0++;
  }
  // formas de pétala, apontando para cima a partir de (0,0)
  function shape(k, L, W){
    L = n(L); W = n(W);
    if(k === 'round') return 'M0 0C' + W + ' ' + n(-L * .15) + ' ' + n(W * 1.1) + ' ' + n(-L * .95) + ' 0 ' + (-L) + 'C' + n(-W * 1.1) + ' ' + n(-L * .95) + ' ' + (-W) + ' ' + n(-L * .15) + ' 0 0Z';
    if(k === 'point') return 'M0 0C' + W + ' ' + n(-L * .3) + ' ' + n(W * .55) + ' ' + n(-L * .8) + ' 0 ' + (-L) + 'C' + n(-W * .55) + ' ' + n(-L * .8) + ' ' + (-W) + ' ' + n(-L * .3) + ' 0 0Z';
    if(k === 'narrow') return 'M0 0C' + W + ' ' + n(-L * .2) + ' ' + W + ' ' + n(-L * .85) + ' 0 ' + (-L) + 'C' + (-W) + ' ' + n(-L * .85) + ' ' + (-W) + ' ' + n(-L * .2) + ' 0 0Z';
    if(k === 'heart') return 'M0 0C' + W + ' ' + n(-L * .25) + ' ' + n(W * 1.1) + ' ' + n(-L * .92) + ' ' + n(W * .4) + ' ' + (-L) + 'C' + n(W * .15) + ' ' + n(-L * 1.01) + ' 0 ' + n(-L * .93) + ' 0 ' + n(-L * .88) + 'C0 ' + n(-L * .93) + ' ' + n(-W * .15) + ' ' + n(-L * 1.01) + ' ' + n(-W * .4) + ' ' + (-L) + 'C' + n(-W * 1.1) + ' ' + n(-L * .92) + ' ' + (-W) + ' ' + n(-L * .25) + ' 0 0Z';
    if(k === 'ruffle'){ var s = 'M0 0C' + W + ' ' + n(-L * .2) + ' ' + W + ' ' + n(-L * .7) + ' ' + n(W * .9) + ' ' + n(-L * .85), z = 5;
      for(var i = 0; i < z; i++){ var x0 = W * .9 - (i + .5) * (W * 1.8 / z), x1 = W * .9 - (i + 1) * (W * 1.8 / z); s += 'L' + n(x0) + ' ' + n(-L * (i % 2 ? .97 : 1.04)) + 'L' + n(x1) + ' ' + n(-L * .88) }
      return s + 'C' + (-W) + ' ' + n(-L * .7) + ' ' + (-W) + ' ' + n(-L * .2) + ' 0 0Z' }
    return '';
  }
  function tr(x, y, a, sy){ return 'translate(' + n(x) + ' ' + n(y) + ')' + (sy && sy !== 1 ? ' scale(1 ' + sy + ')' : '') + ' rotate(' + n(a) + ')' }
  function circ(x, y, r){ return 'M' + n(x - r) + ' ' + n(y) + 'a' + n(r) + ' ' + n(r) + ' 0 1 0 ' + n(2 * r) + ' 0a' + n(r) + ' ' + n(r) + ' 0 1 0 ' + n(-2 * r) + ' 0Z' }
  function petals(x, y, o){
    for(var i = 0; i < o.n; i++){ var a = (o.rot || 0) + i * 360 / o.n, t = tr(x, y, a, o.sy), col = o.col;
      P(shape(o.k, o.L, o.W), col[0], col[1], o.w || 1, t);
      if(o.vein !== false && o.L > 14) P('M0 ' + n(-o.L * .12) + 'Q' + n(o.W * .12) + ' ' + n(-o.L * .45) + ' 0 ' + n(-o.L * .72), null, col[1], .6, t, 'vn');
    }
  }
  function center(x, y, r, col, dots){
    P(circ(x, y, r), col[0], col[1], 1);
    for(var i = 0; i < (dots || 0); i++){ var a = i * 137.5 * Math.PI / 180, rr = r * .75 * Math.sqrt((i + .5) / dots); P(circ(x + Math.cos(a) * rr, y + Math.sin(a) * rr, .7), col[1], col[1], .5) }
  }
  function stamens(x, y, k, len, col, sy){ for(var i = 0; i < k; i++){ var a = (i / k) * Math.PI * 2 + .3, ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len * (sy || 1); P('M' + n(x) + ' ' + n(y) + 'L' + n(ex) + ' ' + n(ey), null, col, .6); P(circ(ex, ey, .9), col, col, .5) } }
  // folha: grupo externo posiciona; o interno (.sw) balança em torno da base da folha
  function leaf(x, y, a, L, W, k){ out.push('<g transform="' + tr(x, y, a) + '"><g class="sw" style="--sd:' + n(4 + (out.length % 5) * .7) + 's">'); P(shape(k || 'point', L, W), C.leaf, C.leafS, 1); P('M0 -2Q' + n(W * .15) + ' ' + n(-L * .5) + ' 0 ' + n(-L * .9), null, C.leafS, .6, null, 'vn'); out.push('</g></g>') }
  function bez(p, t){ var u = 1 - t; return [u*u*u*p[0] + 3*u*u*t*p[2] + 3*u*t*t*p[4] + t*t*t*p[6], u*u*u*p[1] + 3*u*u*t*p[3] + 3*u*t*t*p[5] + t*t*t*p[7]] }
  function stem(d, w, col){ P(d, null, col || C.stem, w || 1.8) }
  function bud(x, y, a, L, col){ var t = tr(x, y, a); P(shape('point', L, L * .38), col[0], col[1], 1, t); P('M0 0C' + n(L * .3) + ' ' + n(-L * .1) + ' ' + n(L * .3) + ' ' + n(-L * .4) + ' ' + n(L * .12) + ' ' + n(-L * .55) + 'M0 0C' + n(-L * .3) + ' ' + n(-L * .1) + ' ' + n(-L * .3) + ' ' + n(-L * .4) + ' ' + n(-L * .12) + ' ' + n(-L * .55), C.leaf, C.leafS, .9, t) }
  function bell(x, y, s){
    P('M' + n(x - s * .55) + ' ' + n(y + s * .55) + 'C' + n(x - s * .7) + ' ' + n(y - s * .2) + ' ' + n(x - s * .4) + ' ' + n(y - s * .45) + ' ' + n(x) + ' ' + n(y - s * .45) + 'C' + n(x + s * .4) + ' ' + n(y - s * .45) + ' ' + n(x + s * .7) + ' ' + n(y - s * .2) + ' ' + n(x + s * .55) + ' ' + n(y + s * .55) + 'L' + n(x + s * .3) + ' ' + n(y + s * .4) + 'L' + n(x + s * .1) + ' ' + n(y + s * .62) + 'L' + n(x - s * .1) + ' ' + n(y + s * .42) + 'L' + n(x - s * .3) + ' ' + n(y + s * .62) + 'Z', C.white[0], C.white[1], 1) }
  var M = [
    function(){ // cravo
      stem('M100 255C101 205 96 150 100 104'); stem('M100 205C118 182 128 158 136 132', 1.4);
      leaf(100, 222, -58, 44, 5, 'narrow'); leaf(100, 186, 52, 40, 5, 'narrow'); leaf(100, 150, -48, 30, 4, 'narrow'); leaf(118, 180, 60, 26, 4, 'narrow');
      bud(136, 132, 18, 22, C.rose);
      P('M93 112L95 96L105 96L107 112Q100 116 93 112Z', C.leaf, C.leafS, 1);
      petals(100, 90, {n:9, k:'ruffle', L:34, W:11, col:C.rose, sy:.78, rot:-80});
      petals(100, 88, {n:7, k:'ruffle', L:25, W:10, col:C.rose, sy:.78, rot:-70});
      petals(100, 86, {n:5, k:'ruffle', L:15, W:8, col:C.rose, sy:.8, rot:-60, vein:false});
    },
    function(){ // violeta
      stem('M100 255C98 215 84 170 70 128'); stem('M100 255C104 200 118 140 126 104'); stem('M104 238C130 214 146 182 152 156', 1.4);
      leaf(96, 250, -40, 44, 20, 'heart'); leaf(106, 250, 38, 48, 22, 'heart'); leaf(100, 252, 4, 40, 18, 'heart');
      [[70, 118, 1], [126, 94, .95], [152, 148, .8]].forEach(function(b){ var s = b[2];
        petals(b[0], b[1], {n:2, k:'heart', L:20 * s, W:10 * s, col:C.lav, rot:-35}); petals(b[0], b[1], {n:2, k:'heart', L:19 * s, W:10 * s, col:C.lav, rot:-125});
        petals(b[0], b[1] + 1, {n:1, k:'heart', L:22 * s, W:11 * s, col:C.lav, rot:180});
        center(b[0], b[1], 2.6 * s, C.butter, 0) });
      bud(96, 150, -30, 14, C.lav);
    },
    function(){ // narciso
      stem('M104 255C103 200 100 150 98 112'); stem('M112 255C116 210 126 180 140 160', 1.4);
      leaf(92, 256, -10, 140, 7, 'narrow'); leaf(108, 256, 9, 128, 6, 'narrow'); leaf(100, 256, -2, 110, 6, 'narrow');
      bud(140, 160, 40, 24, C.butter);
      P('M94 112Q98 106 104 108L102 116Q97 117 94 112Z', C.cream, C.bronze[1], .9);
      petals(98, 92, {n:6, k:'point', L:32, W:12, col:C.butter, sy:.92, rot:0});
      P('M87 90C86 80 90 72 98 72C106 72 110 80 109 90L112 92L108 95L105 92L101 96L98 92L94 96L91 92L88 95L84 92Z', '#F2CF88', C.butter[1], 1);
    },
    function(){ // cerejeira
      P('M24 246C70 206 104 168 176 62', null, C.branch, 3.2); P('M88 186C104 184 122 190 138 204', null, C.branch, 2); P('M126 128C140 120 156 120 170 126', null, C.branch, 1.8); P('M60 216C56 196 58 180 66 164', null, C.branch, 1.8);
      leaf(138, 204, 110, 22, 8); leaf(66, 164, -20, 20, 7); leaf(170, 126, 80, 20, 7);
      [[112, 160, 1, 10], [150, 104, .9, 40], [174, 64, .75, 0], [72, 200, .85, 20], [134, 198, .8, 60], [66, 168, .7, 30]].forEach(function(b){ var s = b[2];
        petals(b[0], b[1], {n:5, k:'heart', L:18 * s, W:10 * s, col:C.blush, rot:b[3]}); stamens(b[0], b[1], 7, 6 * s, '#B5768A'); center(b[0], b[1], 1.8 * s, C.rose, 0) });
      bud(96, 172, -40, 12, C.rose); bud(160, 122, 70, 11, C.rose);
    },
    function(){ // lírio-do-vale
      leaf(96, 256, -16, 150, 24); leaf(110, 256, 14, 140, 20);
      var cv = [104, 255, 104, 175, 122, 112, 168, 80]; stem('M104 255C104 175 122 112 168 80', 1.4);
      [[.5, 11], [.6, 11], [.7, 10.5], [.8, 9.5], [.89, 8], [.97, 6]].forEach(function(b){ var q = bez(cv, b[0]), bx = q[0] + 7, by = q[1] + 15;
        P('M' + n(q[0]) + ' ' + n(q[1]) + 'Q' + n(q[0] + 7) + ' ' + n(q[1]) + ' ' + n(bx) + ' ' + n(by - b[1] * .45), null, C.stem, .9); bell(bx, by, b[1]) });
    },
    function(){ // rosa
      stem('M100 255C98 210 104 160 100 116'); stem('M101 196C120 178 132 160 140 138', 1.4);
      P('M99 222l-5 -3M101 176l5 -3M99 150l-5 -3', null, C.stem, 1);
      leaf(100, 212, -64, 30, 12); leaf(100, 212, -24, 26, 10); leaf(102, 168, 60, 30, 12); leaf(102, 168, 24, 25, 10);
      bud(140, 138, 22, 26, C.rose);
      P('M90 118Q100 108 110 118Q104 124 100 122Q96 124 90 118Z', C.leaf, C.leafS, .9);
      petals(100, 92, {n:5, k:'round', L:36, W:22, col:C.rose, sy:.82, rot:0});
      petals(100, 90, {n:5, k:'round', L:27, W:17, col:C.rose, sy:.82, rot:36});
      petals(100, 88, {n:4, k:'round', L:17, W:12, col:C.rose, sy:.85, rot:15, vein:false});
      P('M100 88c-4 -1 -5 -6 -1 -8c5 -2 9 3 6 8c-3 5 -11 3 -12 -3', null, C.rose[1], 1);
    },
    function(){ // esporinha
      stem('M100 255C101 190 99 110 101 34');
      leaf(100, 244, -58, 40, 5, 'narrow'); leaf(100, 244, 58, 38, 5, 'narrow'); leaf(100, 232, -30, 36, 4, 'narrow'); leaf(100, 232, 32, 34, 4, 'narrow');
      for(var i = 0; i < 7; i++){ var y = 196 - i * 22, s = 1 - i * .1, x = 100 + (i % 2 ? 9 : -9) * s;
        if(i < 6){ petals(x, y, {n:5, k:'round', L:13 * s, W:8 * s, col:C.lav, rot:i * 17}); P('M' + n(x) + ' ' + n(y) + 'C' + n(x + (i % 2 ? 6 : -6)) + ' ' + n(y - 6) + ' ' + n(x + (i % 2 ? 12 : -12)) + ' ' + n(y - 6) + ' ' + n(x + (i % 2 ? 15 : -15)) + ' ' + n(y - 11), null, C.lav[1], 1); center(x, y, 2 * s, C.cream, 0) }
      }
      bud(101, 52, 8, 12, C.lav); bud(95, 66, -24, 10, C.lav); bud(108, 70, 24, 10, C.lav);
    },
    function(){ // papoula
      stem('M100 255C92 210 108 160 100 118'); stem('M100 214C122 200 140 176 142 150C143 140 138 136 134 136', 1.3);
      leaf(98, 236, -50, 36, 11); leaf(100, 226, 46, 34, 10); leaf(102, 182, -40, 26, 8);
      bud(134, 140, 160, 20, [C.leaf, C.leafS]);
      petals(100, 92, {n:4, k:'round', L:36, W:30, col:C.coral, sy:.74, rot:45});
      petals(100, 90, {n:4, k:'round', L:30, W:25, col:C.coral, sy:.76, rot:0});
      center(100, 90, 7, C.dark, 0); stamens(100, 90, 14, 11, '#4A4558', .76);
    },
    function(){ // áster
      stem('M100 255C100 210 90 160 76 118'); stem('M100 255C104 200 118 150 132 96'); stem('M100 200C112 186 140 180 158 166', 1.3);
      leaf(98, 224, -42, 34, 6); leaf(102, 214, 44, 32, 6); leaf(90, 168, -38, 24, 5); leaf(118, 150, 40, 22, 5);
      [[76, 108, 1], [132, 86, .95], [158, 160, .7]].forEach(function(b){ var s = b[2]; petals(b[0], b[1], {n:18, k:'narrow', L:24 * s, W:3.4 * s, col:C.lav, rot:5, vein:false}); center(b[0], b[1], 6 * s, C.butter, 14) });
    },
    function(){ // cosmos
      stem('M100 255C96 200 92 150 84 108'); stem('M100 230C120 200 138 170 146 132', 1.4); stem('M92 160C76 150 64 140 58 124', 1.1);
      P('M98 222l-14 -10m14 10l-6 -16M96 196l14 -12m-14 12l8 -16M90 150l-12 -6M140 160l12 -8m-12 8l6 -14', null, C.leafS, 1);
      petals(84, 98, {n:8, k:'heart', L:30, W:12, col:C.rose, sy:.9, rot:10}); center(84, 98, 5.5, C.butter, 12);
      petals(146, 124, {n:8, k:'heart', L:22, W:9, col:C.blush, sy:.85, rot:0}); center(146, 124, 4.2, C.butter, 9);
      bud(58, 124, -30, 14, C.rose);
    },
    function(){ // crisântemo
      stem('M100 255C102 200 96 150 100 112'); stem('M100 204C82 188 72 168 70 150', 1.3);
      leaf(100, 226, -56, 34, 14); leaf(100, 214, 50, 32, 13); leaf(100, 172, -46, 24, 10); leaf(84, 186, -10, 20, 8);
      bud(70, 150, -20, 16, C.bronze);
      petals(100, 92, {n:16, k:'narrow', L:34, W:4.6, col:C.bronze, sy:.85, rot:0, vein:false});
      petals(100, 90, {n:14, k:'narrow', L:26, W:4.2, col:C.cream, sy:.85, rot:12, vein:false});
      petals(100, 88, {n:10, k:'narrow', L:16, W:3.6, col:C.bronze, sy:.88, rot:6, vein:false});
      center(100, 88, 3.5, C.butter, 0);
    },
    function(){ // camélia
      P('M40 250C70 214 92 170 100 118', null, C.branch, 2.6); P('M74 196C96 190 122 196 142 210', null, C.branch, 1.6);
      leaf(84, 180, -70, 38, 15); leaf(118, 198, 70, 34, 14); leaf(142, 210, 110, 30, 12); leaf(66, 214, -30, 30, 12);
      bud(142, 208, 60, 18, C.blush);
      petals(100, 94, {n:6, k:'round', L:34, W:20, col:C.white, sy:.86, rot:0});
      petals(100, 92, {n:6, k:'round', L:26, W:15, col:C.blush, sy:.86, rot:30});
      petals(100, 90, {n:5, k:'round', L:16, W:10, col:C.blush, sy:.88, rot:10, vein:false});
      stamens(100, 90, 9, 7, '#B39651', .88); center(100, 90, 2.4, C.butter, 0);
    }
  ];
  return function(m, opt){ out = []; d0 = 0; M[((m % 12) + 12) % 12]();
    // o desenho inteiro leva cerca de 2,4 s, não importa quantos traços a flor tenha
    var st = Math.min(.06, 2.4 / Math.max(1, d0)), body = out.join('').replace(/@(\d+)s/g, function(_, i){ return n(i * st) + 's' });
    return '<svg class="fl" viewBox="0 0 200 260" role="img" aria-label="Ilustração: ' + FLNAMES[((m % 12) + 12) % 12] + '"><g>' + body + '</g></svg>' };
})();
