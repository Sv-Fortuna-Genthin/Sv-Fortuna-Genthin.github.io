/**
 * SV Fortuna Genthin – Mitgliederbereich (Web-App)
 * ================================================
 * Eigenständig: funktioniert allein in einem eigenen Apps-Script-Projekt
 * oder als zweite Datei neben „fortuna-fotos-ordner.gs“ (alle Namen hier enden auf „M_“,
 * damit sich nichts in die Quere kommt).
 *
 * Was es kann:
 * - Anmeldung per E-Mail-Code (kein Passwort). Die E-Mail-Adresse wird NUR gespeichert,
 *   wenn das Mitglied zustimmt; sonst nur ein nicht umkehrbarer Schlüssel.
 * - Ersteller (= Besitzer dieses Skripts) sieht Seitenaufrufe und Mitglieder,
 *   vergibt die Rolle „Fotograf“ und kann um E-Mail-Freigabe bitten.
 * - Fotografen und Ersteller laden Spielfotos (in den Drive-Ordner des Spiels)
 *   und Spielerfotos (Link landet im Reiter „Spieler“/„Trainer“) direkt über die Webseite hoch.
 * - Zählt Seitenaufrufe anonym (ohne Cookies, ohne IP-Adresse).
 *
 * Einrichten: siehe README, Abschnitt „Mitgliederbereich“.
 */

var TABELLE_ID_M = "1xGZNilJi7OiQvPXLQw08KWU7BjYUEr0qP9SOl8Tt9FM"; // ID der Google-Tabelle (aus ihrem Link)
var FOTO_ORDNER_M = "Fortuna Fotos";
var MITGLIEDER_REITER = "Mitglieder";
var BESUCHE_REITER = "Besuche";
var SPIELERFOTOS_ORDNER = "Spielerfotos";
var SEITEN = ["start", "spielplan", "mannschaft", "galerie", "kontakt", "impressum", "intern"];
var ROLLEN = ["mitglied", "fotograf"];
var ZEITZONE = "Europe/Berlin";
var SITZUNG_TAGE = 180;
var MAX_BILD_BYTES = 8 * 1024 * 1024;
var KOPF_MITGLIEDER = ["ID", "Schlüssel", "Name", "E-Mail (nur mit Freigabe)", "Freigabe",
  "Rolle", "Registriert", "Zuletzt da", "Seitenaufrufe", "Freigabe angefragt"];
var SP = { id: 0, schluessel: 1, name: 2, email: 3, freigabe: 4, rolle: 5, registriert: 6, zuletzt: 7, aufrufe: 8, angefragt: 9 };

/* ---------- Einstieg ---------- */

function doGet() {
  return antwort_({ ok: true, dienst: "Fortuna Mitgliederbereich" });
}

function doPost(e) {
  var anfrage;
  try {
    anfrage = JSON.parse((e && e.postData && e.postData.contents) || "{}");
  } catch (err) {
    return antwort_({ ok: false, fehler: "Ungültige Anfrage." });
  }
  var aktionen = {
    besuch: besuch_,
    code_anfordern: codeAnfordern_,
    code_pruefen: codePruefen_,
    profil: profil_,
    profil_speichern: profilSpeichern_,
    konto_loeschen: kontoLoeschen_,
    uebersicht: uebersicht_,
    rolle_setzen: rolleSetzen_,
    freigabe_anfragen: freigabeAnfragen_,
    spielfoto_hochladen: spielfotoHochladen_,
    spielerfoto_hochladen: spielerfotoHochladen_,
    mannschaft: mannschaft_,
    person_speichern: personSpeichern_,
    person_loeschen: personLoeschen_,
    aufstellung_speichern: aufstellungSpeichern_,
    kader_ergaenzen: kaderErgaenzen_
  };
  var f = aktionen[anfrage.aktion];
  if (!f) return antwort_({ ok: false, fehler: "Unbekannte Aktion." });
  try {
    var ergebnis = f(anfrage) || {};
    ergebnis.ok = true;
    return antwort_(ergebnis);
  } catch (err) {
    var meldung = err && err.oeffentlich ? err.message : "Interner Fehler. Bitte später erneut versuchen.";
    if (!(err && err.oeffentlich)) console.error(err && err.stack || err);
    return antwort_({ ok: false, fehler: meldung, code: err && err.code || "" });
  }
}

function antwort_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function fehler_(text, code) {
  var e = new Error(text);
  e.oeffentlich = true;
  e.code = code || "";
  return e;
}

/* ---------- Seitenaufrufe ---------- */

