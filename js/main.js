/* SV Fortuna Genthin – gemeinsames Script für alle Seiten.
   Die Inhalte kommen aus daten/spiele.json und daten/verein.json.
   Hier muss normalerweise nichts geändert werden. */
(function () {
  "use strict";

  var VEREIN = "SV Fortuna Genthin";
  var VEREIN_KURZ = "Fortuna Genthin";

  /* ---------- Icons ---------- */
  var ICON = {
    start: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>',
    spielplan: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    mannschaft: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.2c2.9.4 5 2.9 5 5.8"/>',
    galerie: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="M21 16l-5-5-8 8"/>',
    kontakt: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
    download: '<path d="M12 3v12M7 10l5 5 5-5"/><path d="M4 19h16"/>',
    telefon: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2"/>',
    ort: '<path d="M12 21s-7-6.2-7-11a7 7 0 0114 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
    person: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8"/>',
    link: '<path d="M10 14a5 5 0 007 0l3-3a5 5 0 00-7-7l-1 1"/><path d="M14 10a5 5 0 00-7 0l-3 3a5 5 0 007 7l1-1"/>',
    stift: '<path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>',
    kamera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    aufstellung: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 12h18"/><circle cx="12" cy="12" r="3"/><path d="M8 3v3h8V3M8 21v-3h8v3"/>',
    konto: '<circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="10" r="3.2"/><path d="M6.2 18.6c1.3-2.3 3.4-3.6 5.8-3.6s4.5 1.3 5.8 3.6"/>'
  };
  function icon(name) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON[name] + "</svg>";
  }

  /* ---------- Kopf, Navigation, Fuß ---------- */
  var SEITEN = [
    { id: "start", titel: "Start", url: "./" },
    { id: "spielplan", titel: "Spielplan", url: "spielplan.html" },
    { id: "mannschaft", titel: "Team", url: "mannschaft.html" },
    { id: "galerie", titel: "Galerie", url: "galerie.html" },
    { id: "kontakt", titel: "Kontakt", url: "kontakt.html" }
  ];
  var seite = document.body.getAttribute("data-seite");

  function baueRahmen() {
    var nav = SEITEN.map(function (s) {
      return '<a href="' + s.url + '"' + (s.id === seite || (seite === "spiel" && s.id === "spielplan") ? ' aria-current="page"' : "") + ">" + icon(s.id) + "<span>" + s.titel + "</span></a>";
    }).join("");
    var kopf = document.createElement("header");
    kopf.className = "kopf";
    kopf.innerHTML =
      '<div class="container">' +
      '<a class="marke" href="./"><span class="logo-schild"><img src="bilder/logo.png" alt="Vereinslogo Fortuna 89" width="27" height="40"></span><span><strong>' + VEREIN + "</strong><small>Herren · Kreisliga</small></span></a>" +
      '<nav class="nav" aria-label="Hauptmenü">' + nav + "</nav>" +
      '<a class="konto-link" href="intern.html"' + (seite === "intern" ? ' aria-current="page"' : "") + ' title="Mitgliederbereich" aria-label="Mitgliederbereich – ' + (angemeldet() ? "Mein Bereich" : "Anmelden") + '">' + icon("konto") +
      '<span class="konto-text">' + (angemeldet() ? "Mein Bereich" : "Anmelden") + "</span></a>" +
      "</div>";
    document.body.insertBefore(kopf, document.body.firstChild);

    var fuss = document.createElement("footer");
    fuss.className = "fuss";
    fuss.innerHTML = '<div class="container"><p><strong>' + VEREIN + "</strong> · Grün-Weiß seit jeher</p>" +
      '<p>Spielplan &amp; Ergebnisse: <a href="https://www.fussball.de" target="_blank" rel="noopener">fussball.de</a></p>' +
      '<p><a href="kontakt.html">Kontakt</a> · <a href="impressum.html">Impressum &amp; Datenschutz</a></p></div>';
    document.body.appendChild(fuss);
  }

  /* ---------- Hilfsfunktionen ---------- */
  function esc(wert) {
    return String(wert == null ? "" : wert)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function istPlatzhalter(wert) {
    return /PLATZHALTER/i.test(String(wert || ""));
  }
  // Text ausgeben – Platzhalter werden gelb markiert
  function t(wert) {
    var s = esc(wert);
    return istPlatzhalter(wert) ? '<span class="platzhalter" title="Bitte in der JSON-Datei ersetzen">' + s + "</span>" : s;
  }
  function sichererLink(url) {
    return /^https?:\/\//i.test(String(url || "").trim()) && !istPlatzhalter(url);
  }

  function ladeJson(pfad) {
    return fetch(pfad + "?v=" + Date.now(), { cache: "no-store" })
      .then(function (antwort) {
        if (!antwort.ok) throw new Error("Datei <code>" + pfad + "</code> wurde nicht gefunden.");
        return antwort.text();
      })
      .then(function (text) {
        try {
          return JSON.parse(text);
        } catch (e) {
          throw new Error("In <code>" + pfad + "</code> ist ein Tippfehler. Häufige Ursachen: fehlendes Komma zwischen zwei Spielen, " +
            "ein Komma zu viel nach dem letzten Eintrag oder fehlende Anführungszeichen. <br><small>Technische Meldung: " + esc(e.message) + "</small>");
        }
      });
  }

  /* ---------- Google-Tabelle (Mannschaft & Fotos vom Handy pflegen) ----------
     In daten/verein.json steht bei "google_tabelle" der Link zur Tabelle.
     Reiter: "Spieler" (Nummer, Name, Position, Foto), "Trainer" (Name, Rolle, Foto),
     "Fotos" (Datum, Gegner, Link). Die Tabelle muss für "Jeder mit dem Link" lesbar sein. */
  var vereinCache = null;
  function ladeVereinRoh() {
    if (!vereinCache) vereinCache = ladeJson("daten/verein.json");
    return vereinCache;
  }
  function tabellenId(wert) {
    wert = String(wert || "").trim();
    var m = /\/d\/([a-zA-Z0-9_-]{20,})/.exec(wert);
    if (m) return m[1];
    return /^[a-zA-Z0-9_-]{20,}$/.test(wert) ? wert : "";
  }
  function parseCsv(text) {
    var zeilen = [], zeile = [], feld = "", inQ = false;
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (inQ) {
        if (c === '"') { if (text[i + 1] === '"') { feld += '"'; i++; } else inQ = false; }
        else feld += c;
      } else if (c === '"') inQ = true;
      else if (c === ",") { zeile.push(feld); feld = ""; }
      else if (c === "\n" || c === "\r") {
        if (c === "\r" && text[i + 1] === "\n") i++;
        zeile.push(feld); zeilen.push(zeile); zeile = []; feld = "";
      } else feld += c;
    }
    if (feld || zeile.length) { zeile.push(feld); zeilen.push(zeile); }
    return zeilen;
  }
  var SPALTEN = {
    nummer: ["nummer", "nr", "nr.", "rückennummer", "trikotnummer"],
    name: ["name", "vorname nachname", "spieler", "trainer"],
    position: ["position", "pos"],
    foto: ["foto", "bild", "foto-link", "fotolink"],
    rolle: ["rolle", "funktion", "aufgabe"],
    datum: ["datum", "spieltag", "spieldatum"],
    gegner: ["gegner"],
    link: ["link", "fotos", "drive-link", "drivelink", "ordner", "ordner-link", "google drive"]
  };
  // Liest einen Reiter der Google-Tabelle als Liste von Objekten
  function ladeReiter(id, reiter, pflicht) {
    var url = "https://docs.google.com/spreadsheets/d/" + id + "/gviz/tq?tqx=out:csv&headers=1&sheet=" + encodeURIComponent(reiter) + "&t=" + Date.now();
    return fetch(url, { cache: "no-store" }).then(function (a) {
      if (!a.ok) throw new Error("Google-Tabelle nicht erreichbar (" + a.status + ")");
      return a.text();
    }).then(function (text) {
      var z = parseCsv(text);
      if (!z.length) return [];
      var kopf = z[0].map(function (h) { return h.trim().toLowerCase(); });
      var index = {};
      Object.keys(SPALTEN).forEach(function (k) {
        for (var i = 0; i < kopf.length; i++) if (SPALTEN[k].indexOf(kopf[i]) >= 0) { index[k] = i; return; }
      });
      // Fehlt ein Reiter, liefert Google den ersten – dann passen die Spalten nicht.
      if (pflicht.some(function (k) { return index[k] == null; })) throw new Error("Reiter „" + reiter + "“ fehlt oder hat andere Spaltennamen");
      return z.slice(1).map(function (r) {
        var o = {};
        Object.keys(index).forEach(function (k) { o[k] = String(r[index[k]] || "").trim(); });
        return o;
      });
    });
  }
  // Verein laden – Spieler und Trainer kommen aus der Google-Tabelle, falls eingetragen
  function ladeVerein() {
    return ladeVereinRoh().then(function (daten) {
      var id = tabellenId(daten.google_tabelle);
      if (!id) return daten;
      return Promise.all([
        ladeReiter(id, "Spieler", ["name"]),
        ladeReiter(id, "Trainer", ["name"]).catch(function () { return null; })
      ]).then(function (r) {
        var kopie = Object.assign({}, daten);
        kopie.spieler = r[0].filter(function (p) { return p.name; });
        if (r[1]) kopie.trainer = r[1].filter(function (p) { return p.name; });
        return kopie;
      }).catch(function (e) {
        console.warn("Google-Tabelle:", e);
        return daten;
      });
    });
  }
  function datumAusTabelle(wert) {
    wert = String(wert || "").trim();
    var m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(wert);
    if (m) return m[1] + "-" + m[2].padStart(2, "0") + "-" + m[3].padStart(2, "0");
    m = /^(\d{1,2})[./](\d{1,2})[./](\d{2,4})/.exec(wert);
    if (m) return (m[3].length === 2 ? "20" + m[3] : m[3]) + "-" + m[2].padStart(2, "0") + "-" + m[1].padStart(2, "0");
    return "";
  }
  // Spiele laden – Foto-Links aus dem Reiter "Fotos" der Google-Tabelle werden dazugemischt
  function ladeSpiele() {
    return Promise.all([ladeJson("daten/spiele.json"), ladeVereinRoh().catch(function () { return {}; })]).then(function (r) {
      var daten = r[0], id = tabellenId(r[1].google_tabelle);
      if (!id || !daten || !Array.isArray(daten.spiele)) return daten;
      return ladeReiter(id, "Fotos", ["datum", "link"]).then(function (fotos) {
        fotos.forEach(function (f) {
          var tag = datumAusTabelle(f.datum);
          if (!tag || !/^https?:\/\//i.test(f.link)) return;
          var amTag = daten.spiele.filter(function (s) { return s.datum === tag; });
          var g = (f.gegner || "").toLowerCase();
          var treffer = (g && amTag.filter(function (s) { return String(s.gegner || "").toLowerCase().indexOf(g) >= 0; })[0]) || amTag[0];
          if (treffer) treffer.fotos = f.link;
        });
        return daten;
      }).catch(function (e) {
        console.warn("Google-Tabelle (Fotos):", e);
        return daten;
      });
    });
  }
  // Google-Drive-Links in einbettbare Adressen umwandeln
  function driveDateiId(url) {
    var m = /drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=)([a-zA-Z0-9_-]{10,})/.exec(String(url || ""));
    return m ? m[1] : "";
  }
  function driveOrdnerId(url) {
    var m = /drive\.google\.com\/drive\/(?:u\/\d+\/)?folders\/([a-zA-Z0-9_-]{10,})/.exec(String(url || ""));
    return m ? m[1] : "";
  }
  function bildAdresse(pfad) {
    var id = driveDateiId(pfad);
    return id ? "https://drive.google.com/thumbnail?id=" + id + "&sz=w600" : String(pfad || "").trim();
  }

  function zeigeFehler(ziel, fehler) {
    if (!ziel) return;
    var meldung = fehler && fehler.message ? fehler.message : String(fehler);
    if (location.protocol === "file:") {
      meldung = "Die Seite wurde direkt als Datei geöffnet. Die Daten laden nur über einen Webserver, z.&nbsp;B. auf GitHub Pages.";
    }
    ziel.innerHTML = '<div class="fehler"><strong>Daten konnten nicht geladen werden.</strong><br>' + meldung + "</div>";
  }

  var WOCHENTAG = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
  var MONAT = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
  var MONAT_LANG = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];

  function isoDatum(d) {
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function datumLang(d) {
    return WOCHENTAG[d.getDay()] + ", " + d.getDate() + ". " + MONAT_LANG[d.getMonth()] + " " + d.getFullYear();
  }

  /* ---------- Spiele aufbereiten ---------- */
  function bereiteSpieleVor(daten) {
    var liste = (daten && Array.isArray(daten.spiele)) ? daten.spiele : [];
    var probleme = [];
    var spiele = [];

    liste.forEach(function (roh, i) {
      var nr = i + 1;
      var m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(roh.datum || "").trim());
      if (!m) {
        probleme.push("Spiel Nr. " + nr + " (" + esc(roh.gegner || "ohne Gegner") + "): Datum „" + esc(roh.datum) + "“ bitte im Format JJJJ-MM-TT schreiben, z.&nbsp;B. 2026-11-29.");
        return;
      }
      var zeit = /^(\d{1,2}):(\d{2})$/.exec(String(roh.uhrzeit || "").trim());
      var d = new Date(+m[1], +m[2] - 1, +m[3], zeit ? +zeit[1] : 0, zeit ? +zeit[2] : 0);

      var tore = null;
      var erg = String(roh.ergebnis || "").trim();
      if (erg && !roh.status) {
        var e = /^(\d+)\s*[:\-]\s*(\d+)$/.exec(erg);
        if (e) tore = { wir: +e[1], die: +e[2] };
        else probleme.push("Spiel Nr. " + nr + " (" + esc(roh.gegner) + "): Ergebnis „" + esc(erg) + "“ bitte so schreiben: 2:1 (zuerst unsere Tore).");
      }

      var heim = roh.heim !== false;
      var ausgang = null;
      if (tore) ausgang = tore.wir > tore.die ? "s" : (tore.wir === tore.die ? "u" : "n");

      spiele.push({
        datum: d,
        hatUhrzeit: !!zeit,
        uhrzeit: zeit ? zeit[1].padStart(2, "0") + ":" + zeit[2] : "",
        gegner: roh.gegner || "Gegner offen",
        heim: heim,
        wettbewerb: roh.wettbewerb || "",
        tore: tore,
        ausgang: ausgang,
        fotos: String(roh.fotos || "").trim(),
        status: String(roh.status || "").trim(),
        liga: roh.typ ? roh.typ === "ME" : /liga/i.test(roh.wettbewerb || ""),
        ort: String(roh.ort || "").trim(),
        link: String(roh.link || "").trim(),
        id: String(roh.id || "").trim(),
        aufstellung: roh.aufstellung && Array.isArray(roh.aufstellung.startelf) && roh.aufstellung.startelf.length ? roh.aufstellung : null
      });
    });

    spiele.sort(function (a, b) { return a.datum - b.datum; });
    return { spiele: spiele, probleme: probleme, saison: daten && daten.saison };
  }

  function gespielt(spiele) { return spiele.filter(function (s) { return s.tore; }); }
  function kommend(spiele) {
    var heute = new Date(); heute.setHours(0, 0, 0, 0);
    return spiele.filter(function (s) { return !s.tore && !s.status && s.datum >= heute; });
  }
  function istAbgesagt(s) { return !!s.status; }
  function statusText(s) {
    return /absetz/i.test(s.status) ? "abgesagt" : s.status;
  }

  function heimGast(s) {
    var wir = '<span class="team wir">' + VEREIN_KURZ + "</span>";
    var die = '<span class="team">' + t(s.gegner) + "</span>";
    return s.heim ? [wir, die] : [die, wir];
  }
  function standText(s) {
    return s.heim ? s.tore.wir + ":" + s.tore.die : s.tore.die + ":" + s.tore.wir;
  }
  var AUSGANG = { s: "Sieg", u: "Unentschieden", n: "Niederlage" };
  var MARKER = { s: "S", u: "U", n: "N" };

  function spielKopf(s) {
    return '<div class="spiel-kopf">' +
      (s.wettbewerb ? '<span class="wettbewerb">' + t(s.wettbewerb) + "</span>" : "") +
      "<span>" + datumLang(s.datum) + (s.hatUhrzeit ? " · " + s.uhrzeit + " Uhr" : "") + "</span>" +
      "<span>" + (s.heim ? "Heimspiel" : "Auswärts") + "</span></div>";
  }

  function paarung(s, mitErgebnis) {
    var t2 = heimGast(s);
    var mitte = mitErgebnis && s.tore
      ? '<span class="stand" aria-label="Endstand ' + standText(s) + '">' + standText(s) + "</span>"
      : '<span class="stand offen">' + (s.hatUhrzeit ? s.uhrzeit : "vs.") + "</span>";
    return '<div class="paarung">' + t2[0] + mitte + t2[1] + "</div>";
  }

  function countdown(s) {
    var heute = new Date(); heute.setHours(0, 0, 0, 0);
    var tag = new Date(s.datum); tag.setHours(0, 0, 0, 0);
    var diff = Math.round((tag - heute) / 86400000);
    if (diff === 0) return "Heute ist Spieltag!";
    if (diff === 1) return "Morgen ist Spieltag";
    return "Noch " + diff + " Tage";
  }

  function problemHinweis(probleme) {
    if (!probleme.length) return "";
    return '<div class="hinweis-platzhalter"><strong>Hinweis zu spiele.json:</strong><ul style="margin:.4em 0 0;padding-left:1.2em">' +
      probleme.map(function (p) { return "<li>" + p + "</li>"; }).join("") + "</ul></div>";
  }

  function zeileHtml(s) {
    var rechts = istAbgesagt(s)
      ? '<span class="status">' + esc(statusText(s)) + "</span>"
      : s.tore
      ? '<span class="resultat"><span class="text-' + s.ausgang + '">' + standText(s) + '</span><span class="marker ' + s.ausgang + '" title="' + AUSGANG[s.ausgang] + '">' + MARKER[s.ausgang] + "</span></span>"
      : (s.datum < new Date() ? '<span class="status">Ergebnis folgt</span>' : '<span class="uhr">' + (s.hatUhrzeit ? s.uhrzeit : "–") + "</span>");
    var gegnerZeile = (s.heim ? VEREIN_KURZ + " – " + t(s.gegner) : t(s.gegner) + " – " + VEREIN_KURZ);
    var stark = s.aufstellung && s.id
      ? '<a href="' + spielAdresse(s) + '">' + gegnerZeile + "</a>"
      : sichererLink(s.link) ? '<a href="' + esc(s.link) + '" target="_blank" rel="noopener">' + gegnerZeile + "</a>" : gegnerZeile;
    return '<li class="zeile' + (istAbgesagt(s) ? " abgesagt" : "") + '">' +
      '<span class="datum"><b>' + s.datum.getDate() + "</b><small>" + MONAT[s.datum.getMonth()] + "</small></span>" +
      '<span class="info"><strong>' + stark + "</strong><small>" + WOCHENTAG[s.datum.getDay()] + " · " +
      (s.heim ? "Heim" : "Auswärts") + (s.wettbewerb ? " · " + t(s.wettbewerb) : "") +
      (s.aufstellung && s.id ? ' · <a class="chip-link" href="' + spielAdresse(s) + '">Aufstellung</a>' : "") + "</small></span>" +
      rechts + "</li>";
  }

  function bilanzHtml(spiele) {
    var g = gespielt(spiele).filter(function (s) { return s.liga; });
    var z = { s: 0, u: 0, n: 0, tw: 0, td: 0 };
    g.forEach(function (s) { z[s.ausgang]++; z.tw += s.tore.wir; z.td += s.tore.die; });
    return '<div class="bilanz">' +
      "<div><b>" + z.s + "</b><span>Siege</span></div>" +
      "<div><b>" + z.u + "</b><span>Remis</span></div>" +
      "<div><b>" + z.n + "</b><span>Niederl.</span></div>" +
      "<div><b>" + z.tw + ":" + z.td + "</b><span>Tore</span></div></div>" +
      '<p class="bilanz-hinweis">' + g.length + " Ligaspiele · Freundschafts- und Pokalspiele nicht mitgezählt</p>";
  }

  /* Spielort: auswärts die Adresse von fussball.de, daheim unsere Vereinsadresse.
     (Liegt ein Heimspiel laut fussball.de in einem anderen Ort, z. B. ein Turnier, gilt fussball.de.) */
  function spielort(s, verein) {
    var k = (verein && verein.kontakt) || {};
    var unsere = !istPlatzhalter(k.sportplatz) && k.sportplatz ? k.sportplatz : (!istPlatzhalter(k.vereinsadresse) ? k.vereinsadresse || "" : "");
    var teile = s.ort ? s.ort.split(",").map(function (x) { return x.trim(); }) : [];
    // fussball.de: "Platzart, Sportstätte, Straße, PLZ Ort"
    var fd = teile.length >= 3 ? { platz: teile.slice(0, teile.length - 2).join(", "), adresse: teile.slice(-2).join(", ") } : { platz: "", adresse: s.ort };
    if (s.heim && unsere && (!s.ort || /genthin/i.test(teile[teile.length - 1] || ""))) {
      return { platz: "Heimspiel – " + (fd.platz || "Stadion Genthin"), adresse: unsere };
    }
    return fd;
  }

  /* ---------- Seiten ---------- */
  function seiteStart() {
    var ziel = document.getElementById("inhalt");
    Promise.all([ladeSpiele(), ladeVereinRoh().catch(function () { return {}; })]).then(function (r) {
      var daten = r[0], verein = r[1];
      var v = bereiteSpieleVor(daten);
      var naechstes = kommend(v.spiele)[0];
      var g = gespielt(v.spiele);
      var letztes = g[g.length - 1];

      var html = problemHinweis(v.probleme) + '<div class="raster raster-2">';

      html += '<section class="karte"><p class="etikett">Nächstes Spiel</p>';
      if (naechstes) {
        html += spielKopf(naechstes) + paarung(naechstes, false) + '<p class="countdown">' + countdown(naechstes) + "</p>";
        var ort = spielort(naechstes, verein);
        if (ort.adresse) {
          html += '<p class="spielort">' + icon("ort") + "<span>" + (ort.platz ? "<strong>" + esc(ort.platz) + "</strong><br>" : "") + esc(ort.adresse) + "</span></p>" +
            '<div class="buttons"><a class="button zweit" href="https://www.google.com/maps/search/?api=1&amp;query=' +
            encodeURIComponent(ort.adresse) + '" target="_blank" rel="noopener">' + icon("ort") + "Route zum Spielort</a></div>";
        }
      } else {
        html += '<p class="leer">Aktuell ist kein Spiel angesetzt.</p>';
      }
      html += "</section>";

      html += '<section class="karte"><p class="etikett">Letztes Ergebnis</p>';
      if (letztes) {
        html += spielKopf(letztes) + paarung(letztes, true) +
          '<p class="ergebnis-hinweis text-' + letztes.ausgang + '">' + AUSGANG[letztes.ausgang] + "</p>";
        var knoepfe = "";
        if (letztes.aufstellung && letztes.id) knoepfe += '<a class="button" href="' + spielAdresse(letztes) + '">' + icon("aufstellung") + "Aufstellung ansehen</a>";
        if (sichererLink(letztes.fotos)) knoepfe += '<a class="button" href="' + esc(letztes.fotos) + '" target="_blank" rel="noopener">' + icon("galerie") + "Fotos vom Spiel</a>";
        if (sichererLink(letztes.link)) knoepfe += '<a class="button zweit" href="' + esc(letztes.link) + '" target="_blank" rel="noopener">' + icon("link") + "Spiel auf fussball.de</a>";
        if (knoepfe) html += '<div class="buttons">' + knoepfe + "</div>";
      } else {
        html += '<p class="leer">Noch keine Ergebnisse in dieser Saison.</p>';
      }
      html += "</section></div>";

      html += '<section><div class="abschnitt-kopf"><h2>Kreisliga ' + (v.saison ? esc(v.saison) : "") + '</h2><a href="spielplan.html">Alle Spiele →</a></div>' +
        '<div class="karte">' + bilanzHtml(v.spiele) + "</div></section>";

      var weitere = kommend(v.spiele).slice(1, 4);
      if (weitere.length) {
        html += '<section><div class="abschnitt-kopf"><h2>Danach</h2><a href="spielplan.html">Spielplan →</a></div>' +
          '<div class="karte"><ul class="liste">' + weitere.map(zeileHtml).join("") + "</ul></div></section>";
      }

      ziel.innerHTML = html;
    }).catch(function (e) { zeigeFehler(ziel, e); });
  }

  function seiteSpielplan() {
    var ziel = document.getElementById("inhalt");
    ladeSpiele().then(function (daten) {
      var v = bereiteSpieleVor(daten);
      var offen = kommend(v.spiele);
      var heute0 = new Date(); heute0.setHours(0, 0, 0, 0);
      var fertig = v.spiele.filter(function (s) { return s.tore || s.datum < heute0; }).reverse();

      ziel.innerHTML = problemHinweis(v.probleme) +
        '<div class="karte" style="margin-bottom:14px">' + bilanzHtml(v.spiele) + "</div>" +
        '<div class="reiter" role="tablist">' +
        '<button role="tab" id="tab-k" aria-controls="panel-k" aria-selected="true">Kommende (' + offen.length + ")</button>" +
        '<button role="tab" id="tab-e" aria-controls="panel-e" aria-selected="false">Ergebnisse (' + fertig.length + ")</button></div>" +
        '<div class="karte" role="tabpanel" id="panel-k" aria-labelledby="tab-k">' +
        (offen.length ? '<ul class="liste">' + offen.map(zeileHtml).join("") + "</ul>" : '<p class="leer">Keine kommenden Spiele eingetragen.</p>') + "</div>" +
        '<div class="karte" role="tabpanel" id="panel-e" aria-labelledby="tab-e" hidden>' +
        (fertig.length ? '<ul class="liste">' + fertig.map(zeileHtml).join("") + "</ul>" : '<p class="leer">Noch keine Ergebnisse.</p>') + "</div>";

      var tabs = ziel.querySelectorAll('[role="tab"]');
      function waehle(id) {
        tabs.forEach(function (b) {
          var aktiv = b.id === id;
          b.setAttribute("aria-selected", aktiv);
          document.getElementById(b.getAttribute("aria-controls")).hidden = !aktiv;
        });
      }
      tabs.forEach(function (b) { b.addEventListener("click", function () { waehle(b.id); }); });
      if (location.hash === "#ergebnisse") waehle("tab-e");
    }).catch(function (e) { zeigeFehler(ziel, e); });
  }

  function seiteGalerie() {
    var ziel = document.getElementById("inhalt");
    ladeSpiele().then(function (daten) {
      var v = bereiteSpieleVor(daten);
      // Gespielte Spiele – kommende Spiele haben schon einen (leeren) Ordner, werden aber erst nach dem Spiel gezeigt
      var jetzt = new Date();
      var liste = v.spiele.filter(function (s) { return s.tore || (sichererLink(s.fotos) && !istAbgesagt(s) && s.datum < jetzt); }).reverse();
      if (!liste.length) {
        ziel.innerHTML = problemHinweis(v.probleme) + '<div class="karte"><p class="leer">Noch keine Spiele mit Fotos.</p></div>';
        return;
      }
      ziel.innerHTML = problemHinweis(v.probleme) + '<div class="raster raster-3">' + liste.map(function (s) {
        var button;
        var ordner = driveOrdnerId(s.fotos);
        if (sichererLink(s.fotos)) {
          button = (ordner ? '<button type="button" class="button zweit fotos-zeigen" data-ordner="' + esc(ordner) + '">' + icon("galerie") + "Fotos hier anzeigen</button>" : "") +
            '<a class="button" href="' + esc(s.fotos) + '" target="_blank" rel="noopener">' + icon("download") + "Fotos ansehen &amp; herunterladen</a>";
        } else if (istPlatzhalter(s.fotos)) {
          button = '<span class="button platzhalter" aria-disabled="true">Drive-Link fehlt (PLATZHALTER)</span>';
        } else {
          button = '<span class="button" aria-disabled="true">Fotos folgen in Kürze</span>';
        }
        if (s.aufstellung && s.id) button += '<a class="button zweit" href="' + spielAdresse(s) + '">' + icon("aufstellung") + "Aufstellung</a>";
        return '<article class="karte galerie-karte" data-datum="' + isoDatum(s.datum) + '" data-gegner="' + esc(s.gegner) + '"><div class="oben">' + spielKopf(s) + paarung(s, true) + "</div>" +
          '<div class="unten">' + button + "</div></article>";
      }).join("") + "</div>" +
        '<p class="bilanz-hinweis">Tipp: In Google Drive oben rechts auf <strong>⋮ → Alle herunterladen</strong> tippen, um alle Fotos eines Spiels auf einmal zu speichern.</p>';
      // Fotos direkt in der Karte einblenden (Google-Drive-Ordneransicht)
      ziel.querySelectorAll(".fotos-zeigen").forEach(function (b) {
        b.addEventListener("click", function () {
          var rahmen = document.createElement("iframe");
          rahmen.className = "drive-ordner";
          rahmen.title = "Fotos vom Spiel";
          rahmen.loading = "lazy";
          rahmen.src = "https://drive.google.com/embeddedfolderview?id=" + encodeURIComponent(b.getAttribute("data-ordner")) + "#grid";
          b.parentNode.insertBefore(rahmen, b);
          b.remove();
        });
      });
    }).catch(function (e) { zeigeFehler(ziel, e); });
  }

  function initialen(name) {
    if (istPlatzhalter(name)) return "?";
    return String(name).split(/\s+/).filter(Boolean).map(function (w) { return w[0]; }).slice(0, 2).join("").toUpperCase();
  }

  function personKarte(p, unterzeile, nummer, reiter) {
    var bild = sichererBild(p.foto)
      ? '<img src="' + esc(bildAdresse(p.foto)) + '" referrerpolicy="no-referrer" alt="' + esc(p.name) + '" loading="lazy">'
      : "<span>" + esc(initialen(p.name)) + "</span>";
    var inhalt = '<div class="bild">' + bild +
      (nummer != null && nummer !== "" ? '<span class="nummer">' + esc(nummer) + "</span>" : "") +
      (nummer !== null ? statistikHtml(statistikFuer(p)) : "") +
      '</div><div class="name"><strong>' + t(p.name) + "</strong><small>" + t(unterzeile) + "</small></div>";
    if (!reiter) return '<div class="karte spieler">' + inhalt + "</div>";
    return '<button type="button" class="karte spieler bearbeitbar" data-reiter="' + reiter + '" data-name="' + esc(p.name) + '" data-zeile="' + esc(p.zeile || "") + '" aria-label="' + esc(p.name) + ' bearbeiten">' +
      inhalt + '<span class="stift" aria-hidden="true">' + icon("stift") + "</span></button>";
  }
  function neuKarte(reiter, position, text) {
    return '<button type="button" class="karte spieler neu" data-reiter="' + reiter + '" data-position="' + esc(position || "") + '">' +
      '<span class="plus" aria-hidden="true">+</span><span>' + esc(text) + "</span></button>";
  }
  function sichererBild(pfad) {
    pfad = String(pfad || "").trim();
    return pfad && !istPlatzhalter(pfad) && !/^(javascript|data):/i.test(pfad);
  }

  var POSITIONEN = ["Tor", "Abwehr", "Mittelfeld", "Sturm", "Unbekannt"];

  /* ---------- Statistik aus den Spielberichten (Einsätze inkl. Einwechslungen, Tore) ---------- */
  var statistikSpiele = null; // Spiele mit Aufstellung, sobald geladen
  function vollerName(p) { return (p.vorname + " " + p.nachname).replace(/\s+/g, " ").trim(); }
  // Alle Personen aus den Spielberichten mit Einsätzen und Toren (Schlüssel: voller Name laut fussball.de)
  function spielberichtPersonen(spiele) {
    var o = {};
    (spiele || []).forEach(function (sp) {
      var a = sp.aufstellung;
      if (!a) return;
      var alle = (a.startelf || []).concat(a.bank || []).filter(function (p) { return !ohneName(p); });
      var gespielt = {};
      (a.startelf || []).forEach(function (p) { if (!ohneName(p)) gespielt[vollerName(p)] = true; });
      (a.eingewechselt || []).forEach(function (n) { gespielt[n] = true; });
      alle.forEach(function (p) {
        var n = vollerName(p);
        var e = o[n] = o[n] || { p: p, spiele: 0, tore: 0 };
        if (+p.nr) e.p = p; // jüngste Rückennummer behalten
      });
      Object.keys(gespielt).forEach(function (n) { if (o[n]) o[n].spiele++; });
      (a.tore || []).forEach(function (n) { if (o[n]) o[n].tore++; });
    });
    return o;
  }
  // Einsätze und Tore für einen Spieler aus der Tabelle (null, wenn er in keinem Spielbericht steht)
  function statistikFuer(kaderSpieler) {
    if (!statistikSpiele || istPlatzhalter(kaderSpieler.name)) return null;
    var personen = spielberichtPersonen(statistikSpiele);
    var summe = null;
    Object.keys(personen).forEach(function (n) {
      var e = personen[n];
      if (tabellenEintrag(e.p, [kaderSpieler])) {
        summe = summe || { spiele: 0, tore: 0 };
        summe.spiele += e.spiele; summe.tore += e.tore;
      }
    });
    return summe;
  }
  // Spieler aus den Spielberichten, die noch nicht in der Tabelle stehen
  function fehlendeSpieler(kader, trainer) {
    var personen = spielberichtPersonen(statistikSpiele);
    // Trainer, die mal mitgespielt haben, stehen schon im Trainerteam
    var echte = kader.concat(trainer || []).filter(function (k) { return k.name && !istPlatzhalter(k.name); });
    return Object.keys(personen).filter(function (n) { return !tabellenEintrag(personen[n].p, echte); })
      .map(function (n) { return { name: n, nummer: personen[n].p.nr || "" }; });
  }
  var BALL = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#fff" stroke="currentColor" stroke-width="1.6"/><path d="M12 7.2l3.6 2.6-1.4 4.2H9.8L8.4 9.8z" fill="currentColor"/><path d="M12 7.2V2.3M15.6 9.8l4.6-1.5M14.2 14l2.9 4M9.8 14l-2.9 4M8.4 9.8L3.8 8.3" stroke="currentColor" stroke-width="1.4" fill="none"/></svg>';
  var TRIKOT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 3L3 6l2 4.5 2-1V21h10V9.5l2 1L21 6l-5.5-3c-.6 1.6-1.9 2.5-3.5 2.5S9.1 4.6 8.5 3z" fill="currentColor"/></svg>';
  function statistikHtml(st) {
    if (!st) return "";
    return '<span class="stat stat-spiele" title="' + st.spiele + (st.spiele === 1 ? " Spiel" : " Spiele") + '">' + TRIKOT + st.spiele + "</span>" +
      '<span class="stat stat-tore" title="' + st.tore + (st.tore === 1 ? " Tor" : " Tore") + '">' + BALL + st.tore + "</span>";
  }

  /** Zeichnet die Mannschaft. Mit bearbeiten=true sind die Karten antippbar und jede Position hat „+ Hinzufügen“. */
  function zeigeMannschaft(ziel, daten, bearbeiten) {
    var spieler = Array.isArray(daten.spieler) ? daten.spieler : [];
    var trainer = Array.isArray(daten.trainer) ? daten.trainer : [];
    var reihenfolge = POSITIONEN.slice();
    var gruppen = {};
    spieler.forEach(function (p) {
      var pos = p.position || "Weitere";
      (gruppen[pos] = gruppen[pos] || []).push(p);
    });
    Object.keys(gruppen).forEach(function (k) { if (reihenfolge.indexOf(k) < 0) reihenfolge.splice(reihenfolge.length - 1, 0, k); }); // „Unbekannt“ bleibt am Ende

    var html = "";
    if (trainer.length || bearbeiten) {
      html += '<section><h2>Trainerteam</h2><div class="spieler-raster">' +
        trainer.map(function (p) { return personKarte(p, p.rolle || "Trainer", null, bearbeiten && "Trainer"); }).join("") +
        (bearbeiten ? neuKarte("Trainer", "", "Trainer hinzufügen") : "") + "</div></section>";
    }
    reihenfolge.forEach(function (pos) {
      var g = gruppen[pos];
      if (!g && !(bearbeiten && POSITIONEN.indexOf(pos) >= 0)) return;
      g = g || [];
      g.sort(function (a, b) { return (+a.nummer || 999) - (+b.nummer || 999); });
      html += "<section><h2>" + esc(pos) + '</h2><div class="spieler-raster">' +
        g.map(function (p) { return personKarte(p, pos, p.nummer, bearbeiten && "Spieler"); }).join("") +
        (bearbeiten && POSITIONEN.indexOf(pos) >= 0 ? neuKarte("Spieler", pos, "Spieler hinzufügen") : "") + "</div></section>";
    });
    ziel.innerHTML = html || '<div class="karte"><p class="leer">Noch keine Spieler eingetragen.</p></div>';
  }

  var statistikVersprechen = null;
  function statistikLaden() {
    statistikVersprechen = statistikVersprechen || ladeJson("daten/spiele.json").then(function (d) {
      // Nur Ligaspiele – Freundschafts- und Pokalspiele zählen nicht
      statistikSpiele = (d && d.spiele || []).filter(function (s) {
        var liga = s.typ ? s.typ === "ME" : /liga/i.test(s.wettbewerb || "");
        return s.aufstellung && liga;
      });
      return statistikSpiele;
    }).catch(function () { statistikSpiele = []; return []; });
    return statistikVersprechen;
  }

  function seiteMannschaft() {
    var ziel = document.getElementById("inhalt");
    Promise.all([ladeVerein(), statistikLaden()]).then(function (r) {
      var daten = r[0];
      // Ist der Bearbeiten-Modus schon aktiv (schneller als die Tabelle), nicht überschreiben
      if (ziel.getAttribute("data-bearbeiten")) return;
      zeigeMannschaft(ziel, daten, false);
    }).catch(function (e) { if (!ziel.getAttribute("data-bearbeiten")) zeigeFehler(ziel, e); });
  }

  /* ---------- Aufstellung eines Spiels (spiel.html?id=…) ---------- */
  function spielAdresse(s) { return "spiel.html?id=" + encodeURIComponent(s.id); }

  function normName(x) {
    return String(x || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ß/g, "ss").replace(/[^a-z\s-]/g, "").replace(/\s+/g, " ").trim();
  }
  // Spieler von fussball.de (Vorname(n) + Nachname) dem Eintrag in der Google-Tabelle zuordnen
  function tabellenEintrag(p, kader) {
    var nach = normName(p.nachname), vor = normName(p.vorname).split(/[\s-]+/);
    var voll = normName(p.vorname + " " + p.nachname);
    var treffer = kader.filter(function (k) { return normName(k.name) === voll; });
    if (!treffer.length) {
      treffer = kader.filter(function (k) {
        var w = normName(k.name).split(" ");
        if (w.length < 2) return false;
        // Nachname am Ende, erster Vorname aus der Tabelle muss passen (z. B. „Hugo Wendl“ ↔ „Hugo Konstantin Wendl“)
        return normName(k.name).slice(-nach.length) === nach && vor.indexOf(w[0]) >= 0;
      });
    }
    return treffer.length === 1 ? treffer[0] : null;
  }

  var FORMATIONEN = [[4, 4, 2], [4, 3, 3], [4, 5, 1], [3, 5, 2], [5, 3, 2], [3, 4, 3], [5, 4, 1], [4, 2, 4], [3, 6, 1], [5, 2, 3]];
  var REIHE = { Abwehr: 0, Mittelfeld: 1, Sturm: 2 };

  /* Unsere Formation 3-4-2-1 (Vorlage des Vereins). x/y in Prozent des Spielfelds, von oben (gegnerisches Tor).
     Links/rechts aus Sicht unserer Mannschaft (sie spielt nach oben). */
  var PLAETZE = [
    { g: "sturm", s: "mitte", x: 50, y: 18 },
    { g: "zehner", s: "links", x: 31, y: 34 }, { g: "zehner", s: "rechts", x: 69, y: 34 },
    { g: "laeufer", s: "links", x: 14, y: 53 }, { g: "laeufer", s: "rechts", x: 86, y: 53 },
    { g: "sechser", s: "links", x: 37, y: 57 }, { g: "sechser", s: "rechts", x: 63, y: 57 },
    { g: "abwehr", s: "links", x: 21, y: 74 }, { g: "abwehr", s: "mitte", x: 50, y: 77 }, { g: "abwehr", s: "rechts", x: 79, y: 74 }
  ];
  var TOR_PLATZ = { g: "tor", s: "", x: 50, y: 91 };
  var GRUPPEN_NAME = { tor: "Tor", abwehr: "Abwehr", laeufer: "Läufer", sechser: "Sechser", zehner: "Zehner", sturm: "Sturm" };
  function platzName(pl) {
    var n = GRUPPEN_NAME[pl.g];
    return pl.s && pl.g !== "sturm" ? n + " " + (pl.s === "mitte" ? "Mitte" : pl.s) : n;
  }
  // Alle 11 Plätze von hinten nach vorn – für das Korrigieren auf der Spielseite
  var PLATZ_NAMEN = ["Tor", "Abwehr links", "Abwehr Mitte", "Abwehr rechts", "Sechser links", "Sechser rechts",
    "Läufer links", "Läufer rechts", "Zehner links", "Zehner rechts", "Sturm"];
  // Eindeutiger Schlüssel eines Spielers im Spielbericht
  function spielerSchluessel(p) {
    return ohneName(p) ? "Nr. " + (p.nr || "?") : (p.vorname + " " + p.nachname).replace(/\s+/g, " ").trim();
  }
  var GRUPPE = { "abwehr": "abwehr", "läufer": "laeufer", "laeufer": "laeufer", "sechser": "sechser", "zehner": "zehner", "sturm": "sturm", "stürmer": "sturm", "mittelfeld": "mittelfeld" };
  // Wohin jemand ausweicht, wenn seine Gruppe voll ist – in dieser Reihenfolge
  var AUSWEICH = {
    abwehr: ["abwehr", "laeufer", "sechser"],
    laeufer: ["laeufer", "sechser", "abwehr"],
    sechser: ["sechser", "laeufer", "zehner"],
    zehner: ["zehner", "sturm", "sechser"],
    sturm: ["sturm", "zehner"],
    mittelfeld: ["sechser", "laeufer", "zehner"]
  };
  var FUELLEN = ["abwehr", "sechser", "laeufer", "zehner", "sturm"];

  function nachNummer(a, b) { return (+a.p.nr || 99) - (+b.p.nr || 99); }

  // „Abwehr rechts“ → { g: "abwehr", seiten: ["rechts"] }; „außen“ = links oder rechts
  function leseStelle(text) {
    var w = String(text || "").toLowerCase().split(/\s+/).filter(Boolean);
    var g = GRUPPE[w[0]] || "";
    var seite = w.slice(1).join(" ");
    var seiten = /au(ß|ss)en/.test(seite) ? ["links", "rechts"] : /links/.test(seite) ? ["links"] : /rechts/.test(seite) ? ["rechts"] : /mitte|zentral/.test(seite) ? ["mitte"] : [];
    return { g: g, seiten: seiten };
  }

  function festePosition(p, feste) {
    var treffer = tabellenEintrag(p, Object.keys(feste || {}).map(function (n) { return { name: n, position: feste[n] }; }));
    return treffer ? String(treffer.position) : "";
  }

  /** Feste Aufstellung 3-4-2-1. Positionen aus daten/positionen.json, sonst aus der Mannschaftsliste; der Rest füllt freie Plätze. */
  function formation(startelf, kader, feste, torwartName, exakt) {
    exakt = exakt || {};
    var exaktKlein = {};
    Object.keys(exakt).forEach(function (n) { exaktKlein[normName(n)] = exakt[n]; });
    var spieler = startelf.map(function (p) {
      var k = tabellenEintrag(p, kader);
      var genau = exaktKlein[normName(spielerSchluessel(p))];
      var pos = genau || festePosition(p, feste) || (k ? k.position : "");
      // „Zehner, Sechser“ = meistens Zehner, sonst Sechser
      var stellen = String(pos).split(/[,\/]|\boder\b/).map(leseStelle).filter(function (st) { return st.g; });
      return { p: p, k: k, pos: pos, stelle: stellen[0] || { g: "", seiten: [] }, stellen: stellen };
    });
    // Torwart: zuerst unsere Zuordnung („Tor“), dann die Markierung von fussball.de –
    // aber nie für jemanden, der bei uns eine Feldposition hat (die Markierung ist nicht immer richtig)
    var ohneFeldposition = function (x) { return !x.stellen.length; };
    // Für einzelne Spiele fest eingetragen (daten/positionen.json → torwart_pro_spiel)
    var genauTw = spieler.filter(function (x) { return exaktKlein[normName(spielerSchluessel(x.p))] === "Tor"; })[0];
    var festerTw = genauTw || (!torwartName ? null : spieler.filter(function (x) { return tabellenEintrag(x.p, [{ name: torwartName }]); })[0] || null);
    var tw = festerTw ||
      spieler.filter(function (x) { return /^tor/i.test(x.pos); })[0] ||
      spieler.filter(function (x) { return x.p.tw && ohneFeldposition(x); })[0] ||
      spieler.filter(function (x) { return x.p.nr === "1" && ohneFeldposition(x); })[0] ||
      spieler.filter(ohneFeldposition)[0] ||
      spieler.filter(function (x) { return x.p.tw; })[0] || spieler[0];
    var feld = spieler.filter(function (x) { return x !== tw; }).sort(nachNummer);
    if (feld.length !== 10) return formationReihen(spieler, tw, feld);

    var frei = PLAETZE.map(function (pl) { return { pl: pl, x: null }; });
    function setze(x, passt) {
      var f = frei.filter(function (q) { return !q.x && passt(q.pl); })[0];
      if (f) f.x = x;
      return !!f;
    }
    var offen = feld.slice();
    // 1. genaue Seite (z. B. „Abwehr rechts“), dabei zuerst nur eine Seite, dann „außen“
    [1, 2].forEach(function (anzahl) {
      offen = offen.filter(function (x) {
        var st = x.stelle;
        if (!st.g || !st.seiten.length || st.seiten.length !== anzahl || !AUSWEICH[st.g]) return true;
        return !setze(x, function (pl) { return pl.g === st.g && st.seiten.indexOf(pl.s) >= 0; });
      });
    });
    // 2. richtige Gruppe, Seite egal  3. Ausweichgruppen  4. Rest
    offen = offen.filter(function (x) {
      if (!x.stellen.length) return true;
      var gruppen = [];
      x.stellen.forEach(function (st) { if (AUSWEICH[st.g] && gruppen.indexOf(st.g) < 0) gruppen.push(st.g); });
      (AUSWEICH[x.stelle.g] || []).forEach(function (g) { if (gruppen.indexOf(g) < 0) gruppen.push(g); });
      return !gruppen.some(function (g) { return setze(x, function (pl) { return pl.g === g; }); });
    });
    offen.forEach(function (x) {
      FUELLEN.some(function (g) { return setze(x, function (pl) { return pl.g === g; }); });
    });
    var punkte = [{ x: tw, ort: [TOR_PLATZ.x, TOR_PLATZ.y], name: "Tor" }].concat(frei.map(function (q) { return { x: q.x, ort: [q.pl.x, q.pl.y], name: platzName(q.pl) }; }));
    return { fest: true, punkte: punkte, text: "3-4-2-1" };
  }

  /** Nur falls weniger als 11 Spieler gemeldet sind: Torwart + 3 Reihen. */
  function formationReihen(spieler, tw, feld) {
    var reihen = [[], [], []], offen = [];
    feld.forEach(function (x) { if (REIHE[x.pos] != null) reihen[REIHE[x.pos]].push(x); else offen.push(x); });
    var bekannt = reihen.map(function (r) { return r.length; });
    var ziel = FORMATIONEN.filter(function (f) {
      return f[0] + f[1] + f[2] === feld.length && f[0] >= bekannt[0] && f[1] >= bekannt[1] && f[2] >= bekannt[2];
    })[0];
    if (!ziel) {
      ziel = bekannt.slice();
      ziel[1] += offen.length;   // passt keine übliche Formation: Rest ins Mittelfeld
    }
    offen.sort(function (a, b) { return (+a.p.nr || 99) - (+b.p.nr || 99); });
    [0, 1, 2].forEach(function (i) { while (reihen[i].length < ziel[i] && offen.length) reihen[i].push(offen.shift()); });
    reihen.forEach(function (r) { r.sort(function (a, b) { return (+a.p.nr || 99) - (+b.p.nr || 99); }); });
    return { tw: tw, reihen: reihen, text: ziel.join("-") };
  }

  // fussball.de zeigt „k.A.“, wenn ein Spieler seinen Namen nicht veröffentlicht
  function ohneName(p) { return !p.nachname || /^k\.?\s*a\.?$/i.test(String(p.nachname).trim()); }

  function kurzName(x, alle) {
    if (ohneName(x.p)) return x.p.nr ? "Nr. " + x.p.nr : "Spieler";
    var n = x.p.nachname || x.p.vorname || "#" + x.p.nr;
    var doppelt = alle.filter(function (y) { return y.p.nachname === x.p.nachname; }).length > 1;
    return doppelt && x.p.vorname ? x.p.vorname.charAt(0) + ". " + n : n;
  }

  function spielerPunkt(x, alle) {
    var foto = x.k && sichererBild(x.k.foto);
    var voll = ohneName(x.p) ? "Spieler ohne Namensangabe" : (x.p.vorname + " " + x.p.nachname).trim();
    return '<div class="punkt' + (foto ? " mit-foto" : "") + '" title="' + esc(voll) + '">' +
      '<span class="kreis">' +
      (foto ? '<img src="' + esc(bildAdresse(x.k.foto)) + '" referrerpolicy="no-referrer" alt="" loading="lazy"><span class="nr">' + esc(x.p.nr) + "</span>"
            : '<span class="trikot">' + esc(x.p.nr) + "</span>") +
      (x.p.c ? '<span class="kapitaen" title="Kapitän">C</span>' : "") + "</span>" +
      '<span class="pname">' + esc(kurzName(x, alle)) + "</span></div>";
  }

  var LINIEN = '<div class="linien" aria-hidden="true"><span class="mittellinie"></span><span class="anstoss"></span><span class="strafraum oben"></span><span class="strafraum unten"></span><span class="torraum oben"></span><span class="torraum unten"></span></div>';

  function rasenHtml(f) {
    if (f.fest) {
      var alleF = f.punkte.map(function (q) { return q.x; });
      return '<div class="rasen fest" role="img" aria-label="Aufstellung ' + f.text + '">' + LINIEN +
        f.punkte.map(function (q) {
          return '<div class="platz" style="left:' + q.ort[0] + "%;top:" + q.ort[1] + '%" data-platz="' + esc(q.name) + '" data-spieler="' + esc(spielerSchluessel(q.x.p)) + '">' + spielerPunkt(q.x, alleF) + "</div>";
        }).join("") + "</div>";
    }
    var alle = [f.tw].concat(f.reihen[0], f.reihen[1], f.reihen[2]);
    // von oben (Sturm) nach unten (Tor), wie bei den bekannten Fußball-Apps
    var zeilen = [f.reihen[2], f.reihen[1], f.reihen[0], [f.tw]];
    return '<div class="rasen" role="img" aria-label="Aufstellung ' + f.text + '">' +
      '<div class="linien" aria-hidden="true"><span class="mittellinie"></span><span class="anstoss"></span><span class="strafraum oben"></span><span class="strafraum unten"></span><span class="torraum oben"></span><span class="torraum unten"></span></div>' +
      zeilen.map(function (z) { return '<div class="reihe">' + z.map(function (x) { return spielerPunkt(x, alle); }).join("") + "</div>"; }).join("") +
      "</div>";
  }

  function bankHtml(bank, kader) {
    if (!bank.length) return "";
    return '<ul class="bank">' + bank.map(function (p) {
      var k = tabellenEintrag(p, kader);
      var foto = k && sichererBild(k.foto);
      return "<li>" + (foto ? '<img src="' + esc(bildAdresse(k.foto)) + '" referrerpolicy="no-referrer" alt="" loading="lazy">' : '<span class="trikot klein">' + esc(p.nr) + "</span>") +
        "<span><strong>" + esc(ohneName(p) ? "Spieler ohne Namensangabe" : (p.vorname + " " + p.nachname).trim()) + "</strong>" + (p.nr ? "<small>Nr. " + esc(p.nr) + "</small>" : "") + "</span></li>";
    }).join("") + "</ul>";
  }

  /* Vom Verein korrigierte Aufstellungen: Reiter „Aufstellung“ (Datum, Gegner, Name, Position) */
  function ladeKorrekturen() {
    return ladeVereinRoh().then(function (v) {
      var id = tabellenId(v.google_tabelle);
      return id ? ladeReiter(id, "Aufstellung", ["datum", "name", "position"]) : [];
    }).catch(function () { return []; });
  }
  function korrekturFuer(zeilen, tag) {
    // Eben selbst gespeichert? Google liefert die Tabelle einige Minuten zwischengespeichert aus.
    try {
      var eigen = JSON.parse(sessionStorage.getItem("fortuna_aufstellung_" + tag) || "null");
      if (eigen && Date.now() - eigen.zeit < 15 * 60 * 1000) return eigen.plaetze || {};
    } catch (e) { /* egal */ }
    var o = {};
    (zeilen || []).forEach(function (z) {
      if (datumAusTabelle(z.datum) === tag && z.name && PLATZ_NAMEN.indexOf(z.position) >= 0) o[z.name] = z.position;
    });
    return o;
  }

  function seiteSpiel() {
    var ziel = document.getElementById("inhalt");
    var id = new URLSearchParams(location.search).get("id") || "";
    Promise.all([ladeSpiele(), ladeVerein().catch(function () { return {}; }),
      ladeJson("daten/positionen.json").catch(function () { return {}; }),
      ladeKorrekturen()]).then(function (r) {
      var v = bereiteSpieleVor(r[0]);
      var feste = (r[2] && r[2].positionen) || {};
      var kader = (Array.isArray(r[1].spieler) ? r[1].spieler : []).filter(function (k) { return k.name && !istPlatzhalter(k.name); });
      var s = v.spiele.filter(function (x) { return x.id === id; })[0];
      if (!s) {
        ziel.innerHTML = '<div class="karte"><p class="leer">Dieses Spiel wurde nicht gefunden. <a href="spielplan.html#ergebnisse">Zu den Ergebnissen</a></p></div>';
        return;
      }
      document.title = (s.heim ? VEREIN_KURZ + " – " + s.gegner : s.gegner + " – " + VEREIN_KURZ) + " – Aufstellung – " + VEREIN;
      var kopf = document.querySelector(".seitenkopf h1");
      if (kopf) kopf.textContent = "Aufstellung";
      var html = '<section class="karte spiel-karte">' + spielKopf(s) + paarung(s, true) +
        (s.tore ? '<p class="ergebnis-hinweis text-' + s.ausgang + '">' + AUSGANG[s.ausgang] + "</p>" : "") + "</section>";
      if (!s.aufstellung) {
        html += '<div class="karte"><p class="leer">Für dieses Spiel hat fussball.de (noch) keine Aufstellung veröffentlicht.</p></div>';
      } else {
        var proSpiel = (r[2] && r[2].torwart_pro_spiel) || {};
        var abweichend = ((r[2] && r[2].positionen_pro_spiel) || {})[isoDatum(s.datum)] || {};
        var festeSpiel = Object.assign({}, feste, abweichend);
        var tag = isoDatum(s.datum);
        var zeichneRasen = function (exakt) {
          var f = formation(s.aufstellung.startelf, kader, festeSpiel, proSpiel[tag] || "", exakt);
          return '<div class="aufstellung-kopf"><h2>' + VEREIN_KURZ + '</h2><span class="formation">' + f.text + "</span></div>" + rasenHtml(f);
        };
        html += '<section class="aufstellung" id="aufstellung">' + zeichneRasen(korrekturFuer(r[3], tag)) + "</section>";
        // Für js/bearbeiten.js: Helfer können die Plätze korrigieren
        window.Fortuna.spiel = {
          datum: tag, gegner: s.gegner, plaetze: PLATZ_NAMEN,
          korrigiert: Object.keys(korrekturFuer(r[3], tag)).length > 0,
          neuZeichnen: function (exakt) {
            var el = document.getElementById("aufstellung");
            if (el) el.innerHTML = zeichneRasen(exakt);
            window.Fortuna.spiel.korrigiert = Object.keys(exakt || {}).length > 0;
          }
        };
        var bank = s.aufstellung.bank || [];
        html += '<div class="raster raster-2">';
        if (bank.length) html += '<section class="karte"><h2>Ersatzbank</h2>' + bankHtml(bank, kader) + "</section>";
        if (s.aufstellung.trainer) html += '<section class="karte"><h2>Trainer</h2><ul class="bank"><li><span class="trikot klein">' + icon("person") + "</span><span><strong>" + esc(s.aufstellung.trainer) + "</strong></span></li></ul></section>";
        html += "</div>" +
          '<p class="bilanz-hinweis">Aufstellung laut Spielbericht auf fussball.de. Die Positionen legt der Verein fest – fussball.de selbst kennt keine Positionen.</p>';
      }
      var knoepfe = "";
      if (sichererLink(s.fotos)) knoepfe += '<a class="button" href="' + esc(s.fotos) + '" target="_blank" rel="noopener">' + icon("galerie") + "Fotos vom Spiel</a>";
      if (sichererLink(s.link)) knoepfe += '<a class="button zweit" href="' + esc(s.link) + '" target="_blank" rel="noopener">' + icon("link") + "Spiel auf fussball.de</a>";
      if (knoepfe) html += '<div class="buttons">' + knoepfe + "</div>";
      ziel.innerHTML = html;
    }).catch(function (e) { zeigeFehler(ziel, e); });
  }

  function seiteKontakt() {
    var ziel = document.getElementById("inhalt");
    ladeVereinRoh().then(function (daten) {
      var k = daten.kontakt || {};
      var zeilen = [];
      if (k.ansprechpartner) zeilen.push(["person", k.funktion || "Ansprechpartner", t(k.ansprechpartner)]);
      if (k.telefon) {
        var tel = String(k.telefon).replace(/[^\d+]/g, "");
        zeilen.push(["telefon", "Telefon", istPlatzhalter(k.telefon) ? t(k.telefon) : '<a href="tel:' + esc(tel) + '">' + esc(k.telefon) + "</a>"]);
      }
      if (k.email) zeilen.push(["kontakt", "E-Mail", istPlatzhalter(k.email) ? t(k.email) : '<a href="mailto:' + esc(k.email) + '">' + esc(k.email) + "</a>"]);
      if (k.vereinsadresse) zeilen.push(["ort", "Vereinsadresse", t(k.vereinsadresse)]);

      var links = [["instagram", "Instagram"], ["facebook", "Facebook"], ["fussballde", "fussball.de"]]
        .filter(function (l) { return sichererLink(k[l[0]]); })
        .map(function (l) { return '<a class="button zweit" href="' + esc(k[l[0]]) + '" target="_blank" rel="noopener">' + icon("link") + l[1] + "</a>"; });

      var karte = k.sportplatz && !istPlatzhalter(k.sportplatz)
        ? '<div class="buttons"><a class="button" href="https://www.google.com/maps/search/?api=1&amp;query=' + encodeURIComponent(k.sportplatz) + '" target="_blank" rel="noopener">' + icon("ort") + "Route zum Sportplatz</a></div>"
        : "";

      var training = Array.isArray(k.training) ? k.training : [];

      ziel.innerHTML = '<div class="raster raster-2">' +
        '<section class="karte"><h2>Ansprechpartner</h2><ul class="kontakt-liste">' +
        zeilen.map(function (z) { return "<li>" + icon(z[0]) + "<div><small>" + esc(z[1]) + "</small>" + z[2] + "</div></li>"; }).join("") +
        "</ul>" + (k.email && !istPlatzhalter(k.email) ? '<div class="buttons"><a class="button" href="mailto:' + esc(k.email) + '">' + icon("kontakt") + "E-Mail schreiben</a></div>" : "") +
        "</section>" +
        '<section class="karte"><h2>Sportplatz</h2><ul class="kontakt-liste"><li>' + icon("ort") + "<div><small>Adresse</small>" + t(k.sportplatz || "–") + "</div></li></ul>" + karte + "</section>" +
        (training.length ? '<section class="karte"><h2>Training</h2><table class="training"><tbody>' +
          training.map(function (z) { return "<tr><td>" + t(z.tag) + "</td><td>" + t(z.zeit) + "</td></tr>"; }).join("") +
          '</tbody></table><p style="margin:.8em 0 0;color:var(--text-leise);font-size:.9rem">Neue Spieler sind jederzeit willkommen – komm einfach zum Probetraining vorbei!</p></section>' : "") +
        (links.length ? '<section class="karte"><h2>Folge uns</h2><div class="buttons">' + links.join("") + "</div></section>" : "") +
        "</div>";
    }).catch(function (e) { zeigeFehler(ziel, e); });
  }

  /* ---------- Mitgliederbereich: Sitzung & anonyme Seitenaufrufe ---------- */
  var SITZUNG_KEY = "fortuna-sitzung";
  // „Angemeldet bleiben“: localStorage (bleibt auf dem Handy), sonst sessionStorage (bis der Browser zu ist)
  function speicher(art) { try { return window[art]; } catch (e) { return null; } }
  function sitzung() {
    var arten = ["localStorage", "sessionStorage"];
    for (var i = 0; i < arten.length; i++) {
      try {
        var s = JSON.parse(speicher(arten[i]).getItem(SITZUNG_KEY) || "null");
        if (s && s.token) return s;
      } catch (e) { /* weiter */ }
    }
    return null;
  }
  function angemeldet() { var s = sitzung(); return !!(s && s.token); }
  function speichereSitzung(s, bleiben) {
    if (bleiben == null) { var alt = speicher("localStorage"); bleiben = !!(alt && alt.getItem(SITZUNG_KEY)); }
    loescheSitzung();
    try { speicher(bleiben ? "localStorage" : "sessionStorage").setItem(SITZUNG_KEY, JSON.stringify(s)); } catch (e) { /* privater Modus */ }
  }
  function loescheSitzung() {
    ["localStorage", "sessionStorage"].forEach(function (a) { try { speicher(a).removeItem(SITZUNG_KEY); } catch (e) { /* egal */ } });
  }

  /* ---------- Verbindung zur Web-App (Mitgliederbereich, Bearbeiten) ---------- */
  function dienstAdresse() {
    return ladeVereinRoh().then(function (v) {
      var d = String(v.mitglieder_dienst || "").trim();
      return /^https:\/\/script\.google\.com\//.test(d) ? d : "";
    });
  }
  function api(aktion, daten) {
    return dienstAdresse().then(function (dienst) {
      if (!dienst) throw new Error("Der Mitgliederbereich ist noch nicht eingerichtet.");
      var s = sitzung() || {};
      return fetch(dienst, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(Object.assign({ aktion: aktion, token: s.token || "", email: s.email || "" }, daten || {}))
      }).then(function (a) {
        if (!a.ok) throw new Error("Server nicht erreichbar (" + a.status + ").");
        return a.json();
      }, function () {
        throw new Error("Keine Verbindung. Bitte Internetverbindung prüfen.");
      });
    }).then(function (j) {
      if (!j.ok) {
        if (j.code === "abgemeldet") loescheSitzung();
        var e = new Error(j.fehler || "Unbekannter Fehler.");
        e.code = j.code;
        throw e;
      }
      // Der Server verlängert die Anmeldung bei jedem Besuch – neuen Schlüssel merken
      var s = sitzung();
      if (aktion !== "code_pruefen" && j.token && s && s.token) { s.token = j.token; speichereSitzung(s); }
      return j;
    });
  }

  // Angemeldete Helfer: Bearbeiten direkt auf „Team“ und „Galerie“
  function bearbeitenLaden() {
    if (!angemeldet() || ["mannschaft", "galerie", "spiel"].indexOf(seite) < 0) return;
    var sc = document.createElement("script");
    sc.src = "js/bearbeiten.js?v=3";
    sc.defer = true;
    document.body.appendChild(sc);
  }

  // Zählt den Seitenaufruf – ohne Cookies, ohne IP-Adresse. Angemeldete Mitglieder schicken ihre Sitzung mit.
  function besuchZaehlen() {
    ladeVereinRoh().then(function (v) {
      var dienst = String(v.mitglieder_dienst || "").trim();
      if (!/^https:\/\/script\.google\.com\//.test(dienst) || !seite) return;
      var s = sitzung();
      fetch(dienst, {
        method: "POST", keepalive: true, headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ aktion: "besuch", seite: seite, token: s && s.token || "" })
      }).catch(function () {});
    }).catch(function () {});
  }

  // Für den Mitgliederbereich (js/intern.js)
  window.Fortuna = {
    esc: esc, icon: icon, t: t, ladeSpiele: ladeSpiele, ladeVerein: ladeVerein, ladeVereinRoh: ladeVereinRoh,
    bereiteSpieleVor: bereiteSpieleVor, istPlatzhalter: istPlatzhalter, datumLang: datumLang,
    sitzung: sitzung, angemeldet: angemeldet, speichereSitzung: speichereSitzung, loescheSitzung: loescheSitzung,
    api: api, dienstAdresse: dienstAdresse, zeigeFehler: zeigeFehler, zeigeMannschaft: zeigeMannschaft,
    POSITIONEN: POSITIONEN, isoDatum: isoDatum, seite: seite,
    statistikLaden: statistikLaden, fehlendeSpieler: fehlendeSpieler
  };

  baueRahmen();
  besuchZaehlen();
  var ROUTEN = { spiel: seiteSpiel, start: seiteStart, spielplan: seiteSpielplan, galerie: seiteGalerie, mannschaft: seiteMannschaft, kontakt: seiteKontakt };
  if (ROUTEN[seite]) ROUTEN[seite]();
  bearbeitenLaden();
})();
