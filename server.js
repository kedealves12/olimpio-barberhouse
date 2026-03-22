const express = require('express');
const crypto = require('crypto');

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.static('public'));

const usuarios = {
  danilo: {
    username: 'danilo',
    password: 'Maria0922',
    nome: 'Danilo',
    role: 'admin'
  },
  thiago: {
    username: 'thiago',
    password: 'thiago123',
    nome: 'Thiago',
    role: 'barber'
  }
};

const servicos = {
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
  cortebarbasobrancelha: {
    nome: 'Corte + barba + sobrancelha',
    valor: 50,
    duracao: 75
  }
};

const sessoes = new Map();

let agendamentos = [];
let extras = [];
let mesAtual = obterChaveMesAtual();

function obterChaveMesAtual() {
  const hoje = new Date();
  const ano = hoje.getFullYear();
  const mes = String(hoje.getMonth() + 1).padStart(2, '0');
  return `${ano}-${mes}`;
}

function resetarSeVirouMes() {
  const chaveAtual = obterChaveMesAtual();
  if (chaveAtual !== mesAtual) {
    agendamentos = [];
    extras = [];
    sessoes.clear();
    mesAtual = chaveAtual;
  }
}

function diferencaEmDias(dataInformada) {
  const hoje = new Date();
  const dataEscolhida = new Date(`${dataInformada}T00:00:00`);
  const hojeSemHora = new Date(
    hoje.getFullYear(),
    hoje.getMonth(),
    hoje.getDate()
  );
  const diffMs = dataEscolhida - hojeSemHora;
  return Math.floor(diffMs / (1000 * 60 * 60 * 24));
}

function horarioParaMinutos(horario) {
  const [hora, minuto] = horario.split(':').map(Number);
  return hora * 60 + minuto;
}

function minutosParaHorario(totalMinutos) {
  const hora = Math.floor(totalMinutos / 60);
  const minuto = totalMinutos % 60;
  return `${String(hora).padStart(2, '0')}:${String(minuto).padStart(2, '0')}`;
}

function estaNoExpediente(inicioMin, fimMin) {
  const inicioManha = 9 * 60;
  const fimManha = 12 * 60;
  const inicioTarde = 13 * 60;
  const fimTarde = 19 * 60;

  const cabeManha = inicioMin >= inicioManha && fimMin <= fimManha;
  const cabeTarde = inicioMin >= inicioTarde && fimMin <= fimTarde;

  return cabeManha || cabeTarde;
}

function horariosSeSobrepoem(inicioA, fimA, inicioB, fimB) {
  return inicioA < fimB && fimA > inicioB;
}

function gerarToken() {
  return crypto.randomBytes(24).toString('hex');
}

function obterSessao(req) {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
  if (!token) return null;
  return sessoes.get(token) || null;
}

function autenticar(req, res, next) {
  resetarSeVirouMes();
  const sessao = obterSessao(req);
  if (!sessao) {
    return res.status(401).json({ erro: 'Não autorizado.' });
  }
  req.usuario = sessao;
  next();
}

function calcularLucros() {
  let totalGeral = 0;
  let totalDanilo = 0;
  let totalThiagoBruto = 0;

  for (const ag of agendamentos) {
    totalGeral += ag.valor;
    if (ag.barbeiro === 'Danilo') totalDanilo += ag.valor;
    if (ag.barbeiro === 'Thiago') totalThiagoBruto += ag.valor;
  }

  for (const extra of extras) {
    totalGeral += extra.valor;
    if (extra.barbeiro === 'Danilo') totalDanilo += extra.valor;
    if (extra.barbeiro === 'Thiago') totalThiagoBruto += extra.valor;
  }

  return {
    totalGeral,
    totalDanilo,
    totalThiagoBruto,
    totalThiagoLiquido: totalThiagoBruto * 0.5
  };
}

function calcularResumoDia(data) {
  const agendaDia = agendamentos.filter((item) => item.data === data);
  let totalDia = 0;
  let daniloDia = 0;
  let thiagoDia = 0;

  for (const item of agendaDia) {
    totalDia += item.valor;
    if (item.barbeiro === 'Danilo') daniloDia += item.valor;
    if (item.barbeiro === 'Thiago') thiagoDia += item.valor;
  }

  return {
    totalAgendamentos: agendaDia.length,
    totalDia,
    daniloDia,
    thiagoDia
  };
}

