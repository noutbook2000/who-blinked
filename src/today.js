// What is remembered until the end of the day, in this browser and nowhere else.
const day = () => new Date().toDateString();

export function recall(key, fresh) {
  try { const kept = JSON.parse(localStorage[key]); if (kept.day === day()) return kept.data; localStorage.removeItem(key); } catch { /* the first match of the day, or a private window */ }
  return fresh;
}
export function remember(key, data) {
  try { localStorage[key] = JSON.stringify({ day: day(), data }); } catch { /* a private window forgets, and that is what it is for */ }
}
