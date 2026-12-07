var cfg = {max: 1, acc: 1};
try { var s = JSON.parse(localStorage.getItem('dados-cfg')); if (s) cfg = s; } catch (e) {}
var names = [], type = null, g = null, view = 'hub', anim = null, busy = false;
var NAMES = {max: 'Mayor número', acc: 'Mayor acumulado'};
var COLORS = ['#5b6ee1', '#d6457a', '#2e9e7a', '#e08a1e', '#8a54c7', '#2b8fd1'];
var PIPS = {1:[5],2:[1,9],3:[1,5,9],4:[1,3,7,9],5:[1,3,5,7,9],6:[1,3,4,6,7,9]};

var SIZES = ['clamp(110px,36vw,150px)', 'clamp(84px,27vw,120px)', 'clamp(70px,22vw,100px)', 'clamp(60px,19vw,84px)', 'clamp(52px,16vw,72px)'];
var ac = null, muted = false;
try { muted = localStorage.getItem('dados-mute') === '1'; } catch (e) {}
document.getElementById('snd').textContent = muted ? '🔇' : '🔊';
function toggleSound(){
  muted = !muted;
  document.getElementById('snd').textContent = muted ? '🔇' : '🔊';
  try { localStorage.setItem('dados-mute', muted ? '1' : '0'); } catch (e) {}
}
function click(at, vol, freq){
  var len = Math.floor(ac.sampleRate * 0.04), buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
  for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
  var src = ac.createBufferSource(), f = ac.createBiquadFilter(), gn = ac.createGain();
  src.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq; gn.gain.value = vol;
  src.connect(f); f.connect(gn); gn.connect(ac.destination); src.start(at);
}
function sound(kind){
  if (muted) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
    var now = ac.currentTime;
    if (kind === 'roll') {
      for (var i = 0; i < 14; i++) click(now + i * 0.08 + Math.random() * 0.02, 0.3 + Math.random() * 0.3, 1500 + Math.random() * 2500);
    } else if (kind === 'tick') {
      click(now, 0.25, 2600);
    } else {
      var o = ac.createOscillator(), gn = ac.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(180, now);
      o.frequency.exponentialRampToValueAtTime(60, now + 0.15);
      gn.gain.setValueAtTime(0.5, now);
      gn.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      o.connect(gn); gn.connect(ac.destination); o.start(now); o.stop(now + 0.2);
      click(now, 0.6, 1200);
    }
  } catch (e) {}
}
var DEMO = ['Nombre 1', 'Premio 2', 'Nombre 3', 'Premio 4', 'Nombre 5', 'Premio 6'];
var R = {items: [], rot: 0, spin: false, winner: null};
try { var si = JSON.parse(localStorage.getItem('dados-ruleta')); if (Array.isArray(si)) R.items = si.filter(function(x){ return typeof x === 'string'; }); } catch (e) {}
function saveR(){ try { localStorage.setItem('dados-ruleta', JSON.stringify(R.items)); } catch (e) {} }
function cssv(n){ return getComputedStyle(document.documentElement).getPropertyValue(n).trim() || '#888'; }

function addItem(){
  var n = document.getElementById('rname').value.trim();
  if (n) { R.items.push(n); R.winner = null; saveR(); }
  render();
  document.getElementById('rname').focus();
}
function delItem(i){ if (R.spin) return; R.items.splice(i, 1); R.winner = null; saveR(); render(); }
function clearItems(){ if (R.spin || !R.items.length) return; R.items = []; R.winner = null; saveR(); render(); }

function pointerIndex(){
  var n = R.items.length, full = 2 * Math.PI;
  var a = ((-Math.PI / 2 - R.rot) % full + full) % full;
  return Math.floor(a / (full / n)) % n;
}