function besuch_(a) {
  var seite = String(a.seite || "");
  if (SEITEN.indexOf(seite) < 0) return {};
  var sperre = LockService.getScriptLock();
  if (!sperre.tryLock(8000)) return {}; // lieber einen Aufruf nicht zählen als die Seite bremsen
  try {
    var reiter = besucheReiter_();
    var heute = Utilities.formatDate(new Date(), ZEITZONE, "yyyy-MM-dd");
    var letzte = reiter.getLastRow();
    var spalte = SEITEN.indexOf(seite) + 2;
    var zeile = letzte;
    if (letzte < 2 || String(reiter.getRange(letzte, 1).getDisplayValue()) !== heute) {
      var leer = [heute];
      for (var i = 0; i < SEITEN.length + 1; i++) leer.push(0);
      reiter.appendRow(leer);
      zeile = reiter.getLastRow();
    }
    var zelle = reiter.getRange(zeile, spalte);
    zelle.setValue((Number(zelle.getValue()) || 0) + 1);
    var gesamt = reiter.getRange(zeile, SEITEN.length + 2);
    gesamt.setValue((Number(gesamt.getValue()) || 0) + 1);

    var m = a.token ? mitgliedAusToken_(a.token, true) : null;
    if (m) {
      var r = m.reiter;
      r.getRange(m.zeile, SP.zuletzt + 1).setValue(new Date());
      var auf = r.getRange(m.zeile, SP.aufrufe + 1);
      auf.setValue((Number(auf.getValue()) || 0) + 1);
    }
  } finally {
    sperre.releaseLock();
  }
  return {};
}

/* ---------- Anmeldung ---------- */

function codeAnfordern_(a) {
  var email = emailPruefen_(a.email);
  var cache = CacheService.getScriptCache();
  var key = schluessel_(email);
  if (cache.get("warte:" + key)) throw fehler_("Bitte warte eine Minute, bevor du einen neuen Code anforderst.", "warten");
  var anzahl = Number(cache.get("anz:" + key) || 0);
  if (anzahl >= 5) throw fehler_("Zu viele Codes angefordert. Bitte versuche es in einer Stunde erneut.", "warten");
  if (MailApp.getRemainingDailyQuota() < 3) throw fehler_("Heute können keine weiteren Codes verschickt werden. Bitte morgen erneut versuchen.", "kontingent");

  var code = zufallsCode_();
  cache.put("code:" + key, JSON.stringify({ code: code, versuche: 0 }), 600);
  cache.put("warte:" + key, "1", 60);
  cache.put("anz:" + key, String(anzahl + 1), 3600);
  MailApp.sendEmail({
    to: email,
    name: "SV Fortuna Genthin",
    subject: code + " ist dein Anmeldecode – SV Fortuna Genthin",
    body: "Hallo,\n\ndein Anmeldecode für den Mitgliederbereich der Webseite des SV Fortuna Genthin lautet:\n\n    " +
      code + "\n\nDer Code ist 10 Minuten gültig. Wenn du ihn nicht angefordert hast, ignoriere diese E-Mail einfach.\n\nForza Fortuna!"
  });
  return {};
}

function codePruefen_(a) {
  var email = emailPruefen_(a.email);
  var key = schluessel_(email);
  var cache = CacheService.getScriptCache();
  var roh = cache.get("code:" + key);
  if (!roh) throw fehler_("Der Code ist abgelaufen. Bitte fordere einen neuen an.", "abgelaufen");
  var eintrag = JSON.parse(roh);
  var eingabe = String(a.code || "").replace(/\D/g, "");
  if (eingabe !== eintrag.code) {
    eintrag.versuche++;
    if (eintrag.versuche >= 5) cache.remove("code:" + key);
    else cache.put("code:" + key, JSON.stringify(eintrag), 600);
    throw fehler_("Der Code stimmt nicht.", "falsch");
  }
  cache.remove("code:" + key);

  var sperre = LockService.getScriptLock();
  sperre.waitLock(20000);
  var m;
  try {
    m = mitgliedSuchen_("schluessel", key);
    if (!m) {
      var reiter = mitgliederReiter_();
      var zeile = [];
      zeile[SP.id] = Utilities.getUuid().slice(0, 8);
      zeile[SP.schluessel] = key;
      zeile[SP.name] = nameSaeubern_(a.name);
      zeile[SP.email] = "";
      zeile[SP.freigabe] = "";       // leer = noch nicht gefragt
      zeile[SP.rolle] = "mitglied";
      zeile[SP.registriert] = new Date();
      zeile[SP.zuletzt] = new Date();
      zeile[SP.aufrufe] = 0;
      zeile[SP.angefragt] = "";
      reiter.appendRow(zeile);
      m = mitgliedSuchen_("schluessel", key);
    }
  } finally {
    sperre.releaseLock();
  }
  // Name bei der Anmeldung nachtragen, falls noch keiner gespeichert ist
  var neuerName = nameSaeubern_(a.name);
  if (neuerName && !m.daten[SP.name]) {
    m.reiter.getRange(m.zeile, SP.name + 1).setValue(neuerName);
    m.daten[SP.name] = neuerName;
  }
  return { token: tokenErstellen_(m.daten[SP.id]), profil: profilDaten_(m, email) };
}

/* ---------- Profil ---------- */

function profil_(a) {
  var m = mitgliedPflicht_(a.token);
  // Anmeldung verlängert sich bei jeder Nutzung – man bleibt dauerhaft angemeldet
  return { profil: profilDaten_(m, a.email), token: tokenErstellen_(m.daten[SP.id]) };
}

