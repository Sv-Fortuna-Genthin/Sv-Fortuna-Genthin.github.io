# SV Fortuna Genthin – Vereinswebseite

Webseite der Herrenmannschaft (Kreisliga). Reines HTML, CSS und JavaScript – läuft kostenlos auf GitHub Pages.

## Wo stehen die Daten?

| Datei | Inhalt |
|---|---|
| `daten/spiele.json` | Spiele & Ergebnisse (automatisch von fussball.de) + Google-Drive-Links |
| `daten/verein.json` | Kontaktdaten, Trainingszeiten, Social-Media-Links, Link zur Google-Tabelle, Adresse des Mitgliederbereichs |
| **Google-Tabelle** | Spieler, Trainer und Foto-Ordner – vom Handy pflegbar (siehe unten) |
| `impressum.html` | Impressum (Pflichtangaben) |
| `bilder/logo.png` | Vereinslogo (Tab-Symbole: `favicon-48.png`, `apple-touch-icon.png`) |

Alles, was **PLATZHALTER** enthält, wird auf der Seite gelb gestrichelt markiert, bis es ersetzt ist.

## Spiele kommen automatisch von fussball.de

Die GitHub Action `.github/workflows/webseite.yml` holt Spielplan und Ergebnisse der Herren
(Team-ID `fussballde_team_id` in `daten/verein.json`) und schreibt sie in `daten/spiele.json`:

- am Spielwochenende (Sa/So) stündlich, sonst zweimal täglich,
- bei jeder Änderung an `main`,
- sofort per Hand: **Actions → „Spiele aktualisieren & Webseite veröffentlichen“ → Run workflow**.

Nur das Feld `fotos` trägst du selbst ein – es bleibt bei jedem Abruf erhalten.
Alle anderen Felder überschreibt der Abruf.

## Mannschaft & Fotos vom Handy pflegen (Google-Tabelle)

Spieler, Trainer und Spielfotos kommen aus **einer Google-Tabelle**. Änderungen dort sind
nach 1–5 Minuten auf der Webseite – ohne GitHub, ohne Code. Kostenlos, ein Google-Konto genügt.

### Einmalig einrichten

1. Vorlage `vorlagen/fortuna-tabelle.xlsx` in Google Drive hochladen, öffnen und
   **Datei → Als Google Tabellen speichern** (oder selbst eine Tabelle mit den Reitern unten anlegen).
2. **Teilen → Allgemeiner Zugriff: „Jeder mit dem Link“ – Betrachter**.
3. Link kopieren und in `daten/verein.json` bei `"google_tabelle": ""` einfügen (einmalig auf github.com, Stift-Symbol).
4. In Google Drive einen Ordner **„Fortuna Fotos“** anlegen → **Teilen → „Jeder mit dem Link“ – Betrachter**.
   Alle Unterordner darin sind dann automatisch öffentlich lesbar.

Die Reiter (Namen und Spaltenüberschriften genau so):

| Reiter | Spalten |
|---|---|
| `Spieler` | Nummer · Name · Position (Tor / Abwehr / Mittelfeld / Sturm) · Foto |
| `Trainer` | Name · Rolle · Foto |
| `Fotos` | Datum (z. B. 29.11.2026) · Gegner (nur nötig bei 2 Spielen am selben Tag) · Link |

- **Hinzufügen:** neue Zeile. **Ändern:** Zelle antippen. **Löschen:** Zeile lang drücken → „Zeile löschen“.
- **Foto eines Spielers (optional):** Bild in Drive hochladen, „Jeder mit dem Link“ freigeben, Link in Spalte `Foto`.

### Spielfotos hochladen (du oder ein Helfer)

1. Google-Drive-App → Ordner „Fortuna Fotos“ → **+ → Ordner**, z. B. `2026-11-29 Wörmlitz`.
2. Ordner öffnen → **+ → Hochladen** → Fotos auswählen.
3. Am Ordner **⋮ → Link kopieren**.
4. Google-Tabellen-App → Reiter `Fotos` → neue Zeile: Datum des Spiels + Link einfügen.