function drawWheel(){
  var cv = document.getElementById('wheel');
  if (!cv) return;
  var c = cv.getContext('2d'), S = cv.width, r = S / 2 - 8;
  var demo = !R.items.length, items = demo ? DEMO : R.items, n = items.length;
  c.clearRect(0, 0, S, S);
  c.save();
  c.translate(S / 2, S / 2);
  if (demo) c.globalAlpha = 0.45;
  {
    var step = 2 * Math.PI / n;
    for (var i = 0; i < n; i++) {
      var ci = i % COLORS.length;
      if (n > 1 && i === n - 1 && ci === 0) ci = 3;
      c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r, R.rot + i * step, R.rot + (i + 1) * step); c.closePath();
      c.fillStyle = COLORS[ci]; c.fill();
      c.strokeStyle = '#fff'; c.lineWidth = n > 40 ? 1 : 3; c.stroke();
      var t = items[i], label = t.length > 16 ? t.slice(0, 15) + '…' : t;
      var fs = Math.min(34, r * 0.6 * step * 0.7, (r * 0.75) / (label.length * 0.62));
      if (fs >= 10) {
        c.save();
        c.rotate(R.rot + (i + 0.5) * step);
        c.fillStyle = '#fff'; c.font = 'bold ' + fs + 'px Roboto,sans-serif'; c.textAlign = 'right'; c.textBaseline = 'middle';
        c.fillText(label, r - 22, 0);
        c.restore();
      }
    }
  }
  c.globalAlpha = 1;
  c.beginPath(); c.arc(0, 0, r * 0.12, 0, 7); c.fillStyle = cssv('--surface'); c.fill();
  c.lineWidth = 4; c.strokeStyle = cssv('--primary'); c.stroke();
  c.restore();
}

function spin(){
  if (R.spin || R.items.length < 2) return;
  R.spin = true; R.winner = null;
  render();
  var start = R.rot, full = 2 * Math.PI, total = (5 + Math.random() * 3) * full + Math.random() * full;
  var dur = 4500, t0 = null, lastI = -1, lastT = 0;
  function frame(ts){
    if (t0 === null) t0 = ts;
    var p = Math.min((ts - t0) / dur, 1), e = 1 - Math.pow(1 - p, 3);
    R.rot = start + total * e;
    var idx = pointerIndex();
    if (idx !== lastI) { lastI = idx; if (ts - lastT > 60) { lastT = ts; sound('tick'); } }
    drawWheel();
    if (p < 1) requestAnimationFrame(frame); else finish();
  }
  requestAnimationFrame(frame);
}
function finish(){
  R.rot = R.rot % (2 * Math.PI);
  R.spin = false;
  R.winner = R.items[pointerIndex()];
  sound('land');
  render();
}

function rouletteHTML(){
  var d = R.spin ? ' disabled' : '', n = R.items.length;
  var h = '<div class="card"><h3>🎡 Ruleta</h3><p class="muted">Agrega nombres o premios sin límite. La ruleta se actualiza al instante.</p>' +
    '<div class="row"><input id="rname" placeholder="Nombre o premio" maxlength="30"' + d + ' onkeydown="if(event.key===\'Enter\')addItem()"><button class="btn"' + d + ' onclick="addItem()">Agregar</button></div></div>';
  h += '<div class="card"><div class="wheel-wrap"><div class="pointer"></div><canvas id="wheel" width="720" height="720"></canvas></div>';
  if (R.winner !== null) h += '<div class="win"><div class="tr">🏆</div><h2>¡Felicidades, ' + esc(R.winner) + '!</h2><p>Este es el resultado de la ruleta.</p></div>';
  h += '<div class="btnrow"><button class="btn"' + (R.spin || n < 2 ? ' disabled' : '') + ' onclick="spin()">' + (R.spin ? 'Girando…' : 'Girar 🎡') + '</button>' +
    '<button class="btn tonal"' + (R.spin || !n ? ' disabled' : '') + ' onclick="clearItems()">Limpiar</button></div>';
  if (n < 2) h += '<p class="muted center">' + (n ? 'Agrega al menos 2 nombres para girar.' : 'Vista previa: así se verá tu ruleta. Se irá actualizando al agregar nombres o premios.') + '</p>';
  h += '</div><div class="card"><h3>Lista (' + n + ')</h3>';
  if (n) h += '<div class="log">' + R.items.map(function(t, i){
    return '<div class="pitem">' + av(t, i) + '<span class="n">' + esc(t) + '</span><button' + d + ' onclick="delItem(' + i + ')" aria-label="Quitar">✕</button></div>';
  }).join('') + '</div>';
  else h += '<p class="muted">Aún no hay nombres.</p>';
  return h + '</div>';
}

