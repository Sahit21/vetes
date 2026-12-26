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

const dialog = document.getElementById('quiz');
const inhalt = document.getElementById('quiz-inhalt');
const status = document.getElementById('quiz-status');
let antworten = [], schritt = 0;

function melden(name) {               // Zählt nur, wenn Pixel oder Tag Manager schon (mit Einwilligung) geladen sind
  if (typeof window.fbq === 'function') window.fbq('trackCustom', name);
  if (Array.isArray(window.dataLayer)) window.dataLayer.push({ event: name });
}

function rechnen(a) {
  const n = TAG[a[0]], q = ANTEIL[a[1]];
  const monat = Math.round(n * 22 * q / 1000) * 10;
  const basis = `${n} Anrufe am Tag, 22 Werktage, ${q} % verpasst. `;
  let titel = `Rund ${monat} verpasste Anrufe im Monat`, satz = basis + 'So viele Anrufer erreichen bei Ihnen vermutlich niemanden.';
  if (a[1] === 3) satz = basis + 'Gerechnet mit jedem zehnten Anruf, so wie wir es von den meisten Autohäusern hören.';
  if (a[1] === 0) { titel = 'Fast keiner? Das wäre selten.'; satz = 'Von den meisten Autohäusern hören wir, dass rund jeder zehnte Anruf verloren geht. Ob es bei Ihnen anders ist, steht in Ihrer Anrufliste.'; }
  return { monat, titel, satz };
}

const PFEIL = '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path class="pfeil" d="M4 12h16M13 5l7 7-7 7"/><path class="haken" d="M4 12.5l5.500 5.500L20 6.500"/></svg>';

function zeigen(html) {
  status.textContent = schritt < 4 ? `Frage ${schritt + 1} von 4` : 'Ihre erste Schätzung';
  inhalt.innerHTML = html;
  const h = inhalt.querySelector('h2'); h.tabIndex = -1; h.focus({ preventScroll: true });
  dialog.scrollTop = 0;
}

function frage() {
  const [text, optionen] = FRAGEN[schritt];
  zeigen(`<div class="q-frage"><h2>${text}</h2>
<div class="q-optionen">${optionen.map((o, i) => `<button type="button" data-antwort="${i}"${antworten[schritt] === i ? ' class="gewaehlt"' : ''}>${o}${PFEIL}</button>`).join('')}</div>
<div class="q-fuss">${schritt ? '<button type="button" data-zurueck>Zurück</button>' : '<span>Dauert etwa eine Minute</span>'}</div></div>`);
}

function ergebnis() {
  const e = rechnen(antworten);
  zeigen(`<div class="q-ergebnis"><h2>${e.titel}</h2><p>${e.satz}</p>
<form class="q-formular"><h3>Genau wissen statt schätzen</h3><p>Wir werten Ihre echte Anrufliste der letzten vier Wochen aus. Kostenlos.</p>
<label>Ihr Name<input name="name" autocomplete="name" required maxlength="120"></label>
<label>Autohaus<input name="autohaus" autocomplete="organization" required maxlength="160"></label>
<label>Telefon oder E-Mail<input name="kontakt" required maxlength="160"></label>
<label class="q-falle" aria-hidden="true">Webseite<input name="webseite" tabindex="-1" autocomplete="off"></label>
<div class="q-fehler" role="alert"></div>
<button type="submit">Anrufe auswerten lassen</button><div class="q-hinweis">Hinweise zum <a href="${CONFIG.datenschutzUrl}" target="_blank" rel="noopener">Datenschutz</a></div></form></div>`);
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
    if (inhalt.querySelector('.fest')) return;          // Doppelklick zählt nicht
    inhalt.querySelectorAll('.gewaehlt').forEach((k) => k.classList.remove('gewaehlt'));
    wahl.classList.add('gewaehlt'); wahl.parentElement.classList.add('fest');
    antworten = [...antworten.slice(0, schritt), Number(wahl.dataset.antwort)];
    setTimeout(() => {                                  // kurz den Haken zeigen, dann weiter
      if (!dialog.open || !wahl.isConnected) return;
      schritt++;
      if (schritt < 4) frage(); else { ergebnis(); melden('QuizAbgeschlossen'); }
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
