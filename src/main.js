import { ahead, cameras, openCamera, openWatcher } from './camera.js';
import { drum } from './drum.js';
import { Duel, RULES } from './duel.js';
import { LIDS, Lids } from './lids.js';
import { Actor, drawEyes } from './people.js';
import { poster } from './poster.js';
import { trace } from './face.js';
import { drawHole, hole, holeSvg, rip, texture } from './paper.js';
import { Press, Strip } from './print.js';
import { Chairs, Queue } from './queue.js';
import { heard, mute, play, rest, wake } from './sound.js';
import { recall, remember } from './today.js';
import { Wall } from './wall.js';

const $ = (id) => document.getElementById(id), now = () => performance.now();
const big = $('big'), say = $('say'), side = $('side'), cam = $('cam'), board = $('game'), boxes = [$('top'), $('bottom')], seats = [$('left'), $('right')], lids = [...$('lids').children];
const css = getComputedStyle(document.documentElement), COLOUR = ['--red', '--blue'].map((n) => css.getPropertyValue(n).trim()), PAPER = COLOUR.map((c) => [1, 3, 5].map((k) => parseInt(c.slice(k, k + 2), 16) / 255)), NAME = ['Left', 'Right'], KEYS = ['A', 'L'], ROUNDS = 6, IDLE = 40000, GONE = 12000, NEAR = 55;
const intro = [big.textContent, say.textContent];
const strips = boxes.map((b, i) => new Strip(b.querySelector('canvas'), PAPER[i]));
const actors = [new Actor(RULES.hold), new Actor(RULES.hold)];
let stage = 'intro', two = true, players = [], duel = new Duel(), watch, gazeAt = 0, nextAct = 0, timers = [], beat = 0, since = 0, armed = false, again = [false, false], sat = [false, false], quiet = false, scene = null, moved = 0;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, ear = (i) => (two ? i * 2 - 1 : 0); // where a player's sounds come from
let queue = null, chairs = new Chairs(); // only when a whole queue is playing
const hanging = new Wall(COLOUR, PAPER, (id) => { queue.blackOut(id); keepWall(); wall(); });

// ---------- the sheet: words as big as they fit, eyes where the words are not ----------
const ruler = document.createElement('canvas').getContext('2d'), TALL = { intro: 0.3, proof: 0.25, poster: 0.3, free: 0.24 }; let cut = true;
/** The biggest size for a line of type, broken in two if that makes it much bigger. */
function set(text, room, tall) {
  ruler.font = `100px ${css.getPropertyValue('--type')}`; const wide = (t) => ruler.measureText(t.toUpperCase()).width / 100, w = text.split(' '), one = Math.min(room / wide(text), tall / 0.86); let best = { size: one, lines: [text], long: Infinity };
  for (let i = 1; i < w.length; i++) { const lines = [w.slice(0, i).join(' '), w.slice(i).join(' ')], long = Math.max(...lines.map(wide)), size = Math.min(room / long, tall / 1.72); if (size > one * 1.25 && (size > best.size || (size === best.size && long < best.long))) best = { size, lines, long }; }
  return best;
}
function arrange() {
  const text = big.textContent, plate = Math.max(...seats.map((x) => x.offsetWidth)), W = innerWidth, H = board.clientHeight, main = big.parentElement, gap = parseFloat(getComputedStyle(main).paddingRight), small = W <= 760; let rise = 0; board.style.setProperty('--beside', `${small || stage === 'load' ? 0 : plate}px`);
  if (text) {
    const beside = stage === 'poster' || stage === 'wall', room = beside ? main.clientWidth - gap - parseFloat(getComputedStyle(main).paddingLeft) : W - gap * 2 - (small && stage !== 'load' ? 0 : plate * 2 + (seats[1].firstChild ? gap * (stage === 'load' ? 2 : 0) : 0));
    const { size, lines } = set(text, room * 0.985, H * (H < 480 ? 0.8 : 1) * (stage === 'wall' ? (1 - Math.min(0.66, 0.27 * queue.wall().length)) * 0.5 : stage === 'poster' && small ? 0.2 : TALL[stage] ?? 0.3));
    big.style.fontSize = `${size}px`; big.replaceChildren(...lines.flatMap((l, i) => [i ? ' ' : '', Object.assign(document.createElement('span'), { textContent: l })])); rise = big.offsetHeight / 2;
  }
  board.style.setProperty('--rise', `${rise}px`);
  boxes.forEach((box, i) => {
    const r = box.getBoundingClientRect(), s = strips[i]; if (!r.height) return; const words = (i && say.textContent ? say : big).getBoundingClientRect();
    const low = i && stage !== 'poster', edge = !text ? 1 - i : Math.min(0.92, Math.max(0.08, (low ? words.bottom - r.top : words.top - r.top) / r.height)), room = low ? 1 - edge : edge, out = low ? -1 : 1;
    s.aim = { at: low ? 1 - room / 2 : room / 2, zoom: Math.min(H > W ? 1.65 : 1.4, Math.max(stage === 'proof' ? 1.27 : 1, (1.27 * room * r.height) / (r.width * 0.19))), full: text ? edge - out * room * 0.34 : edge, gone: text ? edge + out * 0.03 : edge + out };
    if (cut || !s.placed) { s.pose = { ...s.aim }; s.placed = true; }
    if (i) board.style.setProperty('--from', `${edge * r.height + 8}px`); else board.style.setProperty('--to', `${(1 - edge) * r.height}px`);
  });
  cut = false;
}
new ResizeObserver(() => { cut = true; arrange(); }).observe(board); document.fonts.load('100px "League Gothic"').then(() => { cut = true; arrange(); }, () => { /* set in the spare type */ });