var L = {owners: {}, col: {}, next: 0, name: '', sel: null, hl: null, winner: null, spin: false, warn: false};
try {
  var sl = JSON.parse(localStorage.getItem('dados-loteria'));
  if (sl && sl.o) {
    Object.keys(sl.o).forEach(function(k){ if (/^\d\d$/.test(k) && typeof sl.o[k] === 'string') L.owners[k] = sl.o[k]; });
    L.col = sl.c || {}; L.next = sl.n || 0;
  }
} catch (e) {}
function saveL(){ try { localStorage.setItem('dados-loteria', JSON.stringify({o: L.owners, c: L.col, n: L.next})); } catch (e) {} }
function colorOf(n){ if (L.col[n] === undefined) L.col[n] = L.next++; return 'hsl(' + Math.round(L.col[n] * 137.5 % 360) + ',55%,40%)'; }
function changed(){ L.winner = null; L.hl = null; L.sel = null; saveL(); render(); }
function people(){
  var seen = {}, out = [];
  Object.keys(L.owners).sort().forEach(function(k){ var n = L.owners[k]; if (!seen[n]) { seen[n] = []; out.push(n); } seen[n].push(k); });
  return out.map(function(n){ return {name: n, nums: seen[n]}; });
}
function pickNum(k){
  if (L.spin) return;
  if (L.owners[k]) { L.sel = L.sel === k ? null : k; render(); return; }
  var nm = L.name.trim();
  if (!nm) { L.warn = true; render(); document.getElementById('lname').focus(); return; }
  var ex = people().filter(function(p){ return p.name.toLowerCase() === nm.toLowerCase(); })[0];
  L.owners[k] = ex ? ex.name : nm;
  L.warn = false;
  changed();
}
function freeNum(k){ if (L.spin) return; delete L.owners[k]; changed(); }
function freePerson(i){
  if (L.spin) return;
  var nm = people()[i].name;
  Object.keys(L.owners).forEach(function(k){ if (L.owners[k] === nm) delete L.owners[k]; });
  changed();
}
function clearLot(){ if (L.spin || !Object.keys(L.owners).length) return; L.owners = {}; changed(); }

function sortear(){
  var keys = Object.keys(L.owners);
  if (L.spin || !keys.length) return;
  var win = keys[Math.floor(Math.random() * keys.length)], i = 0;
  L.spin = true; L.winner = null; L.sel = null; L.hl = null;
  render();
  (function step(){
    if (i++ >= 24) {
      L.hl = null; L.winner = win; L.spin = false;
      sound('land'); render();
      var w = document.querySelector('.win-card');
      if (w && w.scrollIntoView) w.scrollIntoView({block: 'center', behavior: 'smooth'});
      return;
    }
    L.hl = keys[Math.floor(Math.random() * keys.length)];
    sound('tick'); render();
    setTimeout(step, 60 + i * 7);
  })();
}

