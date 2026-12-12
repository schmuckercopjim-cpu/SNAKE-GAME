# 🐍 SNAKE ADVENTURE

Ein eigenes, werbefreies und kinderfreundliches Schlangenspiel für das iPad – ohne Tracking, ohne In-App-Käufe, ohne Registrierung.

**Stand: Phase 4 – Themenwelten (Version 0.4.0)**

▶ **Spielen:** https://schmuckercopjim-cpu.github.io/SNAKE-GAME/

---

## So wird gespielt

* Du steuerst eine Schlange über eine Blumenwiese.
* Friss die leuchtenden Kugeln – damit wirst du länger.
* Sammle funkelnde **💎 Edelsteine** – sie werden in deinem Profil gespeichert.
* **Clash-Regel:** Stoßen zwei Schlangen zusammen, gewinnt die **längere**. Die kürzere zerfällt in Futterkugeln.
  * Gelbe Namen = kleiner als du (Beute), rote Namen = größer als du (Vorsicht!).
  * Auf der Minikarte unten links: Weiß = du, Gelb = kleiner, Rot = größer.
* Der Spielfeldrand ist eine Hecke – dort prallt man nur ab, man verliert nicht.
* Zu Beginn jeder Runde schützt dich 3 Sekunden lang ein Schild (blauer Ring).

### Steuerung

| Gerät | Richtung | Sprinten |
|---|---|---|
| iPad (Joystick, Standard) | Finger irgendwo hinlegen und in die Richtung ziehen | ⚡-Knopf gedrückt halten |
| iPad (Finger folgen) | Die Schlange schwimmt zum Finger | ⚡-Knopf |
| Computer | Maus zeigen oder Pfeiltasten / WASD | Maustaste oder Leertaste |

Pause: ❚❚-Knopf oben rechts (oder `Esc`/`P`). Die Sprint-Energie (gelber Ring) lädt sich von selbst wieder auf.

---

## Themenwelten (Phase 4)

| Welt | Deko | Großes Futter | Wetter / Stimmung | Musik |
|---|---|---|---|---|
| 🌼 Blumenwiese | Büsche, Pilze, Bäume, Steine | – | Schmetterlinge | fröhlich, C-Dur |
| 🎃 Halloween | lachende Kürbisse, schwebende Geister, „Buh!“-Steine, knorrige Bäume | Bonbons | Glühwürmchen, Dämmerung | gruselig-lustig, a-Moll |
| 🎄 Weihnachten | Tannenbäume, Schneemänner, Geschenke, Zuckerstangen | Geschenke | Schneefall | Glöckchen, G-Dur |
| 🐰 Ostern | Hasen, bemalte Eier, Tulpen, Osterkörbe | Ostereier | Blütenblätter | verspielt, F-Dur |

* Auswahl über **Welten** im Menü oder den Welt-Knopf unter „Spielen“.
* Die zur Jahreszeit passende Welt ist markiert („Passt zur Jahreszeit!“).
* Alle Welten sind von Anfang an frei wählbar.
* Musik kann in den Einstellungen separat vom Ton abgeschaltet werden.
* Alle Grafiken und Melodien entstehen im Code – nichts wird nachgeladen, alles funktioniert offline.
* Eine gespeicherte Runde wird immer in ihrer ursprünglichen Welt fortgesetzt.

**Neue Welt hinzufügen:**
1. Eintrag in `WORLDS` (`js/config.js`): Farben, `tile`, `decor`, `bigFood`, `ambient`, `season`.
2. Neue Deko-Grafiken in `decor()` in `js/game/sprites.js` (ggf. neue Bodenart in `groundTile()`).
3. Melodie in `SONGS` in `js/music.js` (32 Achtel, MIDI-Notennummern).

---

## Edelsteine und Schlangen-Shop (Phase 3)

**Edelsteine verdienen:**
* 💎 im Spielfeld einsammeln: +1
* Rundenende: +1 je 50 Punkte
* Große Schlangen besiegen: ab Länge 30 fällt 1 Edelstein heraus, ab Länge 80 sogar 3

**Shop:** 11 Schlangen, jede mit eigenen Farben, eigener Animation und eigenem Accessoire.
Keine echten Geldzahlungen, keine Zufalls-/Glücksspielmechanik – man sieht immer genau, was man bekommt.

| Schlange | Preis | Besonderheit |
|---|---|---|
| Grüni | gratis | Start-Schlange |
| Beere | 💎 100 | Blatt auf dem Kopf |
| Ozean | 💎 150 | Luftblasen-Spur |
| Feuer | 💎 250 | flackernde Flamme, Funkenspur |
| Eis | 💎 250 | Eiskristall, Glitzern |
| Kürbis (Halloween) | 💎 300 | Hexenhut, Zauberfunken |
| Zuckerstange (Weihnachten) | 💎 300 | Zipfelmütze, Schneeflocken |
| Osterei (Ostern) | 💎 300 | wackelnde Hasenohren, Glitzern |
| Weltraum | 💎 350 | Antennen, funkelnde Sterne |
| Regenbogen | 💎 450 | Farben wandern über den Körper |
| Gold | 💎 600 | Krone, Glanzstreifen |

