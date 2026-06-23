import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  listarPessoas,
  buscarPessoa,
  criarPessoa,
  atualizarPessoa,
  deletarPessoa,
} from './database.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const FRONTEND_DIR = join(__dirname, '../frontend');
const PORT = 5500;

const MIME = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'application/javascript',
};

function json(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', chunk => (data += chunk));
    req.on('end', () => {
      try { resolve(JSON.parse(data || '{}')); }
      catch { reject(new Error('JSON inválido')); }
    });
    req.on('error', reject);
  });
}

function serveStatic(res, filePath) {
  try {
    const content = readFileSync(filePath);
    const ext = extname(filePath);
    res.writeHead(200, { 'Content-Type': MIME[ext] ?? 'text/plain' });
    res.end(content);
  } catch {
    res.writeHead(404);
    res.end('Not found');
  }
}

const server = createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }

  const url = new URL(req.url, `http://localhost:${PORT}`);
  const path = url.pathname;

  // API routes
  if (path.startsWith('/api/pessoas')) {
    const idMatch = path.match(/^\/api\/pessoas\/(\d+)$/);
    const id = idMatch ? Number(idMatch[1]) : null;

    try {
      if (req.method === 'GET' && !id) {
        return json(res, 200, listarPessoas());
      }

      if (req.method === 'GET' && id) {
        const pessoa = buscarPessoa(id);
        return pessoa ? json(res, 200, pessoa) : json(res, 404, { erro: 'Pessoa não encontrada' });
      }

      if (req.method === 'POST') {
        const body = await readBody(req);
        if (!body.nome || !body.email) return json(res, 400, { erro: 'Nome e email são obrigatórios' });
        return json(res, 201, criarPessoa(body));
      }

      if (req.method === 'PUT' && id) {
        const body = await readBody(req);
        if (!body.nome || !body.email) return json(res, 400, { erro: 'Nome e email são obrigatórios' });
        const pessoa = atualizarPessoa(id, body);
        return pessoa ? json(res, 200, pessoa) : json(res, 404, { erro: 'Pessoa não encontrada' });
      }

      if (req.method === 'DELETE' && id) {
        const pessoa = deletarPessoa(id);
        return pessoa ? json(res, 200, pessoa) : json(res, 404, { erro: 'Pessoa não encontrada' });
      }

      json(res, 405, { erro: 'Método não permitido' });
    } catch (err) {
      const duplicate = err.message?.includes('UNIQUE');
      json(res, duplicate ? 409 : 500, { erro: duplicate ? 'Email já cadastrado' : err.message });
    }
    return;
  }

  if (path === '/' || path === '/index.html') return serveStatic(res, join(FRONTEND_DIR, 'index.html'));
  serveStatic(res, join(FRONTEND_DIR, path));
});

server.listen(PORT, () => console.log(`Servidor rodando em http://localhost:${PORT}`));
