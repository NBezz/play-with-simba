// A sky only keeps the most advanced successful expedition. A chart is a level
// number (or day) followed by the actual path, including the initial square.
// Keep parsing independent of the route generator so web releases can omit it.
export function decodeChart(value) {
  if (typeof value !== 'string' || value.length > 41 ||
      !/^(?:[1-9]\d{0,9}|\d{4}-\d\d-\d\d):(?:[a-h][1-8]){4,15}$/.test(value)) return;
  const [key, path] = value.split(':');
  const day = key.includes('-') ? key : '';
  if (day && (!Number.isFinite(Date.parse(day)) || new Date(day).toISOString().slice(0,10) !== day)) return;
  const level = day ? 5 : +key;
  const stage = level <= 12 ? level : 10 + (level - 10) % 3;
  const trail = path.match(/../g);
  if (level > 2147483647 || trail.length !== stage + 3) return;
  for (let i=1; i<trail.length; i++) {
    const a=trail[i-1], b=trail[i];
    if (Math.abs((a.charCodeAt(0)-b.charCodeAt(0)) * (a[1]-b[1])) !== 2) return;
  }
  return {day, level, trail, slot:day ? 4 : Math.floor((level-1)/3) % 4};
}

export function mergeCharts(a, b) {
  const slots = [];
  for (const rows of [a,b]) {
    if (!Array.isArray(rows)) continue;
    for (const value of rows.slice(0,5)) {
      const row = decodeChart(value);
      if (!row) continue;
      const prior = slots[row.slot];
      if (!prior || (row.day || row.level) >= (prior.day || prior.level))
        slots[row.slot] = {...row, value};
    }
  }
  return slots.filter(Boolean).map(row => row.value);
}