function loteriaHTML(){
  var keys = Object.keys(L.owners), ppl = people(), none = L.spin || !keys.length;
  var h = '<div class="card"><h3>🎟️ Lotería</h3><p class="muted">Escribe el nombre de la persona y toca los números que quiere apartar.</p>' +
    '<input id="lname" placeholder="Nombre de la persona" maxlength="30" value="' + esc(L.name) + '" oninput="L.name=this.value;L.warn=false" style="width:100%">' +
    (L.warn ? '<p style="color:#d6457a;margin:8px 0 0">Escribe un nombre antes de elegir un número.</p>' : '') +
    '<div class="grid">';
  for (var i = 0; i < 100; i++) {
    var k = (i < 10 ? '0' : '') + i, o = L.owners[k];
    h += '<button class="num' + (o ? ' taken' : '') + (L.sel === k ? ' sel' : '') + (L.hl === k ? ' hl' : '') + (L.winner === k ? ' won' : '') + '"' +
      (o ? ' style="background:' + colorOf(o) + '"' : '') + ' onclick="pickNum(\'' + k + '\')" aria-label="Número ' + k + (o ? ', de ' + esc(o) : ', libre') + '">' + k + '</button>';
  }
  h += '</div>';
  if (L.sel) h += '<p class="center">Número <b>' + L.sel + '</b>: ' + esc(L.owners[L.sel]) + ' <button class="btn text" onclick="freeNum(\'' + L.sel + '\')">Liberar</button></p>';
  if (L.winner !== null) h += '<div class="win win-card"><div class="tr">🏆</div><h2>¡Felicidades, ' + esc(L.owners[L.winner]) + '!</h2><p>Ganó con el número <b>' + L.winner + '</b>.</p></div>';
  h += '<div class="btnrow"><button class="btn"' + (none ? ' disabled' : '') + ' onclick="sortear()">' + (L.spin ? 'Sorteando…' : 'Sortear 🎰') + '</button>' +
    '<button class="btn tonal"' + (none ? ' disabled' : '') + ' onclick="clearLot()">Limpiar</button></div>' +
    '<p class="muted center">Apartados: ' + keys.length + ' de 100. El sorteo solo elige entre los números apartados.</p></div>';
  h += '<div class="card"><h3>Participantes (' + ppl.length + ')</h3>';
  if (ppl.length) h += '<div class="log">' + ppl.map(function(p, i){
    return '<div class="pitem"><span class="av" style="background:' + colorOf(p.name) + '">' + esc(p.name.charAt(0).toUpperCase()) + '</span>' +
      '<span class="n"><b>' + esc(p.name) + '</b> · ' + p.nums.length + (p.nums.length === 1 ? ' número' : ' números') + '<br><small>' + p.nums.join(' · ') + '</small></span>' +
      '<button' + (L.spin ? ' disabled' : '') + ' onclick="freePerson(' + i + ')" aria-label="Quitar">✕</button></div>';
  }).join('') + '</div>';
  else h += '<p class="muted">Aún no hay números apartados.</p>';
  return h + '</div>';
}

