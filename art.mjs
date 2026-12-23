// Σχέδια για τα πλάγια του πάνω μέρους, σε ύφος τεχνικού σχεδίου:
// αριστερά ο κύκλος PDCA και ένα διάγραμμα δεικτών (KPI) με στόχο,
// δεξιά μια ροή διεργασίας και ένα διάγραμμα ελέγχου (control chart).
// Μόνο γραμμές, στο χρώμα της κλάσης .art (ορίζεται στο CSS).

const r = n => Math.round(n * 10) / 10;

function arrowHead(x, y, angle, s = 7) {
  const a1 = angle + Math.PI * 0.85, a2 = angle - Math.PI * 0.85;
  return `<path class="fill" d="M${r(x)} ${r(y)} L${r(x + s * Math.cos(a1))} ${r(y + s * Math.sin(a1))} L${r(x + s * Math.cos(a2))} ${r(y + s * Math.sin(a2))} Z"/>`;
}

function pdca(cx, cy, R) {
  let s = `<circle cx="${cx}" cy="${cy}" r="${R}"/>`;
  s += `<circle class="thin" cx="${cx}" cy="${cy}" r="${R - 14}"/>`;
  s += `<line class="thin" x1="${cx - R}" y1="${cy}" x2="${cx + R}" y2="${cy}"/><line class="thin" x1="${cx}" y1="${cy - R}" x2="${cx}" y2="${cy + R}"/>`;
  // Βέλη φοράς δεξιόστροφα πάνω στον κύκλο
  for (const deg of [-50, 40, 130, 220]) {
    const t = deg * Math.PI / 180;
    s += arrowHead(cx + R * Math.cos(t), cy + R * Math.sin(t), t + Math.PI / 2, 9);
  }
  const L = [['P', -1, -1], ['D', 1, -1], ['C', 1, 1], ['A', -1, 1]];
  for (const [l, dx, dy] of L) s += `<text class="big" x="${cx + dx * R * 0.45}" y="${cy + dy * R * 0.45 + 9}" text-anchor="middle">${l}</text>`;
  // Επίπεδη «ράμπα» βελτίωσης κάτω από τον κύκλο
  s += `<line x1="${cx - R - 30}" y1="${cy + R + 22}" x2="${cx + R + 30}" y2="${cy + R - 18}"/>`;
  s += `<text x="${cx}" y="${cy + R + 44}" text-anchor="middle">Συνεχής βελτίωση</text>`;
  return s;
}

function flow(x, y) {
  // Είσοδος -> Διεργασία -> Έλεγχος (ρόμβος) -> Έξοδος, με επιστροφή
  const w = 150, h = 44, gap = 40;
  let s = '';
  const box = (yy, label, cls = '') => `<rect ${cls} x="${x}" y="${yy}" width="${w}" height="${h}"/><text x="${x + w / 2}" y="${yy + h / 2 + 5}" text-anchor="middle">${label}</text>`;
  const down = (y1, y2) => `<line x1="${x + w / 2}" y1="${y1}" x2="${x + w / 2}" y2="${y2}"/>` + arrowHead(x + w / 2, y2, Math.PI / 2);
  let yy = y;
  s += `<rect x="${x}" y="${yy}" width="${w}" height="${h}" rx="22"/><text x="${x + w / 2}" y="${yy + h / 2 + 5}" text-anchor="middle">Απαιτήσεις πελάτη</text>`;
  s += down(yy + h, yy + h + gap); yy += h + gap;
  s += box(yy, 'Διεργασία');
  s += down(yy + h, yy + h + gap); yy += h + gap;
  const dy = yy, dh = 64, mx = x + w / 2;
  s += `<path d="M${mx} ${dy} L${x + w} ${dy + dh / 2} L${mx} ${dy + dh} L${x} ${dy + dh / 2} Z"/><text x="${mx}" y="${dy + dh / 2 + 5}" text-anchor="middle">Έλεγχος</text>`;
  // επιστροφή «Όχι» προς τη διεργασία
  const back = x + w + 28;
  s += `<polyline points="${x + w} ${dy + dh / 2} ${back} ${dy + dh / 2} ${back} ${dy - gap - h / 2} ${x + w + 8} ${dy - gap - h / 2}"/>` + arrowHead(x + w, dy - gap - h / 2, Math.PI);
  s += `<text x="${back + 6}" y="${dy + dh / 2 - 6}">Όχι</text>`;
  s += down(dy + dh, dy + dh + gap); s += `<text x="${mx + 8}" y="${dy + dh + 22}">Ναι</text>`;
  yy = dy + dh + gap;
  s += `<rect x="${x}" y="${yy}" width="${w}" height="${h}" rx="22"/><text x="${x + w / 2}" y="${yy + h / 2 + 5}" text-anchor="middle">Ικανοποίηση πελάτη</text>`;
  return s;
}

