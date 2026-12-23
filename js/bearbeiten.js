/* SV Fortuna Genthin – Bearbeiten direkt auf der Seite.
   Wird nur für angemeldete Mitglieder geladen. Wer die Rolle „Helfer“ hat
   (oder der Ersteller ist), kann auf „Team“ Spieler und Trainer antippen,
   ändern, löschen und neu anlegen, in der „Galerie“ Fotos hinzufügen
   und auf der Spielseite die Aufstellung korrigieren. */
(function () {
  "use strict";
  var F = window.Fortuna;
  if (!F) return;
  var esc = F.esc, icon = F.icon;
  var ziel = document.getElementById("inhalt");
  var mannschaft = null;

  F.api("profil").then(function (j) {
    if (!j.profil || !j.profil.darfHochladen) return;
    leiste();
    if (F.seite === "mannschaft") teamBearbeiten();
    if (F.seite === "galerie") galerieBearbeiten();
    if (F.seite === "spiel") aufstellungBearbeiten();
  }).catch(function () { /* still – die Seite funktioniert auch ohne */ });

  /* ---------- Hinweisleiste oben ---------- */
  function leiste() {
    var text = F.seite === "mannschaft"
      ? "Tippe auf eine Karte zum Ändern oder auf <strong>+</strong> für neue Spieler."
      : F.seite === "spiel"
        ? "Spieler <strong>gedrückt halten und ziehen</strong>, um Positionen zu tauschen – oder antippen und Position wählen."
        : "Tippe bei einem Spiel auf <strong>Fotos hinzufügen</strong>.";
    var el = document.createElement("div");
    el.className = "bearbeiten-leiste";
    el.setAttribute("role", "status");
    el.innerHTML = icon("stift") + "<span><strong>Bearbeiten-Modus</strong> · " + text + "</span>";
    ziel.parentNode.insertBefore(el, ziel);
  }

  /* ---------- Hilfen ---------- */
  function meldung(el, text, art) {
    el.innerHTML = text ? '<p class="meldung ' + (art || "") + '" role="' + (art === "fehler" ? "alert" : "status") + '">' + text + "</p>" : "";
  }
  function bildLaden(datei) {
    if (window.createImageBitmap) {
      return createImageBitmap(datei, { imageOrientation: "from-image" }).catch(function () { return bildPerElement(datei); });
    }
    return bildPerElement(datei);
  }
  function bildPerElement(datei) {
    return new Promise(function (ok, nein) {
      var url = URL.createObjectURL(datei);
      var img = new Image();
      img.onload = function () { ok(img); };
      img.onerror = function () { URL.revokeObjectURL(url); nein(new Error("„" + datei.name + "“ ist kein lesbares Bild.")); };
      img.src = url;
    });
  }
  // Verkleinert ein Foto im Browser und gibt es als JPEG (Base64) zurück – spart Zeit und Datenvolumen
  function alsJpeg(datei, maxKante, qualitaet) {
    return bildLaden(datei).then(function (bild) {
      var faktor = Math.min(1, maxKante / Math.max(bild.width, bild.height));
      var c = document.createElement("canvas");
      c.width = Math.round(bild.width * faktor); c.height = Math.round(bild.height * faktor);
      var ctx = c.getContext("2d");
      ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(bild, 0, 0, c.width, c.height);
      if (bild.close) bild.close();
      return c.toDataURL("image/jpeg", qualitaet).split(",")[1];
    });
  }

  /* ---------- Team ---------- */
  function teamBearbeiten() {
    ziel.setAttribute("data-bearbeiten", "1");
    // Frisch vom Server – die öffentliche Tabelle ist bei Google ein paar Minuten zwischengespeichert
    Promise.all([F.api("mannschaft"), F.statistikLaden()]).then(function (r) {
      var j = r[0];
      mannschaft = { spieler: j.spieler || [], trainer: j.trainer || [] };
      zeichnen();
      kaderErgaenzen();
    }).catch(function (e) {
      ziel.insertAdjacentHTML("afterbegin", '<div class="fehler">Bearbeiten gerade nicht möglich: ' + esc(e.message) + "</div>");
    });
    ziel.addEventListener("click", function (ev) {
      var k = ev.target.closest("button.spieler");
      if (!k || !mannschaft) return;
      var reiter = k.getAttribute("data-reiter");
      if (k.classList.contains("neu")) {
        dialog(reiter, null, k.getAttribute("data-position"));
      } else {
        var name = k.getAttribute("data-name"), zeile = Number(k.getAttribute("data-zeile"));
        var liste = reiter === "Trainer" ? mannschaft.trainer : mannschaft.spieler;
        dialog(reiter, liste.filter(function (p) { return p.name === name && (!zeile || p.zeile === zeile); })[0], "", k);
      }
    });
  }

  // Spieler aus den Spielberichten, die noch fehlen, mit Position „Unbekannt“ anlegen
  function kaderErgaenzen() {
    var fehlen = F.fehlendeSpieler(mannschaft.spieler, mannschaft.trainer);
    if (!fehlen.length) return;
    F.api("kader_ergaenzen", { spieler: fehlen }).then(function (j) {
      mannschaft = { spieler: j.spieler || [], trainer: j.trainer || [] };
      zeichnen();
      if (j.ergaenzt) hinweis(j.ergaenzt + " Spieler aus den Spielberichten ergänzt (Position „Unbekannt“) – bitte Position und Foto nachtragen.");
    }).catch(function (e) { console.warn("Kader ergänzen:", e); });
  }

  function zeichnen() {
    F.zeigeMannschaft(ziel, mannschaft, true);
  }

  function dialog(reiter, person, position, karte) {
    var istSpieler = reiter === "Spieler";
    var neu = !person;
    person = person || { name: "", nummer: "", position: position || "Tor", rolle: "", foto: "" };
    var altesBild = person.foto && karte ? (karte.querySelector("img") || {}).src : "";

    var d = document.createElement("dialog");
    d.className = "bearbeiten-dialog";
    d.innerHTML =
      '<form method="dialog" class="formular" novalidate>' +
      "<h2>" + (neu ? (istSpieler ? "Neuer Spieler" : "Neuer Trainer") : esc(person.name) + " bearbeiten") + "</h2>" +
      '<div class="foto-wahl"><div class="vorschau">' + (altesBild ? '<img src="' + esc(altesBild) + '" alt="">' : "<span>" + icon("kamera") + "</span>") + "</div>" +
      '<div><label class="button zweit datei-knopf">' + icon("kamera") + '<span>' + (altesBild ? "Foto ändern" : "Foto wählen") + '</span><input type="file" accept="image/*" id="d-foto"></label>' +
      (altesBild ? '<label class="schalter klein"><input type="checkbox" id="d-foto-weg"> <span>Foto entfernen</span></label>' : "") + "</div></div>" +
      '<label for="d-name">Name</label><input id="d-name" type="text" maxlength="60" autocomplete="off" required value="' + esc(person.name) + '" placeholder="Vorname Nachname">' +
      (istSpieler
        ? '<div class="zwei-felder"><div><label for="d-nummer">Nummer</label><input id="d-nummer" type="text" inputmode="numeric" maxlength="2" value="' + esc(person.nummer) + '" placeholder="z. B. 7"></div>' +
          '<div><label for="d-position">Position</label><select id="d-position">' +
          F.POSITIONEN.map(function (p) { return "<option" + (p === person.position ? " selected" : "") + ">" + p + "</option>"; }).join("") + "</select></div></div>"
        : '<label for="d-rolle">Aufgabe</label><input id="d-rolle" type="text" maxlength="40" value="' + esc(person.rolle || "Trainer") + '" placeholder="z. B. Co-Trainer">') +
      '<div id="d-meldung"></div>' +
      '<div class="buttons zwei"><button class="button" type="submit" value="speichern">Speichern</button>' +
      '<button class="button zweit" type="submit" value="abbrechen" formnovalidate>Abbrechen</button></div>' +
      (neu ? "" : '<button class="link-knopf gefahr" type="button" id="d-loeschen">' + (istSpieler ? "Spieler" : "Trainer") + " aus dem Team entfernen</button>") +
      "</form>";
    document.body.appendChild(d);
    d.addEventListener("close", function () { d.remove(); });
    d.addEventListener("click", function (ev) { if (ev.target === d) d.close(); }); // Tippen neben das Fenster schließt
    d.showModal();
    if (neu) d.querySelector("#d-name").focus();

    var dateiFeld = d.querySelector("#d-foto");
    var datei = null;
    dateiFeld.addEventListener("change", function () {
      datei = dateiFeld.files[0] || null;
      if (!datei) return;
      var url = URL.createObjectURL(datei);
      d.querySelector(".vorschau").innerHTML = '<img src="' + url + '" alt="">';
      var weg = d.querySelector("#d-foto-weg"); if (weg) weg.checked = false;
    });

    var m = d.querySelector("#d-meldung");
    var form = d.querySelector("form");
    form.addEventListener("submit", function (ev) {
      if (ev.submitter && ev.submitter.value === "abbrechen") return;
      ev.preventDefault();
      var name = d.querySelector("#d-name").value.trim();
      if (!name) { meldung(m, "Bitte einen Namen eingeben.", "fehler"); return; }
      var knopf = ev.submitter || form.querySelector("button[type=submit]");
      knopf.disabled = true; knopf.textContent = datei ? "Foto wird hochgeladen …" : "Speichere …";
      meldung(m, "");
      var daten = {
        reiter: reiter, original: neu ? "" : person.name, zeile: neu ? "" : person.zeile, name: name,
        foto_entfernen: !!(d.querySelector("#d-foto-weg") || {}).checked
      };
      if (istSpieler) {
        daten.nummer = d.querySelector("#d-nummer").value.trim();
        daten.position = d.querySelector("#d-position").value;
      } else {
        daten.rolle = d.querySelector("#d-rolle").value.trim();
      }
      (datei ? alsJpeg(datei, 1000, 0.85) : Promise.resolve("")).then(function (b64) {
        if (b64) daten.daten = b64;
        return F.api("person_speichern", daten);
      }).then(function (j) {
        mannschaft = { spieler: j.spieler || [], trainer: j.trainer || [] };
        zeichnen();
        d.close();
        gespeichert(name);
      }).catch(function (e) {
        meldung(m, esc(e.message), "fehler");
        knopf.disabled = false; knopf.textContent = "Speichern";
      });
    });

    var loe = d.querySelector("#d-loeschen");
    if (loe) loe.addEventListener("click", function () {
      if (!confirm("„" + person.name + "“ wirklich aus dem Team entfernen?")) return;
      loe.disabled = true;
      F.api("person_loeschen", { reiter: reiter, name: person.name, zeile: person.zeile }).then(function (j) {
        mannschaft = { spieler: j.spieler || [], trainer: j.trainer || [] };
        zeichnen();
        d.close();
        hinweis("„" + esc(person.name) + "“ entfernt.");
      }).catch(function (e) { meldung(m, esc(e.message), "fehler"); loe.disabled = false; });
    });
  }

  function gespeichert(name) {
    hinweis("„" + esc(name) + "“ gespeichert. Für alle Besucher sichtbar in wenigen Minuten.");
    var k = ziel.querySelector('button.spieler[data-name="' + CSS.escape(name) + '"]');
    if (k) { k.classList.add("frisch"); k.scrollIntoView({ block: "center", behavior: "smooth" }); }
  }

  var hinweisTimer;
  function hinweis(html) {
    var el = document.querySelector(".toast") || document.body.appendChild(Object.assign(document.createElement("div"), { className: "toast" }));
    el.setAttribute("role", "status");
    el.innerHTML = html;
    el.classList.add("sichtbar");
    clearTimeout(hinweisTimer);
    hinweisTimer = setTimeout(function () { el.classList.remove("sichtbar"); }, 4500);
  }

  /* ---------- Aufstellung eines Spiels korrigieren ---------- */
  function aufstellungBearbeiten() {
    var versuche = 0;
    (function warten() {
      var rasen = document.querySelector("#aufstellung .rasen.fest");
      if (!(F.spiel && rasen) && versuche++ < 60) { setTimeout(warten, 250); return; }
      if (!F.spiel || !rasen) return; // Spiel ohne Aufstellung
      var bereich = document.getElementById("aufstellung");
      bereich.setAttribute("data-bearbeiten", "1");
      var ziehen = ziehenEinrichten(bereich);
      bereich.addEventListener("click", function (ev) {
        if (ziehen.geradeGezogen()) return;
        var pl = ev.target.closest(".platz[data-platz]");
        if (pl) platzDialog(pl);
      });
      var leisteUnten = document.createElement("div");
      leisteUnten.className = "aufstellung-werkzeug";
      bereich.parentNode.insertBefore(leisteUnten, bereich.nextSibling);
      werkzeug(leisteUnten);
    })();
  }

  /* Gedrückt halten und ziehen: Spieler auf eine andere Position legen (tauscht mit dem Spieler dort).
     Kurzes Tippen öffnet weiterhin das Auswahlfenster. */
  function ziehenEinrichten(bereich) {
    var start = null, zug = null, timer = null, zuletzt = 0;
    function platzUnter(x, y) {
      var el = document.elementFromPoint(x, y);
      return el && el.closest ? el.closest("#aufstellung .platz[data-platz]") : null;
    }
    function aufraeumen() {
      clearTimeout(timer); timer = null; start = null;
      if (!zug) return;
      zug.geist.remove();
      zug.quelle.classList.remove("zieht");
      if (zug.ziel) zug.ziel.classList.remove("ziel");
      document.body.classList.remove("zieht-gerade");
      zug = null;
    }
    function beginnen() {
      if (!start) return;
      var punkt = start.pl.querySelector(".punkt");
      var r = punkt.getBoundingClientRect();
      var geist = punkt.cloneNode(true);
      geist.className += " geist";
      geist.style.width = r.width + "px";
      document.body.appendChild(geist);
      zug = { quelle: start.pl, geist: geist, dx: r.width / 2, dy: r.height / 3, ziel: null };
      start.pl.classList.add("zieht");
      document.body.classList.add("zieht-gerade");
      if (navigator.vibrate) navigator.vibrate(15);
      bewegen(start.x, start.y);
    }
    function bewegen(x, y) {
      zug.geist.style.transform = "translate(" + (x - zug.dx) + "px," + (y - zug.dy) + "px) scale(1.12)";
      var ziel = platzUnter(x, y);
      if (ziel === zug.quelle) ziel = null;
      if (ziel !== zug.ziel) {
        if (zug.ziel) zug.ziel.classList.remove("ziel");
        if (ziel) ziel.classList.add("ziel");
        zug.ziel = ziel;
      }
    }
    bereich.addEventListener("pointerdown", function (ev) {
      var pl = ev.target.closest(".platz[data-platz]");
      if (!pl || (ev.pointerType === "mouse" && ev.button !== 0)) return;
      start = { pl: pl, x: ev.clientX, y: ev.clientY };
      clearTimeout(timer);
      timer = setTimeout(beginnen, ev.pointerType === "mouse" ? 200 : 350);
    });
    window.addEventListener("pointermove", function (ev) {
      if (zug) { ev.preventDefault(); bewegen(ev.clientX, ev.clientY); return; }
      // Vor dem Ablauf bewegt = Scrollen, kein Ziehen
      if (start && Math.abs(ev.clientX - start.x) + Math.abs(ev.clientY - start.y) > 10) aufraeumen();
    }, { passive: false });
    // Während des Ziehens darf die Seite nicht scrollen
    document.addEventListener("touchmove", function (ev) { if (zug) ev.preventDefault(); }, { passive: false });
    bereich.addEventListener("contextmenu", function (ev) { if (zug || start) ev.preventDefault(); });
    window.addEventListener("pointerup", function () {
      if (!zug) { aufraeumen(); return; }
      var quelle = zug.quelle, ziel = zug.ziel;
      zuletzt = Date.now();
      aufraeumen();
      if (!ziel) return;
      var a = quelle.getAttribute("data-spieler"), b = ziel.getAttribute("data-spieler");
      var pa = quelle.getAttribute("data-platz"), pb = ziel.getAttribute("data-platz");
      var belegung = aktuelleBelegung();
      belegung[a] = pb; belegung[b] = pa;
      hinweis("Speichere …");
      speichern(belegung).then(function () {
        hinweis("„" + esc(a) + "“ ⇄ „" + esc(b) + "“ getauscht. Für alle sichtbar in wenigen Minuten.");
      }).catch(function (e) { hinweis("Nicht gespeichert: " + esc(e.message)); });
    });
    window.addEventListener("pointercancel", aufraeumen);
    return { geradeGezogen: function () { return Date.now() - zuletzt < 400; } };
  }

  function aktuelleBelegung() {
    var o = {};
    document.querySelectorAll("#aufstellung .platz[data-platz]").forEach(function (el) {
      o[el.getAttribute("data-spieler")] = el.getAttribute("data-platz");
    });
    return o;
  }

  function werkzeug(el) {
    el.innerHTML = F.spiel.korrigiert
      ? '<button type="button" class="link-knopf" id="a-zuruecksetzen">Korrektur verwerfen (wieder automatisch verteilen)</button>'
      : "";
    var b = el.querySelector("#a-zuruecksetzen");
    if (b) b.addEventListener("click", function () {
      if (!confirm("Korrektur für dieses Spiel verwerfen? Die Spieler werden dann wieder automatisch verteilt.")) return;
      b.disabled = true;
      speichern({}).then(function () { hinweis("Korrektur verworfen."); })
        .catch(function (e) { hinweis(esc(e.message)); b.disabled = false; });
    });
  }

  function speichern(belegung) {
    var liste = Object.keys(belegung).map(function (n) { return { name: n, position: belegung[n] }; });
    return F.api("aufstellung_speichern", { datum: F.spiel.datum, gegner: F.spiel.gegner, plaetze: liste }).then(function () {
      try {
        sessionStorage.setItem("fortuna_aufstellung_" + F.spiel.datum, JSON.stringify({ zeit: Date.now(), plaetze: belegung }));
      } catch (e) { /* egal */ }
      F.spiel.neuZeichnen(belegung);
      var w = document.querySelector(".aufstellung-werkzeug");
      if (w) werkzeug(w);
    });
  }

  function platzDialog(el) {
    var name = el.getAttribute("data-spieler"), jetzt = el.getAttribute("data-platz");
    var belegung = aktuelleBelegung();
    var wer = {};
    Object.keys(belegung).forEach(function (n) { wer[belegung[n]] = n; });
    var d = document.createElement("dialog");
    d.className = "bearbeiten-dialog";
    d.innerHTML =
      '<form method="dialog" class="formular" novalidate>' +
      "<h2>" + esc(name) + "</h2>" +
      '<label for="a-platz">Position in diesem Spiel</label><select id="a-platz">' +
      F.spiel.plaetze.map(function (p) {
        var anderer = wer[p] && wer[p] !== name ? " ⇄ " + wer[p].split(" ").pop() : "";
        return '<option value="' + esc(p) + '"' + (p === jetzt ? " selected" : "") + ">" + esc(p + anderer) + "</option>";
      }).join("") + "</select>" +
      '<p class="klein-hinweis">⇄ = Position ist besetzt – die beiden Spieler tauschen dann die Plätze.</p>' +
      '<div id="a-meldung"></div>' +
      '<div class="buttons zwei"><button class="button" type="submit" value="speichern">Speichern</button>' +
      '<button class="button zweit" type="submit" value="abbrechen" formnovalidate>Abbrechen</button></div></form>';
    document.body.appendChild(d);
    d.addEventListener("close", function () { d.remove(); });
    d.addEventListener("click", function (ev) { if (ev.target === d) d.close(); });
    d.showModal();
    var m = d.querySelector("#a-meldung");
    d.querySelector("form").addEventListener("submit", function (ev) {
      if (ev.submitter && ev.submitter.value === "abbrechen") return;
      ev.preventDefault();
      var neu = d.querySelector("#a-platz").value;
      if (neu === jetzt) { d.close(); return; }
      var tausch = wer[neu];
      belegung[name] = neu;
      if (tausch) belegung[tausch] = jetzt;
      var knopf = ev.submitter || d.querySelector("button[type=submit]");
      knopf.disabled = true; knopf.textContent = "Speichere …";
      speichern(belegung).then(function () {
        d.close();
        hinweis("„" + esc(name) + "“ steht jetzt auf „" + esc(neu) + "“" + (tausch ? ", „" + esc(tausch) + "“ auf „" + esc(jetzt) + "“" : "") + ". Für alle sichtbar in wenigen Minuten.");
      }).catch(function (e) {
        meldung(m, esc(e.message), "fehler");
        knopf.disabled = false; knopf.textContent = "Speichern";
      });
    });
  }

  /* ---------- Galerie ---------- */
  function galerieBearbeiten() {
    // Die Karten entstehen erst, wenn die Spiele geladen sind – so lange warten
    var versuche = 0;
    (function warten() {
      var karten = ziel.querySelectorAll(".galerie-karte[data-datum]");
      if (!karten.length && versuche++ < 60) { setTimeout(warten, 250); return; }
      karten.forEach(fotoKnopf);
    })();
  }

  function fotoKnopf(karte) {
    var unten = karte.querySelector(".unten");
    var feld = document.createElement("label");
    feld.className = "button hochladen-knopf";
    feld.innerHTML = icon("kamera") + "<span>Fotos hinzufügen</span>" + '<input type="file" accept="image/*" multiple>';
    var status = document.createElement("div");
    status.className = "hochladen-status";
    unten.appendChild(feld);
    unten.appendChild(status);
    var input = feld.querySelector("input");
    input.addEventListener("change", function () {
      var dateien = Array.prototype.slice.call(input.files || []);
      if (!dateien.length) return;
      var datum = karte.getAttribute("data-datum"), gegner = karte.getAttribute("data-gegner");
      feld.classList.add("aus");
      input.disabled = true;
      status.innerHTML = '<div class="fortschritt"><div class="balken"><span></span></div><p></p></div><div class="m"></div>';
      var balken = status.querySelector("span"), text = status.querySelector("p"), m = status.querySelector(".m");
      var fertig = 0, fehler = [], ordner = "";
      var kette = Promise.resolve();
      dateien.forEach(function (d, i) {
        kette = kette.then(function () {
          text.textContent = "Foto " + (i + 1) + " von " + dateien.length + " …";
          return alsJpeg(d, 2048, 0.85).then(function (b64) {
            return F.api("spielfoto_hochladen", {
              datum: datum, gegner: gegner, daten: b64,
              dateiname: datum + " " + String(Date.now()).slice(-5) + "-" + String(i + 1).padStart(3, "0") + " " + d.name.replace(/\.[^.]+$/, "")
            });
          }).then(function (j) { fertig++; ordner = j.ordner || ordner; })
            .catch(function (e) {
              fehler.push(esc(d.name) + ": " + esc(e.message));
              if (e.code === "abgemeldet" || e.code === "verboten") throw e;
            })
            .then(function () { balken.style.width = Math.round((i + 1) / dateien.length * 100) + "%"; });
        });
      });
      kette.catch(function () { /* Abbruch, Meldung folgt */ }).then(function () {
        text.textContent = fertig + " von " + dateien.length + " Fotos hochgeladen.";
        var html = fertig ? "Fertig! " + fertig + " Foto" + (fertig === 1 ? "" : "s") + " hinzugefügt." : "";
        if (fehler.length) html += (html ? "<br>" : "") + "Nicht geklappt: " + fehler.join("<br>");
        meldung(m, html, fehler.length ? "fehler" : "ok");
        feld.classList.remove("aus");
        input.disabled = false;
        input.value = "";
        if (ordner) ordnerZeigen(karte, ordner);
      });
    });
  }

  // Nach dem ersten Hochladen hat das Spiel einen Ordner – Knöpfe gleich passend anzeigen
  function ordnerZeigen(karte, ordner) {
    var id = (/\/folders\/([\w-]{10,})/.exec(ordner) || [])[1];
    var unten = karte.querySelector(".unten");
    unten.querySelectorAll("[aria-disabled]").forEach(function (x) { x.remove(); });
    if (unten.querySelector("iframe.drive-ordner")) {
      var f = unten.querySelector("iframe.drive-ordner"); f.src = f.src; // neu laden
      return;
    }
    if (!unten.querySelector('a.button[href*="drive.google.com"]')) {
      unten.insertAdjacentHTML("afterbegin", '<a class="button" href="' + esc(ordner) + '" target="_blank" rel="noopener">' + icon("download") + "Fotos ansehen &amp; herunterladen</a>");
    }
    if (id && !unten.querySelector(".fotos-zeigen")) {
      var rahmen = document.createElement("iframe");
      rahmen.className = "drive-ordner";
      rahmen.title = "Fotos vom Spiel";
      rahmen.src = "https://drive.google.com/embeddedfolderview?id=" + encodeURIComponent(id) + "#grid";
      unten.insertBefore(rahmen, unten.firstChild);
    }
  }
})();
