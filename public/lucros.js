const loginSection = document.getElementById('loginSection');
const painelSection = document.getElementById('painelSection');
const loginForm = document.getElementById('loginForm');
const loginMensagem = document.getElementById('loginMensagem');
const painelTitulo = document.getElementById('painelTitulo');
const painelSubtitulo = document.getElementById('painelSubtitulo');
const cardsLucro = document.getElementById('cardsLucro');
const logoutBtn = document.getElementById('logoutBtn');
const extraForm = document.getElementById('extraForm');
const extraMensagem = document.getElementById('extraMensagem');

function getToken() {
  return localStorage.getItem('ob_token');
}

function setToken(token) {
  localStorage.setItem('ob_token', token);
}

function removeToken() {
  localStorage.removeItem('ob_token');
}

function mostrarLoginMensagem(texto, tipo) {
  loginMensagem.textContent = texto;
  loginMensagem.className = `message ${tipo}`;
}

function mostrarExtraMensagem(texto, tipo) {
  extraMensagem.textContent = texto;
  extraMensagem.className = `message ${tipo}`;
}

function formatarMoeda(valor) {
  return Number(valor).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  });
}

function renderizarPainel(data) {
  loginSection.classList.add('hidden');
  painelSection.classList.remove('hidden');

  painelTitulo.textContent = 'Painel de Lucros';
  painelSubtitulo.textContent =
    data.role === 'admin'
      ? 'Visualização completa do administrador.'
      : 'Visualização individual do barbeiro.';

  cardsLucro.innerHTML = data.cards.map((card) => `
    <article class="card">
      <h3>${card.titulo}</h3>
      <div class="valor">${formatarMoeda(card.valor)}</div>
    </article>
  `).join('');
}

async function carregarPainel() {
  const token = getToken();

  if (!token) {
    loginSection.classList.remove('hidden');
    painelSection.classList.add('hidden');
    return;
  }

  try {
    const res = await fetch('/api/lucros', {
      headers: { Authorization: `Bearer ${token}` }
    });

    if (!res.ok) {
      removeToken();
      loginSection.classList.remove('hidden');
      painelSection.classList.add('hidden');
      return;
    }

    const dados = await res.json();
    renderizarPainel(dados);
  } catch (error) {
    removeToken();
    loginSection.classList.remove('hidden');
    painelSection.classList.add('hidden');
  }
}

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const username = document.getElementById('username').value.trim();
  const password = document.getElementById('password').value;

  try {
    const res = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });

    const dados = await res.json();

    if (!res.ok) {
      mostrarLoginMensagem(dados.erro || 'Falha no login.', 'error');
      return;
    }

    setToken(dados.token);
    mostrarLoginMensagem('Login realizado com sucesso.', 'success');
    await carregarPainel();
  } catch (error) {
    mostrarLoginMensagem('Não foi possível conectar ao servidor.', 'error');
  }
});

extraForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const token = getToken();
  const valor = document.getElementById('extraValor').value;
  const pagamento = document.getElementById('extraPagamento').value;
  const descricao = document.getElementById('extraDescricao').value.trim();

  try {
    const res = await fetch('/api/extras', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ valor, pagamento, descricao })
    });

    const dados = await res.json();

    if (!res.ok) {
      mostrarExtraMensagem(dados.erro || 'Erro ao salvar valor extra.', 'error');
      return;
    }

    mostrarExtraMensagem(dados.mensagem || 'Valor extra salvo.', 'success');
    extraForm.reset();
    await carregarPainel();
  } catch (error) {
    mostrarExtraMensagem('Não foi possível conectar ao servidor.', 'error');
  }
});

logoutBtn.addEventListener('click', async () => {
  const token = getToken();

  if (token) {
    try {
      await fetch('/api/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
    } catch (_) {}
  }

  removeToken();
  painelSection.classList.add('hidden');
  loginSection.classList.remove('hidden');
  cardsLucro.innerHTML = '';
});

carregarPainel();