function profilSpeichern_(a) {
  var m = mitgliedPflicht_(a.token);
  var name = nameSaeubern_(a.name);
  var freigabe = a.freigabe === true;
  var email = "";
  if (freigabe) {
    email = emailPruefen_(a.email);
    // Nur die eigene, bei der Anmeldung bestätigte Adresse darf freigegeben werden
    if (schluessel_(email) !== m.daten[SP.schluessel]) throw fehler_("Diese E-Mail-Adresse gehört nicht zu deinem Konto.");
  }
  var sperre = LockService.getScriptLock();
  sperre.waitLock(20000);
  try {
    var r = m.reiter;
    r.getRange(m.zeile, SP.name + 1).setValue(name);
    r.getRange(m.zeile, SP.email + 1).setValue(freigabe ? email : "");
    r.getRange(m.zeile, SP.freigabe + 1).setValue(freigabe ? "ja" : "nein");
    r.getRange(m.zeile, SP.angefragt + 1).setValue("");
  } finally {
    sperre.releaseLock();
  }
  return { profil: profilDaten_(mitgliedSuchen_("id", m.daten[SP.id]), a.email) };
}

function kontoLoeschen_(a) {
  var m = mitgliedPflicht_(a.token);
  if (istErsteller_(m, a.email)) throw fehler_("Das Konto des Erstellers kann nicht gelöscht werden.");
  var sperre = LockService.getScriptLock();
  sperre.waitLock(20000);
  try {
    var frisch = mitgliedSuchen_("id", m.daten[SP.id]);
    if (frisch) frisch.reiter.deleteRow(frisch.zeile);
  } finally {
    sperre.releaseLock();
  }
  return {};
}

function profilDaten_(m, email) {
  var d = m.daten;
  var ersteller = istErsteller_(m, email);
  return {
    id: d[SP.id],
    name: String(d[SP.name] || ""),
    freigabe: d[SP.freigabe] === "ja",
    gefragt: d[SP.freigabe] === "ja" || d[SP.freigabe] === "nein",
    angefragt: !!d[SP.angefragt],
    rolle: ersteller ? "ersteller" : (ROLLEN.indexOf(d[SP.rolle]) >= 0 ? d[SP.rolle] : "mitglied"),
    darfHochladen: ersteller || d[SP.rolle] === "fotograf",
    istErsteller: ersteller
  };
}

/* ---------- Ersteller: Übersicht & Rechte ---------- */

function uebersicht_(a) {
  erstellerPflicht_(a);
  var besuche = [];
  var r = besucheReiter_();
  var letzte = r.getLastRow();
  if (letzte > 1) {
    var von = Math.max(2, letzte - 59);
    besuche = r.getRange(von, 1, letzte - von + 1, SEITEN.length + 2).getDisplayValues().map(function (z) {
      var o = { datum: z[0], gesamt: Number(z[SEITEN.length + 1]) || 0, seiten: {} };
      SEITEN.forEach(function (s, i) { o.seiten[s] = Number(z[i + 1]) || 0; });
      return o;
    });
  }
  var mr = mitgliederReiter_();
  var ml = mr.getLastRow();
  var zeilen = ml > 1 ? mr.getRange(2, 1, ml - 1, KOPF_MITGLIEDER.length).getValues() : [];
  var ersteller = erstellerSchluessel_();
  var mitglieder = zeilen.filter(function (z) { return z[SP.id]; }).map(function (z) {
    var frei = z[SP.freigabe] === "ja";
    return {
      id: String(z[SP.id]),
      name: String(z[SP.name] || ""),
      email: frei ? String(z[SP.email] || "") : "",
      freigabe: frei ? "ja" : (z[SP.freigabe] === "nein" ? "nein" : "offen"),
      angefragt: !!z[SP.angefragt],
      rolle: z[SP.schluessel] === ersteller ? "ersteller" : (ROLLEN.indexOf(z[SP.rolle]) >= 0 ? z[SP.rolle] : "mitglied"),
      registriert: datumIso_(z[SP.registriert]),
      zuletzt: datumIso_(z[SP.zuletzt]),
      aufrufe: Number(z[SP.aufrufe]) || 0
    };
  });
  return { besuche: besuche, seiten: SEITEN, mitglieder: mitglieder };
}

function rolleSetzen_(a) {
  erstellerPflicht_(a);
  var rolle = String(a.rolle || "");
  if (ROLLEN.indexOf(rolle) < 0) throw fehler_("Unbekannte Rolle.");
  var sperre = LockService.getScriptLock();
  sperre.waitLock(20000);
  try {
    var m = mitgliedSuchen_("id", String(a.id || ""));
    if (!m) throw fehler_("Mitglied nicht gefunden.");
    if (m.daten[SP.schluessel] === erstellerSchluessel_()) throw fehler_("Die Rolle des Erstellers kann nicht geändert werden.");
    m.reiter.getRange(m.zeile, SP.rolle + 1).setValue(rolle);
  } finally {
    sperre.releaseLock();
  }
  return {};
}

