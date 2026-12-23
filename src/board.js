// The second screen for the people in the line: the best of the day, and what is going on in the two chairs.
import { texture } from './paper.js';
import { Actor } from './people.js';
import { Queue, ROWS } from './queue.js';
import { recall } from './today.js';
import { Wall } from './wall.js';

const css = getComputedStyle(document.documentElement), COLOUR = ['--red', '--blue'].map((n) => css.getPropertyValue(n).trim()), PAPER = [...COLOUR, '#ffffff'].map((c) => [1, 3, 5].map((k) => parseInt(c.slice(k, k + 2), 16) / 255));
const now = document.getElementById('now'), [left, words, right] = now.children, wall = new Wall([...COLOUR, '#fff'], PAPER), air = 'BroadcastChannel' in window ? new BroadcastChannel('who-blinked') : null;
let game = null; now.before(wall.el);

const seconds = (ms, digits = 1) => `${(ms / 1000).toFixed(digits)} s`;
const numbers = (playing) => { const d = recall('whoBlinked', { matches: 0, stare: 0, reaction: null }); return d.matches ? `${d.matches} ${d.matches === 1 ? 'match' : 'matches'} today. Longest stare ${seconds(d.stare)}${d.reaction ? `, fastest shot ${seconds(d.reaction, 2)}` : ''}.` : playing ? 'The first match of the day.' : 'Nobody has played yet today. Be the first.'; };
const circles = (n) => `<svg viewBox="0 0 100 44">${[0, 1].map((k) => `<circle cx="${25 + k * 50}" cy="22" r="17" fill="${k < n ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="6"/>`).join('')}</svg>`;

/** The wall is kept by the game. This page only reads it, and never adds to it. */
function hang() {
  const q = new Queue(recall('whoBlinkedWall', [])); q.champion = q.rows.find((r) => r.id === game?.here) ?? null; const runs = q.wall();
  wall.show([...runs, ...Array(ROWS - runs.length).fill(null)], q.champion);
}
function follow() {
  const playing = game && ['load', 'steady', 'duel', 'proof'].includes(game.stage);
  words.firstChild.textContent = !game || ['intro', 'camera'].includes(game.stage) ? 'Take a seat' : game.stage === 'duel' ? 'Don’t blink' : game.words;
  words.lastChild.textContent = game?.stage === 'proof' ? game.note : numbers(playing);
  [left, right].forEach((x, i) => { const out = game?.stage === 'proof' && game.loser === i; x.innerHTML = `<b>${out ? 'Blinked' : ['Left', 'Right'][i]}</b>${playing ? circles(game.score[i]) : ''}`; x.classList.toggle('out', out); });
}
if (air) { air.onmessage = ({ data }) => { if (typeof data !== 'object') return; const here = game?.here; game = data.stage === 'gone' ? null : data; follow(); if (here !== game?.here) hang(); }; air.postMessage('hello'); addEventListener('pagehide', () => air.postMessage('bye')); }
addEventListener('storage', () => { hang(); follow(); });
hang(); follow();

// The free places are kept warm by somebody drawn, who does blink.
const guests = ['guest', 'host', 'fan', 'rival', 'clerk'].map((who, i) => ({ who, actor: new Actor(260), next: 900 + i * 1300 }));
function draw(t) {
  guests.forEach((x, i) => { if (t > x.next) { x.actor.act('blink', t); x.next = t + 2600 + Math.random() * 4200; } x.actor.live(t, Math.sin(t / 2100 + i) * 0.9); });
  wall.idle(guests); requestAnimationFrame(draw);
}
requestAnimationFrame(draw);

for (const [name, tile] of Object.entries(texture())) tile.toBlob((b) => document.documentElement.style.setProperty(`--${name}`, `url("${URL.createObjectURL(b)}")`));
const full = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => { /* the browser said no */ });
addEventListener('click', full); addEventListener('keydown', (e) => { if (e.code === 'KeyF' && !e.repeat && !e.metaKey && !e.ctrlKey) full(); });
let still = 0; const stirred = () => { document.body.classList.remove('still'); clearTimeout(still); still = setTimeout(() => document.body.classList.add('still'), 2200); }; addEventListener('pointermove', stirred); stirred();
