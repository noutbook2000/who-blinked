import { FORM } from './face.js';

// Finds up to two pairs of eyes in the webcam. The pictures are looked at right here and never sent anywhere.
// The library and its model lie next to the game, so a booth needs no internet.
const LIB = new URL('../lib/mediapipe', import.meta.url).href;

export async function openWatcher() {
  const { FaceLandmarker, FilesetResolver } = await import('../lib/mediapipe/vision_bundle.mjs').catch(() => import('../lib/mediapipe/vision_bundle.mjs?again'));
  const files = await FilesetResolver.forVisionTasks(LIB);
  const make = (delegate) => FaceLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: `${LIB}/face_landmarker.task`, delegate }, runningMode: 'VIDEO', numFaces: 2 });
  let marker; try { marker = await make('GPU'); } catch { marker = await make('CPU'); }
  let clock = 0;
  return (video, time) => glance(video, measure(marker.detectForVideo(video, (clock = Math.max(clock + 1, time))).faceLandmarks, video.videoWidth, video.videoHeight));
}

export const openCamera = (id) => navigator.mediaDevices.getUserMedia({ audio: false, video: { width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 60 }, ...(id ? { deviceId: { exact: id } } : { facingMode: 'user' }) } });
/** A booth often has a second, better camera on a stand. */
export const cameras = async () => (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'videoinput').map((d) => d.deviceId);
/** Brings the heavy files into the browser's own store while people are still reading the first screen. */
export function ahead() {
  if (navigator.connection?.saveData) return;
  for (const f of ['vision_bundle.mjs', 'vision_wasm_internal.js', 'vision_wasm_internal.wasm', 'face_landmarker.task']) fetch(`${LIB}/${f}`, { priority: 'low' }).then((x) => x.arrayBuffer()).catch(() => { /* it will be asked for again when a match starts */ });
}

// The corners of an eye, then three pairs of points on its upper and lower lid.
const EYES = [[33, 133, 159, 145, 158, 153, 160, 144], [263, 362, 386, 374, 385, 380, 387, 373]];
// What an engraver would draw: upper lid, lower lid, brow and iris of each eye, from the outer corner to the inner one.
const INK = [
  { up: [33, 246, 161, 160, 159, 158, 157, 173, 133], low: [33, 7, 163, 144, 145, 153, 154, 155, 133], brow: [70, 63, 105, 66, 107, 55, 65, 52, 53, 46], iris: [468, 469] },
  { up: [263, 466, 388, 387, 386, 385, 384, 398, 362], low: [263, 249, 390, 373, 374, 380, 381, 382, 362], brow: [300, 293, 334, 296, 336, 285, 295, 282, 283, 276], iris: [473, 474] },
];
const LOOK = [28, 14], small = globalThis.document?.createElement('canvas').getContext('2d', { willReadFrequently: false });
/** Adds a little grey picture of each eye, cut out from corner to corner, so that a wink can be told from a squint. */
function glance(video, faces) {
  const [w, h] = LOOK, c = small.canvas; if (c.width !== w * 2 || c.height < h * faces.length) { c.width = w * 2; c.height = h * 2; small.imageSmoothingQuality = 'high'; }
  if (!faces.length) return faces; const spot = (f, n) => { const e = f.ink[n].up, O = e[0], I = e.at(-1), k = w / (Math.hypot(I[0] - O[0], I[1] - O[1]) * 1.3), s = n ? -1 : 1; return [O, I, k, s]; };
  faces.forEach((f, j) => [0, 1].forEach((n) => { const [O, I, k, s] = spot(f, n); small.save(); small.beginPath(); small.rect(n * w, j * h, w, h); small.clip(); small.translate((n + 0.5) * w, (j + 0.5) * h); small.scale(s * k, k); small.rotate(-Math.atan2((I[1] - O[1]) * s, (I[0] - O[0]) * s)); small.translate(-(O[0] + I[0]) / 2, -(O[1] + I[1]) / 2); small.drawImage(video, 0, 0); small.restore(); }));
  const d = small.getImageData(0, 0, w * 2, h * faces.length).data;
  faces.forEach((f, j) => { f.looks = [0, 1].map((n) => { const out = new Float32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = ((j * h + y) * w * 2 + n * w + x) * 4; out[y * w + x] = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; } return out; }); }); return faces;
}
export function measure(faces, w, h) {
  return faces.map((p) => {
    const gap = (a, b) => Math.hypot((p[a].x - p[b].x) * w, (p[a].y - p[b].y) * h);
    const lids = EYES.map(([out, inn, a, b, c, d, e, f]) => (gap(a, b) + gap(c, d) + gap(e, f)) / 3 / gap(out, inn));
    const at = (i) => [p[i].x * w, p[i].y * h], ink = INK.map((e) => ({ up: e.up.map(at), low: e.low.map(at), brow: e.brow.map(at), iris: at(e.iris[0]), r: gap(...e.iris) }));
    return { lids, ink, form: FORM.map((i) => [p[i].x * w, p[i].y * h, p[i].z * w]), x: ((p[33].x + p[263].x) / 2) * w, y: ((p[33].y + p[263].y) / 2) * h, wide: gap(33, 263), tilt: Math.atan2((p[263].y - p[33].y) * h, (p[263].x - p[33].x) * w), side: (p[33].x + p[263].x) / 2 };
  }).sort((a, b) => b.x - a.x); // The picture is not mirrored: whoever sits on the left is on the right in it.
}
