const campoData = document.getElementById('data');
const campoHorario = document.getElementById('horario');
const campoServico = document.getElementById('servico');
const campoValorServico = document.getElementById('valorServico');
const campoDuracaoServico = document.getElementById('duracaoServico');
const form = document.getElementById('agendamentoForm');
const mensagem = document.getElementById('mensagem');

const servicosMap = {
  corte: { nome: 'Corte', valor: 30, duracao: 45 },
  barba: { nome: 'Barba', valor: 20, duracao: 30 },
  perfil: { nome: 'Perfil', valor: 10, duracao: 15 },
  sobrancelha: { nome: 'Sobrancelha', valor: 10, duracao: 15 },
  corte1sopente: { nome: 'Corte 1 só pente', valor: 20, duracao: 15 },
  pigmentacao: { nome: 'Pigmentação', valor: 20, duracao: 30 },
  limpezafacial: { nome: 'Limpeza facial', valor: 20, duracao: 30 },
  cortebarba: { nome: 'Corte + barba', valor: 50, duracao: 75 },
  cortesobrancelha: { nome: 'Corte + sobrancelha', valor: 30, duracao: 45 },
  cortelimpezafacial: { nome: 'Corte + limpeza facial', valor: 50, duracao: 75 },
  cortepigmentacao: { nome: 'Corte + pigmentação', valor: 50, duracao: 75 },
  cortebarbasobrancelha: { nome: 'Corte + barba + sobrancelha', valor: 50, duracao: 75 }
};

function configurarDatasPermitidas() {
  const hoje = new Date();
  const amanha = new Date();
  amanha.setDate(hoje.getDate() + 1);

  const formatar = (data) => {
    const ano = data.getFullYear();
    const mes = String(data.getMonth() + 1).padStart(2, '0');
    const dia = String(data.getDate()).padStart(2, '0');
    return `${ano}-${mes}-${dia}`;
  };

  campoData.min = formatar(hoje);
  campoData.max = formatar(amanha);
}

function popularHorarios() {
  const horarios = [
    '09:00', '09:15', '09:30', '09:45',
    '10:00', '10:15', '10:30', '10:45',
    '11:00', '11:15', '11:30', '11:45',
    '13:00', '13:15', '13:30', '13:45',
    '14:00', '14:15', '14:30', '14:45',
    '15:00', '15:15', '15:30', '15:45',
    '16:00', '16:15', '16:30', '16:45',
    '17:00', '17:15', '17:30', '17:45',
    '18:00', '18:15', '18:30', '18:45'
  ];

  campoHorario.innerHTML = horarios
    .map((hora) => `<option value="${hora}">${hora}</option>`)
    .join('');
}

function formatarMoeda(valor) {
  return Number(valor).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  });
}

function mostrarMensagem(texto, tipo) {
  mensagem.textContent = texto;
  mensagem.className = `message ${tipo}`;
}

function atualizarInfoServico() {
  const chave = campoServico.value;
  const servico = servicosMap[chave];

  if (!servico) {
    campoValorServico.value = '';
    campoDuracaoServico.value = '';
    return;
  }

  campoValorServico.value = formatarMoeda(servico.valor);
  campoDuracaoServico.value = `${servico.duracao} min`;
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();

  const payload = {
    cliente: document.getElementById('cliente').value.trim(),
    barbeiro: document.getElementById('barbeiro').value,
    data: campoData.value,
    horario: campoHorario.value,
    pagamento: document.getElementById('pagamento').value,
    servico: campoServico.value
  };

  try {
    const res = await fetch('/api/agendar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const dados = await res.json();

    if (!res.ok) {
      mostrarMensagem(dados.erro || 'Erro ao realizar agendamento.', 'error');
      return;
    }

    mostrarMensagem(dados.mensagem || 'Agendamento confirmado.', 'success');
    form.reset();
    configurarDatasPermitidas();
    popularHorarios();
    atualizarInfoServico();
  } catch (error) {
    mostrarMensagem('Não foi possível conectar ao servidor.', 'error');
  }
});

campoServico.addEventListener('change', atualizarInfoServico);

configurarDatasPermitidas();
popularHorarios();
atualizarInfoServico();