# ZIDEKICK auf macOS

Getestet auf macOS 27 (Apple Silicon) mit Zwift 1.127.0, ZIDEKICK 0.9.0 aus diesem Fork.

## Wo Zwift seine Dateien hat

| Was | Wo |
|---|---|
| Programm, `assets/Worlds` | `~/Library/Application Support/Zwift/` |
| Routen-Zips (`dlc/*.zip`) | `~/Library/Caches/Zwift/dlc/` |
| `Logs/Log.txt`, `Activities/` | `~/Documents/Zwift/Logs/` |
| App-Paket | `/Applications/Zwift.app` |

ZIDEKICK sucht Routen (`dlc/*.zip`) **und** `Logs/Log.txt` in einem einzigen Zwift-Ordner.
Unter macOS liegen sie an drei Stellen, deshalb legt der Start zwei Symlinks in
`~/Library/Application Support/Zwift` an:

    Logs -> ~/Documents/Zwift/Logs
    dlc  -> ~/Library/Caches/Zwift/dlc

Das macht `ZIDEKICK starten.command` beim Start selbst (nur wenn dort noch nichts liegt).
Wer den Server von Hand startet, muss die beiden Links einmal von Hand setzen.

## Start

1. Node >= 22 installieren. Entweder `brew install node`, oder das offizielle
   `node-v24.*-darwin-arm64.tar.gz` nach `~/nodejs` entpacken (der Launcher findet es dort).
2. Im Fork-Ordner `ZIDEKICK starten.command` doppelklicken. Blockt macOS die Datei:
   `xattr -d com.apple.quarantine "ZIDEKICK starten.command"` oder Systemeinstellungen →
   Datenschutz & Sicherheit → „Trotzdem öffnen“.
3. Steuerung: http://localhost:8787/steuerung, dort anmelden und den QR-Code fürs Handy holen.
4. Zwift muss laufen und `Log.txt` schreiben (also im Spiel, nicht im Menü).

Was der Start ausgibt: Routendaten (389 Routen aus dem dlc-Zip), Zwift-Programm, die Adressen
im Heimnetz und die gewählte Route aus dem Log.

## Automatik-Lenkung (Abbiegen per Tipp)

Läuft auch auf dem Mac. `src/steer.mjs` schreibt beim ersten Start einen kleinen Swift-Helfer
in den Datenordner (`data/steer-mac/main.swift`), übersetzt ihn einmal mit `swiftc` und spricht
ihn über dasselbe Zeilenprotokoll an wie den Windows-PowerShell-Helfer. Der erste Start dauert
deshalb ein paar Sekunden länger; bei geänderter Quelle baut er neu.

- Der Helfer braucht die **Bedienungshilfen-Freigabe**: Systemeinstellungen → Datenschutz &
  Sicherheit → Bedienungshilfen → Terminal (bei Start über SSH: `sshd`) anhaken, danach
  ZIDEKICK neu starten. Ohne Freigabe bleibt `steer.available = false` und die Steuerung zeigt
  den Grund an.
- Zwift muss beim Drücken das vorderste Fenster sein. Sonst meldet der Helfer den Namen des
  aktiven Programms und drückt keine Taste.
- Tasten: links/rechts = Pfeiltasten, Wenden = Pfeil runter (2,3 s gedrückt).
- Der Routenpfeil („Position übernehmen“) wird über die Fensterkoordinaten der Zwift-Fensterliste
  ermittelt. Der Mauszeiger springt nach dem Klick zurück.

## Was auf dem Mac nicht geht

- **Hintergrundstart** (`--hintergrund`) und automatisches Öffnen des Browserfensters: nur Windows.
  Hier läuft der Server im Terminalfenster, Strg+C beendet ihn.
- Die Pfadliste in `src/zwiftpaths.mjs` hat nur Windows-Pfade. Der Mac-Pfad
  `~/Library/Application Support/Zwift` wird über die Symlinks gefunden; wer einen anderen
  Ordner nutzt, gibt ihn mit `--zwift-daten "<Pfad>"` an.

## Handys (Android + iPhone SE 2)

Client ist nur der Browser, kein Code nötig.
- Android Chrome: Seite öffnen, Menü → „App installieren“ (setzt das Zertifikat voraus).
- iPhone/iPad Safari: Teilen → „Zum Home-Bildschirm“; vom Home-Symbol gestartet fehlt auch
  Safaris X im Vollbild.
- Damit der Bildschirm wach bleibt und die Installation angeboten wird: `/zertifikat` öffnen,
  Zertifikat installieren, auf iOS danach Einstellungen → Allgemein → Info →
  „Zertifikatsvertrauenseinstellungen“ aktivieren.
- Ohne Zertifikat geht auch `http://<mac-ip>:8787`, der Bildschirm dunkelt dann aber ab.
- Die macOS-Firewall lässt `node` auf dem getesteten Mac ohne Zusatzschritt durch. Wenn nicht:
  Systemeinstellungen → Netzwerk → Firewall → Optionen → eingehende Verbindungen für `node`
  erlauben.
