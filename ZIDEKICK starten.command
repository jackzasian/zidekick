#!/bin/bash
# macOS: ZIDEKICK fürs Rad starten (Doppelklick im Finder). Beenden mit Strg+C.
set -u
cd "$(dirname "$0")" || exit 1

NODE="$(command -v node || true)"
if [ -z "$NODE" ]; then
  for p in /opt/homebrew/bin/node /usr/local/bin/node; do [ -x "$p" ] && NODE="$p"; done
fi
if [ -z "$NODE" ]; then
  echo "Node.js >= 22 fehlt.  Installieren mit:  brew install node"
  read -n 1 -r -p "Taste drücken zum Schließen …"; exit 1
fi
MAJOR="$("$NODE" -p 'process.versions.node.split(".")[0]')"
if [ "$MAJOR" -lt 22 ]; then
  echo "Node $("$NODE" -v) ist zu alt – ZIDEKICK braucht Node >= 22 (brew upgrade node)."
  read -n 1 -r -p "Taste drücken zum Schließen …"; exit 1
fi

# macOS legt Zwifts Programm- und Routendaten (dlc/) in ~/Library/Application Support/Zwift ab,
# das Log (Log.txt) aber in ~/Documents/Zwift/Logs. ZIDEKICK liest beides aus EINEM Ordner,
# darum wird der Log-Ordner in den Zwift-Ordner verlinkt (nur wenn noch nichts dort liegt).
ZS="$HOME/Library/Application Support/Zwift"
if [ -d "$ZS" ] && [ ! -e "$ZS/Logs" ] && [ -d "$HOME/Documents/Zwift/Logs" ]; then
  if ln -s "$HOME/Documents/Zwift/Logs" "$ZS/Logs" 2>/dev/null; then
    echo "Verknüpft: $ZS/Logs -> ~/Documents/Zwift/Logs"
  fi
fi

exec "$NODE" src/server.mjs "$@"