* Reicht das Geld noch nicht, zeigt ein Balken „Noch X Edelsteine“.
* Kaufen nur mit Bestätigung; doppeltes Tippen bucht nicht doppelt ab.
* Nach dem Kauf ist die Schlange sofort ausgewählt („Gleich ausprobieren“).
* *Meine Schlangen*: zwischen allen freigeschalteten Schlangen wechseln.
* Die Gegner benutzen ebenfalls alle Skins – so sieht man im Spiel, was es zu entdecken gibt.

**Neue Schlange hinzufügen:** Eintrag in `SKINS` (`js/config.js`) mit `colors`, `price`, optional `fx`
(`shift`, `sparkle`, `stars`, `shine`, `trail`), `acc` (`crown`, `santa`, `witch`, `bunny`, `antenna`,
`flame`, `crystal`, `leaf`) und `trail`-Farben. Neue Accessoires in `js/game/skinfx.js`.

---

## Speichern, Fortsetzen und Sichern (Phase 2)

**Automatisches Speichern** – ohne dass jemand etwas tun muss:
* alle 10 Sekunden während der Runde,
* beim Einsammeln eines Edelsteins,
* sofort, wenn die App in den Hintergrund geht (Home-Taste, Hülle zu, App-Wechsel) – das Spiel pausiert dann auch,
* am Ende jeder Runde.

Profil und Rundenstand werden **in einem einzigen Schritt** gespeichert. Edelsteine und Spielstand passen
dadurch immer zusammen, auch wenn das iPad mitten im Spiel ausgeht.

**Runde fortsetzen:** Wurde eine Runde unterbrochen (oder über *Pause → Zum Menü* verlassen), zeigt das Menü
**„▶ Weiterspielen“**. Die Schlange, alle Gegner und das Futter sind genau wie vorher; zum Wiedereinstieg
gibt es 3 Sekunden Schutzschild. **„Neue Runde starten“** schließt die alte Runde ab und schreibt ihr Ergebnis gut.

**Drei getrennte Speicherbereiche:**
1. Dauerhafter Fortschritt (Edelsteine, Rekorde, Schlangen, Statistik)
2. Persönliche Einstellungen (pro Kind)
3. Aktuelle Runde (eigener Bereich, nur zum Fortsetzen)

**Spielstände sichern** (*Profile verwalten* oder *Einstellungen → Spielstände sichern*):
* **Export:** alle Profile oder ein einzelnes Profil als kleine `.json`-Datei. Auf dem iPad öffnet sich das
  Teilen-Menü → *In Dateien sichern* oder AirDrop. Alternativ „Als Text kopieren“.
* **Import:** Datei auswählen → Vorschau zeigt jedes Profil mit Edelsteinen und Rekord. Pro Profil wählbar:
  *Übernehmen*, *Ersetzen*, *Als Kopie* oder *Nicht*. Neues iPad ohne Profile? Auf dem Startbildschirm
  „📂 Spielstand laden“ antippen.
* **Automatische Sicherungen:** einmal täglich, vor jedem Löschen eines Profils und vor jedem Import.
  Die letzten 8 werden aufbewahrt und lassen sich profilweise zurückholen – z. B. wenn aus Versehen ein
  Profil gelöscht wurde.
* Kaputte oder fremde Dateien werden erkannt und abgelehnt; alle Daten werden beim Laden geprüft.

> **Wichtig für das iPad:** Safari kann Daten von *Webseiten* löschen, die 7 Tage lang nicht geöffnet wurden.
> Für Apps, die über **„Zum Home-Bildschirm“** installiert wurden, gilt das nicht. Deshalb das Spiel nach
> Phase 6 unbedingt über das Home-Bildschirm-Symbol starten – und ab und zu eine Sicherung exportieren.

---

## Projektstruktur

```
snake-adventure/
├── index.html          Startseite mit sofort sichtbarem Logo
├── css/style.css       Gesamtes Design (Menüs, HUD, Dialoge)
├── js/
│   ├── main.js         Start, Profilauswahl, Menüs, Runden & Speichern
│   ├── config.js       Spielwerte, Schlangen-Skins, Welten, Avatare
│   ├── storage.js      IndexedDB: Profile, Runden, Sicherungen (Fallback: localStorage)
│   ├── profiles.js     Profile prüfen/speichern, Export/Import, automatische Sicherungen
│   ├── audio.js        Soundeffekte per Web Audio (keine Dateien nötig)
│   ├── music.js        Hintergrundmusik pro Welt (Web Audio)
│   └── game/
│       ├── game.js     Spielschleife, Kollisionen, Kamera, Zeichnen
│       ├── snake.js    Schlangen-Bewegung und Wachstum
│       ├── ai.js       Gegner-KI
│       ├── input.js    Touch-Joystick, Maus, Tastatur
│       ├── skinfx.js   Skin-Aussehen: Effekte, Accessoires, Spuren, Shop-Vorschau
│       └── sprites.js  Vorgerenderte Grafiken: Kugeln, Edelsteine, Deko & Böden aller Welten
└── assets/             (für spätere Icons, Sounds, Grafiken)
```

