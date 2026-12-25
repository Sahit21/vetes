/* VETES Autohaus-Seite: Quiz-Pop-up, Formular, Video. Kein Framework nötig. */
const CONFIG = {
  // Webhook, der das Formular annimmt (POST, JSON). Leer = Formular zeigt statt "Danke" einen Hinweis mit Telefonnummer.
  formularUrl: '',
  // Webhook für die Newsletter-Anmeldung (POST, JSON). Leer = Hinweis mit E-Mail-Adresse. Der Workflow muss die Bestätigungsmail verschicken.
  newsletterUrl: '',
  // Verkaufsvideo: .mp4-Pfad oder Einbett-Link (YouTube-nocookie, Vimeo). Leer = nur Standbild ohne Abspielknopf.
  videoUrl: '',
  terminUrl: 'https://www.vetes-ai.de/erstgespraech',
  datenschutzUrl: 'https://www.vetes-ai.de/datenschutz.html',
  telefon: '0661 97423950'
};

const FRAGEN = [
  ['Wie viele Anrufe bekommt Ihr Autohaus am Tag?', ['Bis 20', '20 bis 50', '50 bis 100', 'Über 100']],
  ['Und wie viele davon nimmt niemand an?', ['Fast keinen', 'Etwa jeden zehnten', 'Jeden fünften oder mehr', 'Weiß ich nicht']],
  ['Wann klingelt es bei Ihnen am meisten?', ['Morgens', 'Mittags', 'Nach Feierabend', 'Den ganzen Tag']],
  ['Letzte Frage: Was passiert mit einem verpassten Anruf?', ['Wir rufen zurück', 'Mailbox', 'Er bleibt oft liegen', 'Ganz verschieden']]
];
const TAG = [15, 35, 75, 120];        // gerechnete Anrufe pro Tag je Antwort auf Frage 1
const ANTEIL = [2, 10, 20, 10];       // verpasste Anrufe in Prozent je Antwort auf Frage 2
const VERLAUF = [                     // Gewichte je Stunde, 7 bis 20 Uhr, je Antwort auf Frage 3
  [6, 10, 10, 8, 5, 4, 3, 4, 4, 5, 4, 3, 1, 1], [2, 4, 5, 7, 9, 10, 10, 7, 5, 4, 3, 2, 1, 1],
  [2, 5, 5, 4, 4, 3, 3, 3, 4, 5, 8, 10, 8, 5], [5, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 5, 3, 2]
];

const dialog = document.getElementById('quiz');
const inhalt = document.getElementById('quiz-inhalt');
const status = document.getElementById('quiz-status');
let antworten = [], schritt = 0;

function melden(name) {               // Zählt nur, wenn Pixel oder Tag Manager schon (mit Einwilligung) geladen sind
  if (typeof window.fbq === 'function') window.fbq('trackCustom', name);
  if (Array.isArray(window.dataLayer)) window.dataLayer.push({ event: name });
}

function rechnen(a) {
  const n = TAG[a[0]], q = ANTEIL[a[1]], w = VERLAUF[a[2]], summe = w.reduce((x, y) => x + y, 0);
  const c = w.map((x) => Math.floor(x / summe * n));
  const rest = w.map((x, i) => [x / summe * n - c[i], i]).sort((x, y) => y[0] - x[0]);
  for (let k = 0, r = n - c.reduce((x, y) => x + y, 0); k < r; k++) c[rest[k][1]]++;
  const weg = Math.max(1, Math.round(n * q / 100)), m = c.map(() => 0);
  const voll = c.map((x, i) => [x, i]).sort((x, y) => y[0] - x[0]);
  for (let k = 0, i = 0; k < weg && i < 400; i++) { const j = voll[(i * 3) % 14][1]; if (m[j] < Math.ceil(c[j] / 2)) { m[j]++; k++; } }
  const monat = Math.round(n * 22 * q / 1000) * 10;
  const basis = `${n} Anrufe am Tag, 22 Werktage, ${q} % verpasst. `;
  let titel = `Rund ${monat} verpasste Anrufe im Monat`, satz = basis + 'So viele Anrufer erreichen bei Ihnen vermutlich niemanden.';
  if (a[1] === 3) satz = basis + 'Gerechnet mit jedem zehnten Anruf, so wie wir es von den meisten Autohäusern hören.';
  if (a[1] === 0) { titel = 'Fast keiner? Das wäre selten.'; satz = 'Von den meisten Autohäusern hören wir, dass rund jeder zehnte Anruf verloren geht. Ob es bei Ihnen anders ist, steht in Ihrer Anrufliste.'; }
  return { n, weg, c, m, monat, titel, satz, punkt: Math.min(26, Math.floor(214 / Math.max(...c)) - 3) };
}

function zeigen(html, breit) {
  dialog.classList.toggle('breit', !!breit);
  status.textContent = schritt < 4 ? 'stellt vier kurze Fragen' : 'hat Ihre Antworten ausgewertet';
  inhalt.innerHTML = html;
  const h = inhalt.querySelector('h2'); h.tabIndex = -1; h.focus({ preventScroll: true });
  dialog.scrollTop = 0;
}

