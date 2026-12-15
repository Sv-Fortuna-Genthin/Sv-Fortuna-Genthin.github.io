/* SV Fortuna Genthin – Mitgliederbereich (intern.html)
   Spricht mit der Google-Apps-Script-Web-App, deren Adresse in daten/verein.json
   unter "mitglieder_dienst" steht. */
(function () {
  "use strict";
  var F = window.Fortuna;
  var esc = F.esc, icon = F.icon;
  var ziel = document.getElementById("inhalt");
  var dienst = "";
  var profil = null;

  /* ---------- Sitzung ---------- */
  function sitzung() { return F.sitzung() || {}; }
  function speichereSitzung(s) {
    try { localStorage.setItem(F.SITZUNG_KEY, JSON.stringify(s)); } catch (e) { /* privater Modus */ }
  }
  function abmelden() {
    try { localStorage.removeItem(F.SITZUNG_KEY); } catch (e) { /* egal */ }
    profil = null;
    zeigeAnmeldung();
  }

  /* ---------- Verbindung zur Web-App ---------- */
  function api(aktion, daten) {
    var s = sitzung();
    var body = Object.assign({ aktion: aktion, token: s.token || "", email: s.email || "" }, daten || {});
    return fetch(dienst, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(body)
    }).then(function (a) {
      if (!a.ok) throw new Error("Server nicht erreichbar (" + a.status + ").");
      return a.json();
    }, function () {
      throw new Error("Keine Verbindung. Bitte Internetverbindung prüfen.");
    }).then(function (j) {
      if (!j.ok) {
        if (j.code === "abgemeldet") { abmelden(); }
        var e = new Error(j.fehler || "Unbekannter Fehler.");
        e.code = j.code;
        throw e;
      }
      return j;
    });
  }

  function meldung(el, text, art) {
    el.innerHTML = text ? '<p class="meldung ' + (art || "") + '" role="' + (art === "fehler" ? "alert" : "status") + '">' + text + "</p>" : "";
  }
  function beschaeftigt(knopf, an, text) {
    if (an) { knopf.dataset.text = knopf.innerHTML; knopf.disabled = true; knopf.innerHTML = text || "Bitte warten …"; }
    else { knopf.disabled = false; if (knopf.dataset.text) knopf.innerHTML = knopf.dataset.text; }
  }
  function datumKurz(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/.exec(iso || "");
    if (!m) return "–";
    return m[3] + "." + m[2] + "." + m[1].slice(2) + (m[4] ? ", " + m[4] + ":" + m[5] : "");
  }

  /* ---------- Start ---------- */
  F.ladeVereinRoh().then(function (v) {
    dienst = String(v.mitglieder_dienst || "").trim();
    if (!/^https:\/\/script\.google\.com\//.test(dienst)) {
      ziel.innerHTML = '<div class="karte"><h2>Noch nicht eingerichtet</h2><p>Der Mitgliederbereich ist noch nicht verbunden. ' +
        "Der Ersteller trägt dazu die Adresse der Web-App in <code>daten/verein.json</code> bei <code>\"mitglieder_dienst\"</code> ein " +
        "(Anleitung in der README).</p></div>";
      return;
    }
    if (sitzung().token) ladeProfil(); else zeigeAnmeldung();
  }).catch(function (e) { F.zeigeFehler(ziel, e); });

  function ladeProfil() {
    ziel.innerHTML = '<p class="laden">Lädt …</p>';
    api("profil").then(function (j) {
      profil = j.profil;
      if (!profil.gefragt || profil.angefragt) zeigeZustimmung(); else zeigeBereich();
    }).catch(function (e) {
      if (e.code !== "abgemeldet") ziel.innerHTML = '<div class="fehler">' + esc(e.message) + "</div>";
    });
  }

  /* ---------- Anmeldung per E-Mail-Code ---------- */
  function zeigeAnmeldung() {
    ziel.innerHTML =
      '<div class="raster raster-2"><section class="karte">' +
      "<h2>Anmelden</h2>" +
      "<p>Gib deine E-Mail-Adresse ein. Wir schicken dir einen 6-stelligen Code – ein Passwort brauchst du nicht.</p>" +
      '<form id="f-email" class="formular" novalidate>' +
      '<label for="email">E-Mail-Adresse</label>' +
      '<input id="email" type="email" inputmode="email" autocomplete="email" required placeholder="name@beispiel.de">' +
      '<button class="button" type="submit">' + icon("kontakt") + "Code senden</button></form>" +
      '<form id="f-code" class="formular" hidden novalidate>' +
      '<label for="code">Code aus der E-Mail</label>' +
      '<input id="code" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="\\d{6}" required placeholder="123456">' +
      '<button class="button" type="submit">Anmelden</button>' +
      '<button class="link-knopf" type="button" id="andere">Andere E-Mail-Adresse</button></form>' +
      '<div id="m-login"></div></section>' +
      '<section class="karte"><h2>Wofür?</h2><ul class="haken">' +
      "<li>Fotografen laden Spielfotos und Spielerfotos direkt hier hoch.</li>" +
      "<li>Du entscheidest selbst, ob der Ersteller deine E-Mail-Adresse sehen darf.</li>" +
      "<li>Keine Werbung, keine Weitergabe. Konto jederzeit löschbar.</li></ul></section></div>";

    var fEmail = document.getElementById("f-email"), fCode = document.getElementById("f-code");
    var m = document.getElementById("m-login");
    var email = "";
    fEmail.addEventListener("submit", function (ev) {
      ev.preventDefault();
      email = document.getElementById("email").value.trim();
      var k = fEmail.querySelector("button");
      beschaeftigt(k, true, "Wird gesendet …");
      meldung(m, "");
      api("code_anfordern", { email: email }).then(function () {
        fEmail.hidden = true; fCode.hidden = false;
        meldung(m, "Code an <strong>" + esc(email) + "</strong> gesendet. Schau auch im Spam-Ordner nach.", "ok");
        document.getElementById("code").focus();
      }).catch(function (e) { meldung(m, esc(e.message), "fehler"); })
        .then(function () { beschaeftigt(k, false); });
    });
    fCode.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var k = fCode.querySelector("button[type=submit]");
      beschaeftigt(k, true, "Prüfe …");
      api("code_pruefen", { email: email, code: document.getElementById("code").value }).then(function (j) {
        speichereSitzung({ token: j.token, email: email.toLowerCase() });
        profil = j.profil;
        aktualisiereKopf();
        if (!profil.gefragt || profil.angefragt) zeigeZustimmung(); else zeigeBereich();
      }).catch(function (e) {
        meldung(m, esc(e.message), "fehler");
        if (e.code === "abgelaufen") { fCode.hidden = true; fEmail.hidden = false; }
        beschaeftigt(k, false);
      });
    });
    document.getElementById("andere").addEventListener("click", function () {
      fCode.hidden = true; fEmail.hidden = false; meldung(m, "");
    });
  }

  function aktualisiereKopf() {
    var t = document.querySelector(".konto-text");
    if (t) t.textContent = sitzung().token ? "Mein Bereich" : "Anmelden";
  }

  /* ---------- Zustimmung: Darf der Ersteller die E-Mail sehen? ---------- */
  function zeigeZustimmung() {
    var s = sitzung();
    ziel.innerHTML =
      '<section class="karte zustimmung" aria-labelledby="z-titel">' +
      '<p class="etikett">' + (profil.angefragt ? "Anfrage vom Ersteller" : "Eine Frage noch") + "</p>" +
      '<h2 id="z-titel">Darf der Ersteller deine E-Mail-Adresse sehen?</h2>' +
      "<p>Der Ersteller der Webseite verwaltet den Mitgliederbereich. Wenn du zustimmst, sieht er deine Adresse " +
      "<strong>" + esc(s.email || "") + "</strong> in der Mitgliederliste und kann dich zum Beispiel als Fotograf freischalten. " +
      "Ohne Zustimmung sieht er nur deinen Namen (falls du einen angibst).</p>" +
      '<form id="f-zust" class="formular" novalidate>' +
      '<label for="z-name">Dein Name <small>(optional, für den Ersteller sichtbar)</small></label>' +
      '<input id="z-name" type="text" maxlength="60" autocomplete="name" value="' + esc(profil.name) + '" placeholder="Vorname Nachname">' +
      '<div class="buttons zwei"><button class="button" type="submit" data-wahl="ja">Ja, E-Mail freigeben</button>' +
      '<button class="button zweit" type="submit" data-wahl="nein">Nein, lieber nicht</button></div></form>' +
      '<p class="klein">Du kannst das jederzeit unter „Mein Bereich“ ändern.</p><div id="m-zust"></div></section>';
    var f = document.getElementById("f-zust");
    f.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var wahl = ev.submitter ? ev.submitter.getAttribute("data-wahl") : "nein";
      var knoepfe = f.querySelectorAll("button");
      knoepfe.forEach(function (k) { k.disabled = true; });
      api("profil_speichern", { name: document.getElementById("z-name").value, freigabe: wahl === "ja" }).then(function (j) {
        profil = j.profil;
        zeigeBereich();
      }).catch(function (e) {
        meldung(document.getElementById("m-zust"), esc(e.message), "fehler");
        knoepfe.forEach(function (k) { k.disabled = false; });
      });
    });
  }

  /* ---------- Mein Bereich ---------- */
  var ROLLEN_TEXT = { ersteller: "Ersteller", fotograf: "Fotograf", mitglied: "Mitglied" };

  function zeigeBereich() {
    var s = sitzung();
    var html = '<section class="karte"><div class="abschnitt-kopf"><h2>Mein Bereich</h2>' +
      '<span class="rolle-abzeichen rolle-' + esc(profil.rolle) + '">' + esc(ROLLEN_TEXT[profil.rolle] || profil.rolle) + "</span></div>" +
      '<form id="f-profil" class="formular" novalidate>' +
      '<label for="p-name">Name</label><input id="p-name" type="text" maxlength="60" value="' + esc(profil.name) + '">' +
      '<label class="schalter"><input id="p-frei" type="checkbox"' + (profil.freigabe ? " checked" : "") + "> " +
      "<span>Der Ersteller darf meine E-Mail-Adresse <strong>" + esc(s.email || "") + "</strong> sehen</span></label>" +
      '<button class="button zweit" type="submit">Speichern</button></form><div id="m-profil"></div>' +
      (profil.darfHochladen ? "" : '<p class="klein">Du möchtest Fotos hochladen? Bitte den Ersteller, dich als Fotograf freizuschalten.</p>') +
      '<div class="knopfzeile"><button class="link-knopf" type="button" id="abmelden">Abmelden</button>' +
      (profil.istErsteller ? "" : '<button class="link-knopf gefahr" type="button" id="loeschen">Konto löschen</button>') + "</div></section>";

    if (profil.darfHochladen) {
      html += '<section class="karte" id="k-spielfotos"><h2>' + icon("galerie") + " Spielfotos hochladen</h2><p class=\"laden\">Lädt Spiele …</p></section>";
      html += '<section class="karte" id="k-spielerfoto"><h2>' + icon("mannschaft") + " Spielerfoto ändern</h2><p class=\"laden\">Lädt Mannschaft …</p></section>";
    }
    if (profil.istErsteller) {
      html += '<section class="karte" id="k-besuche"><h2>Seitenaufrufe</h2><p class="laden">Lädt …</p></section>';
      html += '<section class="karte" id="k-mitglieder"><h2>Mitglieder &amp; Rechte</h2><p class="laden">Lädt …</p></section>';
    }
    ziel.innerHTML = html;

    document.getElementById("f-profil").addEventListener("submit", function (ev) {
      ev.preventDefault();
      var k = ev.target.querySelector("button");
      var m = document.getElementById("m-profil");
      beschaeftigt(k, true, "Speichere …");
      api("profil_speichern", { name: document.getElementById("p-name").value, freigabe: document.getElementById("p-frei").checked })
        .then(function (j) { profil = j.profil; meldung(m, "Gespeichert.", "ok"); })
        .catch(function (e) { meldung(m, esc(e.message), "fehler"); })
        .then(function () { beschaeftigt(k, false); });
    });
    document.getElementById("abmelden").addEventListener("click", function () { abmelden(); aktualisiereKopf(); });
    var loe = document.getElementById("loeschen");
    if (loe) loe.addEventListener("click", function () {
      if (!confirm("Konto wirklich löschen? Name, Freigabe und Rechte werden entfernt.")) return;
      api("konto_loeschen").then(function () { abmelden(); aktualisiereKopf(); })
        .catch(function (e) { meldung(document.getElementById("m-profil"), esc(e.message), "fehler"); });
    });

    if (profil.darfHochladen) { baueSpielfotos(); baueSpielerfoto(); }
    if (profil.istErsteller) baueVerwaltung();
  }

  /* ---------- Bilder verkleinern (spart Zeit und Speicher) ---------- */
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
  function alsJpeg(datei, maxKante, qualitaet) {
    return bildLaden(datei).then(function (bild) {
      var b = bild.width, h = bild.height;
      var faktor = Math.min(1, maxKante / Math.max(b, h));
      var c = document.createElement("canvas");
      c.width = Math.round(b * faktor); c.height = Math.round(h * faktor);
      var ctx = c.getContext("2d");
      ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(bild, 0, 0, c.width, c.height);
      if (bild.close) bild.close();
      return c.toDataURL("image/jpeg", qualitaet).split(",")[1];
    });
  }

  /* ---------- Spielfotos ---------- */
  function baueSpielfotos() {
    var karte = document.getElementById("k-spielfotos");
    F.ladeSpiele().then(function (daten) {
      var v = F.bereiteSpieleVor(daten);
      var morgen = new Date(); morgen.setHours(24, 0, 0, 0);
      var liste = v.spiele.filter(function (s) { return !s.status && s.datum < morgen; }).reverse();
      if (!liste.length) { karte.innerHTML = "<h2>Spielfotos hochladen</h2><p class=\"leer\">Noch keine Spiele.</p>"; return; }
      var optionen = liste.map(function (s, i) {
        return '<option value="' + i + '">' + esc(F.datumLang(s.datum)) + " – " + esc(s.gegner) + (s.tore ? " (" + (s.heim ? s.tore.wir + ":" + s.tore.die : s.tore.die + ":" + s.tore.wir) + ")" : "") + "</option>";
      }).join("");
      karte.innerHTML = "<h2>" + icon("galerie") + " Spielfotos hochladen</h2>" +
        "<p>Fotos landen im Google-Drive-Ordner des Spiels und erscheinen sofort in der Galerie.</p>" +
        '<form id="f-spielfotos" class="formular" novalidate>' +
        '<label for="sf-spiel">Spiel</label><select id="sf-spiel">' + optionen + "</select>" +
        '<label for="sf-dateien">Fotos auswählen</label>' +
        '<input id="sf-dateien" type="file" accept="image/*" multiple>' +
        '<p class="klein" id="sf-info">Mehrere Fotos auf einmal möglich. Sie werden automatisch verkleinert (max. 2048 Pixel).</p>' +
        '<button class="button" type="submit">' + icon("download") + "Hochladen</button></form>" +
        '<div class="fortschritt" id="sf-fortschritt" hidden><div class="balken"><span></span></div><p></p></div><div id="m-spielfotos"></div>';

      var input = document.getElementById("sf-dateien");
      input.addEventListener("change", function () {
        document.getElementById("sf-info").textContent = input.files.length + " Foto" + (input.files.length === 1 ? "" : "s") + " ausgewählt.";
      });
      document.getElementById("f-spielfotos").addEventListener("submit", function (ev) {
        ev.preventDefault();
        var dateien = Array.prototype.slice.call(input.files || []);
        var m = document.getElementById("m-spielfotos");
        if (!dateien.length) { meldung(m, "Bitte zuerst Fotos auswählen.", "fehler"); return; }
        var spiel = liste[Number(document.getElementById("sf-spiel").value)];
        var k = ev.target.querySelector("button");
        var fort = document.getElementById("sf-fortschritt");
        var balken = fort.querySelector("span"), text = fort.querySelector("p");
        fort.hidden = false; meldung(m, "");
        beschaeftigt(k, true, "Lädt hoch …");
        var fertig = 0, fehler = [], ordner = "";
        var datumIso = spiel.datum.getFullYear() + "-" + String(spiel.datum.getMonth() + 1).padStart(2, "0") + "-" + String(spiel.datum.getDate()).padStart(2, "0");
        var kette = Promise.resolve();
        dateien.forEach(function (d, i) {
          kette = kette.then(function () {
            text.textContent = "Foto " + (i + 1) + " von " + dateien.length + " …";
            return alsJpeg(d, 2048, 0.85).then(function (b64) {
              return api("spielfoto_hochladen", {
                datum: datumIso, gegner: spiel.gegner, daten: b64,
                dateiname: datumIso + " " + String(i + 1).padStart(3, "0") + " " + d.name.replace(/\.[^.]+$/, "")
              });
            }).then(function (j) { fertig++; ordner = j.ordner || ordner; })
              .catch(function (e) {
                fehler.push(d.name + ": " + e.message);
                if (e.code === "abgemeldet" || e.code === "verboten") throw e;
              })
              .then(function () { balken.style.width = Math.round((i + 1) / dateien.length * 100) + "%"; });
          });
        });
        kette.catch(function () { /* Abbruch, Meldung folgt */ }).then(function () {
          beschaeftigt(k, false);
          text.textContent = fertig + " von " + dateien.length + " Fotos hochgeladen.";
          var html = fertig ? "Fertig! " + fertig + " Foto" + (fertig === 1 ? "" : "s") + " hochgeladen. " +
            '<a href="galerie.html">Zur Galerie</a>' + (ordner ? ' · <a href="' + esc(ordner) + '" target="_blank" rel="noopener">Drive-Ordner</a>' : "") : "";
          if (fehler.length) html += (html ? "<br>" : "") + "Nicht geklappt: " + fehler.map(esc).join("<br>");
          meldung(m, html, fehler.length ? "fehler" : "ok");
          if (fertig) input.value = "";
        });
      });
    }).catch(function (e) { karte.innerHTML = '<div class="fehler">' + esc(e.message) + "</div>"; });
  }

  /* ---------- Spielerfoto ---------- */
  function baueSpielerfoto() {
    var karte = document.getElementById("k-spielerfoto");
    F.ladeVerein().then(function (v) {
      var personen = [];
      (v.spieler || []).forEach(function (p) { if (p.name && !F.istPlatzhalter(p.name)) personen.push({ reiter: "Spieler", name: p.name, zusatz: p.nummer ? "#" + p.nummer : p.position || "" }); });
      (v.trainer || []).forEach(function (p) { if (p.name && !F.istPlatzhalter(p.name)) personen.push({ reiter: "Trainer", name: p.name, zusatz: p.rolle || "Trainer" }); });
      if (!personen.length) {
        karte.innerHTML = "<h2>" + icon("mannschaft") + " Spielerfoto ändern</h2><p class=\"leer\">Noch keine Spieler in der Google-Tabelle.</p>";
        return;
      }
      karte.innerHTML = "<h2>" + icon("mannschaft") + " Spielerfoto ändern</h2>" +
        "<p>Das Foto ersetzt das bisherige Bild auf der Seite „Team“.</p>" +
        '<form id="f-spieler" class="formular" novalidate>' +
        '<label for="sp-person">Spieler oder Trainer</label><select id="sp-person">' +
        personen.map(function (p, i) { return '<option value="' + i + '">' + esc(p.name) + (p.zusatz ? " (" + esc(p.zusatz) + ")" : "") + "</option>"; }).join("") +
        "</select>" +
        '<label for="sp-datei">Foto</label><input id="sp-datei" type="file" accept="image/*">' +
        '<div class="vorschau" id="sp-vorschau" hidden><img alt="Vorschau"></div>' +
        '<button class="button" type="submit">Foto speichern</button></form><div id="m-spieler"></div>';
      var input = document.getElementById("sp-datei");
      var vorschau = document.getElementById("sp-vorschau");
      input.addEventListener("change", function () {
        if (!input.files[0]) { vorschau.hidden = true; return; }
        vorschau.querySelector("img").src = URL.createObjectURL(input.files[0]);
        vorschau.hidden = false;
      });
      document.getElementById("f-spieler").addEventListener("submit", function (ev) {
        ev.preventDefault();
        var m = document.getElementById("m-spieler");
        var datei = input.files[0];
        if (!datei) { meldung(m, "Bitte zuerst ein Foto auswählen.", "fehler"); return; }
        var p = personen[Number(document.getElementById("sp-person").value)];
        var k = ev.target.querySelector("button");
        beschaeftigt(k, true, "Speichere …");
        alsJpeg(datei, 1000, 0.85).then(function (b64) {
          return api("spielerfoto_hochladen", { reiter: p.reiter, name: p.name, daten: b64 });
        }).then(function () {
          meldung(m, "Gespeichert! Das Foto von " + esc(p.name) + " erscheint in wenigen Minuten auf der Seite „Team“.", "ok");
          input.value = ""; vorschau.hidden = true;
        }).catch(function (e) { meldung(m, esc(e.message), "fehler"); })
          .then(function () { beschaeftigt(k, false); });
      });
    }).catch(function (e) { karte.innerHTML = '<div class="fehler">' + esc(e.message) + "</div>"; });
  }

  /* ---------- Ersteller: Seitenaufrufe & Mitglieder ---------- */
  var SEITEN_TEXT = { start: "Start", spielplan: "Spielplan", mannschaft: "Team", galerie: "Galerie", kontakt: "Kontakt", impressum: "Impressum", intern: "Mitgliederbereich" };

  function baueVerwaltung() {
    api("uebersicht").then(function (j) {
      zeigeBesuche(j);
      zeigeMitglieder(j.mitglieder);
    }).catch(function (e) {
      ["k-besuche", "k-mitglieder"].forEach(function (id) {
        var k = document.getElementById(id);
        if (k) k.insertAdjacentHTML("beforeend", '<div class="fehler">' + esc(e.message) + "</div>");
        var l = k && k.querySelector(".laden"); if (l) l.remove();
      });
    });
  }

  function isoTag(d) {
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  function zeigeBesuche(j) {
    var karte = document.getElementById("k-besuche");
    var proTag = {};
    j.besuche.forEach(function (b) { proTag[b.datum] = b; });
    var tage = [];
    for (var i = 29; i >= 0; i--) { var d = new Date(); d.setDate(d.getDate() - i); tage.push(isoTag(d)); }
    var werte = tage.map(function (t) { return proTag[t] ? proTag[t].gesamt : 0; });
    var summe = function (n) { return werte.slice(-n).reduce(function (a, b) { return a + b; }, 0); };
    var max = Math.max.apply(null, werte.concat([1]));
    var seitenSumme = {};
    j.seiten.forEach(function (s) { seitenSumme[s] = 0; });
    tage.forEach(function (t) { if (proTag[t]) j.seiten.forEach(function (s) { seitenSumme[s] += proTag[t].seiten[s] || 0; }); });

    var balken = tage.map(function (t, i) {
      var w = werte[i];
      var d = new Date(t + "T12:00:00");
      var label = d.getDate() + "." + (d.getMonth() + 1) + ".: " + w + " Aufruf" + (w === 1 ? "" : "e");
      return '<div class="saeule" tabindex="0" role="img" aria-label="' + label + '" data-tipp="' + label + '">' +
        '<span style="height:' + (w ? Math.max(3, Math.round(w / max * 100)) : 0) + '%"></span></div>';
    }).join("");
    var erster = new Date(tage[0] + "T12:00:00");

    karte.innerHTML = "<h2>Seitenaufrufe</h2>" +
      '<div class="kacheln"><div><b>' + summe(1) + "</b><span>Heute</span></div><div><b>" + summe(7) +
      "</b><span>7 Tage</span></div><div><b>" + summe(30) + "</b><span>30 Tage</span></div></div>" +
      '<div class="diagramm" aria-label="Seitenaufrufe pro Tag, letzte 30 Tage">' +
      '<div class="saeulen">' + balken + "</div>" +
      '<div class="achse"><span>' + erster.getDate() + "." + (erster.getMonth() + 1) + ".</span><span>heute</span></div>" +
      '<p class="klein">Höchster Tag: ' + max + " Aufrufe</p></div>" +
      '<table class="tabelle"><caption>Aufrufe pro Seite (30 Tage)</caption><tbody>' +
      j.seiten.filter(function (s) { return seitenSumme[s]; }).sort(function (a, b) { return seitenSumme[b] - seitenSumme[a]; }).map(function (s) {
        return "<tr><td>" + esc(SEITEN_TEXT[s] || s) + '</td><td class="zahl">' + seitenSumme[s] + "</td></tr>";
      }).join("") + "</tbody></table>" +
      '<p class="klein">Gezählt wird anonym – ohne Cookies und ohne IP-Adresse. Wer genau die Seite besucht hat, ist nur bei angemeldeten Mitgliedern sichtbar (unten).</p>';
  }

  function zeigeMitglieder(liste) {
    var karte = document.getElementById("k-mitglieder");
    liste.sort(function (a, b) { return (b.zuletzt || "").localeCompare(a.zuletzt || ""); });
    var zaehler = { gesamt: liste.length, frei: liste.filter(function (m) { return m.freigabe === "ja"; }).length, foto: liste.filter(function (m) { return m.rolle === "fotograf"; }).length };
    karte.innerHTML = "<h2>Mitglieder &amp; Rechte</h2>" +
      '<p class="klein">' + zaehler.gesamt + " angemeldet · " + zaehler.frei + " mit E-Mail-Freigabe · " + zaehler.foto + " Fotograf" + (zaehler.foto === 1 ? "" : "en") + "</p>" +
      (liste.length ? '<ul class="mitglieder">' + liste.map(mitgliedZeile).join("") + "</ul>" : '<p class="leer">Noch niemand angemeldet.</p>') +
      '<div id="m-mitglieder"></div>';

    karte.querySelectorAll("select[data-id]").forEach(function (sel) {
      sel.addEventListener("change", function () {
        var m = document.getElementById("m-mitglieder");
        sel.disabled = true;
        api("rolle_setzen", { id: sel.getAttribute("data-id"), rolle: sel.value })
          .then(function () { meldung(m, sel.value === "fotograf" ? "Darf jetzt Fotos hochladen." : "Recht zum Hochladen entzogen.", "ok"); })
          .catch(function (e) { meldung(m, esc(e.message), "fehler"); sel.value = sel.getAttribute("data-alt"); })
          .then(function () { sel.disabled = false; sel.setAttribute("data-alt", sel.value); });
      });
    });
    karte.querySelectorAll("button[data-anfrage]").forEach(function (b) {
      b.addEventListener("click", function () {
        b.disabled = true;
        api("freigabe_anfragen", { id: b.getAttribute("data-anfrage") }).then(function () {
          b.textContent = "Angefragt ✓";
        }).catch(function (e) { b.disabled = false; meldung(document.getElementById("m-mitglieder"), esc(e.message), "fehler"); });
      });
    });
  }

  function mitgliedZeile(m) {
    var name = m.name ? esc(m.name) : '<span class="leise">Ohne Namen</span>';
    var mail;
    if (m.email) mail = '<a href="mailto:' + esc(m.email) + '">' + esc(m.email) + "</a>";
    else mail = '<span class="leise">E-Mail ' + (m.freigabe === "nein" ? "nicht freigegeben" : "noch nicht beantwortet") + "</span> " +
      '<button type="button" class="mini-knopf" data-anfrage="' + esc(m.id) + '"' + (m.angefragt ? " disabled>Angefragt ✓" : ">Freigabe anfragen") + "</button>";
    var rolle = m.rolle === "ersteller"
      ? '<span class="rolle-abzeichen rolle-ersteller">Ersteller</span>'
      : '<label class="rolle-wahl"><span class="sr-only">Rolle von ' + (m.name ? esc(m.name) : "Mitglied") + "</span>" +
        '<select data-id="' + esc(m.id) + '" data-alt="' + esc(m.rolle) + '">' +
        '<option value="mitglied"' + (m.rolle === "mitglied" ? " selected" : "") + ">Mitglied</option>" +
        '<option value="fotograf"' + (m.rolle === "fotograf" ? " selected" : "") + ">Fotograf (darf hochladen)</option></select></label>";
    return '<li class="mitglied"><div class="mitglied-kopf"><strong>' + name + "</strong>" + rolle + "</div>" +
      '<div class="mitglied-mail">' + mail + "</div>" +
      '<div class="mitglied-meta">Zuletzt da: ' + datumKurz(m.zuletzt) + " · " + m.aufrufe + " Aufrufe · seit " + datumKurz(m.registriert).split(",")[0] + "</div></li>";
  }
})();
