/* VETES Autohaus-Seite: Quiz-Pop-up, Formular, Video. Kein Framework nötig. */
const CONFIG = {
  // Webhook, der das Formular annimmt (POST, JSON). Leer = Formular zeigt statt "Danke" einen Hinweis mit Telefonnummer.
  formularUrl: '',
  // Webhook für die Newsletter-Anmeldung (POST, JSON). Leer = Hinweis mit E-Mail-Adresse. Der Workflow muss die Bestätigungsmail verschicken.
  newsletterUrl: '',
  // Verkaufsvideo: .mp4-Pfad oder Einbett-Link (YouTube-nocookie, Vimeo). Leer = nur Standbild ohne Abspielknopf.
  videoUrl: '',
  // Seite nach dem Absenden: Video und Kalender
  dankeUrl: '/autohaus-danke',
  datenschutzUrl: 'https://www.vetes-ai.de/datenschutz.html',
  telefon: '0661 97423950'
};

const FRAGEN = [
  ['anrufe_pro_tag', 'Wie viele Anrufe bekommt Ihr Autohaus am Tag?', ['Bis 20', '20 bis 50', '50 bis 100', 'Über 100']],
  ['verpasst', 'Wie viele davon nimmt niemand an?', ['Fast keinen', 'Etwa jeden zehnten', 'Jeden fünften oder mehr', 'Weiß ich nicht']],
  ['stosszeit', 'Wann klingelt es bei Ihnen am meisten?', ['Morgens', 'Mittags', 'Nachmittags', 'Den ganzen Tag']],
  ['besetzt_bis', 'Bis wann geht bei Ihnen jemand ans Telefon?', ['Bis 17 Uhr', 'Bis 18 Uhr', 'Bis 19 Uhr oder länger']],
  ['anliegen', 'Worum geht es am häufigsten?', ['Werkstatt und Service', 'Verkauf und Probefahrten', 'Teile und Zubehör', 'Ganz gemischt']],
  ['personen', 'Wie viele Leute gehen ans Telefon?', ['Eine Person', 'Zwei bis drei', 'Vier oder mehr', 'Wer gerade Zeit hat']],
  ['umgang', 'Was passiert mit einem verpassten Anruf?', ['Wir rufen zurück', 'Mailbox', 'Er bleibt oft liegen', 'Ganz verschieden']]
];
const TAG = [15, 35, 75, 120];        // gerechnete Anrufe pro Tag je Antwort auf Frage 1
const ANTEIL = [2, 10, 20, 10];       // verpasste Anrufe in Prozent je Antwort auf Frage 2
const SPITZE = [[7, 8, 9], [11, 12, 13], [14, 15, 16], []];   // Stunden mit den meisten Anrufen je Antwort auf Frage 3
const MINUTEN = 3;                    // angenommene Dauer eines Rückrufs

const dialog = document.getElementById('quiz');
const inhalt = document.getElementById('quiz-inhalt');
const status = document.getElementById('quiz-status');
let antworten = [], schritt = 0;

function melden(name) {               // Zählt nur, wenn Pixel oder Tag Manager schon (mit Einwilligung) geladen sind
  if (typeof window.fbq === 'function') window.fbq('trackCustom', name);
  if (Array.isArray(window.dataLayer)) window.dataLayer.push({ event: name });
}

// Schätzung aus den Antworten. Die Uhrzeiten sind eine Verteilung nach der genannten Stoßzeit, keine Messung.
function rechnen(a) {
  const n = TAG[a[0]], q = ANTEIL[a[1]], monat = Math.max(5, Math.round(n * 22 * q / 500) * 5);
  const zeiten = Array.from({ length: 10 + a[3] }, (_, i) => 7 + i);
  const gewicht = zeiten.map((h) => (SPITZE[a[2]].includes(h) ? 2.2 : 1)), summe = gewicht.reduce((x, y) => x + y);
  const genau = gewicht.map((g) => monat * g / summe), zahl = genau.map(Math.floor);
  genau.map((g, i) => [g - zahl[i], i]).sort((x, y) => y[0] - x[0]).slice(0, monat - zahl.reduce((x, y) => x + y)).forEach(([, i]) => zahl[i]++);
  return { anrufe_tag: n, anteil: q, woche: Math.round(n * 5 * q / 100), monat, jahr: monat * 12, rueckruf_stunden: Math.round(monat * MINUTEN / 60), stunden: zeiten.map((h, i) => [h, zahl[i]]), spitze: SPITZE[a[2]] };
}

const PFEIL = '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path class="pfeil" d="M4 12h16M13 5l7 7-7 7"/><path class="haken" d="M4 12.5l5.500 5.500L20 6.500"/></svg>';

