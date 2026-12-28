/* Aufklappmenü im Kopf: schließt nach Klick auf einen Link, bei Klick daneben und mit Escape */
(function () {
  var m = document.querySelector('.kopf-mehr'); if (!m) return;
  var knopf = m.querySelector('summary');
  m.addEventListener('click', function (e) { if (e.target.closest('a')) m.open = false; });
  document.addEventListener('click', function (e) { if (m.open && !m.contains(e.target)) m.open = false; });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && m.open) { m.open = false; knopf.focus(); } });
})();
