# 🐍 SNAKE ADVENTURE

Ein eigenes, werbefreies und kinderfreundliches Schlangenspiel für das iPad – ohne Tracking, ohne In-App-Käufe, ohne Registrierung.

**Stand: Phase 1 – spielbarer Prototyp (Version 0.1.0)**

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

## Projektstruktur

```
snake-adventure/
├── index.html          Startseite mit sofort sichtbarem Logo
├── css/style.css       Gesamtes Design (Menüs, HUD, Dialoge)
├── js/
│   ├── main.js         Start, Profilauswahl, Menüs, Runden & Speichern
│   ├── config.js       Spielwerte, Schlangen-Skins, Welten, Avatare
│   ├── storage.js      IndexedDB (Fallback: localStorage)
│   ├── profiles.js     Spielerprofile (Fortschritt / Einstellungen / Runde getrennt)
│   ├── audio.js        Soundeffekte per Web Audio (keine Dateien nötig)
│   └── game/
│       ├── game.js     Spielschleife, Kollisionen, Kamera, Zeichnen
│       ├── snake.js    Schlangen-Bewegung und Wachstum
│       ├── ai.js       Gegner-KI
│       ├── input.js    Touch-Joystick, Maus, Tastatur
│       └── sprites.js  Vorgerenderte Grafiken (Kugeln, Edelsteine, Deko, Boden)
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
| 2 | Spielstand fortsetzen, Backup/Export/Import, Speicher-Härtung | ⏳ |
| 3 | Edelstein-Shop, Skins freischalten | ⏳ |
| 4 | Welten: Halloween, Weihnachten, Ostern | ⏳ |
| 5 | Power-ups, Erfolge, Herausforderungen, tägliche Ziele | ⏳ |
| 6 | PWA, Service Worker, Offline-Schnellstart, App-Icon | ⏳ |
