# ZIDEKICK auf macOS (Fork, ungetestet – Erkenntnisse aus Code + Zwift-Doku)

ZWIFT-Ordner auf dem Mac:
| Was | Wo |
|---|---|
| Programm + `assets/Worlds` + `dlc/*.zip` | `~/Library/Application Support/Zwift/` |
| `Logs/Log.txt`, Activities | `~/Documents/Zwift/Logs/` |
| App-Paket | `/Applications/Zwift.app` |

ZIDEKICK erwartet Routen (`dlc/`) **und** Log in **einem** Ordner. Darum legt
`ZIDEKICK starten.command` beim Start einen Symlink
`~/Library/Application Support/Zwift/Logs -> ~/Documents/Zwift/Logs` an.

## Start
1. `brew install node` (Node >= 22)
2. Im Fork-Ordner `ZIDEKICK starten.command` doppelklicken. Falls macOS blockt:
   `xattr -d com.apple.quarantine "ZIDEKICK starten.command"` bzw. Systemeinstellungen →
   Datenschutz & Sicherheit → „Trotzdem öffnen“.
3. Steuerung: http://localhost:8787/steuerung — dort steht auch der QR-Code fürs Handy.

## Was auf dem Mac (noch) NICHT geht
- **Automatik-Lenkung** (Pfeiltasten drücken): `src/steer.mjs` spricht Windows-PowerShell/Win32 an.
  Auf macOS ist `steer.available = false`, das Ankreuzfeld fehlt einfach. Port nach AppleScript
  (`osascript` + Bedienungshilfen-Recht) wäre möglich.
- **Hintergrundstart** (`--hintergrund`) und automatisches Öffnen des Browserfensters: win32-only.
  Läuft hier im Terminalfenster (Strg+C beendet).
- macOS-Pfade in `src/zwiftpaths.mjs` sind ungetestet; falls die Steuerung nach dem Ordner fragt,
  `~/Library/Application Support/Zwift` angeben.

## Handys (Android + iPhone SE 2)
Client ist nur der Browser – kein Code nötig.
- Android Chrome: Seite öffnen, Menü → „App installieren“ (setzt Zertifikat voraus).
- iPhone/iPad Safari: Teilen → „Zum Home-Bildschirm“; aus dem Home-Symbol gestartet gibt es auch
  kein X aus Safaris Vollbild.
- Damit der Bildschirm wach bleibt und die Installation angeboten wird: Seite `/zertifikat`
  öffnen, Zertifikat installieren, auf iOS danach Einstellungen → Allgemein → Info →
  „Zertifikatsvertrauenseinstellungen“ aktivieren.