function ultimosAtendimentos(usuario) {
  let lista = [...agendamentos].sort((a, b) => {
    const chaveA = `${a.data} ${a.horario}`;
    const chaveB = `${b.data} ${b.horario}`;
    return chaveB.localeCompare(chaveA);
  });

  if (usuario.username === 'thiago') {
    lista = lista.filter((item) => item.barbeiro === 'Thiago');
  }

  return lista.slice(0, 5);
}

function faturamentoPorBarbeiroParaGrafico(usuario) {
  const mapa = {};

  const lista = agendamentos.filter((item) => {
    if (usuario.username === 'danilo') return true;
    return item.barbeiro === 'Thiago';
  });

  for (const item of lista) {
    if (!mapa[item.barbeiro]) mapa[item.barbeiro] = 0;
    mapa[item.barbeiro] += item.valor;
  }

  if (usuario.username === 'thiago') {
    return [{ label: 'Thiago', valor: (mapa.Thiago || 0) * 0.5 }];
  }

  return [
    { label: 'Danilo', valor: mapa.Danilo || 0 },
    { label: 'Thiago', valor: mapa.Thiago || 0 }
  ];
}

function barbeiroDisponivel(nomeBarbeiro, data, horario, duracao) {
  const inicioNovo = horarioParaMinutos(horario);
  const fimNovo = inicioNovo + duracao;

  const agendaBarbeiro = agendamentos.filter(
    (item) => item.data === data && item.barbeiro === nomeBarbeiro
  );

  for (const item of agendaBarbeiro) {
    const inicioExistente = horarioParaMinutos(item.horario);
    const fimExistente = inicioExistente + item.duracao;
    if (horariosSeSobrepoem(inicioNovo, fimNovo, inicioExistente, fimExistente)) {
      return false;
    }
  }

  return true;
}

app.get('/api/servicos', (req, res) => {
  resetarSeVirouMes();
  res.json(servicos);
});

app.post('/api/agendar', (req, res) => {
  resetarSeVirouMes();

  const { cliente, barbeiro, data, horario, pagamento, servico } = req.body;

  if (!cliente || !barbeiro || !data || !horario || !pagamento || !servico) {
    return res.status(400).json({ erro: 'Preencha todos os campos.' });
  }

  const servicoEscolhido = servicos[servico];
  if (!servicoEscolhido) {
    return res.status(400).json({ erro: 'Serviço inválido.' });
  }

  const dias = diferencaEmDias(data);
  if (dias < 0) {
    return res.status(400).json({ erro: 'Não é possível agendar para datas passadas.' });
  }
  if (dias > 1) {
    return res.status(400).json({ erro: 'Só é permitido agendar para hoje ou amanhã.' });
  }

  const inicioNovo = horarioParaMinutos(horario);
  const fimNovo = inicioNovo + servicoEscolhido.duracao;

  if (!estaNoExpediente(inicioNovo, fimNovo)) {
    return res.status(400).json({
      erro: 'Esse serviço não cabe nesse horário. Respeite o funcionamento de 09:00 às 19:00 e a pausa de 12:00 às 13:00.'
    });
  }

  let barbeiroFinal = barbeiro;

  if (barbeiro === 'qualquer') {
    const daniloLivre = barbeiroDisponivel('Danilo', data, horario, servicoEscolhido.duracao);
    const thiagoLivre = barbeiroDisponivel('Thiago', data, horario, servicoEscolhido.duracao);

    if (daniloLivre) {
      barbeiroFinal = 'Danilo';
    } else if (thiagoLivre) {
      barbeiroFinal = 'Thiago';
    } else {
      return res.status(400).json({ erro: 'Não há barbeiro disponível nesse horário.' });
    }
  } else {
    if (!barbeiroDisponivel(barbeiroFinal, data, horario, servicoEscolhido.duracao)) {
      return res.status(400).json({ erro: 'Esse horário já está ocupado para esse barbeiro.' });
    }
  }

  const novoAgendamento = {
    id: crypto.randomUUID(),
    cliente: cliente.trim(),
    barbeiro: barbeiroFinal,
    data,
    horario,
    horarioFim: minutosParaHorario(fimNovo),
    pagamento,
    servico: servicoEscolhido.nome,
    valor: servicoEscolhido.valor,
    duracao: servicoEscolhido.duracao,
    tipo: 'agendado'
  };

  agendamentos.push(novoAgendamento);

  return res.json({
    sucesso: true,
    mensagem: `Agendamento confirmado com ${barbeiroFinal} às ${horario}. Término às ${novoAgendamento.horarioFim}.`,
    agendamento: novoAgendamento
  });
});