Die Fotos erscheinen in der Galerie beim passenden Spiel (direkt ansehbar und kostenlos herunterladbar).

### Foto-Ordner automatisch anlegen lassen (Google-Apps-Script)

Das Skript `vorlagen/fortuna-fotos-ordner.gs` legt für jedes Spiel der Saison im Ordner
„Fortuna Fotos“ einen Unterordner an (z. B. `2026-11-29 Wörmlitzer SV 90`), gibt ihn frei
und trägt Datum, Gegner und Link im Reiter `Fotos` ein – danach täglich für neue Spiele.
Dann müssen Helfer nur noch Fotos in den passenden Ordner hochladen.

Es ist ein eigenständiges Apps-Script-Projekt und öffnet die Tabelle über ihre ID
(`TABELLE_ID` oben im Skript).

Einrichten (einmalig, am besten am Computer):

1. **script.google.com** öffnen (mit dem Google-Konto, dem Tabelle und Ordner gehören) → **Neues Projekt**.
2. Links oben auf „Unbenanntes Projekt“ tippen → Namen „Fortuna Foto-Ordner“ vergeben.
3. Den vorhandenen Text in `Code.gs` löschen, den Inhalt von `vorlagen/fortuna-fotos-ordner.gs` einfügen, **Speichern** (Diskettensymbol).
4. Oben in der Auswahl die Funktion **`einrichten`** wählen → **Ausführen**.
5. Berechtigungen bestätigen: **Berechtigungen prüfen** → eigenes Google-Konto → bei „Google hat diese App nicht überprüft“ auf **Erweitert → Zu „Fortuna Foto-Ordner“ wechseln (unsicher)** → **Zulassen**.
6. Fertig – unten im Ausführungsprotokoll steht „Fertig“. Ab jetzt läuft es jeden Morgen automatisch (zu sehen unter dem Wecker-Symbol **Trigger**). Per Hand starten: Funktion `ordnerAnlegen` → **Ausführen**.

### Einem Helfer Zugriff geben

- Ordner „Fortuna Fotos“ → **Teilen** → Google-Mail-Adresse des Helfers → Rolle **Bearbeiter** → Senden.
- Google-Tabelle → **Teilen** → gleiche Adresse → **Bearbeiter**.
- Zugriff entziehen: dort wieder **Teilen** → beim Namen **Zugriff entfernen**.

Alternativ geht der Drive-Link auch weiterhin direkt in `daten/spiele.json` bei `"fotos": ""`.

Ein Spiel, das nicht auf fussball.de steht, kannst du von Hand ergänzen. Mit `"manuell": true`
wird es vom Abruf nie verändert:

```json
    {
      "manuell": true,
      "datum": "2027-07-10",
      "uhrzeit": "15:00",
      "gegner": "Name des Gegners",
      "heim": true,
      "wettbewerb": "Freundschaftsspiel",
      "ergebnis": "",
      "fotos": ""
    },
```

`ergebnis`: zuerst unsere Tore, z. B. `"3:1"`.

## Aufstellungen (automatisch von fussball.de)

Auf der Seite **Team** zeigt jedes Spielerbild unten links die **Einsätze** (Startelf und Einwechslungen, nur Ligaspiele)
und unten rechts die **Tore** – automatisch aus den Spielberichten. Spieler, die in Spielberichten stehen,
aber noch nicht in der Tabelle, legt die Webseite beim Öffnen von „Team“ durch einen Helfer selbst an
(Position „Unbekannt“).


Zu jedem gespielten Spiel holt der Abruf unsere **Aufstellung** aus dem Spielbericht auf fussball.de
(Startelf, Ersatzbank, Trainer, Torwart, Kapitän) und speichert sie in `daten/spiele.json`.
Die Seite **`spiel.html?id=…`** zeigt sie auf einem Rasen. Erreichbar über „Aufstellung“ im Spielplan,
„Aufstellung ansehen“ auf der Startseite und den Knopf in der Galerie.

