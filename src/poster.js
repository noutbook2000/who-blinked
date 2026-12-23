import { rub } from './paper.js';
import { drawEyes } from './people.js';
import { Strip } from './print.js';

const INK = '#120f10';
/** The question from the title and its answer: the loser's own shut eyes. */
export async function poster({ colour, paper, photo, stare, reaction, by, wear }) {
  const logo = new Image(); logo.src = './lib/cloud9/black.svg';
  await Promise.race([document.fonts.load('200px "League Gothic"').catch(() => null), new Promise((ok) => setTimeout(ok, 1500))]); await logo.decode().catch(() => null); // a slow network must not hold the poster
  const W = 900, H = 1330, FOOT = 130, make = () => Object.assign(document.createElement('canvas'), { width: W, height: H }).getContext('2d'), g = make(), type = make();
  type.fillStyle = INK; type.textAlign = 'center'; type.textBaseline = 'alphabetic';
  const line = (text, y, wide, tall) => { type.save(); type.font = `${tall}px "League Gothic", Impact, sans-serif`; const w = type.measureText(text).width; type.translate(W / 2, y); type.scale(wide / w, 1); type.fillText(text, 0, 0); type.restore(); };
  line('WHO BLINKED?', 262, W - 100, 270); line('THIS ONE.', 992, W - 100, 330);
  type.font = '46px "League Gothic", Impact, sans-serif'; type.letterSpacing = '1px'; type.fillText(`Both eyes shut after ${stare}.`, W / 2, 1076); type.fillText(`Shot ${reaction} later by ${by}.`, W / 2, 1134); // The foot says whose fans made it, and which day it was. The logo stands on clean white, is not worn, and keeps the room it needs.
  type.font = '46px "League Gothic", Impact, sans-serif'; type.textAlign = 'left'; type.fillText('A FAN GAME, NOT AN OFFICIAL ONE', 168, H - 45); type.textAlign = 'right'; type.fillText(new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).toUpperCase(), W - 50, H - 45); if (wear) rub(type, wear, W, H);
  g.fillStyle = colour; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.fillRect(0, H - FOOT, W, FOOT); if (logo.naturalWidth) g.drawImage(logo, 24, H - FOOT, FOOT, FOOT);
  const eyes = new Strip(document.createElement('canvas'), paper, { width: W, height: 380 }); eyes.pitch = 6; if (photo) eyes.photo(photo); else { drawEyes(eyes, 'gunman', [0, 0], 0); eyes.pose.zoom = 1.3; } eyes.print(); g.drawImage(eyes.picture(), 0, 318); eyes.gl?.getExtension('WEBGL_lose_context')?.loseContext();
  g.drawImage(type.canvas, 0, 0); return g.canvas;
}