function goBack(){ go(view === 'home' || view === 'roulette' || view === 'loteria' ? 'hub' : 'home'); }
function go(v){ view = v; render(); }
function save(){ try { localStorage.setItem('dados-cfg', JSON.stringify(cfg)); } catch (e) {} }
function setDice(t, d){ cfg[t] = Math.min(5, Math.max(1, cfg[t] + d)); save(); render(); }
function pick(t){ type = t; names = []; go('setup'); }
function esc(t){ return t.replace(/[&<>"]/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
function rnd(){ return Math.floor(Math.random() * 6) + 1; }
function av(name, i){ return '<span class="av" style="background:' + COLORS[i % COLORS.length] + '">' + esc(name.charAt(0).toUpperCase()) + '</span>'; }

function addPlayer(){
  var n = document.getElementById('name').value.trim();
  if (n && names.length < 8) names.push(n);
  render();
  document.getElementById('name').focus();
}
function delPlayer(i){ names.splice(i, 1); render(); }

function start(){
  g = {players: names.map(function(n){ return {name: n, total: 0, log: []}; }),
       rounds: type === 'acc' ? 3 : 1, round: 0, idx: 0, cur: []};
  go('play');
}

function pipsHTML(v){
  var h = '';
  (PIPS[v] || []).forEach(function(k){ h += '<i style="grid-area:' + Math.ceil(k / 3) + '/' + ((k - 1) % 3 + 1) + '"></i>'; });
  return h;
}
function dieHTML(v, cls){
  return '<div class="die ' + (cls || '') + '">' + pipsHTML(v) + '</div>';
}

function roll(){
  if (busy) return;
  busy = true;
  var n = cfg[type], idx = [];
  if (type === 'acc') idx = [g.cur.length]; else for (var i = 0; i < n; i++) idx.push(i);
  sound('roll');
  anim = {idx: idx, faces: Array.from({length: n}, rnd)};
  render();
  var t = 0, timer = setInterval(function(){
    document.querySelectorAll('.die.roll').forEach(function(el){ el.innerHTML = pipsHTML(rnd()); });
    if (++t > 12) {
      clearInterval(timer);
      anim = null;
      var p = g.players[g.idx];
      idx.forEach(function(){
        var v = rnd();
        g.cur.push(v);
        p.total += v;
        p.log.push({t: g.round + 1, d: g.cur.length, v: v, acc: p.total});
      });
      g.fresh = idx.slice();
      busy = false;
      sound('land');
      render();
    }
  }, 90);
}

function next(){
  g.cur = [];
  g.fresh = [];
  g.round++;
  if (g.round >= g.rounds) { g.round = 0; g.idx++; }
  if (g.idx >= g.players.length) go('result'); else render();
}

function logRows(p){
  var acc = type === 'acc';
  return p.log.map(function(e){
    return '<div class="lr"><span class="v">' + e.v + '</span><span class="t">' + (acc ? 'Lanzamiento ' + e.t + ' · ' : '') + 'Dado ' + e.d + '</span><span class="a">' + (acc ? 'Acumulado ' : 'Suma ') + e.acc + '</span></div>';
  }).join('');
}

function stepper(t){
  return '<div class="stepper"><button onclick="setDice(\'' + t + '\',-1)" aria-label="Menos dados">−</button><b>' + cfg[t] + (cfg[t] === 1 ? ' dado' : ' dados') + '</b><button onclick="setDice(\'' + t + '\',1)" aria-label="Más dados">+</button></div>';
}

function render(){
  document.getElementById('back').style.display = view === 'hub' ? 'none' : '';
  var h = '';
  if (view === 'hub') {
    h += '<div class="hero"><div class="mini">' + dieHTML(5) + dieHTML(3) + dieHTML(6) + '</div><h2>¡Elige tu juego!</h2><p>Selecciona qué quieres jugar hoy.</p></div>';
    h += '<div class="game a"><div class="ic">🎲</div><h3>Juegos de dados</h3><p>Mayor número y mayor acumulado, con 1 a 5 dados.</p><button class="btn" onclick="go(\'home\')">Entrar</button></div>';
    h += '<div class="game b"><div class="ic">🎡</div><h3>Ruleta</h3><p>Agrega nombres o premios y deja que la ruleta decida.</p><button class="btn" onclick="go(\'roulette\')">Entrar</button></div>';
    h += '<div class="game c"><div class="ic">🎟️</div><h3>Lotería</h3><p>Aparta números del 00 al 99 y sortea un ganador entre los apartados.</p><button class="btn" onclick="go(\'loteria\')">Entrar</button></div>';
  } else if (view === 'home') {
    h += '<div class="hero"><div class="mini">' + dieHTML(5) + dieHTML(3) + dieHTML(6) + '</div><h2>¿Qué jugamos hoy?</h2><p>Elige un juego y cuántos dados usar.</p></div>';
    h += '<div class="game a"><div class="ic">🎯</div><h3>Mayor número</h3><p>Cada jugador lanza una vez. Gana el puntaje más alto.</p><div class="row"><button class="btn" onclick="pick(\'max\')">Jugar</button>' + stepper('max') + '</div></div>';
    h += '<div class="game b"><div class="ic">➕</div><h3>Mayor acumulado</h3><p>3 lanzamientos por jugador, dado por dado, con el acumulado en cada tiro.</p><div class="row"><button class="btn" onclick="pick(\'acc\')">Jugar</button>' + stepper('acc') + '</div></div>';
  } else if (view === 'roulette') {
    h += rouletteHTML();
  } else if (view === 'loteria') {
    h += loteriaHTML();
  } else if (view === 'setup') {
    h += '<div class="card"><h3>' + NAMES[type] + '</h3><p class="muted">Agrega entre 2 y 8 participantes. Dados: ' + cfg[type] + '.</p>' +
         '<div class="row"><input id="name" placeholder="Nombre del jugador" maxlength="20" onkeydown="if(event.key===\'Enter\')addPlayer()"><button class="btn" onclick="addPlayer()">Agregar</button></div>' +
         '<div class="plist">' + names.map(function(n, i){ return '<div class="pitem">' + av(n, i) + '<span class="n">' + esc(n) + '</span><button onclick="delPlayer(' + i + ')" aria-label="Quitar">✕</button></div>'; }).join('') + '</div>' +
         '<button class="btn big" ' + (names.length < 2 ? 'disabled' : '') + ' onclick="start()">Comenzar partida</button></div>';
  } else if (view === 'play') {
    var n = cfg[type], p = g.players[g.idx], done = g.cur.length >= n;
    var steps = g.players.length * g.rounds, doneSteps = g.idx * g.rounds + g.round + (done ? 1 : 0);
    h += '<div class="prog"><div style="width:' + (doneSteps / steps * 100) + '%"></div></div>';
    h += '<div class="strip">' + g.players.map(function(q, i){ return '<div class="pc ' + (i === g.idx ? 'on' : '') + '">' + av(q.name, i) + '<span>' + esc(q.name) + ' · <b>' + q.total + '</b></span></div>'; }).join('') + '</div>';
    var slots = '';
    for (var i = 0; i < n; i++) {
      if (anim && anim.idx.indexOf(i) >= 0) slots += dieHTML(anim.faces[i], 'roll');
      else if (i < g.cur.length) slots += dieHTML(g.cur[i], g.fresh && g.fresh.indexOf(i) >= 0 ? 'pop' : '');
      else slots += dieHTML(0, 'empty');
    }
    var label = type === 'acc' ? 'Lanzamiento ' + (g.round + 1) + ' de 3 · dado ' + Math.min(g.cur.length + 1, n) + ' de ' + n : 'Un lanzamiento';
    var last = g.rounds === g.round + 1 && g.idx === g.players.length - 1;
    h += '<div class="stage"><div class="who">' + av(p.name, g.idx) + esc(p.name) + '</div><p class="muted">' + label + '</p><div class="dice" style="--ds:' + SIZES[n - 1] + '">' + slots + '</div>' +
         (done ? '<button class="btn big" onclick="next()">' + (last ? 'Ver resultados' : g.round < g.rounds - 1 ? 'Siguiente lanzamiento' : 'Siguiente jugador') + '</button>'
               : '<button class="btn big" ' + (busy ? 'disabled' : '') + ' onclick="roll()">' + (type === 'acc' ? 'Lanzar dado' : 'Lanzar') + ' 🎲</button>') + '</div>';
    if (p.log.length) h += '<div class="card"><h3>Registro de ' + esc(p.name) + '</h3><div class="log">' + logRows(p) + '</div></div>';
  } else if (view === 'result') {
    var list = g.players.map(function(q, i){ return {p: q, i: i}; }).sort(function(a, b){ return b.p.total - a.p.total; });
    var best = list[0].p.total, w = list.filter(function(x){ return x.p.total === best; });
    h += '<div class="win"><div class="tr">🏆</div><h2>' + (w.length === 1 ? '¡Felicidades, ' + esc(w[0].p.name) + '!' : '¡Empate! Felicidades a ' + w.map(function(x){ return esc(x.p.name); }).join(' y ')) + '</h2><p>' + (w.length === 1 ? 'Ganaste' : 'Ganaron') + ' con ' + best + ' puntos.</p></div>';
    h += '<div class="card"><h3>Clasificación</h3>' + list.map(function(x, k){
      return '<div class="rank">' + '<span class="pos">' + (['🥇', '🥈', '🥉'][k] || (k + 1)) + '</span>' + av(x.p.name, x.i) + '<span class="nm">' + esc(x.p.name) + '</span><span class="pt">' + x.p.total + '</span></div>' +
             '<details><summary>Ver registro</summary><div class="log">' + logRows(x.p) + '</div></details>';
    }).join('') + '</div>';
    h += '<div class="row" style="justify-content:center"><button class="btn" onclick="start()">Jugar de nuevo</button><button class="btn text" onclick="go(\'home\')">Inicio</button></div>';
  }
  document.getElementById('app').innerHTML = h;
  if (view === 'roulette') drawWheel();
  var on = document.querySelector('.pc.on');
  if (on && on.scrollIntoView) on.scrollIntoView({inline: 'center', block: 'nearest'});
}
render();
