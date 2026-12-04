var cfg = {max: 1, acc: 1};
try { var s = JSON.parse(localStorage.getItem('dados-cfg')); if (s) cfg = s; } catch (e) {}
var names = [], type = null, g = null, view = 'home', anim = null, busy = false;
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
  document.getElementById('back').style.display = view === 'home' ? 'none' : '';
  var h = '';
  if (view === 'home') {
    h += '<div class="hero"><div class="mini">' + dieHTML(5) + dieHTML(3) + dieHTML(6) + '</div><h2>¿Qué jugamos hoy?</h2><p>Elige un juego y cuántos dados usar.</p></div>';
    h += '<div class="game a"><div class="ic">🎯</div><h3>Mayor número</h3><p>Cada jugador lanza una vez. Gana el puntaje más alto.</p><div class="row"><button class="btn" onclick="pick(\'max\')">Jugar</button>' + stepper('max') + '</div></div>';
    h += '<div class="game b"><div class="ic">➕</div><h3>Mayor acumulado</h3><p>3 lanzamientos por jugador, dado por dado, con el acumulado en cada tiro.</p><div class="row"><button class="btn" onclick="pick(\'acc\')">Jugar</button>' + stepper('acc') + '</div></div>';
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
  var on = document.querySelector('.pc.on');
  if (on && on.scrollIntoView) on.scrollIntoView({inline: 'center', block: 'nearest'});
}
render();
