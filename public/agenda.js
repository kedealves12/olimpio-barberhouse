const agendaLoginSection = document.getElementById('agendaLoginSection');
const agendaPainelSection = document.getElementById('agendaPainelSection');
const agendaLoginForm = document.getElementById('agendaLoginForm');
const agendaLoginMensagem = document.getElementById('agendaLoginMensagem');
const agendaTitulo = document.getElementById('agendaTitulo');
const agendaSubtitulo = document.getElementById('agendaSubtitulo');
const agendaTabelaWrap = document.getElementById('agendaTabelaWrap');
const agendaLogoutBtn = document.getElementById('agendaLogoutBtn');
const filtroData = document.getElementById('filtroData');
const filtrarAgendaBtn = document.getElementById('filtrarAgendaBtn');
const resumoCards = document.getElementById('resumoCards');
const agendaMensagem = document.getElementById('agendaMensagem');
const ultimosAtendimentosWrap = document.getElementById('ultimosAtendimentosWrap');
const graficoCanvas = document.getElementById('graficoCanvas');

function getToken() {
  return localStorage.getItem('ob_token');
}

function setToken(token) {
  localStorage.setItem('ob_token', token);
}

function removeToken() {
  localStorage.removeItem('ob_token');
}

function mostrarAgendaLoginMensagem(texto, tipo) {
  agendaLoginMensagem.textContent = texto;
  agendaLoginMensagem.className = `message ${tipo}`;
}

function mostrarAgendaMensagem(texto, tipo) {
  agendaMensagem.textContent = texto;
  agendaMensagem.className = `message ${tipo}`;
}

function formatarMoeda(valor) {
  return Number(valor).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  });
}

function renderizarResumo(resumo) {
  const cards = [
    { titulo: 'Agendamentos do dia', valor: resumo.totalAgendamentos, moeda: false },
    { titulo: 'Valor do dia', valor: resumo.totalDia, moeda: true }
  ];

  if (resumo.role === 'admin') {
    cards.push({ titulo: 'Danilo no dia', valor: resumo.daniloDia, moeda: true });
    cards.push({ titulo: 'Thiago no dia', valor: resumo.thiagoDia, moeda: true });
  }

  resumoCards.innerHTML = cards.map((card) => `
    <article class="card">
      <h3>${card.titulo}</h3>
      <div class="valor">${card.moeda ? formatarMoeda(card.valor) : card.valor}</div>
    </article>
  `).join('');
}

