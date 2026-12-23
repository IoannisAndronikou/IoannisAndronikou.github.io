// Γράφει τη σελίδα, την κάρτα, το vCard και το QR από το site.json.
// Τρέξιμο: node build.mjs
import fs from 'node:fs';
import path from 'node:path';
import QRCode from 'qrcode';
import { PNG } from 'pngjs';
import jsQR from 'jsqr';
import { artLeft, artRight, artBand, artCard, artStripA, artStripB } from './art.mjs';

const root = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const p = (...a) => path.join(root, ...a);
const cfg = JSON.parse(fs.readFileSync(p('site.json'), 'utf8'));

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Όλα τα πεδία του site.json ως {{person.name}} κ.λπ.
const vars = {};
(function flat(o, pre) {
  for (const [k, v] of Object.entries(o)) {
    if (k.startsWith('_')) continue;
    const key = pre ? pre + '.' + k : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) flat(v, key);
    else vars[key] = esc(v);
  }
})(cfg, '');

const { person, contact, education, course } = cfg;
const site = cfg.siteUrl.replace(/\/$/, '');

// Τηλέφωνο για ανάγνωση: +306900000000 -> 690 000 0000
const digits = contact.mobile.replace(/^\+30/, '').replace(/\D/g, '');
vars.phoneDisplay = digits.replace(/^(\d{3})(\d{3})(\d{4})$/, '$1 $2 $3');
vars.initials = esc(person.given[0] + person.family[0]);
vars.siteHost = esc(site.replace(/^https?:\/\//, ''));
vars.vcfName = 'andronikou.vcf';
vars.diplomaSchoolHtml = education.diplomaSchool ? `<span>${esc(education.diplomaSchool)}</span>` : '';
vars.mscSchoolHtml = education.mscSchool ? `<span>${esc(education.mscSchool)}</span>` : '';

// Σήματα εκπαίδευσης. Δικά μας, με κείμενο: τα επίσημα λογότυπα TÜV NORD,
// CQI και IRCA μπαίνουν μόνο με γραπτή άδεια των οργανισμών.
vars.badges = `<ul class="badges" aria-label="Εκπαίδευση">
  <li class="badge"><span class="badge__mark">TÜV NORD</span><span class="badge__txt">Εκπαίδευση Επικεφαλής Επιθεωρητή ISO&nbsp;9001:2026</span></li>
  <li class="badge"><span class="badge__mark">CQI &amp; IRCA</span><span class="badge__txt">Certified Course No&nbsp;2911</span></li>
</ul>`;

vars.artLeft = artLeft();
vars.artRight = artRight();
// Τα σχέδια μένουν σταθερά στην οθόνη: ένα αντίγραφο σε κάθε ενότητα, που φαίνεται μόνο μέσα σε αυτήν
vars.bgArt = `<div class="bg-art" aria-hidden="true">${vars.artLeft}${vars.artRight}</div>`;
vars.artStrip = `<div class="art-strip" aria-hidden="true">${artStripA()}${artStripB()}</div>`;
vars.artBand = artBand();
vars.artCard = artCard();
// Η γραμμή LinkedIn εμφανίζεται μόνο όταν μπει ο πραγματικός σύνδεσμος
vars.linkedinRow = contact.linkedin && !contact.linkedin.includes('ΕΚΚΡΕΜΕΙ') ? `<li><span>LinkedIn</span><a href="${esc(contact.linkedin)}" rel="noopener">${esc(person.nameLatin)}</a></li>` : '';

// Δομημένα δεδομένα για το Google
vars.jsonld = JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: person.name,
  alternateName: person.nameLatin,
  jobTitle: person.roleLong,
  url: site + '/',
  email: 'mailto:' + contact.email,
  telephone: contact.mobile,
  sameAs: [contact.linkedin].filter(u => u && !u.includes('ΕΚΚΡΕΜΕΙ')),
  areaServed: contact.area,
  hasCredential: [
    { '@type': 'EducationalOccupationalCredential', name: education.diploma },
    { '@type': 'EducationalOccupationalCredential', name: education.msc },
    { '@type': 'EducationalOccupationalCredential', name: course.title, recognizedBy: { '@type': 'Organization', name: 'TÜV NORD' } },
    { '@type': 'EducationalOccupationalCredential', name: cfg.esg.title, recognizedBy: { '@type': 'Organization', name: cfg.esg.body } }
  ]
}).replace(/</g, '\\u003c');

