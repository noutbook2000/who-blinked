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
  return (video, time) => measure(marker.detectForVideo(video, (clock = Math.max(clock + 1, time))).faceLandmarks, video.videoWidth, video.videoHeight);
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
export function measure(faces, w, h) {
  return faces.map((p) => {
    const gap = (a, b) => Math.hypot((p[a].x - p[b].x) * w, (p[a].y - p[b].y) * h);
    const lids = EYES.map(([out, inn, a, b, c, d, e, f]) => (gap(a, b) + gap(c, d) + gap(e, f)) / 3 / gap(out, inn));
    const at = (i) => [p[i].x * w, p[i].y * h], ink = INK.map((e) => ({ up: e.up.map(at), low: e.low.map(at), brow: e.brow.map(at), iris: at(e.iris[0]), r: gap(...e.iris) }));
    return { lids, ink, form: FORM.map((i) => [p[i].x * w, p[i].y * h, p[i].z * w]), x: ((p[33].x + p[263].x) / 2) * w, y: ((p[33].y + p[263].y) / 2) * h, wide: gap(33, 263), tilt: Math.atan2((p[263].y - p[33].y) * h, (p[263].x - p[33].x) * w), side: (p[33].x + p[263].x) / 2 };
  }).sort((a, b) => b.x - a.x); // The picture is not mirrored: whoever sits on the left is on the right in it.
}