// ---------- words, timers and stages ----------
const tell = (h, p = '') => { if (big.textContent === h && say.textContent === p) return; const fresh = h && big.textContent !== h; big.textContent = h; say.textContent = p; arrange(); share(); if (fresh && !calm && ['steady', 'duel', 'proof', 'intro'].includes(stage)) big.animate(stage === 'proof' ? [{ transform: 'scale(1.16)' }, { transform: 'none' }] : [{ transform: 'scaleY(.03)' }, { transform: 'scaleY(1.07)', offset: 0.65 }, { transform: 'none' }], { duration: stage === 'proof' ? 150 : 210, easing: 'cubic-bezier(.2, .8, .3, 1)' }); };
// The second screen is another window of the same browser, so the two talk without any network.
const air = 'BroadcastChannel' in window ? new BroadcastChannel('who-blinked') : null; let linked = false;
const share = () => { if (linked) air.postMessage({ stage, words: big.textContent, note: say.textContent, score: duel.score, loser: stage === 'proof' ? duel.rounds.at(-1).loser : null, here: queue?.champion?.id ?? null }); };
if (air) { air.onmessage = ({ data }) => { if (typeof data !== 'string') return; linked = data === 'hello'; if (linked) share(); if (stage === 'wall' || stage === 'free') wall(); }; addEventListener('pagehide', () => air.postMessage({ stage: 'gone' })); }
/** Opens at once, or the browser would call it an advertisement, and then moves over if there is somewhere to move. */
function second() {
  const w = window.open('./board.html', 'board', `popup,width=${Math.round(screen.availWidth * 0.7)},height=${Math.round(screen.availHeight * 0.7)}`); if (!w || !screen.isExtended) return;
  window.getScreenDetails?.().then((all) => { const s = all.screens.find((x) => x !== all.currentScreen); if (s) { w.moveTo(s.availLeft, s.availTop); w.resizeTo(s.availWidth, s.availHeight); } }, () => { /* then it is dragged there by hand */ });
}
const shutWords = () => calm || big.animate([{ transform: 'none' }, { transform: 'scaleY(.02)' }], { duration: 120, easing: 'ease-in', fill: 'forwards' }).finished.then((a) => a.cancel()); // the words blink as well
const later = (ms, fn) => timers.push(setTimeout(fn, ms));
const blinkPage = () => { cut = true; lids.forEach((l, i) => l.animate([{ transform: 'none' }, { transform: 'none', offset: 0.25 }, { transform: `translateY(${i ? 101 : -101}%)` }], { duration: 560, easing: 'cubic-bezier(.45, 0, .2, 1)' })); };
/** `fresh` is a new picture, and the page blinks before it. */
const go = (name, fresh) => { timers.forEach(clearTimeout); timers = []; stage = name; since = now(); document.body.dataset.stage = name; if (fresh) { blinkPage(); play('lids'); } big.ariaLive = say.ariaLive = name === 'intro' ? 'off' : 'polite'; arrange(); };
const seconds = (ms, digits = 1) => `${(ms / 1000).toFixed(digits)} s`;
const touch = matchMedia('(pointer: coarse)').matches;
const how = () => (touch ? (two ? 'Left taps the top half, right taps the bottom half. Only while the other one’s eyes are shut.' : 'Tap to shoot, only while both his eyes are shut. He winks and squints to fool you.') : two ? `Left shoots with ${KEYS[0]}, right shoots with ${KEYS[1]}. Only while the other one’s eyes are shut.` : 'Shoot with Space, only while both his eyes are shut. He winks and squints to fool you.');
const logo = () => Object.assign(new Image(), { src: './lib/cloud9/white.svg', alt: 'Cloud9', className: 'mark' });
const buttons = (...list) => { side.replaceChildren(...list.map(([text, fn, look = '']) => { const b = document.createElement('button'); b.textContent = text; b.className = look; b.onclick = (e) => { play('tap'); fn(e); }; return b; })); if (['intro', 'wall', 'free'].includes(stage)) side.prepend(logo()); arrange(); };

function home() {
  go('intro', true); play('air', 0, 0.3); players = []; queue = null; clean(); tell(...intro); scene = { at: now() + 3600, who: 1, step: 0 }; buttons(['Two players', () => start('two')], ['Alone, against the gunman', () => start('alone')], ['A whole queue, winner stays', () => start('queue')]);
}

const trouble = (h, p) => { home(); scene = null; tell(h, p); };
/** Nobody has started yet: the two on the first screen show how it goes, and answer the question from the title. */
function show(t) {
  if (!scene || calm || t < scene.at || scrollY > innerHeight / 2) return; const { who } = scene;
  if (scene.step === 0) Object.assign(scene, { step: 1, shut: who, at: t + 360 });
  else if (scene.step === 1) { shootThrough(boxes[who], who); tell('This one.', intro[1]); Object.assign(scene, { step: 2, at: t + 2400 }); }
  else { clean(true); blinkPage(); tell(...intro); scene = { at: t + 6500, who: 1 - who, step: 0 }; }
}