function controlChart(x, y, w, h) {
  let s = `<line x1="${x}" y1="${y}" x2="${x}" y2="${y + h}"/><line x1="${x}" y1="${y + h}" x2="${x + w}" y2="${y + h}"/>`;
  const ucl = y + h * 0.18, cl = y + h * 0.5, lcl = y + h * 0.82;
  s += `<line class="dash" x1="${x}" y1="${ucl}" x2="${x + w}" y2="${ucl}"/><line class="thin" x1="${x}" y1="${cl}" x2="${x + w}" y2="${cl}"/><line class="dash" x1="${x}" y1="${lcl}" x2="${x + w}" y2="${lcl}"/>`;
  s += `<text x="${x + w + 6}" y="${ucl + 4}">UCL</text><text x="${x + w + 6}" y="${cl + 4}">CL</text><text x="${x + w + 6}" y="${lcl + 4}">LCL</text>`;
  const vals = [0.45, 0.62, 0.38, 0.55, 0.3, 0.5, 0.66, 0.42, 0.58, 0.47, 0.36, 0.52];
  const pts = vals.map((v, i) => [r(x + 14 + i * (w - 28) / (vals.length - 1)), r(y + h * (1 - v))]);
  s += `<polyline points="${pts.map(p => p.join(' ')).join(' ')}"/>`;
  s += pts.map(([px, py]) => `<circle class="dot" cx="${px}" cy="${py}" r="3.5"/>`).join('');
  return s;
}

function kpi(x, y, w, h, label = true) {
  // Ράβδοι δείκτη ανά τρίμηνο, γραμμή στόχου και βέλος τάσης προς τα πάνω
  let s = `<line x1="${x}" y1="${y}" x2="${x}" y2="${y + h}"/><line x1="${x}" y1="${y + h}" x2="${x + w}" y2="${y + h}"/>`;
  const vals = [0.38, 0.5, 0.64, 0.8];
  const n = vals.length, slot = (w - 16) / n, bw = slot * 0.5;
  const tops = vals.map((v, i) => {
    const bx = x + 16 + i * slot, by = y + h * (1 - v);
    s += `<rect class="bar" x="${r(bx)}" y="${r(by)}" width="${r(bw)}" height="${r(y + h - by)}"/>`;
    if (label) s += `<text x="${r(bx + bw / 2)}" y="${y + h + 18}" text-anchor="middle">Q${i + 1}</text>`;
    return [bx + bw / 2, by];
  });
  const ty = y + h * 0.3;
  s += `<line class="dash" x1="${x}" y1="${ty}" x2="${x + w}" y2="${ty}"/>`;
  if (label) s += `<text x="${x + w + 6}" y="${ty + 4}">Στόχος</text>`;
  // τάση
  const [x0, y0] = tops[0], [x1, y1] = tops[n - 1];
  const sx = x0, sy = y0 - 18, ex = x1 + 10, ey = y1 - 26;
  s += `<line class="trend" x1="${r(sx)}" y1="${r(sy)}" x2="${r(ex)}" y2="${r(ey)}"/>` + arrowHead(ex, ey, Math.atan2(ey - sy, ex - sx), 10);
  if (label) s += `<text x="${x + w / 2}" y="${y + h + 44}" text-anchor="middle">Δείκτες απόδοσης (KPI)</text>`;
  return s;
}

export function artLeft() {
  return `<svg class="art art--l" viewBox="0 0 380 640" aria-hidden="true" focusable="false">${pdca(190, 170, 110)}${kpi(80, 400, 220, 150)}</svg>`;
}
export function artRight() {
  return `<svg class="art art--r" viewBox="0 0 380 640" aria-hidden="true" focusable="false">${flow(110, 40)}${controlChart(70, 470, 250, 120)}</svg>`;
}

// Για το φυλλάδιο: PDCA και δείκτες δίπλα δίπλα.
export function artBand() {
  return `<svg class="art" viewBox="0 0 520 340" aria-hidden="true" focusable="false">${pdca(140, 140, 100)}${kpi(300, 50, 160, 150)}</svg>`;
}

// Για κινητό και tablet: τα ίδια σχέδια σε λωρίδα, αφού στα πλάγια δεν υπάρχει χώρος.
export function artStripA() {
  return `<svg class="art art--a" viewBox="4 30 516 262" aria-hidden="true" focusable="false">${pdca(140, 140, 100)}${kpi(300, 50, 160, 150)}</svg>`;
}
export function artStripB() {
  return `<svg class="art art--b" viewBox="104 34 536 366" aria-hidden="true" focusable="false">${flow(110, 40)}${controlChart(345, 140, 250, 150)}</svg>`;
}

// Για την κάρτα: μικρά και χωρίς κείμενα, μόνο τα σχήματα.
export function artCard() {
  return `<svg class="art" viewBox="0 0 470 250" aria-hidden="true" focusable="false">${pdca(120, 115, 92)}${kpi(280, 40, 170, 150, false)}</svg>`;
}