// QR: H = αντέχει και τσαλάκωμα στην κάρτα. Περιθώριο 4 κουτάκια, όπως ορίζει το πρότυπο.
const qrUrl = site + '/';
const qrOpts = { errorCorrectionLevel: 'H', margin: 4, color: { dark: '#16283a', light: '#ffffff' } };
const qrSvg = (await QRCode.toString(qrUrl, { ...qrOpts, type: 'svg' }))
  .replace('<svg ', '<svg role="img" aria-label="QR για τη σελίδα" ');
vars.qrSvg = qrSvg;
vars.qrSvgPrint = (await QRCode.toString(qrUrl, { ...qrOpts, margin: 2, type: 'svg' }));

const fill = tpl => tpl.replace(/\{\{([\w.]+)\}\}/g, (m, k) => {
  if (!(k in vars)) throw new Error('Άγνωστο πεδίο ' + m);
  return vars[k];
});

// vCard (Αποθήκευση επαφής)
const vcf = [
  'BEGIN:VCARD', 'VERSION:3.0',
  `N:${person.family};${person.given};;;`,
  `FN:${person.name}`,
  `TITLE:${person.roleLong}`,
  `TEL;TYPE=CELL:${contact.mobile}`,
  `EMAIL;TYPE=INTERNET:${contact.email}`,
  `URL:${qrUrl}`,
  contact.linkedin.includes('ΕΚΚΡΕΜΕΙ') ? null : `X-SOCIALPROFILE;TYPE=linkedin:${contact.linkedin}`,
  'END:VCARD', ''
].filter(Boolean).join('\r\n');

const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect x="1" y="1" width="30" height="30" fill="#fff" stroke="#16283a" stroke-width="2"/><text x="16" y="21" text-anchor="middle" font-family="Segoe UI,Arial,sans-serif" font-weight="700" font-size="13" fill="#16283a">${person.given[0]}${person.family[0]}</text></svg>`;

// Γράψιμο
fs.rmSync(p('public'), { recursive: true, force: true });
fs.mkdirSync(p('public/assets'), { recursive: true });
fs.mkdirSync(p('print'), { recursive: true });
fs.writeFileSync(p('public/index.html'), fill(fs.readFileSync(p('src/index.html'), 'utf8')));
fs.copyFileSync(p('src/assets/style.css'), p('public/assets/style.css'));
fs.writeFileSync(p('public', vars.vcfName), vcf);
fs.writeFileSync(p('public/favicon.svg'), favicon);
fs.writeFileSync(p('public/robots.txt'), `User-agent: *\nAllow: /\n`);
fs.writeFileSync(p('public/.nojekyll'), '');
fs.writeFileSync(p('print/karta.html'), fill(fs.readFileSync(p('src/karta.html'), 'utf8')));
fs.writeFileSync(p('print/fylladio.html'), fill(fs.readFileSync(p('src/fylladio.html'), 'utf8')));
await QRCode.toFile(p('print/qr.png'), qrUrl, { ...qrOpts, width: 1200 });

// Έλεγχος: διάβασε το QR πίσω
const png = PNG.sync.read(fs.readFileSync(p('print/qr.png')));
const read = jsQR(new Uint8ClampedArray(png.data), png.width, png.height);
console.log('QR διαβάστηκε:', read ? read.data : 'ΑΠΟΤΥΧΙΑ', read && read.data === qrUrl ? '(σωστό)' : '(ΛΑΘΟΣ)');

// Έλεγχος: καμία μακριά παύλα
for (const f of ['public/index.html', 'print/karta.html', 'print/fylladio.html', 'public/' + vars.vcfName]) {
  if (fs.readFileSync(p(f), 'utf8').match(/[—–]/)) console.log('ΠΡΟΣΟΧΗ: μακριά παύλα στο', f);
}

// Τι είναι ακόμα προσωρινό
const pending = Object.entries(cfg).flatMap(function walk([k, v]) {
  if (v && typeof v === 'object') return Object.entries(v).flatMap(walk);
  return k.startsWith('_') && String(v).startsWith('ΕΚΚΡΕΜΕΙ') ? [String(v)] : [];
});
if (cfg.contact.linkedin.includes('ΕΚΚΡΕΜΕΙ')) pending.push('ΕΚΚΡΕΜΕΙ: ο σύνδεσμος LinkedIn');
console.log(pending.length ? '\nΑκόμα προσωρινά:\n- ' + pending.join('\n- ') : '\nΌλα τα στοιχεία είναι τελικά.');
