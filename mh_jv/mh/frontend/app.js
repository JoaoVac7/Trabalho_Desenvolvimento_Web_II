const API = 'http://localhost:3000/api/pessoas';

const form = document.getElementById('pessoa-form');
const editIdInput = document.getElementById('edit-id');
const nomeInput = document.getElementById('nome');
const emailInput = document.getElementById('email');
const telefoneInput = document.getElementById('telefone');
const submitBtn = document.getElementById('submit-btn');
const cancelBtn = document.getElementById('cancel-btn');
const formTitle = document.getElementById('form-title');
const tabelaBody = document.getElementById('tabela-body');
const toast = document.getElementById('toast');

let toastTimer;

function showToast(msg, type = 'success') {
  clearTimeout(toastTimer);
  toast.textContent = msg;
  toast.className = `show ${type}`;
  toastTimer = setTimeout(() => (toast.className = ''), 3000);
}

function formatDate(str) {
  if (!str) return '-';
  const d = new Date(str.replace(' ', 'T') + 'Z');
  return d.toLocaleDateString('pt-BR');
}

function escapeHtml(str) {
  return String(str ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

async function request(url, method = 'GET', body) {
  const opts = { method, headers: { 'Content-Type': 'application/json' } };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(url, opts);
  const data = await res.json();
  if (!res.ok) throw new Error(data.erro ?? 'Erro desconhecido');
  return data;
}

async function carregarPessoas() {
  try {
    const pessoas = await request(API);
    if (!pessoas.length) {
      tabelaBody.innerHTML = '<tr><td colspan="6" class="empty">Nenhuma pessoa cadastrada ainda.</td></tr>';
      return;
    }
    tabelaBody.innerHTML = pessoas.map(p => `
      <tr>
        <td>${p.id}</td>
        <td>${escapeHtml(p.nome)}</td>
        <td>${escapeHtml(p.email)}</td>
        <td>${escapeHtml(p.telefone) || '-'}</td>
        <td>${formatDate(p.criado_em)}</td>
        <td class="actions">
          <button class="btn-edit" onclick="editarPessoa(${p.id})">Editar</button>
          <button class="btn-delete" onclick="deletarPessoa(${p.id}, '${escapeHtml(p.nome)}')">Excluir</button>
        </td>
      </tr>
    `).join('');
  } catch (err) {
    tabelaBody.innerHTML = '<tr><td colspan="6" class="empty">Erro ao carregar dados.</td></tr>';
    showToast(err.message, 'error');
  }
}

async function editarPessoa(id) {
  try {
    const p = await request(`${API}/${id}`);
    editIdInput.value = p.id;
    nomeInput.value = p.nome;
    emailInput.value = p.email;
    telefoneInput.value = p.telefone ?? '';
    formTitle.textContent = 'Editar Pessoa';
    submitBtn.textContent = 'Atualizar';
    cancelBtn.classList.remove('hidden');
    nomeInput.focus();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function deletarPessoa(id, nome) {
  if (!confirm(`Deseja excluir "${nome}"?`)) return;
  try {
    await request(`${API}/${id}`, 'DELETE');
    showToast(`"${nome}" excluído com sucesso.`);
    carregarPessoas();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function resetForm() {
  form.reset();
  editIdInput.value = '';
  formTitle.textContent = 'Nova Pessoa';
  submitBtn.textContent = 'Salvar';
  cancelBtn.classList.add('hidden');
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = editIdInput.value;
  const payload = {
    nome: nomeInput.value.trim(),
    email: emailInput.value.trim(),
    telefone: telefoneInput.value.trim() || null,
  };

  try {
    if (id) {
      await request(`${API}/${id}`, 'PUT', payload);
      showToast('Pessoa atualizada com sucesso!');
    } else {
      await request(API, 'POST', payload);
      showToast('Pessoa cadastrada com sucesso!');
    }
    resetForm();
    carregarPessoas();
  } catch (err) {
    showToast(err.message, 'error');
  }
});

cancelBtn.addEventListener('click', resetForm);

carregarPessoas();