// ---------- what stands next to the words ----------
const score = (i) => `<svg viewBox="0 0 44 100" role="img" aria-label="${NAME[i]}: ${duel.score[i]}">${[0, 1].map((k) => `<circle cx="22" cy="${25 + k * 50}" r="17" fill="${k < duel.score[i] ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="6"/>`).join('')}</svg>`;
const key = (i) => (!two && !i ? '' : touch ? '<small>Tap</small>' : two ? KEYS[i] : '<small>Space</small>');
const measure = (box, value, label) => { const item = document.createElement('div'), b = document.createElement('b'), what = document.createElement('span'); item.className = 'measure'; b.textContent = value; what.textContent = label; item.append(b, what); box.append(item); };
/** The key and the rounds of each player, on that player's own paper. */
const plates = (missed, shot, fooled = false) => { seats.forEach((x, i) => { x.innerHTML = `<div class="plate${missed === i ? ' empty' : ''}" style="--c:${COLOUR[i]}">${missed === i ? `<small>${fooled ? 'Fooled' : 'Missed'}</small>` : shot?.winner === i ? `<small class="fast">${seconds(shot.reaction, 2)}</small>` : `<span>${key(i)}</span>`}${score(i)}</div>`; }); };
function pierce(box, x, y, size) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), parts = hole(size); s.innerHTML = `<g transform="translate(${x} ${y})">${holeSvg(parts)}</g>`; box.append(s); (box.holes ??= []).push({ x, y, parts }); strips[boxes.indexOf(box)].hit = calm ? null : { x, y, size: size * 0.8, at: now() };
}
const calibre = (box) => Math.min(box.clientHeight, box.clientWidth / 2) * 0.17;
function shootThrough(box, i) { const size = calibre(box); pierce(box, box.clientWidth * (0.48 + Math.random() * 0.04), box.clientHeight * strips[i].aim.at + size * 0.5 * (i ? 1 : -1), size); box.classList.add('hit'); }
/** A miss goes past the head and stays in the paper until the end of the round. */
function stray(box, i) { const side = Math.random() < 0.5 ? 0.05 + Math.random() * 0.1 : 0.85 + Math.random() * 0.1; pierce(box, box.clientWidth * side, box.clientHeight * (i ? 0.62 + Math.random() * 0.24 : 0.14 + Math.random() * 0.24), calibre(box) * 0.75); }
function bang(who) {
  if (calm) return; $('flash').animate([{ opacity: 0.9 }, { opacity: 0 }], { duration: 170, easing: 'ease-out' }); const k = who ? 1 : -1;
  seats[who].firstElementChild?.animate([{ transform: 'none' }, { transform: `translate(${k * 26}px, ${k * -10}px) rotate(${k * 5}deg)`, offset: 0.18 }, { transform: 'none' }], { duration: 340, easing: 'cubic-bezier(.2, .8, .3, 1)' });
}
const clean = (paper) => { boxes.forEach((b, i) => { b.classList.remove('hit', 'winner'); b.holes = []; strips[i].hit = null; b.querySelectorAll('svg, #film').forEach((x) => x.remove()); }); if (paper) return; seats.forEach((x) => x.replaceChildren()); side.replaceChildren(); $('skill').replaceChildren(); $('poster')?.remove(); hanging.el.remove(); };

// ---------- the webcam ----------
async function start(mode) {
  wake(); scene = null; two = mode !== 'alone'; go('camera', true); side.replaceChildren(); scrollTo(0, 0); tell('One moment', 'Allow the camera if the browser asks. The pictures stay on this computer.');
  try { if (!cam.srcObject?.active) await look(); }
  catch (e) { return trouble('No camera', e.name === 'NotAllowedError' ? 'The browser was not allowed to use it. Switch the camera on next to the address of this page and try again.' : 'It was not found, or another program is using it. Close that program and try again.'); }
  if (!watch) { tell('One moment', 'Learning to see eyes. The first time takes a few seconds.'); try { watch = await openWatcher(); } catch { return trouble('No network', 'The part that sees eyes did not load. Check the connection and try again.'); } eachPicture(); }
  players = [0, 1].map((i) => ({ i, strip: strips[i], box: boxes[i], drawn: !two && i === 0, lids: new Lids(), loaded: !two && i === 0 ? ROUNDS : 0, lost: 0, wide: 99, film: [] }));
  if (mode === 'queue') { queue = new Queue(recall('whoBlinkedWall', [])); chairs = new Chairs(); wall(); } else load();
}
async function look(id) {
  const film = await openCamera(id); cam.srcObject?.getTracks().forEach((x) => x.stop()); cam.srcObject = film; await cam.play(); film.getVideoTracks()[0].onended = () => trouble('No camera', 'It has been unplugged, or another program has taken it. Plug it in and start again.');
  navigator.wakeLock?.request('screen').catch(() => { /* the screen may go dark, the game goes on */ }); cameras().then((all) => { $('lens').hidden = all.length < 2; }, () => { /* one camera is enough */ });
}
async function lens() { const all = await cameras(), at = all.indexOf(cam.srcObject?.getVideoTracks()[0].getSettings().deviceId); if (all.length > 1) await look(all[(at + 1) % all.length]).catch(() => { /* that one is busy: the old one stays */ }); }
const live = () => players.filter((p) => !p.drawn);
const eachPicture = () => cam.requestVideoFrameCallback((t) => { try { picture(t); } finally { eachPicture(); } });

