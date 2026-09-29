#!/usr/bin/env bash
set -euo pipefail

node_major() {
  "$1" -v 2>/dev/null | sed -E 's/^v([0-9]+).*/\1/'
}

node_bin="$(command -v node || true)"
if [[ -n "$node_bin" ]] && [[ "$(node_major "$node_bin")" -ge 20 ]]; then
  exec "$@"
fi

if [[ -d "$HOME/.nvm/versions/node" ]]; then
  while IFS= read -r candidate; do
    if [[ "$(node_major "$candidate")" -ge 20 ]]; then
      export PATH="$(dirname "$candidate"):$PATH"
      exec "$@"
    fi
  done < <(find "$HOME/.nvm/versions/node" -path '*/bin/node' -type f | sort -Vr)
fi

echo "Node.js 20+ is required. Current node: ${node_bin:-not found} $(node -v 2>/dev/null || true)" >&2
exit 1