function zeigen(html, oben) {
  status.textContent = oben || `${schritt + 1} von ${FRAGEN.length}`;
  dialog.style.setProperty('--fortschritt', Math.min(1, schritt / FRAGEN.length));
  inhalt.innerHTML = html;
  const h = inhalt.querySelector('h2'); h.tabIndex = -1; h.focus({ preventScroll: true });
  dialog.scrollTop = 0;
}

function frage() {
  const [, text, optionen] = FRAGEN[schritt];
  zeigen(`<div class="q-frage"><h2>${text}</h2>
<div class="q-optionen">${optionen.map((o, i) => `<button type="button" data-antwort="${i}"${antworten[schritt] === i ? ' class="gewaehlt"' : ''}>${o}${PFEIL}</button>`).join('')}</div>
<div class="q-fuss">${schritt ? '<button type="button" data-zurueck>Zurück</button>' : '<span>Dauert etwa eine Minute</span>'}</div></div>`);
}

let warten = 0;
function auswerten() {                // Kreis läuft einmal voll, dann kommt das Formular
  zeigen(`<div class="q-warten"><div class="q-kreis"><svg viewBox="0 0 160 160" aria-hidden="true"><circle cx="80" cy="80" r="74"/><circle class="lauf" cx="80" cy="80" r="74" pathLength="100"/></svg><span aria-hidden="true">0</span></div><h2>Ihre Analyse wird erstellt</h2><p></p></div>`, 'Einen Moment');
  const texte = ['Anrufe werden hochgerechnet', 'Uhrzeiten werden verteilt', 'Übersicht wird zusammengestellt'];
  const dauer = matchMedia('(prefers-reduced-motion: reduce)').matches ? 700 : 3400, start = performance.now();
  const lauf = inhalt.querySelector('.lauf'), zahl = inhalt.querySelector('.q-kreis span'), p = inhalt.querySelector('.q-warten p');
  cancelAnimationFrame(warten);
  (function weiter(jetzt) {
    if (!dialog.open || !lauf.isConnected) return;
    const x = Math.min(1, Math.max(0, (jetzt - start) / dauer)), y = x * x * (3 - 2 * x);
    lauf.style.strokeDashoffset = 100 - y * 100; zahl.textContent = Math.round(y * 100);
    const text = texte[Math.min(2, Math.floor(x * 3))]; if (p.textContent !== text) p.textContent = text;
    if (x < 1) warten = requestAnimationFrame(weiter); else setTimeout(() => { if (dialog.open && lauf.isConnected) { formular(); melden('QuizAbgeschlossen'); } }, 350);
  })(start);
}

function formular() {
  zeigen(`<div class="q-ergebnis"><h2>Ihre Analyse ist fertig.</h2><p>Wohin dürfen wir sie schicken?</p>
<form class="q-formular" novalidate>
<input name="name" autocomplete="name" aria-label="Vor- und Nachname" placeholder="Vor- und Nachname" required maxlength="120">
<input name="email" type="email" autocomplete="email" aria-label="E-Mail-Adresse" placeholder="beispiel@mail.de" required maxlength="160">
<input name="telefon" type="tel" autocomplete="tel" aria-label="Telefonnummer" placeholder="Telefonnummer" required maxlength="40">
<input class="q-falle" name="webseite" tabindex="-1" autocomplete="off" aria-hidden="true">
<div class="q-fehler" role="alert"></div>
<button type="submit">Analyse per Mail bekommen</button><div class="q-hinweis">Hinweise zum <a href="${CONFIG.datenschutzUrl}" target="_blank" rel="noopener">Datenschutz</a></div></form></div>`, 'Fertig');
}

function danke(name, vorschau) {      // Name bleibt im Browser und steht nie in der Adresse
  try { sessionStorage.setItem('vetes-danke', JSON.stringify({ name, vorschau: !!vorschau })); } catch { /* Seite geht auch ohne */ }
  location.href = CONFIG.dankeUrl;
}