Keine externen Bibliotheken, kein Build-Schritt. Alle Grafiken entstehen per Canvas/SVG im Code.

**Neue Schlange hinzufügen:** einen Eintrag in `SKINS` in `js/config.js` ergänzen.
**Neue Welt hinzufügen:** einen Eintrag in `WORLDS` in `js/config.js` ergänzen (ab Phase 4 mit eigenen Deko-Grafiken).

---

## Testen

### Direkt auf dem iPad (ohne Installation)
Die Testversion ist als Claude-Artifact veröffentlicht. Link in Safari öffnen und spielen.
Hinweis: In dieser Vorschau erlaubt der Browser eventuell kein dauerhaftes Speichern
(siehe *Einstellungen → Speicher*). Das dauerhafte Speichern und die Offline-App kommen mit
der eigenen HTTPS-Adresse (Phase 6).

### Lokal am Computer
```bash
cd snake-adventure
python3 -m http.server 8080
# dann im Browser: http://localhost:8080
```
(Die Seite muss über einen Webserver laufen, nicht per Doppelklick auf `index.html`, weil JavaScript-Module verwendet werden.)

### Testliste Phase 1
- [x] Profil anlegen, zweites Profil anlegen, wechseln – Daten bleiben getrennt
- [x] Profil umbenennen und löschen (mit Sicherheitsabfrage)
- [x] Schlange per Touch steuern, sprinten, Futter fressen, wachsen
- [x] Edelstein einsammeln → Profil-Edelsteine steigen sofort
- [x] Kleinere Schlange rammen → sie zerfällt, Bonuspunkte
- [x] Größere Schlange rammen → Runde endet, Ergebnisfenster
- [x] Seite neu laden → Profile, Edelsteine und Rekorde sind noch da
- [x] App in den Hintergrund → Spiel pausiert automatisch und speichert

### Testliste Phase 4
- [x] Welten-Seite mit Vorschaubildern, Auswahl wird pro Profil gespeichert
- [x] Jede Welt im Spiel: eigener Boden, eigene Deko, großes Themenfutter, Wetter, Musik
- [x] Leistung in allen Welten mit großer Schlange: 3–6 ms pro Bild
- [x] Fortgesetzte Runde bleibt in ihrer Welt

### Testliste Phase 3
- [x] Shop zeigt alle Schlangen mit animierter Vorschau, Preis bzw. Fortschrittsbalken
- [x] Kauf: Edelsteine werden genau einmal abgezogen, Schlange freigeschaltet und ausgewählt
- [x] Gekaufte Schlange erscheint im Spiel mit Effekten und Accessoire
- [x] Alle Skins gleichzeitig im Spiel – keine Fehler, Leistung unverändert

### Testliste Phase 2
- [x] Alte Phase-1-Daten werden beim Update übernommen (Datenbank-Upgrade)
- [x] Browser mitten in der Runde hart beendet → nach Neustart „Weiterspielen“, Länge/Punkte/Edelsteine stimmen
- [x] Pause → Zum Menü → Weiterspielen; „Neue Runde“ zählt die alte Runde in der Statistik
- [x] Export → Profil löschen → Import aus Datei → Profil ist wieder da
- [x] Falsche Datei wird mit verständlicher Meldung abgelehnt
- [x] Automatische Sicherungen (täglich, vor dem Löschen) erscheinen in der Liste

---

## Installation als App (ab Phase 6 vollständig)

1. Spiel-Adresse (HTTPS) in **Safari** öffnen – einmalig mit Internet.
2. Unten bzw. oben auf das **Teilen-Symbol** (Quadrat mit Pfeil) tippen.
3. **„Zum Home-Bildschirm“** wählen, Namen bestätigen, **Hinzufügen**.
4. Ab jetzt das Snake-Adventure-Symbol auf dem Home-Bildschirm antippen – das Spiel öffnet sich
   bildschirmfüllend ohne Safari-Leiste.

Ab Phase 6 werden alle Dateien per Service Worker gespeichert, sodass das Spiel danach
ohne Internet sofort startet.

---

## Datenschutz

* Alle Daten bleiben auf dem Gerät (IndexedDB).
* Keine Anmeldung, keine Werbung, keine Tracker, keine Anfragen an fremde Server.

---

## Entwicklungsphasen

| Phase | Inhalt | Status |
|---|---|---|
| 1 | Menü, Profile, Schlange, Futter, Wachstum, Punkte, KI-Gegner, Touch, erste Welt | ✅ fertig |
| 2 | Spielstand fortsetzen, Backup/Export/Import, Speicher-Härtung | ✅ fertig |
| 3 | Edelstein-Shop, Skins freischalten | ✅ fertig |
| 4 | Welten: Halloween, Weihnachten, Ostern | ✅ fertig |
| 5 | Power-ups, Erfolge, Herausforderungen, tägliche Ziele | ⏳ |
| 6 | PWA, Service Worker, Offline-Schnellstart, App-Icon | ⏳ |