function seat(faces) {
  if (!two) return [faces.sort((a, b) => b.wide - a.wide)[0]];
  if (faces.length !== 1) return faces;
  const far = players.map((p) => Math.abs((p.strip.seen?.x ?? cam.videoWidth * (p.i ? 0.25 : 0.75)) - faces[0].x)); return far[0] <= far[1] ? [faces[0]] : [undefined, faces[0]];
}
function picture(t) {
  const faces = watch(cam, t), near = [...faces].sort((a, b) => b.wide - a.wide)[0]; gazeAt = near ? (0.5 - near.side) * 2 : 0;
  if (!players.length) return; const seen = seat(faces);
  live().forEach((p, k) => {
    const f = seen[k]; if (stage === 'proof') return;
    if (!f) { p.lost++; if (stage === 'duel' && p.lost > 14) { p.away = true; shut(p); } return; }
    if (p.away && !p.lids.closed) duel.open(p.i, now()); p.lost = 0; p.away = false; p.wide = f.wide; const e = p.lids.feed(t, f.lids, f.looks); f.now = p.lids.now; f.drawn = p.lids.drawn; f.shut = !!p.lids.closed; const held = duel.live && duel.isShut(p.i, now());
    if (stage === 'duel' && p.lids.bluffing) duel.bluff(p.i, now());
    if (!held || (p.lids.closed && p.lids.closed.deep >= p.lids.both)) { p.strip.eyes(cam, f); if (p.box.clientHeight) p.strip.print(); }
    keep(p, t, f, !!p.lids.closed);
    if (stage === 'load' && e?.type === 'open' && p.loaded < ROUNDS) { p.loaded++; p.got = now(); play('load', p.loaded, ear(p.i)); showLoad(); }
    if (stage === 'duel') { if (e?.type === 'open') duel.open(p.i, now()); else if (p.lids.closed) shut(p); }
  });
  if (stage === 'load') loading();
  if (queue) usher(seen);
}
function shut(p) {
  if (duel.closed[p.i]) return; duel.blink(p.i, now());
  const at = duel.shutAt[1]; if (!two) later(at - now() + 330 + Math.random() * 180, () => duel.shutAt[1] === at && duel.isShut(1, now()) && fire(0));
}
/** The last second of pictures, so that nobody has to take the game's word for it. */
function keep(p, t, f, isShut) {
  const c = p.film.length > 32 ? p.film.shift().c : Object.assign(document.createElement('canvas'), { width: 480, height: 200 }), g = c.getContext('2d');
  place(g, f); g.drawImage(cam, 0, 0); p.film.push({ c, t, f, shut: isShut });
}
const evidence = new Press();
/** One kept picture with the engraver's lines over it, twice as fine as the camera's. */
function inked(x, k = 2) { const g = Object.assign(document.createElement('canvas'), { width: 480 * k, height: 200 * k }).getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(x.c, 0, 0, 480 * k, 200 * k); place(g, x.f, k); trace(g, x.f); return g.canvas; }
const place = (g, f, k = 1) => { const z = (480 * k) / (f.wide * 1.5); g.setTransform(1, 0, 0, 1, 240 * k, 104 * k); g.scale(-z, z); g.rotate(-f.tilt); g.translate(-f.x, -f.y); };

