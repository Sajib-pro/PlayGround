#!/usr/bin/env bash
set -euo pipefail
PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"
PORT="${PORT:-3000}"
OPENCODE_WEB_DIR="${OPENCODE_WEB_DIR:?OPENCODE_WEB_DIR must point to worker metadata storage}"
/usr/bin/time -p mkdir -p "$OPENCODE_WEB_DIR" "$PROJECT_DIR/dist"

if [[ -f "$PROJECT_DIR/package.json" ]]; then
  if [[ -f "$PROJECT_DIR/package-lock.json" ]]; then
    /usr/bin/time -p npm ci --no-audit --no-fund
  else
    /usr/bin/time -p npm install --no-audit --no-fund
  fi
  if /usr/bin/time -p node -e "process.exit(require('./package.json').scripts?.build ? 0 : 1)"; then
    /usr/bin/time -p npm run build
  fi
fi

if [[ ! -f "$PROJECT_DIR/dist/index.html" ]]; then
  [[ -f "$PROJECT_DIR/public/index.html" ]] || { echo 'No built dist/index.html or public/index.html found.' >&2; exit 1; }
  /usr/bin/time -p find "$PROJECT_DIR/dist" -mindepth 1 -maxdepth 1 -exec rm -rf -- {} +
  /usr/bin/time -p cp -a "$PROJECT_DIR/public/." "$PROJECT_DIR/dist/"
fi

/usr/bin/time -p node -e 'const fs=require("node:fs");const path=require("node:path");const project=process.cwd();const directory=path.resolve(project,"dist");fs.writeFileSync(path.join(process.env.OPENCODE_WEB_DIR,"deployment-output.json"),JSON.stringify({project,directory}))'
/usr/bin/time -p env PROJECT_DIR="$PROJECT_DIR" PORT="$PORT" node --input-type=module <<'NODE'
import { createServer } from 'node:http';
import { createReadStream, statSync } from 'node:fs';
import { extname, resolve, join } from 'node:path';
const root = resolve(process.env.PROJECT_DIR, 'dist');
const mime = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.json':'application/json', '.svg':'image/svg+xml', '.png':'image/png', '.jpg':'image/jpeg', '.webp':'image/webp' };
const server = createServer((req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    let file = resolve(root, `.${pathname}`);
    if (file !== root && !file.startsWith(root + '/')) { res.writeHead(403); res.end('Forbidden'); return; }
    if (statSync(file).isDirectory()) file = join(file, 'index.html');
    res.setHeader('Content-Type', mime[extname(file)] || 'application/octet-stream');
    res.setHeader('Cache-Control', 'no-store');
    createReadStream(file).on('error', () => { if (!res.headersSent) res.writeHead(404); res.end('Not found'); }).pipe(res);
  } catch { res.writeHead(404); res.end('Not found'); }
});
server.listen(Number(process.env.PORT), '0.0.0.0', () => console.log(`Serving ${root} on port ${process.env.PORT}`));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.close(() => process.exit(0)));
NODE
