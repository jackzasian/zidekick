#!/bin/bash
# macOS: ZIDEKICK Run (Laufen, Port 8788) starten. Nicht gleichzeitig mit "ZIDEKICK starten.command".
set -u
cd "$(dirname "$0")" || exit 1
exec "$(dirname "$0")/ZIDEKICK starten.command" --laufen "$@"