async function senden(form) {
  const f = new FormData(form), knopf = form.querySelector('[type=submit]'), fehler = form.querySelector('.q-fehler');
  const feld = (k) => String(f.get(k) || '').trim();
  const zeige = (text, k) => { fehler.textContent = text; if (k) form.elements[k].focus(); };
  zeige('');
  if (!feld('name')) return zeige('Bitte geben Sie Ihren Namen ein.', 'name');
  if (!/^\S+@\S+\.\S+$/.test(feld('email'))) return zeige('Bitte geben Sie eine gültige E-Mail-Adresse ein.', 'email');
  if (feld('telefon').replace(/\D/g, '').length < 6) return zeige('Bitte geben Sie eine gültige Telefonnummer ein.', 'telefon');
  if (feld('webseite')) return danke(feld('name'));   // Spam-Falle
  if (!CONFIG.formularUrl && /\.vercel\.app$|^localhost$/.test(location.hostname)) return danke(feld('name'), true);   // Vorschau: Ablauf zeigen, nichts verschicken
  const hinweis = `Das hat gerade nicht geklappt. Bitte rufen Sie uns kurz an: ${CONFIG.telefon}`;
  if (!CONFIG.formularUrl) return zeige(hinweis);
  knopf.disabled = true;
  try {
    const r = await fetch(CONFIG.formularUrl, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(15000),
      body: JSON.stringify({
        name: feld('name'), email: feld('email'), telefon: feld('telefon'),
        antworten: Object.fromEntries(FRAGEN.map(([k, , o], i) => [k, o[antworten[i]]])), schaetzung: rechnen(antworten),
        quelle: 'autohaus-landingpage', seite: location.pathname, zeitpunkt: new Date().toISOString()
      })
    });
    if (!r.ok) throw new Error(r.status);
    melden('AnalyseAngefragt'); danke(feld('name'));
  } catch { zeige(hinweis); knopf.disabled = false; }
}

document.addEventListener('click', (ev) => {
  if (ev.target.closest('[data-quiz]')) { antworten = []; schritt = 0; dialog.showModal(); frage(); melden('QuizGestartet'); }
});
dialog.addEventListener('click', (ev) => {
  const wahl = ev.target.closest('[data-antwort]');
  if (wahl) {
    if (inhalt.querySelector('.fest')) return;          // Doppelklick zählt nicht
    inhalt.querySelectorAll('.gewaehlt').forEach((k) => k.classList.remove('gewaehlt'));
    wahl.classList.add('gewaehlt'); wahl.parentElement.classList.add('fest');
    antworten = [...antworten.slice(0, schritt), Number(wahl.dataset.antwort)];
    setTimeout(() => {                                  // kurz den Haken zeigen, dann weiter
      if (!dialog.open || !wahl.isConnected) return;
      schritt++;
      if (schritt < FRAGEN.length) frage(); else auswerten();
    }, 260);
  } else if (ev.target.closest('[data-zurueck]')) { schritt--; frage(); }
  else if (ev.target.closest('[data-zu]') || ev.target === dialog) dialog.close();
});
dialog.addEventListener('submit', (ev) => { ev.preventDefault(); senden(ev.target); });

const video = document.getElementById('vsl-knopf');
if (CONFIG.videoUrl) {
  video.hidden = false;
  video.addEventListener('click', () => {
    const mp4 = /\.mp4(\?|$)/.test(CONFIG.videoUrl), v = document.createElement(mp4 ? 'video' : 'iframe');
    v.src = CONFIG.videoUrl; v.className = 'vsl-film';
    if (mp4) { v.controls = true; v.autoplay = true; v.playsInline = true; } else { v.allow = 'autoplay; fullscreen'; v.title = 'Video von VETES'; }
    video.parentElement.replaceChildren(v); melden('VideoGestartet');
  });
}

const news = document.getElementById('news-form');
news.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const f = new FormData(news), m = news.querySelector('.news-meldung'), knopf = news.querySelector('[type=submit]');
  const feld = (k) => String(f.get(k) || '').trim();
  const zeige = (text, ok) => { m.textContent = text; m.classList.toggle('ok', !!ok); };
  const fehler = 'Das hat gerade nicht geklappt. Schreiben Sie uns kurz an info@vetes-ai.de.';
  zeige('');
  if (!feld('vorname')) { zeige('Bitte geben Sie Ihren Vornamen ein.'); news.elements.vorname.focus(); return; }
  if (!/^\S+@\S+\.\S+$/.test(feld('email'))) { zeige('Bitte geben Sie eine gültige E-Mail-Adresse ein.'); news.elements.email.focus(); return; }
  const fertig = () => { news.reset(); zeige('Fast geschafft: Bitte bestätigen Sie den Link in der Mail, die wir Ihnen gerade schicken.', true); };
  if (feld('webseite')) { fertig(); return; }   // Spam-Falle
  if (!CONFIG.newsletterUrl) { zeige(fehler); return; }
  knopf.disabled = true;
  try {
    const r = await fetch(CONFIG.newsletterUrl, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(15000),
      body: JSON.stringify({ vorname: feld('vorname'), email: feld('email'), quelle: 'autohaus-newsletter', seite: location.pathname, zeitpunkt: new Date().toISOString() })
    });
    if (!r.ok) throw new Error(r.status);
    melden('NewsletterAngefragt'); fertig();
  } catch { zeige(fehler); }
  knopf.disabled = false;
});