function renderizarUltimosAtendimentos(lista) {
  if (!lista.length) {
    ultimosAtendimentosWrap.innerHTML = `<div class="empty-state">Nenhum atendimento recente.</div>`;
    return;
  }

  ultimosAtendimentosWrap.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>Data</th>
          <th>Início</th>
          <th>Término</th>
          <th>Duração</th>
          <th>Cliente</th>
          <th>Barbeiro</th>
          <th>Serviço</th>
          <th>Valor</th>
        </tr>
      </thead>
      <tbody>
        ${lista.map((item) => `
          <tr>
            <td>${item.data}</td>
            <td>${item.horario}</td>
            <td>${item.horarioFim || '-'}</td>
            <td>${item.duracao ? `${item.duracao} min` : '-'}</td>
            <td>${item.cliente}</td>
            <td>${item.barbeiro}</td>
            <td>${item.servico}</td>
            <td>${formatarMoeda(item.valor)}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

function desenharGrafico(itens) {
  if (!graficoCanvas) return;

  const ctx = graficoCanvas.getContext('2d');
  const largura = graficoCanvas.width;
  const altura = graficoCanvas.height;

  ctx.clearRect(0, 0, largura, altura);

  if (!itens.length) return;

  const maxValor = Math.max(...itens.map((i) => i.valor), 1);
  const padding = 50;
  const areaLargura = largura - padding * 2;
  const areaAltura = altura - padding * 2;
  const barWidth = areaLargura / itens.length - 40;

  ctx.strokeStyle = 'rgba(255,255,255,0.15)';
  ctx.beginPath();
  ctx.moveTo(padding, padding);
  ctx.lineTo(padding, altura - padding);
  ctx.lineTo(largura - padding, altura - padding);
  ctx.stroke();

  itens.forEach((item, index) => {
    const x = padding + index * (barWidth + 40) + 20;
    const h = (item.valor / maxValor) * (areaAltura - 20);
    const y = altura - padding - h;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x, y, barWidth, h);

    ctx.fillStyle = '#b3b3b3';
    ctx.font = '16px Segoe UI';
    ctx.textAlign = 'center';
    ctx.fillText(item.label, x + barWidth / 2, altura - padding + 24);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px Segoe UI';
    ctx.fillText(formatarMoeda(item.valor), x + barWidth / 2, y - 10);
  });
}

function renderizarAgenda(dados) {
  agendaLoginSection.classList.add('hidden');
  agendaPainelSection.classList.remove('hidden');

  agendaTitulo.textContent = 'Agenda dos Barbeiros';
  agendaSubtitulo.textContent =
    dados.role === 'admin'
      ? 'Você está vendo a agenda completa da barbearia.'
      : 'Você está vendo apenas a sua agenda.';

  if (!dados.agenda.length) {
    agendaTabelaWrap.innerHTML = `<div class="empty-state">Nenhum horário agendado.</div>`;
    return;
  }

  agendaTabelaWrap.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>Data</th>
          <th>Início</th>
          <th>Término</th>
          <th>Duração</th>
          <th>Cliente</th>
          <th>Barbeiro</th>
          <th>Serviço</th>
          <th>Pagamento</th>
          <th>Ações</th>
        </tr>
      </thead>
      <tbody>
        ${dados.agenda.map((item) => `
          <tr>
            <td>${item.data}</td>
            <td>${item.horario}</td>
            <td>${item.horarioFim || '-'}</td>
            <td>${item.duracao ? `${item.duracao} min` : '-'}</td>
            <td>${item.cliente}</td>
            <td>${item.barbeiro}</td>
            <td>${item.servico}</td>
            <td>${item.pagamento}</td>
            <td>
              <button class="btn-secondary action-btn" onclick="cancelarAgendamento('${item.id}')">
                Cancelar
              </button>
            </td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

async function carregarResumo() {
  const token = getToken();
  const query = filtroData.value ? `?data=${filtroData.value}` : '';
  const res = await fetch(`/api/resumo-dia${query}`, {
    headers: { Authorization: `Bearer ${token}` }
  });

  if (!res.ok) return;
  const dados = await res.json();
  renderizarResumo(dados);
}

async function carregarDashboard() {
  const token = getToken();
  const res = await fetch('/api/dashboard', {
    headers: { Authorization: `Bearer ${token}` }
  });

  if (!res.ok) return;
  const dados = await res.json();
  renderizarUltimosAtendimentos(dados.ultimosAtendimentos);
  desenharGrafico(dados.grafico);
}

async function carregarAgenda() {
  const token = getToken();

  if (!token) {
    agendaLoginSection.classList.remove('hidden');
    agendaPainelSection.classList.add('hidden');
    return;
  }

  const query = filtroData.value ? `?data=${filtroData.value}` : '';

  try {
    const res = await fetch(`/api/agenda-barbeiro${query}`, {
      headers: { Authorization: `Bearer ${token}` }
    });

    if (!res.ok) {
      removeToken();
      agendaLoginSection.classList.remove('hidden');
      agendaPainelSection.classList.add('hidden');
      return;
    }

    const dados = await res.json();
    renderizarAgenda(dados);
    await carregarResumo();
    await carregarDashboard();
  } catch (error) {
    removeToken();
    agendaLoginSection.classList.remove('hidden');
    agendaPainelSection.classList.add('hidden');
  }
}

agendaLoginForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const username = document.getElementById('agendaUsername').value.trim();
  const password = document.getElementById('agendaPassword').value;

  try {
    const res = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });

    const dados = await res.json();

    if (!res.ok) {
      mostrarAgendaLoginMensagem(dados.erro || 'Falha no login.', 'error');
      return;
    }

    setToken(dados.token);
    mostrarAgendaLoginMensagem('Login realizado com sucesso.', 'success');
    await carregarAgenda();
  } catch (error) {
    mostrarAgendaLoginMensagem('Não foi possível conectar ao servidor.', 'error');
  }
});

filtrarAgendaBtn.addEventListener('click', async () => {
  await carregarAgenda();
});

agendaLogoutBtn.addEventListener('click', async () => {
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
  agendaPainelSection.classList.add('hidden');
  agendaLoginSection.classList.remove('hidden');
  agendaTabelaWrap.innerHTML = '';
  resumoCards.innerHTML = '';
  ultimosAtendimentosWrap.innerHTML = '';
  if (graficoCanvas) {
    const ctx = graficoCanvas.getContext('2d');
    ctx.clearRect(0, 0, graficoCanvas.width, graficoCanvas.height);
  }
});

async function cancelarAgendamento(id) {
  const token = getToken();

  if (!confirm('Deseja realmente cancelar este agendamento?')) {
    return;
  }

  try {
    const res = await fetch(`/api/agendamento/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    });

    const dados = await res.json();

    if (!res.ok) {
      mostrarAgendaMensagem(dados.erro || 'Erro ao cancelar agendamento.', 'error');
      return;
    }

    mostrarAgendaMensagem(dados.mensagem || 'Agendamento cancelado.', 'success');
    await carregarAgenda();
  } catch (error) {
    mostrarAgendaMensagem('Não foi possível conectar ao servidor.', 'error');
  }
}

window.cancelarAgendamento = cancelarAgendamento;

carregarAgenda();