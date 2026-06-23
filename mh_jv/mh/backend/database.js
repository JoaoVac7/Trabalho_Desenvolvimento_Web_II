import { DatabaseSync } from 'node:sqlite';

const db = new DatabaseSync('./pessoas.db');

db.exec(`
  CREATE TABLE IF NOT EXISTS pessoas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    telefone TEXT,
    criado_em TEXT DEFAULT (datetime('now'))
  )
`);

export function listarPessoas() {
  return db.prepare('SELECT * FROM pessoas ORDER BY nome').all();
}

export function buscarPessoa(id) {
  return db.prepare('SELECT * FROM pessoas WHERE id = ?').get(id);
}

export function criarPessoa({ nome, email, telefone }) {
  const stmt = db.prepare('INSERT INTO pessoas (nome, email, telefone) VALUES (?, ?, ?)');
  const result = stmt.run(nome, email, telefone ?? null);
  return buscarPessoa(result.lastInsertRowid);
}

export function atualizarPessoa(id, { nome, email, telefone }) {
  db.prepare('UPDATE pessoas SET nome = ?, email = ?, telefone = ? WHERE id = ?')
    .run(nome, email, telefone ?? null, id);
  return buscarPessoa(id);
}

export function deletarPessoa(id) {
  const pessoa = buscarPessoa(id);
  if (!pessoa) return null;
  db.prepare('DELETE FROM pessoas WHERE id = ?').run(id);
  return pessoa;
}
