// Serve a versão compilada com os mesmos cabeçalhos da Vercel, para testar a CSP de verdade.
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'

const raiz = join(import.meta.dirname, '..', 'dist')
const cabecalhos = JSON.parse(await readFile(join(import.meta.dirname, '..', 'vercel.json'), 'utf8')).headers[0].headers
const tipos = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' }

createServer(async (req, res) => {
  const caminho = normalize(new URL(req.url, 'http://x').pathname)
  const arquivo = join(raiz, caminho === '\\' || caminho === '/' ? 'index.html' : caminho)
  if (!arquivo.startsWith(raiz)) return res.writeHead(403).end()
  try {
    const corpo = await readFile(arquivo)
    for (const { key, value } of cabecalhos) if (key !== 'Strict-Transport-Security') res.setHeader(key, value)
    res.writeHead(200, { 'Content-Type': tipos[extname(arquivo)] ?? 'application/octet-stream' }).end(corpo)
  } catch {
    res.writeHead(404).end()
  }
}).listen(4173, '127.0.0.1')
