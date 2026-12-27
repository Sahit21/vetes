(function(){
var Q=[
 {f:'Wer soll den Assistenten einrichten?',a:[['Experten. Wir wollen damit keine Arbeit haben.',1],['Wir selbst. Bei uns hat jemand Zeit und Lust auf Technik.',0]]},
 {f:'Wie möchten Sie zahlen?',a:[['Die Einrichtung einmal, danach nur laufende Kosten wie Gesprächsminuten.',1],['Jeden Monat einen festen Betrag.',0]]},
 {f:'Wie soll sich der Assistent melden?',a:[['Mit Namen, Stimme und Begrüßung, die zu unserem Autohaus passen.',1],['Das ist uns nicht so wichtig.',0]]},
 {f:'Was für eine Lösung suchen Sie?',a:[['Eine, die um unsere Abläufe herum gebaut wird.',1],['Ein fertiges Produkt, das wir gleich ausprobieren können.',0]]}
];
/* je Frage und Antwort: Wunsch, VETES (1 ja, 0 nein), Text, Baukasten (1 ja, 0 nein), Text */
var E=[
 [['Selbst einrichten',0,'Einrichtung machen immer wir',1,'Ja, dafür ist er gemacht'],['Experten richten ein',1,'Ja, komplett',0,'Machen Sie selbst']],
 [['Fester Monatsbetrag',0,'Einrichtung einmal, dann laufende Kosten',1,'Ja, im Abo'],['Einrichtung einmal zahlen',1,'Ja, kein Monatsabo',0,'Zahlen Sie jeden Monat']],
 [['Auftritt nicht so wichtig',1,'Passt trotzdem zu Ihrem Haus',1,'Standard reicht aus'],['Im Auftritt Ihres Autohauses',1,'Ja, richten wir ein',1,'Möglich, stellen Sie selbst ein']],
 [['Fertiges Produkt zum Ausprobieren',0,'Wir bauen erst nach dem Gespräch',1,'Ja, meist sofort'],['Um Ihre Abläufe gebaut',1,'Ja, von Anfang an',0,'Nur so weit, wie Sie es selbst bauen']]
];
var w=document.getElementById('passt-quiz');if(!w)return;var n=0,ant=[];
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
function link(h,c,x){var a=el('a',c,x);a.href=h;return a}
function zeig(fokus){
 w.textContent='';if(n>=Q.length)return ergebnis();
 var k=el('div','qz-kopf');k.appendChild(el('span','','Frage '+(n+1)+' von '+Q.length));
 var b=el('div','qz-balken');b.setAttribute('aria-hidden','true');Q.forEach(function(_,i){b.appendChild(el('i',i<=n?'an':''))});k.appendChild(b);w.appendChild(k);
 var h=el('h2','',Q[n].f);h.tabIndex=-1;w.appendChild(h);
 var g=el('div','qz-antworten');Q[n].a.forEach(function(a){var x=el('button',ant[n]===a[1]?'gewaehlt':'',a[0]);x.type='button';x.onclick=function(){ant[n]=a[1];n++;zeig(1)};g.appendChild(x)});w.appendChild(g);
 if(n){var z=el('button','qz-zurueck','Zurück');z.type='button';z.onclick=function(){n--;zeig(1)};w.appendChild(z)}
 if(fokus)h.focus({preventScroll:true});
}
function zelle(ok,t,name){var d=el('td');d.dataset.t=name;var p=el('span','qz-punkt '+(ok?'ja':'nein'));p.setAttribute('role','img');p.setAttribute('aria-label',ok?'Passt':'Passt nicht');d.appendChild(p);d.appendChild(document.createTextNode(t));return d}
function ergebnis(){
 var s=ant.reduce(function(a,b){return a+b},0),selbst=!ant[0],mon=!ant[1],T,X;
 if(s>=3){T='VETES passt zu Ihnen.';X=s===4?'Alle vier Antworten sprechen für eine Lösung, die wir für Sie bauen und einrichten.':'Drei von vier Antworten sprechen für uns. Den offenen Punkt klären wir im Gespräch.'}
 else if(s===2){T='Hier passt beides.';X='Zwei Antworten sprechen für VETES, zwei für einen Baukasten. Im Gespräch finden wir schnell heraus, was für Ihr Haus wichtiger ist.'}
 else{T='Ein anderer Anbieter passt wohl besser.';X=selbst?'Sie möchten vor allem selbst einrichten und ausprobieren. Dafür ist ein Baukasten die bessere Wahl.':'Sie suchen ein fertiges Produkt mit festem Monatsbetrag. Das bieten andere Anbieter an.'}
 var h=el('h2','',T);h.tabIndex=-1;w.appendChild(h);w.appendChild(el('p','qz-text',X));
 var d=el('div','rg-tabelle rg-duell qz-tabelle'),t=el('table'),r=el('tr');['Ihr Wunsch','VETES','Baukasten im Monatsabo'].forEach(function(x){var c=el('th','',x);c.scope='col';r.appendChild(c)});
 var th=el('thead');th.appendChild(r);t.appendChild(th);var tb=el('tbody');
 ant.forEach(function(a,i){var e=E[i][a],z=el('tr'),c=el('th','',e[0]);c.scope='row';z.appendChild(c);z.appendChild(zelle(e[1],e[2],'VETES'));z.appendChild(zelle(e[3],e[4],'Baukasten im Monatsabo'));tb.appendChild(z)});
 t.appendChild(tb);d.appendChild(t);w.appendChild(d);
 var c=el('div','qz-weiter');
 if(s>=2){c.appendChild(link('/autohaus-erstgespraech','knopf','Analysegespräch vereinbaren'))}
 else if(selbst){c.appendChild(link('/vergleiche/vetes-oder-fonio','qz-link','fonio ansehen'));c.appendChild(link('/vergleiche/vetes-oder-famulor','qz-link','Famulor ansehen'))}
 else{c.appendChild(link('/vergleiche/vetes-oder-rund-getcarl','qz-link','RUND ansehen'));c.appendChild(link('/vergleiche/vetes-oder-flowlyne','qz-link','FlowLyne ansehen'))}
 w.appendChild(c);
 var z=el('button','qz-zurueck','Nochmal von vorn');z.type='button';z.onclick=function(){n=0;ant=[];zeig(1)};w.appendChild(z);
 h.focus({preventScroll:true});var o=w.getBoundingClientRect().top;if(o<0)window.scrollBy(0,o-110);
}
zeig(0);
})();