// ---------- a match ----------
const showLoad = () => players.forEach((p, i) => {
  const old = seats[i].firstElementChild?.dataset.loaded; if (old === String(p.loaded)) return; seats[i].innerHTML = drum(p.loaded, COLOUR[i], `${NAME[i]}: ${p.loaded} of ${ROUNDS} loaded`, p.drawn || !old);
  if (old && !calm) { const g = seats[i].querySelector('g'), turn = (from, duration, easing) => g.animate([{ transform: `rotate(${from}deg)` }, { transform: 'none' }], { duration, easing }); turn(-60, 240, 'cubic-bezier(.3, 1.5, .5, 1)').onfinish = () => p.loaded === ROUNDS && turn(-720, 760, 'cubic-bezier(.1, .6, .3, 1)'); }
});
function load() { clean(); armed = false; players.forEach((p) => { p.got = now(); }); go('load', true); play('air', 0.3); showLoad(); loading(); }
function loading() {
  const lost = live().filter((p) => p.lost > 20), far = live().filter((p) => p.wide < NEAR), stuck = live().filter((p) => p.loaded < ROUNDS && now() - p.got > 9000), one = (p) => `the one on the ${NAME[p.i].toLowerCase()}`;
  tell('Load', lost.length ? (!two ? 'I cannot see your eyes. Face the screen, with light on your face.' : lost.length > 1 ? 'I cannot see either of you. Sit side by side, face the screen, with light on your faces.' : `I cannot see ${one(lost[0])}. Sit side by side, face the screen, with light on your faces.`)
    : far.length ? (two && far.length === 1 ? `${NAME[far[0].i]} is too far away. Come closer.` : 'Too far away. Come closer.')
      : stuck.length ? `${two && stuck.length === 1 ? `${NAME[stuck[0].i]}: shut` : 'Shut'} both eyes fully for a moment. If your glasses shine, turn your head a little.`
        : `Blink six times${two ? ' each' : ''}. Every blink loads a round.${queue?.champion ? ` ${NAME[queue.champion.seat]} has beaten ${queue.champion.beaten} already.` : ''}`);
  if (!armed && !lost.length && live().every((p) => p.loaded === ROUNDS)) { armed = true; later(950, () => { duel = new Duel(); steady(); }); } // time to see the drums spin
}
function steady() {
  const more = stage === 'proof'; clean(); go('steady', more); play('air', 0.3); if (duel.score[0] === duel.score[1]) play('whistle'); actors[0].kind = null; plates(); live().forEach((p) => { p.lids = new Lids(); });
  tell('Rest your eyes', how()); ['Three', 'Two', 'One'].forEach((w, k) => later(1800 + k * 900, () => { tell(w, how()); play('bell'); }));
  later(4500, () => { go('duel'); play('cock', ear(0)); play('cock', ear(1)); play('air', 1, 5); duel.begin(now()); beat = nextAct = now() + 1500; tell('Don’t blink'); later(900, shutWords); later(1010, () => tell('')); });
}
function fire(who) {
  if (stage !== 'duel') return; const r = duel.shoot(who, now());
  if (r.type === 'empty') play('empty', ear(who));
  if (r.type === 'miss') { play('miss', ear(who)); plates(who, null, r.fooled); bang(who); stray(boxes[1 - who], 1 - who); later(RULES.reload, () => { plates(); play('cock', ear(who)); }); }
  if (r.type === 'hit') { play('shot', ear(who)); play('air', 0, 0.03); proof(r); bang(who); }
}
function proof(r) {
  go('proof'); const lost = players[r.loser]; plates(null, two || r.winner ? r : null); // how fast it was is what the winner will tell the others
  const fast = seconds(r.reaction, 2);
  tell(`${two ? NAME[r.loser] : r.winner ? 'He' : 'You'} ${lost.away ? 'looked away' : 'blinked'}`, two ? `${NAME[r.winner]} fired ${fast} later. The stare had lasted ${seconds(r.stare)}.` : r.winner ? `You fired ${fast} later. He had held out for ${seconds(r.stare)}.` : `You held out for ${seconds(r.stare)}.`);
  if (!lost.drawn && !lost.away) film(lost, players[r.winner].box); shootThrough(lost.box, r.loser);
  const best = tally(r); later(r.over ? 3200 : 4600, () => (r.over ? finish(r, best) : steady()));
}
function film(p, box) {
  let k = p.film.findIndex((x) => x.shut && x.t >= duel.shutAt[p.i] - 120); if (k < 0) k = p.film.length - 1; while (k > 0 && p.film[k - 1].shut) k--;
  const shots = [], f = document.createElement('div'); f.id = 'film'; f.style.setProperty('--c', COLOUR[p.i]); f.style.setProperty('--w', COLOUR[1 - p.i]); box.append(f);
  const over = p.film.findIndex((x, n) => n > k && !x.shut), deep = p.film.slice(k, over < 0 ? undefined : over).reduce((a, x) => (x.f.now[0] + x.f.now[1] < a.f.now[0] + a.f.now[1] ? x : a));
  for (const x of new Set([p.film[Math.max(0, k - 3)], p.film[k], deep === p.film[k] ? p.film[k + 1] ?? deep : deep])) { const d = document.createElement('div'), c = document.createElement('canvas'), b = document.createElement('b'), ms = Math.round(x.t - p.film[k].t); b.textContent = ms ? `${ms > 0 ? '+' : '−'}${(Math.abs(ms) / 1000).toFixed(2)} s` : 'Blink'; if (x.shut) d.className = 'shut'; later(560 + f.childElementCount * 320, () => play('frame')); d.append(c, b); f.append(d); shots.push([c, x.c]); }
  for (const [c, picture] of shots) evidence.stamp(c, PAPER[p.i], (s) => { s.photo(picture); s.local = 1.15; s.dots = 4.8; }); // the untouched pictures from the camera, in the dots of a newspaper
  p.photo = inked(deep); p.strip.freeze(p.photo);
}
/** Today's numbers for whoever runs the booth. Only numbers are kept, in this browser. */
function tally(r) {
  const d = recall('whoBlinked', { matches: 0, stare: 0, reaction: null });
  d.stare = Math.max(d.stare, r.stare); if (two || r.winner) d.reaction = Math.min(d.reaction ?? Infinity, r.reaction); if (r.over) d.matches++; remember('whoBlinked', d); return d;
}
async function finish(r, d) {
  const best = Math.min(...duel.rounds.filter((x) => x.winner === r.winner).map((x) => x.reaction)); if (queue) { queue.win(r.winner, best); chairs.forget(); keepWall(); }
  const lost = players[r.loser], print = await poster({ wear: sheet.wear, colour: COLOUR[r.loser], paper: PAPER[r.loser], photo: lost.photo, stare: seconds(r.stare), reaction: seconds(r.reaction, 2), by: two ? `the one on the ${NAME[r.winner].toLowerCase()}` : r.winner ? 'you' : 'the gunman' });
  if (stage !== 'proof') return; if (!calm) { rip(board, lost.box, strips[r.loser].picture(), lost.box.holes); play('rip'); } clean(); board.style.setProperty('--c', COLOUR[r.winner]); const holder = document.createElement('div'); holder.id = 'poster'; holder.append(print); board.prepend(holder); boxes[r.winner].classList.add('winner'); again = [false, false]; go('poster', calm); later(430, () => play('slap')); later(900, () => (two || r.winner ? play('win', ear(r.winner)) : play('lose'))); if (!two && !r.winner) later(1700, () => actors[0].act('wink', now()));
  if (two || r.winner) measure($('skill'), seconds(best, 2), best <= d.reaction ? 'The fastest shot of the day' : 'The fastest shot of the match');
  const fooled = two ? duel.fooled : [0, duel.fooled[1]], more = fooled[0] >= fooled[1] ? 0 : 1;
  if (fooled[more]) measure($('skill'), fooled[more], `${fooled[more] === 1 ? 'Time' : 'Times'} ${two ? `${NAME[more]} was` : 'you were'} fooled${two && fooled[1 - more] ? `. ${NAME[1 - more]}: ${fooled[1 - more]}` : ''}`);
  const save = ['Save the poster', () => { const a = document.createElement('a'); a.download = 'who-blinked.png'; a.href = print.toDataURL('image/png'); a.click(); }, 'light'];
  if (queue) { tell(`${NAME[r.winner]} stays`, stays()); buttons(['Same two again', next], save, ...signing()); later(9000, wall); return; }
  tell(two ? `${NAME[r.winner]} wins` : r.winner ? 'You win' : 'The gunman wins', `${duel.score[r.winner]} to ${duel.score[r.loser]}. ${numbers(d)}${two && !touch ? ` Press ${KEYS.join(' and ')} for a rematch.` : ''}`);
  buttons(['Next match', next], save); side.firstChild.focus(); later(IDLE, home);
}
const numbers = (d) => !d.matches ? '' : `Today: ${d.matches} ${d.matches === 1 ? 'match' : 'matches'}, longest stare ${seconds(d.stare)}${d.reaction ? `, fastest shot ${seconds(d.reaction, 2)}` : ''}.`;
function next() { chairs.forget(); players.forEach((p) => { p.loaded = p.drawn ? ROUNDS : 0; p.lids = new Lids(); p.film = []; p.photo = null; p.lost = 0; }); load(); }