app.post('/api/login', (req, res) => {
  resetarSeVirouMes();
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ erro: 'Informe usuário e senha.' });
  }

  const usuario = usuarios[String(username).toLowerCase()];
  if (!usuario || usuario.password !== password) {
    return res.status(401).json({ erro: 'Usuário ou senha incorretos.' });
  }

  const token = gerarToken();

  sessoes.set(token, {
    username: usuario.username,
    nome: usuario.nome,
    role: usuario.role
  });

  return res.json({
    token,
    nome: usuario.nome,
    role: usuario.role
  });
});

app.get('/api/agenda-barbeiro', autenticar, (req, res) => {
  resetarSeVirouMes();
  const { data } = req.query;
  let lista = [...agendamentos];

  if (data) {
    lista = lista.filter((item) => item.data === data);
  }

  lista.sort((a, b) => {
    if (a.data === b.data) return a.horario.localeCompare(b.horario);
    return a.data.localeCompare(b.data);
  });

  if (req.usuario.username === 'danilo') {
    return res.json({
      nome: 'Danilo',
      role: 'admin',
      agenda: lista
    });
  }

  return res.json({
    nome: 'Thiago',
    role: 'barber',
    agenda: lista.filter((item) => item.barbeiro === 'Thiago')
  });
});

app.get('/api/resumo-dia', autenticar, (req, res) => {
  resetarSeVirouMes();
  const hoje = new Date();
  const data = req.query.data || hoje.toISOString().slice(0, 10);
  const resumo = calcularResumoDia(data);

  if (req.usuario.username === 'thiago') {
    const agendaThiago = agendamentos.filter(
      (item) => item.data === data && item.barbeiro === 'Thiago'
    );

    return res.json({
      data,
      role: 'barber',
      totalAgendamentos: agendaThiago.length,
      totalDia: agendaThiago.reduce((acc, item) => acc + item.valor, 0)
    });
  }

  return res.json({
    data,
    role: 'admin',
    ...resumo
  });
});

app.get('/api/dashboard', autenticar, (req, res) => {
  resetarSeVirouMes();
  res.json({
    grafico: faturamentoPorBarbeiroParaGrafico(req.usuario),
    ultimosAtendimentos: ultimosAtendimentos(req.usuario)
  });
});

app.get('/api/lucros', autenticar, (req, res) => {
  const { totalGeral, totalDanilo, totalThiagoBruto, totalThiagoLiquido } =
    calcularLucros();

  if (req.usuario.username === 'danilo') {
    return res.json({
      nome: 'Danilo',
      role: 'admin',
      cards: [
        { titulo: 'Lucro Danilo', valor: totalDanilo },
        { titulo: 'Lucro Thiago', valor: totalThiagoBruto },
        { titulo: 'Repasse Thiago', valor: totalThiagoLiquido },
        { titulo: 'Lucro Geral', valor: totalGeral }
      ]
    });
  }

  return res.json({
    nome: 'Thiago',
    role: 'barber',
    cards: [{ titulo: 'Thiago', valor: totalThiagoLiquido }]
  });
});

app.post('/api/extras', autenticar, (req, res) => {
  resetarSeVirouMes();

  const { valor, descricao, pagamento } = req.body;
  const valorNumerico = Number(valor);

  if (!valor || Number.isNaN(valorNumerico) || valorNumerico <= 0) {
    return res.status(400).json({ erro: 'Informe um valor extra válido.' });
  }

  extras.push({
    id: crypto.randomUUID(),
    barbeiro: req.usuario.nome,
    valor: valorNumerico,
    descricao: descricao ? String(descricao).trim() : 'Atendimento sem agendamento',
    pagamento: pagamento || 'especie',
    data: new Date().toISOString(),
    tipo: 'extra'
  });

  return res.json({
    sucesso: true,
    mensagem: `Valor extra adicionado para ${req.usuario.nome}.`
  });
});

app.delete('/api/agendamento/:id', autenticar, (req, res) => {
  resetarSeVirouMes();

  const { id } = req.params;
  const index = agendamentos.findIndex((item) => item.id === id);

  if (index === -1) {
    return res.status(404).json({ erro: 'Agendamento não encontrado.' });
  }

  const agendamento = agendamentos[index];

  if (req.usuario.username !== 'danilo' && agendamento.barbeiro !== req.usuario.nome) {
    return res.status(403).json({ erro: 'Você não pode cancelar esse agendamento.' });
  }

  agendamentos.splice(index, 1);
  return res.json({ sucesso: true, mensagem: 'Agendamento cancelado com sucesso.' });
});

app.post('/api/logout', autenticar, (req, res) => {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
  if (token) {
    sessoes.delete(token);
  }
  res.json({ sucesso: true });
});

app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});