function freigabeAnfragen_(a) {
  erstellerPflicht_(a);
  var sperre = LockService.getScriptLock();
  sperre.waitLock(20000);
  try {
    var m = mitgliedSuchen_("id", String(a.id || ""));
    if (!m) throw fehler_("Mitglied nicht gefunden.");
    m.reiter.getRange(m.zeile, SP.angefragt + 1).setValue(new Date());
  } finally {
    sperre.releaseLock();
  }
  return {};
}

/* ---------- Fotos hochladen ---------- */

function spielfotoHochladen_(a) {
  var m = mitgliedPflicht_(a.token);
  hochladenPflicht_(m, a.email);
  var datum = String(a.datum || "");
  var gegner = String(a.gegner || "").replace(/\s+/g, " ").trim().slice(0, 80);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(datum) || !gegner) throw fehler_("Spiel nicht erkannt.");
  var blob = bildBlob_(a.daten, (a.dateiname || "foto") + ".jpg");

  var ordner;
  var sperre = LockService.getScriptLock();
  sperre.waitLock(30000);
  try {
    var reiter = reiterM_();
    var tz = tabelleM_().getSpreadsheetTimeZone();
    var letzte = reiter.getLastRow();
    var zeilen = letzte > 1 ? reiter.getRange(2, 1, letzte - 1, 3).getValues().map(function (z) {
      return [datumTextM_(z[0], tz), String(z[1] || "").trim(), String(z[2] || "").trim()];
    }) : [];
    var zeile = passendeZeileM_(zeilen, { datum: datum, gegner: gegner });
    var id = zeile && /\/folders\/([a-zA-Z0-9_-]+)/.exec(zeile[2]);
    if (id) {
      ordner = DriveApp.getFolderById(id[1]);
    } else {
      ordner = unterordnerM_(hauptordnerM_(), datum + " " + gegner.replace(/[\/\\]/g, "-"));
      reiter.getRange("A:A").setNumberFormat("@");
      if (zeile) {
        var nr = zeilen.indexOf(zeile) + 2;
        reiter.getRange(nr, 3).setValue(ordner.getUrl());
      } else {
        reiter.appendRow([datum, gegner, ordner.getUrl()]);
      }
    }
  } finally {
    sperre.releaseLock();
  }
  var datei = ordner.createFile(blob);
  datei.setDescription("Hochgeladen über die Webseite von " + (m.daten[SP.name] || "Mitglied " + m.daten[SP.id]));
  return { ordner: ordner.getUrl() };
}