// ---------- a whole queue: the winner stays ----------
const keepWall = () => remember('whoBlinkedWall', queue.rows), seatOf = (i) => NAME[i].toLowerCase();
const signing = () => (touch && queue.champion && !queue.champion.eyes ? [['Hang my eyes on the wall', hang, 'light hang']] : []);
const stays = () => { const c = queue.champion; return `${c.beaten > 1 ? `${c.beaten} beaten in a row. ` : ''}${c.eyes ? 'Those eyes hang on today’s wall now. ' : touch ? '' : `Press ${KEYS[c.seat]} to hang your eyes on today’s wall. `}Next in the queue: take the seat on the ${seatOf(1 - c.seat)}.`; };
function wall() {
  const runs = queue.wall(), c = queue.champion, name = runs.length ? 'wall' : 'free'; clean(); document.body.classList.toggle('both', !c); board.style.setProperty('--c', COLOUR[c ? 1 - c.seat : 1]); go(name, stage !== name);
  if (runs.length) { board.prepend(hanging.el); hanging.show(runs, c); } waiting();
  const clear = (e) => { if (e.target.dataset.sure) { queue = new Queue(); keepWall(); wall(); } else { e.target.dataset.sure = 'yes'; e.target.textContent = 'Really clear it?'; } };
  buttons(['Start now', next], ...(runs.length ? [['Clear the wall', clear, 'light']] : []), ...signing(), ...(linked || touch || runs.length ? [] : [['Second screen', second, 'light']]));
}
function waiting() {
  const c = queue.champion, here = chairs.here.filter(Boolean).length;
  if (c) tell('Who is next?', `Take the seat on the ${seatOf(1 - c.seat)} and the match starts by itself.${c.eyes || touch ? '' : ` ${NAME[c.seat]}, press ${KEYS[c.seat]} to show your eyes here.`}`);
  else tell(['Two seats are free', 'One seat is free', 'Here we go'][here], `Sit down side by side and the match starts by itself. The winner stays for the next one. ${numbers(recall('whoBlinked', { matches: 0, stare: 0, reaction: null }))}`);
}
/** Eyes go on the wall only when their owner says so, with the same key that shoots. */
function hang() {
  const c = queue?.champion; if (!c || c.eyes) return; const p = players[c.seat], wide = (x) => x.f.now[0] + x.f.now[1], open = p.film.filter((x) => !x.shut); if (!open.length) return;
  const x = open.reduce((a, b) => (wide(b) > wide(a) ? b : a)); queue.hang(inked(x, 1.5).toDataURL('image/jpeg', 0.8)); keepWall(); play('nail', ear(c.seat)); if (stage === 'wall') wall(); else { tell(big.textContent, stays()); side.querySelector('.hang')?.remove(); }
}
/** Nobody has to run the booth: the chairs themselves say what comes next. */
function usher(seats) { // `seats` are the faces, left and right
  const t = now(), c = queue.champion; chairs.feed(t, [0, 1].map((i) => seats[i]?.wide >= NEAR)); const here = [...chairs.here]; if (stage === 'wall' || stage === 'free') here.forEach((x, i) => { if (x && !sat[i]) play('spurs', ear(i)); }); sat = here;
  if (stage === 'poster' || stage === 'wall' || stage === 'free') {
    if (c && chairs.away(c.seat, t)) { queue.leave(); keepWall(); return wall(); }
    if (stage !== 'poster') waiting(); if (stage === 'wall' && c?.eyes) hanging.live(strips[c.seat]);
    if (stage === 'poster' && t - since < 4000) return; if (c ? chairs.sits(c.seat, t) && chairs.changed(1 - c.seat, t) : chairs.sits(0, t) && chairs.sits(1, t)) next();
  } else if ([0, 1][stage === 'load' ? 'some' : 'every']((i) => chairs.away(i, t, GONE))) { if (c && chairs.away(c.seat, t)) { queue.leave(); keepWall(); } wall(); }
}

