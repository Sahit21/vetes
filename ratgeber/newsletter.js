/* Newsletter-Anmeldung auf den Ratgeber-Seiten. Vorschau und lokaler Test verschicken nichts. */
(function () {
  var URL_ = 'https://n8n.ssahit.de/webhook/vetes-newsletter';
  var form = document.getElementById('news-form'); if (!form) return;
  var m = form.querySelector('.news-meldung'), knopf = form.querySelector('[type=submit]');
  var VORSCHAU = /\.vercel\.app$|^localhost$/.test(location.hostname);
  function wert(k) { return form.elements[k].value.trim(); }
  function zeige(t, ok) { m.textContent = t; m.classList.toggle('ok', !!ok); }
  function fertig() { form.reset(); zeige('Danke. Wir melden uns, sobald der Newsletter startet.', true); }
  form.addEventListener('submit', async function (ev) {
    ev.preventDefault(); zeige('');
    if (!wert('vorname')) { zeige('Bitte geben Sie Ihren Vornamen ein.'); form.elements.vorname.focus(); return; }
    if (!/^\S+@\S+\.\S+$/.test(wert('email'))) { zeige('Bitte geben Sie eine gültige E-Mail-Adresse ein.'); form.elements.email.focus(); return; }
    if (wert('webseite') || VORSCHAU) return fertig();
    knopf.disabled = true;
    try {
      var r = await fetch(URL_, { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(15000), body: JSON.stringify({ vorname: wert('vorname'), email: wert('email'), seite: location.pathname }) });
      if (!r.ok) throw new Error(r.status);
      fertig();
    } catch (e) { zeige('Das hat gerade nicht geklappt. Schreiben Sie uns kurz an info@vetes-ai.de.'); }
    knopf.disabled = false;
  });
})();