- **Fotos & Positionen** kommen aus dem Reiter *Spieler* der Google-Tabelle (bzw. über „Team“ bearbeiten).
  Damit ein Spieler erkannt wird, muss der Name dort **wie auf fussball.de** geschrieben sein –
  Vorname und Nachname reichen (z. B. „Max Muster“ passt auch zu „Max Peter Muster“).
- Spieler **mit Foto** erscheinen mit Foto, alle anderen mit ihrer Rückennummer.
- Gezeigt wird immer unsere Formation **3-4-2-1** (3 Abwehr, 2 Läufer, 2 Sechser, 2 Zehner, 1 Stürmer).
  fussball.de kennt keine Positionen – deshalb gilt die Position aus der Tabelle:
  *Abwehr* → Abwehr (sonst Läufer), *Mittelfeld* → Sechser, Läufer, Zehner, *Sturm* → Stürmer (sonst Zehner).
  Wer dort fehlt, füllt die freien Plätze. Die Plätze sind in `js/main.js` unter `PLAETZE` festgelegt.
- **Feste Positionen stehen in `daten/positionen.json`** und haben Vorrang vor der Tabelle.
  Beispiele: `"Tim Dake": "Abwehr rechts"`, `"Elias Bannasch": "Läufer außen"`,
  `"Peter Bülow": "Zehner, Sechser"` (meistens Zehner, sonst Sechser). Jeder Spieler und jeder Platz kommt
  pro Spiel nur einmal vor; ist ein Platz besetzt, rückt der Spieler auf seine nächste Position.
- Stimmt der Torwart im Spielbericht nicht, tragen Sie ihn unter `torwart_pro_spiel` mit Datum ein,
  z. B. `"2026-10-03": "Diego Hildebrandt"`.
- Hat jemand in einem Spiel ausnahmsweise woanders gespielt, tragen Sie es unter `positionen_pro_spiel` ein,
  z. B. `"2026-09-27": { "Florian Jänecke": "Läufer rechts" }`.
- **Am einfachsten direkt auf der Webseite:** Helfer und der Ersteller öffnen angemeldet die Aufstellung eines Spiels,
  halten einen Spieler gedrückt und ziehen ihn auf eine andere Position (oder tippen ihn an und wählen sie). Die beiden tauschen die Plätze.
  Gespeichert wird im Reiter „Aufstellung“ der Google-Tabelle (Datum, Gegner, Name, Position); das hat Vorrang vor allem anderen.

## Mitgliederbereich (Anmelden, Besucher, Rechte, direkt bearbeiten)

Die Seite **`intern.html`** (Symbol oben rechts) bietet:

- **Einmal anmelden, dann nie wieder** – Name und E-Mail eingeben, 6-stelligen Code aus der
  E-Mail eintippen. Mit **„Auf diesem Gerät angemeldet bleiben“** (vorausgewählt) bleibt man auf
  dem Handy dauerhaft angemeldet: Jeder Besuch verlängert die Anmeldung automatisch.
  Ohne den Haken endet sie, wenn der Browser geschlossen wird.
- Beim ersten Mal fragt die Seite: *„Darf der Ersteller deine E-Mail-Adresse sehen?“* Ohne
  Zustimmung wird die Adresse nicht gespeichert (nur ein nicht umkehrbarer Schlüssel).
- **Für dich als Ersteller:** Seitenaufrufe (heute / 7 / 30 Tage, pro Seite, anonym)
  und die Liste aller angemeldeten Mitglieder mit Name, E-Mail (falls freigegeben),
  letztem Besuch und Aufrufen. Pro Mitglied: **„Freigabe anfragen“** und die Rolle
  **Mitglied ↔ Helfer**.

### Direkt auf der Seite bearbeiten (du und alle Helfer)

Solange du angemeldet bist, erscheint auf den Seiten ein gelber **Bearbeiten-Modus**:

