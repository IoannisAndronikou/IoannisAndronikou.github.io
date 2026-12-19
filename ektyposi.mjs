// Φτιάχνει τα PDF για το τυπογραφείο και εικόνες προεπισκόπησης, με τον Edge ή τον Chrome:
//   print/karta-typografeio.pdf     κάρτα 85x55 mm + 3 mm κοπή, μπροστά και πίσω
//   print/fylladio-typografeio.pdf  φυλλάδιο A5 + 3 mm κοπή, μπροστά και πίσω
//   print/proepiskopisi.png, print/fylladio-proepiskopisi.png
// Τρέξιμο: node build.mjs && node ektyposi.mjs
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const print = path.join(root, 'print');

const candidates = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'
];
const browser = candidates.find(p => fs.existsSync(p));
if (!browser) {
  console.error('Δεν βρέθηκε Edge ή Chrome. Εγκατάστησε έναν από τους δύο και ξανατρέξε.');
  process.exit(1);
}

const base = ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--virtual-time-budget=8000'];
// Στους servers του GitHub (Linux) ο Chrome θέλει και αυτό
if (process.platform === 'linux') base.push('--no-sandbox');
const run = args => { try { execFileSync(browser, [...base, ...args], { stdio: 'ignore', timeout: 60000 }); } catch {} };
const url = f => pathToFileURL(path.join(print, f)).href;

function pdf(html, out) {
  run(['--no-pdf-header-footer', `--print-to-pdf=${path.join(print, out)}`, url(html)]);
}
function png(html, out, size, scale) {
  run([`--window-size=${size}`, `--force-device-scale-factor=${scale}`, `--screenshot=${path.join(print, out)}`, url(html)]);
}

// Σβήνουμε τα παλιά, για να μη μετρήσει ο έλεγχος κάποιο προηγούμενο PDF
for (const f of ['karta-typografeio.pdf', 'fylladio-typografeio.pdf']) fs.rmSync(path.join(print, f), { force: true });

pdf('karta.html', 'karta-typografeio.pdf');
png('karta.html', 'proepiskopisi.png', '344,470', 4);
pdf('fylladio.html', 'fylladio-typografeio.pdf');
png('fylladio.html', 'fylladio-proepiskopisi.png', '582,1633', 2);

let ok = true;
for (const f of ['karta-typografeio.pdf', 'fylladio-typografeio.pdf']) {
  const p = path.join(print, f);
  const pages = fs.existsSync(p) ? (fs.readFileSync(p, 'latin1').match(/\/Type\s*\/Page\b/g) || []).length : 0;
  if (pages !== 2) ok = false;
  console.log(f, pages === 2 ? 'OK (2 σελίδες: μπροστά, πίσω)' : `ΠΡΟΣΟΧΗ: ${pages} σελίδες`);
}
if (!ok) process.exit(1);
