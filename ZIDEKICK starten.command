#!/bin/bash
# macOS: ZIDEKICK fürs Rad starten (Doppelklick im Finder). Beenden mit Strg+C.
set -u
cd "$(dirname "$0")" || exit 1

NODE="$(command -v node || true)"
if [ -z "$NODE" ]; then
  for p in /opt/homebrew/bin/node /usr/local/bin/node "$HOME/nodejs/bin/node"; do [ -x "$p" ] && NODE="$p"; done
fi
if [ -z "$NODE" ]; then
  echo "Node.js >= 22 fehlt.  Installieren mit:  brew install node"
  echo "(oder das offizielle Archiv für macOS nach ~/nodejs entpacken)"
  read -n 1 -r -p "Taste drücken zum Schließen …"; exit 1
fi
MAJOR="$("$NODE" -p 'process.versions.node.split(".")[0]')"
if [ "$MAJOR" -lt 22 ]; then
  echo "Node $("$NODE" -v) ist zu alt – ZIDEKICK braucht Node >= 22 (brew upgrade node)."
  read -n 1 -r -p "Taste drücken zum Schließen …"; exit 1
fi

# macOS legt Zwifts Programm, Welten und die Routen-Zips (dlc/*.zip) getrennt ab:
#   ~/Library/Application Support/Zwift   Programm + assets/Worlds
#   ~/Library/Caches/Zwift/dlc            Routen-Zips
#   ~/Documents/Zwift/Logs/Log.txt        Log
# ZIDEKICK liest Routen und Log aus EINEM Ordner; darum werden beide fehlenden Teile in den
# Zwift-Ordner verlinkt (jeweils nur, wenn dort noch nichts liegt).
ZS="$HOME/Library/Application Support/Zwift"
if [ -d "$ZS" ] && [ ! -e "$ZS/Logs" ] && [ -d "$HOME/Documents/Zwift/Logs" ]; then
  if ln -s "$HOME/Documents/Zwift/Logs" "$ZS/Logs" 2>/dev/null; then
    echo "Verknüpft: $ZS/Logs -> ~/Documents/Zwift/Logs"
  fi
fi
if [ -d "$ZS" ] && [ ! -e "$ZS/dlc" ] && [ -d "$HOME/Library/Caches/Zwift/dlc" ]; then
  if ln -s "$HOME/Library/Caches/Zwift/dlc" "$ZS/dlc" 2>/dev/null; then
    echo "Verknüpft: $ZS/dlc -> ~/Library/Caches/Zwift/dlc"
  fi
fi

exec "$NODE" src/server.mjs "$@"