// ---------- keys, touch and the drawn eyes ----------
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return; if (e.code === 'Escape' && stage !== 'intro') return home(); if (e.repeat) return;
  const tool = { KeyM: 'sound', KeyF: 'full', KeyC: 'lens', KeyB: 'second' }[e.code]; if (tool) return $(tool).hidden || $(tool).click();
  if (stage === 'intro' && /^(Digit|Numpad)[123]$/.test(e.code)) return side.querySelectorAll('button')[Number(e.code.at(-1)) - 1].click();
  const who = two ? ['KeyA', 'KeyL'].indexOf(e.code) : e.code === 'Space' ? 1 : -1; if (who < 0) return;
  if (stage === 'duel') { e.preventDefault(); fire(who); }
  if (stage === 'steady') { e.preventDefault(); play('cock', ear(who)); if (!calm) seats[who].firstElementChild?.animate([{ transform: 'none' }, { transform: `translateY(${who ? 14 : -14}px)`, offset: 0.3 }, { transform: 'none' }], { duration: 200 }); } // trying the key does no harm
  if (now() - since < 1200) return; // a shot that came too late is not an answer
  if (queue && (stage === 'poster' || stage === 'wall')) { if (who === queue.champion?.seat) hang(); else if (queue.champion) next(); }
  else if (two && stage === 'poster' && !again[who]) { again[who] = true; play('cock', ear(who)); if (again[1 - who]) next(); else tell(big.textContent, `${NAME[who]} wants a rematch. ${NAME[1 - who]}, press ${KEYS[1 - who]}.`); }
});
board.addEventListener('pointerdown', (e) => { if (stage === 'duel' && !e.target.closest('#tools')) fire(two ? Number(e.clientY > innerHeight / 2) : 1); });

// ---------- leave, camera, sound, full screen ----------
Object.assign($('second'), { onclick: second, hidden: touch }); $('leave').onclick = home; $('lens').onclick = lens; const full = $('full'); full.hidden = !document.fullscreenEnabled;
$('sound').onclick = () => { quiet = !quiet; mute(quiet); $('sound').ariaPressed = String(!quiet); };
full.onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => { /* the browser said no */ });
$('tools').addEventListener('click', (e) => e.target.closest('button')?.blur()); // or the next Space would press it again
const stirred = () => { moved = now(); document.body.classList.remove('still'); };
addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') stirred(); }); addEventListener('focusin', stirred);
/** Whoever leaves for another tab in the middle of a stare gets the round again, not a bullet. */
document.addEventListener('visibilitychange', () => { rest(document.hidden); if (document.hidden) return; if (cam.srcObject) navigator.wakeLock?.request('screen').catch(() => { /* never mind */ }); chairs.forget(); if (stage === 'duel' || stage === 'steady') steady(); });
addEventListener('pointermove', (e) => { if (!cam.srcObject) gazeAt = (e.clientX / innerWidth - 0.5) * 2; });

