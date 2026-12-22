// Sirve un build como Netlify: los ficheros que existen, index.html para el resto de rutas y las
// cabeceras de netlify.toml (también la política de contenido, que afecta al service worker).
//   node e2e/offline/serve.mjs <carpeta> <puerto>
// EXTRA_ORIGINS="http://127.0.0.1:8080 …" añade orígenes a connect-src y frame-src (emuladores).
import { readFile, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve } from 'node:path';

const [root = 'dist/offline/browser', port = '4310'] = process.argv.slice(2);
const ROOT = resolve(root);

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

/** Cabeceras de cada bloque [[headers]] de netlify.toml: { for, values } */
async function netlifyHeaders() {
  const toml = await readFile(new URL('../../netlify.toml', import.meta.url), 'utf8');
  return toml
    .split('[[headers]]')
    .slice(1)
    .map((block) => ({
      for: /for = "([^"]+)"/.exec(block)[1],
      values: Object.fromEntries(
        [...block.matchAll(/^\s*([A-Za-z-]+) = "(.*)"\s*$/gm)]
          .map((m) => [m[1], m[2]])
          .filter(([k]) => k !== 'for'),
      ),
    }));
}

const blocks = await netlifyHeaders();
const extra = process.env.EXTRA_ORIGINS?.trim();

function headersFor(path) {
  const out = {};
  for (const b of blocks) if (b.for === '/*' || b.for === path) Object.assign(out, b.values);
  if (extra && out['Content-Security-Policy'])
    out['Content-Security-Policy'] = out['Content-Security-Policy']
      .replace('connect-src ', `connect-src ${extra} `)
      .replace('frame-src ', `frame-src ${extra} `);
  return out;
}

async function file(path) {
  const full = normalize(join(ROOT, path));
  if (!full.startsWith(ROOT)) return null;
  try {
    return (await stat(full)).isFile() ? full : null;
  } catch {
    return null;
  }
}

createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  // Como la redirección de netlify.toml: lo que no es un fichero sirve index.html
  const found = (path !== '/' && (await file(path))) || (await file('/index.html'));
  const served = found.slice(ROOT.length).replaceAll('\\', '/');
  res.writeHead(200, {
    'Content-Type': TYPES[extname(found)] ?? 'application/octet-stream',
    ...headersFor(served),
  });
  res.end(req.method === 'HEAD' ? undefined : await readFile(found));
}).listen(Number(port), () => console.log(`Sirviendo ${ROOT} en http://localhost:${port}`));