- **Team:** Karte antippen → Name, Nummer, Position (bei Trainern: Aufgabe) und Foto ändern,
  Foto entfernen oder die Person aus dem Team nehmen. Unter **jeder Position** und beim
  Trainerteam gibt es **„+ hinzufügen“** für neue Spieler. Alles landet in der Google-Tabelle.
- **Galerie:** bei jedem Spiel **„Fotos hinzufügen“** → mehrere Fotos auswählen. Sie landen im
  Drive-Ordner des Spiels (wird beim ersten Foto angelegt).
- Fotos werden vorher automatisch verkleinert. Du siehst Änderungen sofort; alle anderen
  Besucher nach wenigen Minuten (Google speichert die Tabelle kurz zwischen).

Ersteller ist automatisch, wem das Apps-Script gehört – melde dich mit **dieser** Google-Mail-Adresse an.

### Einmalig einrichten (ca. 10 Minuten, am Computer)

1. **script.google.com** → ein Projekt öffnen oder neu anlegen. Das Skript ist eigenständig:
   Es läuft allein in einem eigenen Projekt oder als zweite Datei neben dem Foto-Ordner-Skript.
2. Datei `Mitglieder` anlegen (links bei **Dateien** auf **+ → Skript**) → Inhalt von
   `vorlagen/fortuna-mitglieder.gs` einfügen → **Speichern**.
   Optional prüfen: oben die Funktion **`verbindungTesten`** wählen → **Ausführen** → im Protokoll
   muss „Tabelle gefunden“ stehen.
3. Oben rechts **Bereitstellen → Neue Bereitstellung** → Zahnrad → **Web-App**:
   - Beschreibung: `Mitgliederbereich`
   - Ausführen als: **Ich**
   - Zugriff: **Jeder**
   → **Bereitstellen** → Zugriff erlauben (wie beim ersten Einrichten: *Erweitert → … (unsicher) → Zulassen*;
   neu ist das Recht, E-Mails in deinem Namen zu senden – für die Anmeldecodes).
4. Die angezeigte **Web-App-URL** (endet auf `/exec`) kopieren und in `daten/verein.json`
   bei `"mitglieder_dienst": ""` einfügen.
5. Auf der Webseite oben rechts auf das Personen-Symbol → mit deiner Google-Mail-Adresse anmelden.
   Die Reiter „Mitglieder“ und „Besuche“ legt das Skript in der Google-Tabelle selbst an.

**Wichtig nach jeder Änderung am Skript:** *Bereitstellen → Bereitstellungen verwalten → Stift →
Version: „Neue Version“ → Bereitstellen.* Die URL bleibt gleich.

### Grenzen

- **Wer** die Seite besucht hat, ist nur bei angemeldeten Mitgliedern sichtbar. Alle anderen
  werden nur anonym gezählt – das ist ohne Einwilligung rechtlich nicht anders erlaubt.
- Google erlaubt mit einem normalen Konto **100 E-Mails pro Tag** (Anmeldecodes).
- Rechte entziehen: Rolle wieder auf „Mitglied“ stellen. Mitglieder löschen ihr Konto selbst
  unter „Mein Bereich“; du kannst eine Zeile auch direkt im Reiter „Mitglieder“ löschen.

## Neue Saison

Die Team-ID bleibt bei fussball.de normalerweise gleich. Falls nach dem Saisonwechsel keine
Spiele mehr kommen: Mannschaftsseite auf fussball.de öffnen, die Zeichenkette hinter
`team-id/` in der Adresse kopieren und in `daten/verein.json` bei `fussballde_team_id` eintragen.

## Google-Drive-Ordner freigeben

Ordner in Google Drive → **Teilen** → „Allgemeiner Zugriff“ auf **Jeder mit dem Link** (Betrachter) → **Link kopieren** → in `fotos` einfügen.

## Lokal testen

Die Daten laden nur über einen Webserver, z. B. `python3 -m http.server` im Projektordner, dann `http://localhost:8000` öffnen.
