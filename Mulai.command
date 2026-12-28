#!/bin/bash
cd "$(dirname "$0")" || exit 1
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v node >/dev/null || ! node -e 'process.exit(Number(process.versions.node.split(".")[0])>=24?0:1)' ; then
echo "Pasang Node.js 24 atau lebih baru di https://nodejs.org/ lalu jalankan lagi."
exit 1
fi
(sleep 2; open http://127.0.0.1:8765) &
node backend/server.mjs