function frage() {
  const [text, optionen] = FRAGEN[schritt];
  zeigen(`<div class="q-frage"><div class="q-kopftext">${schritt === 0 ? '<p>Guten Tag, hier ist der Assistent von VETES. Ich habe vier kurze Fragen.</p>' : ''}<h2>${text}</h2></div>
<div class="q-optionen">${optionen.map((o, i) => `<button type="button" data-antwort="${i}"${antworten[schritt] === i ? ' class="gewaehlt"' : ''}>${o}</button>`).join('')}</div>
<div class="q-fuss"><span>Frage ${schritt + 1} von 4</span>${schritt ? '<button type="button" data-zurueck>Zurück</button>' : ''}</div></div>`);
}

function ergebnis() {
  const e = rechnen(antworten);
  zeigen(`<div class="q-ergebnis"><div class="q-schaetzung"><div class="q-klein">Ihre erste Schätzung</div><h2>${e.titel}</h2>
<div class="q-diagramm" role="img" aria-label="Ein Punkt je Anruf nach Uhrzeit: ${e.n - e.weg} angenommen, ${e.weg} verpasst">${e.c.map((x, i) => `<div>${Array.from({ length: x }, (_, k) => `<i style="width:min(${e.punkt}px,4.8cqw)"${k >= x - e.m[i] ? ' class="weg"' : ''}></i>`).join('')}</div>`).join('')}</div>
<div class="q-achse"><span>7 Uhr</span><span>12 Uhr</span><span>16 Uhr</span><span>20 Uhr</span></div>
<div class="q-legende"><span><i></i>${e.n - e.weg} angenommen</span><span><i class="weg"></i><b>${e.weg} verpasst</b></span></div><p>${e.satz}</p></div>
<form class="q-formular"><h3>Genau wissen statt schätzen</h3><p>Wir werten Ihre echte Anrufliste der letzten vier Wochen aus. Kostenlos.</p>
<label>Ihr Name<input name="name" autocomplete="name" required maxlength="120"></label>
<label>Autohaus<input name="autohaus" autocomplete="organization" required maxlength="160"></label>
<label>Telefon oder E-Mail<input name="kontakt" required maxlength="160"></label>
<label class="q-falle" aria-hidden="true">Webseite<input name="webseite" tabindex="-1" autocomplete="off"></label>
<div class="q-fehler" role="alert"></div>
<button type="submit">Anrufe auswerten lassen</button><div class="q-hinweis">Hinweise zum <a href="${CONFIG.datenschutzUrl}" target="_blank" rel="noopener">Datenschutz</a></div></form></div>`, true);
}

function danke() {
  zeigen(`<div class="q-danke"><h2>Danke, wir melden uns.</h2><p>Als Nächstes klären wir kurz, über welchen Anbieter Sie telefonieren. Die Anrufliste holen wir dann mit Ihnen zusammen oder direkt bei Ihrem Telefon-Dienstleister.</p>
<p>Wenn Sie nicht warten möchten, suchen Sie sich gleich einen Termin aus.</p><a href="${CONFIG.terminUrl}">Termin aussuchen</a></div>`);
}

async function senden(form) {
  const f = new FormData(form), knopf = form.querySelector('[type=submit]'), fehler = form.querySelector('.q-fehler');
  const feld = (k) => String(f.get(k) || '').trim();
  const hinweis = `Das hat gerade nicht geklappt. Bitte rufen Sie uns kurz an: ${CONFIG.telefon}`;
  fehler.textContent = '';
  const kontakt = feld('kontakt');
  if (!feld('name') || !feld('autohaus')) { fehler.textContent = 'Bitte füllen Sie alle Felder aus.'; return; }
  if (!/^\S+@\S+\.\S+$/.test(kontakt) && kontakt.replace(/\D/g, '').length < 6) { fehler.textContent = 'Bitte geben Sie eine gültige Telefonnummer oder E-Mail-Adresse an.'; return; }
  if (feld('webseite')) { danke(); return; }   // Spam-Falle
  if (!CONFIG.formularUrl) { fehler.textContent = hinweis; return; }
  knopf.disabled = true;
  try {
    const e = rechnen(antworten);
    const r = await fetch(CONFIG.formularUrl, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(15000),
      body: JSON.stringify({
        name: feld('name'), autohaus: feld('autohaus'), kontakt,
        anrufe_pro_tag: FRAGEN[0][1][antworten[0]], verpasst: FRAGEN[1][1][antworten[1]],
        stosszeit: FRAGEN[2][1][antworten[2]], umgang: FRAGEN[3][1][antworten[3]],
        schaetzung_monat: e.monat, quelle: 'autohaus-landingpage', seite: location.pathname, zeitpunkt: new Date().toISOString()
      })
    });
    if (!r.ok) throw new Error(r.status);
    melden('AnalyseAngefragt'); danke();
  } catch { fehler.textContent = hinweis; knopf.disabled = false; }
}

document.addEventListener('click', (ev) => {
  if (ev.target.closest('[data-quiz]')) { antworten = []; schritt = 0; frage(); dialog.showModal(); melden('QuizGestartet'); }
});
dialog.addEventListener('click', (ev) => {
  const wahl = ev.target.closest('[data-antwort]');
  if (wahl) {
    antworten = [...antworten.slice(0, schritt), Number(wahl.dataset.antwort)]; schritt++;
    if (schritt < 4) frage(); else { ergebnis(); melden('QuizAbgeschlossen'); }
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
