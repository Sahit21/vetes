/* Kabelplan „So läuft es bei unseren Kunden ab“: Beispielanrufe zum Anklicken. Ohne JavaScript bleibt der erste Anruf fertig sichtbar. */
(() => {
  // Zeilen: a = Anrufer, v = Assistent, t = was dabei passiert. Ziele: kalender, postfach.
  const ANRUFE = [
    { zeilen: [
      ['v', 'Autohaus Muster, guten Tag. Was kann ich für Sie tun?'], ['a', 'Mein Auto muss zur Inspektion. Am liebsten Dienstag früh.'],
      ['t', 'Freie Werkstatttermine geprüft'], ['v', 'Dienstag um 8 Uhr ist frei. Soll ich Sie eintragen?'], ['a', 'Ja, passt.'], ['t', 'Termin eingetragen', 'kalender'], ['t', 'Zusammenfassung verschickt', 'postfach']],
      kalender: ['Dienstag, 8:00 Uhr', 'Inspektion, mit Name und Rückrufnummer'], postfach: ['Neu für den Service', 'Inspektion am Dienstag, Termin ist eingetragen'] },
    { zeilen: [
      ['v', 'Autohaus Muster, guten Tag. Was kann ich für Sie tun?'], ['a', 'Ist der XC60 noch da? Den würde ich gern Probe fahren.'],
      ['t', 'Als Verkaufsanfrage erkannt'], ['v', 'Das gebe ich direkt an den Verkauf. Wann passt es Ihnen?'], ['a', 'Samstag gegen zehn.'], ['t', 'Wunschtermin vorgemerkt', 'kalender'], ['t', 'Anfrage an den Verkauf geschickt', 'postfach']],
      kalender: ['Samstag, 10:00 Uhr', 'Probefahrt XC60, noch zu bestätigen'], postfach: ['Neu für den Verkauf', 'Probefahrt XC60, Kunde wartet auf Bestätigung'] },
    { zeilen: [
      ['v', 'Autohaus Muster, guten Tag. Was kann ich für Sie tun?'], ['a', 'Es geht um meinen Garantiefall. Die Klimaanlage kühlt wieder nicht.'],
      ['t', 'Braucht einen Mitarbeiter'], ['v', 'Das klärt ein Kollege mit Ihnen. Wann erreichen wir Sie?'], ['a', 'Heute ab 16 Uhr.'], ['t', 'Rückruf an den Service gegeben', 'postfach']],
      postfach: ['Rückruf ab 16 Uhr', 'Garantiefall, Klimaanlage kühlt nicht'] }
  ];
  const plan = document.getElementById('kabelplan'), verlauf = document.getElementById('anruf-verlauf'), zeit = document.getElementById('anruf-zeit');
  const knoepfe = [...plan.querySelectorAll('[data-anruf]')], ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ziel = (z) => plan.querySelector(`[data-ziel="${z}"]`);
  const alt = Object.fromEntries(['kalender', 'postfach'].map((z) => [z, ziel(z).querySelector('p').textContent]));
  let uhren = [], takt = 0;
  const spaeter = (f, ms) => uhren.push(setTimeout(f, ms));

  function punkt(weg) {
    const p = plan.querySelector(`[data-weg="${weg}"]`);
    p.classList.remove('laeuft'); void p.getBoundingClientRect(); p.classList.add('laeuft');
  }
  function ankommen(z, [titel, text]) {
    const k = ziel(z), p = k.querySelector('p'), b = document.createElement('b');
    b.textContent = titel; p.replaceChildren(b, text); k.classList.add('da');
  }
  function spielen(n, sofort) {
    uhren.forEach(clearTimeout); uhren = []; clearInterval(takt);
    const anruf = ANRUFE[n];
    knoepfe.forEach((k, i) => k.setAttribute('aria-pressed', i === n));
    for (const z in alt) { ziel(z).classList.remove('da'); ziel(z).querySelector('p').textContent = alt[z]; }
    plan.querySelectorAll('.laeuft').forEach((p) => p.classList.remove('laeuft'));
    verlauf.replaceChildren(...anruf.zeilen.map(([art, text]) => {
      const li = document.createElement('li'); li.className = 'z-' + art;
      if (art !== 't') { const s = document.createElement('span'); s.className = 'nur-vorlesen'; s.textContent = art === 'a' ? 'Anrufer: ' : 'Assistent: '; li.append(s); }
      if (art === 't') { li.append(text); return li; }
      const satz = document.createElement('span'), punkte = document.createElement('span');
      satz.className = 'satz'; satz.textContent = text; punkte.className = 'punkte'; punkte.setAttribute('aria-hidden', 'true'); punkte.innerHTML = '<i></i><i></i><i></i>';
      li.append(satz, punkte); return li;
    }));
    const zeilen = [...verlauf.children];
    if (sofort) { zeilen.forEach((l) => l.classList.add('an')); ['kalender', 'postfach'].forEach((z) => anruf[z] && ankommen(z, anruf[z])); zeit.textContent = 'Anruf beendet'; return; }
    plan.classList.add('spricht'); punkt('rein');
    let sek = 0; zeit.textContent = '0:00';
    takt = setInterval(() => { sek += 1; zeit.textContent = '0:' + String(sek).padStart(2, '0'); }, 330);
    let t = 900;
    anruf.zeilen.forEach(([art, , z], i) => {
      if (art !== 't') { spaeter(() => zeilen[i].classList.add('tippt'), t); t += 750; }
      spaeter(() => { zeilen[i].classList.remove('tippt'); zeilen[i].classList.add('an'); if (z) { punkt(z); spaeter(() => ankommen(z, anruf[z]), 850); } }, t);
      t += art === 't' ? 900 : 1500;
    });
    spaeter(() => { clearInterval(takt); plan.classList.remove('spricht'); zeit.textContent = 'Anruf beendet'; }, t);
  }
  knoepfe.forEach((k, i) => k.addEventListener('click', () => spielen(i, ruhig)));
  if (ruhig || !('IntersectionObserver' in window)) { spielen(0, true); return; }
  new IntersectionObserver((e, o) => { if (e.some((x) => x.isIntersecting)) { o.disconnect(); spielen(0); } }, { threshold: .35 }).observe(plan.querySelector('.sys-m'));
})();