function spielerfotoHochladen_(a) {
  var m = mitgliedPflicht_(a.token);
  hochladenPflicht_(m, a.email);
  var reiterName = a.reiter === "Trainer" ? "Trainer" : "Spieler";
  var name = String(a.name || "").replace(/\s+/g, " ").trim();
  if (!name) throw fehler_("Kein Name angegeben.");
  var blob = bildBlob_(a.daten, "spielerfoto.jpg"); // prüft das Bild vor allen Änderungen

  var sperre = LockService.getScriptLock();
  sperre.waitLock(30000);
  try {
    var reiter = tabelleM_().getSheetByName(reiterName);
    if (!reiter) throw fehler_("Reiter „" + reiterName + "“ fehlt in der Google-Tabelle.");
    var breite = Math.max(1, reiter.getLastColumn());
    var kopf = reiter.getRange(1, 1, 1, breite).getValues()[0].map(function (h) { return String(h).trim().toLowerCase(); });
    var nameSp = kopf.indexOf("name");
    if (nameSp < 0) throw fehler_("Im Reiter „" + reiterName + "“ fehlt die Spalte „Name“.");
    var fotoSp = kopf.indexOf("foto");
    if (fotoSp < 0) {
      fotoSp = breite;
      reiter.getRange(1, fotoSp + 1).setValue("Foto").setFontWeight("bold");
    }
    var letzte = reiter.getLastRow();
    var namen = letzte > 1 ? reiter.getRange(2, nameSp + 1, letzte - 1, 1).getValues() : [];
    var nr = -1;
    for (var i = 0; i < namen.length; i++) {
      if (String(namen[i][0]).replace(/\s+/g, " ").trim().toLowerCase() === name.toLowerCase()) { nr = i + 2; break; }
    }
    if (nr < 0) throw fehler_("„" + name + "“ steht nicht im Reiter „" + reiterName + "“.");
    // Dateiname nach der Schreibweise in der Tabelle – so wird ein altes Foto sicher ersetzt
    var echterName = String(namen[nr - 2][0]).replace(/\s+/g, " ").trim();
    blob.setName(echterName.replace(/[\/\\:*?"<>|]/g, "-").slice(0, 60) + ".jpg");

    var ordner = unterordnerM_(hauptordnerM_(), SPIELERFOTOS_ORDNER);
    var alte = ordner.getFilesByName(blob.getName());
    while (alte.hasNext()) alte.next().setTrashed(true);
    var datei = ordner.createFile(blob);
    teilenM_(datei);
    var link = "https://drive.google.com/file/d/" + datei.getId() + "/view";
    reiter.getRange(nr, fotoSp + 1).setValue(link);
  } finally {
    sperre.releaseLock();
  }
  return { link: link };
}

function bildBlob_(daten, dateiname) {
  var b64 = String(daten || "").replace(/^data:[^,]*,/, "");
  if (!b64) throw fehler_("Kein Bild erhalten.");
  var bytes;
  try { bytes = Utilities.base64Decode(b64); } catch (e) { throw fehler_("Bild beschädigt."); }
  if (bytes.length > MAX_BILD_BYTES) throw fehler_("Bild zu groß (höchstens 8 MB).");
  // Nur echte JPEG-Dateien annehmen (die Webseite wandelt jedes Foto in JPEG um)
  if ((bytes[0] & 255) !== 0xFF || (bytes[1] & 255) !== 0xD8 || (bytes[2] & 255) !== 0xFF) throw fehler_("Nur JPEG-Bilder erlaubt.");
  var name = String(dateiname).replace(/[\/\\:*?"<>|]/g, "-").slice(0, 100);
  return Utilities.newBlob(bytes, "image/jpeg", name);
}

/* ---------- Mitglieder & Sitzungen ---------- */

function mitgliederReiter_() {
  var t = tabelleM_();
  var r = t.getSheetByName(MITGLIEDER_REITER);
  if (!r) {
    r = t.insertSheet(MITGLIEDER_REITER);
    r.getRange(1, 1, 1, KOPF_MITGLIEDER.length).setValues([KOPF_MITGLIEDER]).setFontWeight("bold");
    r.setFrozenRows(1);
  }
  return r;
}

function besucheReiter_() {
  var t = tabelleM_();
  var r = t.getSheetByName(BESUCHE_REITER);
  if (!r) {
    r = t.insertSheet(BESUCHE_REITER);
    var kopf = ["Datum"].concat(SEITEN.map(function (s) { return s.charAt(0).toUpperCase() + s.slice(1); }), ["Gesamt"]);
    r.getRange(1, 1, 1, kopf.length).setValues([kopf]).setFontWeight("bold");
    r.getRange("A:A").setNumberFormat("@");
    r.setFrozenRows(1);
  }
  return r;
}

function mitgliedSuchen_(feld, wert) {
  if (!wert) return null;
  var r = mitgliederReiter_();
  var letzte = r.getLastRow();
  if (letzte < 2) return null;
  var zeilen = r.getRange(2, 1, letzte - 1, KOPF_MITGLIEDER.length).getValues();
  for (var i = 0; i < zeilen.length; i++) {
    if (String(zeilen[i][SP[feld]]) === String(wert)) return { reiter: r, zeile: i + 2, daten: zeilen[i] };
  }
  return null;
}

function mitgliedAusToken_(token, stumm) {
  var teile = String(token || "").split(".");
  if (teile.length !== 3) return null;
  var nutzlast = teile[0] + "." + teile[1];
  if (signatur_(nutzlast) !== teile[2]) return null;
  if (Number(teile[1]) < Date.now()) return null;
  return mitgliedSuchen_("id", teile[0]);
}

function mitgliedPflicht_(token) {
  var m = mitgliedAusToken_(token);
  if (!m) throw fehler_("Bitte melde dich erneut an.", "abgemeldet");
  return m;
}

function tokenErstellen_(id) {
  var nutzlast = id + "." + (Date.now() + SITZUNG_TAGE * 86400000);
  return nutzlast + "." + signatur_(nutzlast);
}

function istErsteller_(m, email) {
  return m.daten[SP.schluessel] === erstellerSchluessel_();
}

function erstellerSchluessel_() {
  return schluessel_(Session.getEffectiveUser().getEmail());
}

function erstellerPflicht_(a) {
  var m = mitgliedPflicht_(a.token);
  if (!istErsteller_(m)) throw fehler_("Nur der Ersteller darf das.", "verboten");
  return m;
}

function hochladenPflicht_(m, email) {
  if (!istErsteller_(m) && m.daten[SP.rolle] !== "fotograf") {
    throw fehler_("Du hast noch keine Berechtigung zum Hochladen. Der Ersteller kann sie dir geben.", "verboten");
  }
}

/* ---------- Kleinkram ---------- */

function emailPruefen_(email) {
  var e = String(email || "").trim().toLowerCase();
  if (e.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e)) throw fehler_("Bitte gib eine gültige E-Mail-Adresse ein.");
  return e;
}

function geheimnis_() {
  var p = PropertiesService.getScriptProperties();
  var g = p.getProperty("GEHEIMNIS");
  if (!g) {
    g = Utilities.getUuid() + Utilities.getUuid();
    p.setProperty("GEHEIMNIS", g);
  }
  return g;
}

function signatur_(text) {
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(text, geheimnis_())).replace(/=+$/, "");
}

function schluessel_(email) {
  return signatur_("email:" + String(email || "").trim().toLowerCase());
}

function zufallsCode_() {
  var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid());
  var zahl = 0;
  for (var i = 0; i < 6; i++) zahl = (zahl * 256 + (bytes[i] & 255)) % 1000000007;
  return ("000000" + (zahl % 1000000)).slice(-6);
}

function datumIso_(wert) {
  if (wert instanceof Date) return Utilities.formatDate(wert, ZEITZONE, "yyyy-MM-dd'T'HH:mm");
  return String(wert || "");
}

/* ---------- Tabelle & Drive (eigene Kopien, unabhängig vom Foto-Ordner-Skript) ---------- */

function tabelleM_() {
  return SpreadsheetApp.openById(TABELLE_ID_M);
}

function reiterM_() {
  var t = tabelleM_();
  var r = t.getSheetByName("Fotos") || t.insertSheet("Fotos");
  if (!String(r.getRange("A1").getValue()).trim()) {
    r.getRange(1, 1, 1, 3).setValues([["Datum", "Gegner", "Link"]]).setFontWeight("bold");
  }
  return r;
}

function hauptordnerM_() {
  var it = DriveApp.getFoldersByName(FOTO_ORDNER_M);
  var ordner = it.hasNext() ? it.next() : DriveApp.createFolder(FOTO_ORDNER_M);
  teilenM_(ordner);
  return ordner;
}

function unterordnerM_(hauptordner, name) {
  var it = hauptordner.getFoldersByName(name);
  var ordner = it.hasNext() ? it.next() : hauptordner.createFolder(name);
  teilenM_(ordner);
  return ordner;
}

function teilenM_(eintrag) {
  try {
    if (eintrag.getSharingAccess() !== DriveApp.Access.ANYONE_WITH_LINK ||
        eintrag.getSharingPermission() !== DriveApp.Permission.VIEW) {
      eintrag.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    }
  } catch (e) {
    console.warn("Freigabe nicht möglich: " + e.message);
  }
}

function passendeZeileM_(zeilen, s) {
  var g = s.gegner.toLowerCase();
  var amTag = zeilen.filter(function (z) { return z[0] === s.datum; });
  return amTag.filter(function (z) {
    var zg = z[1].toLowerCase();
    return zg && (g.indexOf(zg) >= 0 || zg.indexOf(g) >= 0);
  })[0] || amTag.filter(function (z) { return !z[1]; })[0] || null;
}

function datumTextM_(wert, tz) {
  if (wert instanceof Date) return Utilities.formatDate(wert, tz, "yyyy-MM-dd");
  var t = String(wert || "").trim();
  var m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(t);
  if (m) return m[1] + "-" + ("0" + m[2]).slice(-2) + "-" + ("0" + m[3]).slice(-2);
  m = /^(\d{1,2})[.\/](\d{1,2})[.\/](\d{2,4})/.exec(t);
  if (m) return (m[3].length === 2 ? "20" + m[3] : m[3]) + "-" + ("0" + m[2]).slice(-2) + "-" + ("0" + m[1]).slice(-2);
  return t;
}

/** Zum Testen im Editor: Funktion „verbindungTesten“ auswählen → Ausführen. */
function verbindungTesten() {
  var t = tabelleM_();
  Logger.log("Tabelle gefunden: %s", t.getName());
  mitgliederReiter_();
  besucheReiter_();
  Logger.log("Reiter „Mitglieder“ und „Besuche“ sind bereit. Ordner: %s", hauptordnerM_().getUrl());
}

/* ---------- Mannschaft direkt auf der Seite „Team“ bearbeiten ---------- */

var POSITIONEN = ["Tor", "Abwehr", "Mittelfeld", "Sturm", "Unbekannt"];
var SPALTEN_M = {
  nummer: ["nummer", "nr", "nr.", "rückennummer", "trikotnummer"],
  name: ["name", "vorname nachname", "spieler", "trainer"],
  position: ["position", "pos"],
  foto: ["foto", "bild", "foto-link", "fotolink"],
  rolle: ["rolle", "funktion", "aufgabe"]
};
var STANDARD_SPALTEN = { Spieler: ["Nummer", "Name", "Position", "Foto"], Trainer: ["Name", "Rolle", "Foto"] };

function nameSaeubern_(wert) {
  return String(wert || "").replace(/[<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 60);
}

/** Reiter „Spieler“ oder „Trainer“ mit Spaltenzuordnung; fehlende Spalten werden ergänzt. */
function personenReiter_(reiterName) {
  var t = tabelleM_();
  var r = t.getSheetByName(reiterName);
  if (!r) {
    r = t.insertSheet(reiterName);
    r.getRange(1, 1, 1, STANDARD_SPALTEN[reiterName].length).setValues([STANDARD_SPALTEN[reiterName]]).setFontWeight("bold");
  }
  var breite = Math.max(1, r.getLastColumn());
  var kopf = r.getRange(1, 1, 1, breite).getValues()[0].map(function (h) { return String(h).trim().toLowerCase(); });
  var sp = {};
  STANDARD_SPALTEN[reiterName].forEach(function (titel) {
    var schluessel = titel.toLowerCase();
    var i = -1;
    SPALTEN_M[schluessel].some(function (alias) { i = kopf.indexOf(alias); return i >= 0; });
    if (i < 0) {
      i = kopf.length;
      kopf.push(schluessel);
      r.getRange(1, i + 1).setValue(titel).setFontWeight("bold");
    }
    sp[schluessel] = i;
  });
  return { reiter: r, sp: sp, breite: kopf.length };
}

function personenLesen_(pr) {
  var letzte = pr.reiter.getLastRow();
  if (letzte < 2) return [];
  return pr.reiter.getRange(2, 1, letzte - 1, pr.breite).getValues().map(function (z, i) {
    var o = { zeile: i + 2 };
    Object.keys(pr.sp).forEach(function (k) { o[k] = String(z[pr.sp[k]] == null ? "" : z[pr.sp[k]]).trim(); });
    return o;
  }).filter(function (p) { return p.name; });
}

function mannschaft_() {
  var aus = function (reiterName) {
    return personenLesen_(personenReiter_(reiterName));
  };
  return { spieler: aus("Spieler"), trainer: aus("Trainer") };
}

function gleich_(a, b) {
  return String(a || "").replace(/\s+/g, " ").trim().toLowerCase() === String(b || "").replace(/\s+/g, " ").trim().toLowerCase();
}

/** Sucht über die Zeile (eindeutig, auch bei gleichen Namen wie „Vorname Nachname“); der Name muss dazu passen. */
function personFinden_(alle, zeile, name) {
  var nr = Number(zeile);
  if (nr) return alle.filter(function (p) { return p.zeile === nr && gleich_(p.name, name); })[0] || null;
  return alle.filter(function (p) { return gleich_(p.name, name); })[0] || null;
}

function personSpeichern_(a) {
  var m = mitgliedPflicht_(a.token);
  hochladenPflicht_(m);
  var reiterName = a.reiter === "Trainer" ? "Trainer" : "Spieler";
  var name = nameSaeubern_(a.name);
  if (!name) throw fehler_("Bitte einen Namen eingeben.");
  var nummer = String(a.nummer == null ? "" : a.nummer).replace(/\D/g, "");
  if (nummer && (nummer.length > 2)) throw fehler_("Die Rückennummer darf höchstens zweistellig sein.");
  var position = String(a.position || "");
  if (reiterName === "Spieler" && POSITIONEN.indexOf(position) < 0) throw fehler_("Bitte eine Position wählen.");
  var rolle = nameSaeubern_(a.rolle).slice(0, 40) || "Trainer";
  var blob = a.daten ? bildBlob_(a.daten, "foto.jpg") : null;

  var sperre = LockService.getScriptLock();
  sperre.waitLock(30000);
  try {
    var pr = personenReiter_(reiterName);
    var alle = personenLesen_(pr);
    var original = String(a.original || "");
    var person = original ? personFinden_(alle, a.zeile, original) : null;
    if (original && !person) throw fehler_("„" + original + "“ wurde nicht gefunden – vielleicht hat es gerade jemand anderes geändert. Bitte Seite neu laden.");
    var unveraendert = person && gleich_(name, original);
    if (!unveraendert && alle.some(function (p) { return gleich_(p.name, name) && p !== person; })) {
      throw fehler_("„" + name + "“ gibt es schon im Reiter „" + reiterName + "“.");
    }
    var zeile = person ? person.zeile : pr.reiter.getLastRow() + 1;
    var setze = function (k, wert) { pr.reiter.getRange(zeile, pr.sp[k] + 1).setValue(wert); };
    setze("name", name);
    if (reiterName === "Spieler") {
      setze("nummer", nummer ? Number(nummer) : "");
      setze("position", position);
    } else {
      setze("rolle", rolle);
    }
    if (blob) {
      var ordner = unterordnerM_(hauptordnerM_(), SPIELERFOTOS_ORDNER);
      [name, original].forEach(function (n) {
        if (!n) return;
        var alte = ordner.getFilesByName(n.replace(/[\/\\:*?"<>|]/g, "-").slice(0, 60) + ".jpg");
        while (alte.hasNext()) alte.next().setTrashed(true);
      });
      blob.setName(name.replace(/[\/\\:*?"<>|]/g, "-").slice(0, 60) + ".jpg");
      var datei = ordner.createFile(blob);
      teilenM_(datei);
      setze("foto", "https://drive.google.com/file/d/" + datei.getId() + "/view");
    } else if (a.foto_entfernen === true) {
      setze("foto", "");
    }
  } finally {
    sperre.releaseLock();
  }
  return mannschaft_();
}

function personLoeschen_(a) {
  var m = mitgliedPflicht_(a.token);
  hochladenPflicht_(m);
  var reiterName = a.reiter === "Trainer" ? "Trainer" : "Spieler";
  var sperre = LockService.getScriptLock();
  sperre.waitLock(30000);
  try {
    var pr = personenReiter_(reiterName);
    var person = personFinden_(personenLesen_(pr), a.zeile, a.name);
    if (!person) throw fehler_("„" + a.name + "“ wurde nicht gefunden.");
    pr.reiter.deleteRow(person.zeile);
  } finally {
    sperre.releaseLock();
  }
  return mannschaft_();
}

/* ---------- Aufstellung eines Spiels korrigieren (Seite „Aufstellung“) ----------
   Reiter „Aufstellung“: Datum, Gegner, Name, Position – eine Zeile pro Spieler eines korrigierten Spiels. */

var AUFSTELLUNG_PLAETZE = ["Tor", "Abwehr links", "Abwehr Mitte", "Abwehr rechts", "Sechser links", "Sechser rechts",
  "Läufer links", "Läufer rechts", "Zehner links", "Zehner rechts", "Sturm"];

function aufstellungReiter_() {
  var t = tabelleM_();
  var r = t.getSheetByName("Aufstellung");
  if (!r) {
    r = t.insertSheet("Aufstellung");
    r.getRange(1, 1, 1, 4).setValues([["Datum", "Gegner", "Name", "Position"]]).setFontWeight("bold");
    r.getRange("A:A").setNumberFormat("@"); // Datum als Text (JJJJ-MM-TT)
  }
  return r;
}

function aufstellungSpeichern_(a) {
  var m = mitgliedPflicht_(a.token);
  hochladenPflicht_(m);
  var datum = String(a.datum || "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(datum)) throw fehler_("Ungültiges Datum.");
  var gegner = nameSaeubern_(a.gegner);
  var liste = Array.isArray(a.plaetze) ? a.plaetze : [];
  if (liste.length > 11) throw fehler_("Höchstens 11 Spieler.");
  var namen = {}, plaetze = {};
  var zeilen = liste.map(function (x) {
    var name = nameSaeubern_(x && x.name);
    var position = String(x && x.position || "");
    if (!name) throw fehler_("Ein Spieler hat keinen Namen.");
    if (AUFSTELLUNG_PLAETZE.indexOf(position) < 0) throw fehler_("Unbekannte Position „" + position + "“.");
    if (namen[name.toLowerCase()]) throw fehler_("„" + name + "“ steht doppelt in der Aufstellung.");
    if (plaetze[position]) throw fehler_("Die Position „" + position + "“ ist doppelt besetzt.");
    namen[name.toLowerCase()] = plaetze[position] = true;
    return [datum, gegner, name, position];
  });

  var sperre = LockService.getScriptLock();
  sperre.waitLock(30000);
  try {
    var r = aufstellungReiter_();
    // alte Zeilen dieses Spiels von unten nach oben löschen
    var letzte = r.getLastRow();
    if (letzte >= 2) {
      var tz = Session.getScriptTimeZone();
      var spalteA = r.getRange(2, 1, letzte - 1, 1).getValues();
      for (var i = spalteA.length - 1; i >= 0; i--) {
        var w = spalteA[i][0];
        var tag = w instanceof Date ? Utilities.formatDate(w, tz, "yyyy-MM-dd") : String(w).trim();
        if (tag === datum) r.deleteRow(i + 2);
      }
    }
    if (zeilen.length) r.getRange(r.getLastRow() + 1, 1, zeilen.length, 4).setValues(zeilen);
  } finally {
    sperre.releaseLock();
  }
  return { gespeichert: zeilen.length };
}

/* ---------- Fehlende Spieler aus den Spielberichten ergänzen ---------- */
function kaderErgaenzen_(a) {
  var m = mitgliedPflicht_(a.token);
  hochladenPflicht_(m);
  var liste = (Array.isArray(a.spieler) ? a.spieler : []).slice(0, 60);
  var neu = 0;
  var sperre = LockService.getScriptLock();
  sperre.waitLock(30000);
  try {
    var pr = personenReiter_("Spieler");
    var alle = personenLesen_(pr);
    liste.forEach(function (x) {
      var name = nameSaeubern_(x && x.name);
      if (!name || alle.some(function (p) { return gleich_(p.name, name); })) return;
      var nummer = String(x.nummer == null ? "" : x.nummer).replace(/\D/g, "").slice(0, 2);
      var zeile = pr.reiter.getLastRow() + 1;
      var werte = [];
      for (var i = 0; i < pr.breite; i++) werte.push("");
      werte[pr.sp.name] = name;
      werte[pr.sp.nummer] = nummer ? Number(nummer) : "";
      werte[pr.sp.position] = "Unbekannt";
      pr.reiter.getRange(zeile, 1, 1, pr.breite).setValues([werte]);
      alle.push({ name: name, zeile: zeile });
      neu++;
    });
  } finally {
    sperre.releaseLock();
  }
  var ergebnis = mannschaft_();
  ergebnis.ergaenzt = neu;
  return ergebnis;
}