const fixed = (n) => () => { const s = Math.sin((n += 1) * 91.7) * 9871.3; return s - Math.floor(s); }; // the same hole every time
// Below the first screen two pairs stare at each other, and one more pair of eyes shows the rules.
const RULE = {
  load: ['rival', (t) => (t % 1000 < 230 && blinks(t) ? [0, 0] : [0.95, 0.95])], stare: ['guest', () => [1, 1]], shoot: ['gunman', (t) => (t % 3600 > 900 ? [0, 0] : [0.92, 0.92])],
  bluff: ['host', (t) => (t % 4200 < 900 ? [0.95, 0] : t % 4200 > 1900 && t % 4200 < 2900 ? [0.4, 0.4] : [0.95, 0.95])], stay: ['clerk', () => [0.92, 0.92]],
};
// What lies next to each rule, as [how it stands at that moment, how that is drawn].
const blinks = (t) => (Math.floor(t / 1000) + 5) % 8, rings = (n) => `<svg class="score" viewBox="0 0 100 44">${[0, 1].map((k) => `<circle cx="${25 + k * 50}" cy="22" r="17" fill="${k < n ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="6"/>`).join('')}</svg>`;
const THING = {
  load: [(t) => Math.min(6, blinks(t)), (n) => drum(n, '#fff', '')], stare: [() => 0, () => '0.65 s'], shoot: [() => 0, () => (touch ? '<kbd>Tap</kbd>' : KEYS.map((k) => `<kbd>${k}</kbd>`).join(''))],
  bluff: [(t) => (t % 4200 > 450 && t % 4200 < 1800) || t % 4200 > 2350, (yes) => `<kbd class="missed${yes ? '' : ' not'}">Missed</kbd>`], stay: [(t) => Math.min(2, Math.floor(t / 1100) % 5), rings],
};
for (const c of document.querySelectorAll('#how canvas')) { const i = document.createElement('i'); i.ariaHidden = 'true'; c.nextElementSibling.firstElementChild.after(i); }
const small = [...document.querySelectorAll('article canvas, #how canvas')].map((c, i) => { const it = { c, who: c.dataset.who, rule: c.dataset.rule, actor: new Actor(260), next: 1500 + i * 900, seen: false }; new IntersectionObserver(([x]) => { it.seen = x.isIntersecting; }).observe(c); return it; }), presses = [new Press(), new Press()], mark = hole(66, fixed(41));
function smallEyes(t) {
  for (const x of small) {
    if (!x.seen) continue; if (x.rule) {
      const [who, open] = RULE[x.rule], g = presses[1].stamp(x.c, PAPER[small.indexOf(x) % 2], (s) => { drawEyes(s, who, open(t), x.rule === 'stay' ? Math.sin(t / 700) * 0.9 : 0); s.pose.zoom = 1.3; }), [state, picture] = THING[x.rule], n = state(t);
      if (n !== x.thing) { x.thing = n; x.c.nextElementSibling.querySelector('i').innerHTML = picture(n); }
      if (g && x.rule === 'shoot' && t % 3600 > 1250) { const k = x.c.height / 420; g.save(); g.translate(x.c.width / 2, x.c.height * 0.42); g.scale(k, k); drawHole(g, mark); g.restore(); }
      continue;
    }
    if (t > x.next) { x.actor.act(Math.random() < 0.8 ? 'blink' : 'wink', t); x.next = t + 2500 + Math.random() * 3500; }
    const i = small.indexOf(x), alone = innerWidth <= 760; x.actor.live(t, alone ? gazeAt : (i % 2 ? -0.95 : 0.95) + gazeAt * 0.15); presses[0].stamp(x.c, PAPER[Number(getComputedStyle(x.c.parentElement).getPropertyValue('--c').trim() === COLOUR[1])], (s) => { drawEyes(s, x.who, x.actor.open, x.actor.look); s.pose = { at: 0.46, zoom: 1.3, full: 0.72, gone: 1.02 }; });
  }
}
function draw(t) {
  strips.forEach((s, i) => { if (stage === 'duel' && !big.textContent && s.aim) s.aim.zoom = Math.min(1.75, (s.push ??= s.aim.zoom) + (t - duel.began) * 0.000026); else s.push = undefined; if ((s.move() || (s.hit && t - s.hit.at < 1300)) && boxes[i].clientHeight) s.print(); }); // the longer the stare, the closer the eyes
  if (t - moved > 2200) document.body.classList.toggle('still', ['load', 'steady', 'duel', 'proof'].includes(stage) && (!touch || stage === 'duel'));
  if (stage === 'intro') show(t);
  if (stage === 'intro' || stage === 'free') actors.forEach((a, i) => { if (!a.kind && Math.random() < 0.002) a.act(Math.random() < 0.5 ? 'wink' : 'squint', t); a.live(t, gazeAt); if (scene?.shut === i) a.open = [0, 0]; });
  else if (!(stage === 'proof' && duel.rounds.at(-1)?.loser === 0)) actors[0].live(t);
  if (stage === 'duel') {
    if (!two && t > nextAct && !actors[0].kind) { const k = Math.random(), kind = k < 0.5 ? 'blink' : k < 0.75 ? 'wink' : 'squint'; actors[0].act(kind, t); if (kind === 'blink') { duel.blink(0, t); duel.open(0, t); } nextAct = t + 2000 + Math.random() * 2600; }
    if (!two && ['wink', 'squint'].includes(actors[0].kind) && actors[0].open.some((eye) => eye < LIDS.open)) duel.bluff(0, t);
    if (t > beat) { play('heart'); if (!calm) boxes.forEach((b) => b.firstElementChild.animate([{ transform: 'none' }, { transform: 'scale(1.013)', offset: 0.3 }, { transform: 'none' }], { duration: 210 })); beat = t + Math.max(430, 1000 - (t - duel.began) * 0.018); }
  }
  actors.forEach((a, i) => { if (stage === 'intro' || (stage === 'free' && players[i].lost > 5) || (i === 0 && !two && players.length)) { drawEyes(strips[i], i ? 'rival' : 'gunman', a.open, a.look); if (boxes[i].clientHeight) strips[i].print(); } });
  if (stage === 'intro') smallEyes(t);
  requestAnimationFrame(draw);
}
if (location.hostname === 'localhost') Object.assign(window, { __shut: (i) => duel.isShut(i, now()), __heard: heard }); // for the robot that plays test matches
const sheet = texture(); for (const [name, tile] of Object.entries(sheet)) tile.toBlob((b) => document.documentElement.style.setProperty(`--${name}`, `url("${URL.createObjectURL(b)}")`));
home(); requestAnimationFrame(draw); setTimeout(ahead, 1500);
try { sessionStorage.removeItem('tries'); } catch { /* nothing to forget */ }
