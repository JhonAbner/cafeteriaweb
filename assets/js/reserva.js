"use strict";

/* ===== Configurações (ajuste aqui) ===== */
const CONFIG = {
  whatsapp: "5573900000000",   // DDI + DDD + número da cafeteria
  antecedenciaMinutos: 60,     // antecedência mínima para reservar
  apiReserva: "../backend/reserva.php",
  // 0 = domingo ... 6 = sábado
  horarios: {
    0: { abre: "08:00", fecha: "14:00" },
    1: { abre: "07:00", fecha: "19:00" },
    2: { abre: "07:00", fecha: "19:00" },
    3: { abre: "07:00", fecha: "19:00" },
    4: { abre: "07:00", fecha: "19:00" },
    5: { abre: "07:00", fecha: "19:00" },
    6: { abre: "08:00", fecha: "14:00" }
  }
};

/* ===== Elementos ===== */
const form = document.getElementById("form-reserva");
const btnSolicitar = document.getElementById("btn-solicitar-reserva");
const erroGeralReserva = document.getElementById("erro-geral-reserva");
const confirmacao = document.getElementById("confirmacao");
const codigoGerado = document.getElementById("codigo-gerado");
const resumo = document.getElementById("resumo");
const linkWhatsapp = document.getElementById("link-whatsapp");
const btnNova = document.getElementById("nova-reserva");

const campos = {
  nome: document.getElementById("nome"),
  email: document.getElementById("email"),
  telefone: document.getElementById("telefone"),
  data: document.getElementById("data"),
  hora: document.getElementById("hora"),
  pessoas: document.getElementById("pessoas"),
  obs: document.getElementById("obs")
};

/* Elementos da Consulta */
const formConsulta = document.getElementById("form-consulta");
const inputBusca = document.getElementById("busca-termo");
const btnConsultar = document.getElementById("btn-consultar");
const consultaFeedback = document.getElementById("consulta-feedback");
const resultadosConsulta = document.getElementById("resultados-consulta");
let ultimoTermoConsultado = "";

/* ===== Utilitários ===== */
function dataLocalISO(d) {
  const p = n => String(n).padStart(2, "0");
  return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
}

function paraMinutos(hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

function formatarData(iso) {
  if (!iso || !iso.includes("-")) return iso || "";
  const [a, m, d] = iso.split("-");
  return d + "/" + m + "/" + a;
}

function formatarHoraCurta(hora) {
  return String(hora || "").slice(0, 5);
}

function diaDaSemana(iso) {
  const [a, m, d] = iso.split("-").map(Number);
  return new Date(a, m - 1, d).getDay();
}

function validarHorarioReserva(dataIso, horaStr) {
  if (!dataIso || !horaStr) return "Escolha a data e o horário.";
  if (dataIso < dataLocalISO(new Date())) return "Escolha hoje ou uma data futura.";

  const h = CONFIG.horarios[diaDaSemana(dataIso)];
  const min = paraMinutos(horaStr);
  if (min < paraMinutos(h.abre) || min > paraMinutos(h.fecha)) {
    return "Neste dia atendemos das " + h.abre.replace(":", "h") + " às " + h.fecha.replace(":", "h") + ".";
  }

  const [a, m, d] = dataIso.split("-").map(Number);
  const [hh, mm] = horaStr.split(":").map(Number);
  const limite = Date.now() + CONFIG.antecedenciaMinutos * 60000;
  if (new Date(a, m - 1, d, hh, mm).getTime() < limite) {
    return "Reserve com pelo menos " + CONFIG.antecedenciaMinutos + " minutos de antecedência.";
  }
  return "";
}

function mostrarAlerta(el, tipo, texto) {
  if (!el) return;
  el.className = "alerta-msg " + tipo;
  el.textContent = texto;
  el.hidden = !texto;
}

/* ===== Máscara do telefone: (99) 99999-9999 ===== */
campos.telefone.addEventListener("input", () => {
  const n = campos.telefone.value.replace(/\D/g, "").slice(0, 11);
  let t = n;
  if (n.length > 10) t = "(" + n.slice(0, 2) + ") " + n.slice(2, 7) + "-" + n.slice(7);
  else if (n.length > 6) t = "(" + n.slice(0, 2) + ") " + n.slice(2, 6) + "-" + n.slice(6);
  else if (n.length > 2) t = "(" + n.slice(0, 2) + ") " + n.slice(2);
  else if (n.length > 0) t = "(" + n;
  campos.telefone.value = t;
});

/* ===== Data mínima = hoje ===== */
campos.data.min = dataLocalISO(new Date());

/* ===== Validações: retornam mensagem de erro ou "" ===== */
const validadores = {
  nome() {
    const v = campos.nome.value.trim();
    if (!v) return "Informe seu nome.";
    if (v.length < 3 || !v.includes(" ")) return "Digite nome e sobrenome.";
    return "";
  },
  email() {
    const v = campos.email.value.trim();
    if (!v) return "Informe seu e-mail.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return "Digite um e-mail válido, como voce@email.com.";
    return "";
  },
  telefone() {
    const n = campos.telefone.value.replace(/\D/g, "");
    if (!n) return "Informe seu WhatsApp.";
    if (n.length < 10 || n.length > 11) return "Digite o DDD e o número, como (73) 91234-5678.";
    if (n.length === 11 && n[2] !== "9") return "Celulares com 11 dígitos começam com 9 depois do DDD.";
    return "";
  },
  data() {
    const v = campos.data.value;
    if (!v) return "Escolha a data da reserva.";
    if (v < dataLocalISO(new Date())) return "Escolha hoje ou uma data futura.";
    return "";
  },
  hora() {
    const v = campos.hora.value;
    if (!v) return "Escolha o horário.";
    if (!campos.data.value || validadores.data()) return "";
    return validarHorarioReserva(campos.data.value, v);
  },
  pessoas() {
    return campos.pessoas.value ? "" : "Escolha o número de pessoas.";
  }
};

function validarCampo(nome) {
  const msg = validadores[nome]();
  const campo = campos[nome];
  document.getElementById("erro-" + nome).textContent = msg;
  campo.classList.toggle("invalido", Boolean(msg));
  campo.setAttribute("aria-invalid", msg ? "true" : "false");
  campo.setAttribute("aria-describedby", "erro-" + nome);
  return !msg;
}

/* Valida ao sair do campo e revalida enquanto corrige */
Object.keys(validadores).forEach(nome => {
  campos[nome].addEventListener("blur", () => validarCampo(nome));
  campos[nome].addEventListener("input", () => {
    if (campos[nome].classList.contains("invalido")) validarCampo(nome);
  });
});

campos.data.addEventListener("change", () => {
  validarCampo("data");
  if (campos.hora.value) validarCampo("hora");
});

/* ===== Envio para o banco de dados (CREATE) ===== */
form.addEventListener("submit", async evento => {
  evento.preventDefault();
  mostrarAlerta(erroGeralReserva, "erro-msg", "");

  const resultados = Object.keys(validadores).map(validarCampo);
  if (resultados.includes(false)) {
    const primeiro = Object.keys(validadores).find(n => campos[n].classList.contains("invalido"));
    campos[primeiro].focus();
    return;
  }

  const payload = {
    acao: "criar",
    nome: campos.nome.value.trim(),
    email: campos.email.value.trim(),
    telefone: campos.telefone.value,
    data: campos.data.value,
    hora: campos.hora.value,
    pessoas: campos.pessoas.value,
    obs: campos.obs.value.trim()
  };

  btnSolicitar.disabled = true;
  btnSolicitar.textContent = "Registrando reserva...";

  try {
    const resp = await fetch(CONFIG.apiReserva, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    const json = await resp.json();
    if (!resp.ok || !json.sucesso) {
      throw new Error(json.erro || "Não foi possível registrar a reserva.");
    }

    const dadosConfirmacao = {
      codigo: json.codigo,
      nome: payload.nome,
      email: payload.email,
      telefone: payload.telefone,
      data: formatarData(payload.data),
      hora: payload.hora,
      pessoas: payload.pessoas === "9+" ? "9 ou mais" : payload.pessoas,
      obs: payload.obs
    };

    if (inputBusca && json.codigo) {
      inputBusca.value = json.codigo;
    }

    mostrarConfirmacao(dadosConfirmacao);
  } catch (err) {
    mostrarAlerta(
      erroGeralReserva,
      "erro-msg",
      err.message || "Erro ao conectar ao servidor. Verifique se o Apache e o MySQL estão ativos."
    );
  } finally {
    btnSolicitar.disabled = false;
    btnSolicitar.textContent = "Solicitar reserva";
  }
});

function mostrarConfirmacao(d) {
  if (codigoGerado) {
    codigoGerado.textContent = d.codigo || "—";
  }

  const linhas = [
    ["Código", d.codigo],
    ["Nome", d.nome],
    ["E-mail", d.email],
    ["WhatsApp", d.telefone],
    ["Data", d.data],
    ["Horário", d.hora],
    ["Pessoas", d.pessoas],
    ["Status", "Pendente de confirmação"]
  ];
  if (d.obs) linhas.push(["Observações", d.obs]);

  resumo.innerHTML = "";
  linhas.forEach(([rotulo, valor]) => {
    const bloco = document.createElement("div");
    const dt = document.createElement("dt");
    const dd = document.createElement("dd");
    dt.textContent = rotulo;
    dd.textContent = valor;
    bloco.append(dt, dd);
    resumo.appendChild(bloco);
  });

  const texto =
    "Olá! Gostaria de reservar uma mesa.\n" +
    "Código: " + d.codigo + "\n" +
    "Nome: " + d.nome + "\n" +
    "Data: " + d.data + " às " + d.hora + "\n" +
    "Pessoas: " + d.pessoas + "\n" +
    "WhatsApp: " + d.telefone + "\n" +
    "E-mail: " + d.email +
    (d.obs ? "\nObservações: " + d.obs : "");
  linkWhatsapp.href = "https://wa.me/" + CONFIG.whatsapp + "?text=" + encodeURIComponent(texto);

  form.hidden = true;
  confirmacao.hidden = false;
  confirmacao.focus();
}

btnNova.addEventListener("click", () => {
  form.reset();
  mostrarAlerta(erroGeralReserva, "erro-msg", "");
  Object.keys(validadores).forEach(nome => {
    campos[nome].classList.remove("invalido");
    campos[nome].removeAttribute("aria-invalid");
    document.getElementById("erro-" + nome).textContent = "";
  });
  confirmacao.hidden = true;
  form.hidden = false;
  if (typeof fecharModalConfirmacao === "function") fecharModalConfirmacao();
  campos.nome.focus();
});

/* ===== Consultar, Editar e Cancelar Reserva (READ & UPDATE) ===== */
const ROTULOS_STATUS = {
  pendente: "Pendente",
  aceita: "Aceita",
  recusada: "Recusada",
  cancelada: "Cancelada"
};

async function consultarReservas(termo) {
  const limpo = termo.trim();
  if (!limpo) {
    mostrarAlerta(consultaFeedback, "erro-msg", "Digite o código de acompanhamento ou e-mail.");
    resultadosConsulta.innerHTML = "";
    return;
  }

  ultimoTermoConsultado = limpo;
  const param = limpo.includes("@")
    ? "email=" + encodeURIComponent(limpo)
    : "codigo=" + encodeURIComponent(limpo.toUpperCase());

  if (btnConsultar) {
    btnConsultar.disabled = true;
    btnConsultar.textContent = "Buscando...";
  }
  mostrarAlerta(consultaFeedback, "info-msg", "");

  try {
    const resp = await fetch(CONFIG.apiReserva + "?" + param);
    const json = await resp.json();

    if (!resp.ok || !json.sucesso) {
      throw new Error(json.erro || "Erro ao consultar reservas.");
    }

    renderizarResultadosConsulta(json.reservas || []);
  } catch (err) {
    resultadosConsulta.innerHTML = "";
    mostrarAlerta(consultaFeedback, "erro-msg", err.message || "Erro ao buscar reserva.");
  } finally {
    if (btnConsultar) {
      btnConsultar.disabled = false;
      btnConsultar.textContent = "Consultar reserva";
    }
  }
}

function criarParInfo(rotulo, valor) {
  const p = document.createElement("p");
  const strong = document.createElement("strong");
  strong.textContent = rotulo + ": ";
  p.append(strong, document.createTextNode(valor));
  return p;
}

function criarFormularioEdicao(reserva, card) {
  const wrapper = document.createElement("form");
  wrapper.className = "edicao-inline";
  wrapper.hidden = true;

  const linha = document.createElement("div");
  linha.className = "linha tres";

  // Data
  const cData = document.createElement("div");
  cData.className = "campo";
  const lData = document.createElement("label");
  lData.textContent = "Nova data";
  const iData = document.createElement("input");
  iData.type = "date";
  iData.min = dataLocalISO(new Date());
  iData.value = reserva.data_reserva;
  iData.required = true;
  cData.append(lData, iData);

  // Hora
  const cHora = document.createElement("div");
  cHora.className = "campo";
  const lHora = document.createElement("label");
  lHora.textContent = "Novo horário";
  const iHora = document.createElement("input");
  iHora.type = "time";
  iHora.step = "900";
  iHora.value = formatarHoraCurta(reserva.hora_reserva);
  iHora.required = true;
  cHora.append(lHora, iHora);

  // Pessoas
  const cPessoas = document.createElement("div");
  cPessoas.className = "campo";
  const lPessoas = document.createElement("label");
  lPessoas.textContent = "Pessoas";
  const sPessoas = document.createElement("select");
  ["1", "2", "3", "4", "5", "6", "7", "8", "9+"].forEach(op => {
    const opt = document.createElement("option");
    opt.value = op;
    opt.textContent = op === "9+" ? "9 ou mais" : op + (op === "1" ? " pessoa" : " pessoas");
    if (String(reserva.quantidade_pessoas) === op) opt.selected = true;
    sPessoas.appendChild(opt);
  });
  cPessoas.append(lPessoas, sPessoas);

  linha.append(cData, cHora, cPessoas);

  // Observações
  const cObs = document.createElement("div");
  cObs.className = "campo";
  const lObs = document.createElement("label");
  lObs.textContent = "Observações";
  const tObs = document.createElement("textarea");
  tObs.rows = 2;
  tObs.maxLength = 200;
  tObs.value = reserva.observacoes || "";
  cObs.append(lObs, tObs);

  const erroEdicao = document.createElement("p");
  erroEdicao.className = "erro";

  const acoesEdicao = document.createElement("div");
  acoesEdicao.className = "reserva-acoes";

  const btnSalvar = document.createElement("button");
  btnSalvar.type = "submit";
  btnSalvar.className = "botao botao-pequeno";
  btnSalvar.textContent = "Salvar alterações";

  const btnCancelarEdicao = document.createElement("button");
  btnCancelarEdicao.type = "button";
  btnCancelarEdicao.className = "botao secundario botao-pequeno";
  btnCancelarEdicao.textContent = "Fechar";
  btnCancelarEdicao.addEventListener("click", () => {
    wrapper.hidden = true;
    erroEdicao.textContent = "";
  });

  acoesEdicao.append(btnSalvar, btnCancelarEdicao);
  wrapper.append(linha, cObs, erroEdicao, acoesEdicao);

  wrapper.addEventListener("submit", async e => {
    e.preventDefault();
    const erroHorario = validarHorarioReserva(iData.value, iHora.value);
    if (erroHorario) {
      erroEdicao.textContent = erroHorario;
      return;
    }

    btnSalvar.disabled = true;
    btnSalvar.textContent = "Salvando...";
    erroEdicao.textContent = "";

    try {
      const resp = await fetch(CONFIG.apiReserva + "?acao=atualizar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: reserva.id,
          data: iData.value,
          hora: iHora.value,
          pessoas: sPessoas.value,
          obs: tObs.value.trim()
        })
      });
      const json = await resp.json();
      if (!resp.ok || !json.sucesso) {
        throw new Error(json.erro || "Não foi possível atualizar a reserva.");
      }

      mostrarAlerta(
        consultaFeedback,
        "sucesso-msg",
        "Reserva atualizada! Ela voltou para análise (status pendente)."
      );
      await consultarReservas(ultimoTermoConsultado);
    } catch (err) {
      erroEdicao.textContent = err.message || "Erro ao salvar alterações.";
    } finally {
      btnSalvar.disabled = false;
      btnSalvar.textContent = "Salvar alterações";
    }
  });

  card.appendChild(wrapper);
  return wrapper;
}

function renderizarResultadosConsulta(reservas) {
  resultadosConsulta.innerHTML = "";

  if (!reservas.length) {
    mostrarAlerta(consultaFeedback, "info-msg", "Nenhuma reserva encontrada para os dados informados.");
    return;
  }

  mostrarAlerta(consultaFeedback, "info-msg", "");

  reservas.forEach(r => {
    const card = document.createElement("article");
    card.className = "reserva-card";

    const topo = document.createElement("div");
    topo.className = "reserva-card-topo";

    const codigoEl = document.createElement("span");
    codigoEl.className = "codigo-tag";
    codigoEl.textContent = r.codigo_acompanhamento;

    const badge = document.createElement("span");
    badge.className = "status-badge status-" + r.status;
    badge.textContent = ROTULOS_STATUS[r.status] || r.status;

    topo.append(codigoEl, badge);

    const detalhes = document.createElement("div");
    detalhes.className = "reserva-detalhes";
    detalhes.append(
      criarParInfo("Cliente", r.nome_cliente),
      criarParInfo("Data", formatarData(r.data_reserva)),
      criarParInfo("Horário", formatarHoraCurta(r.hora_reserva)),
      criarParInfo("Pessoas", r.quantidade_pessoas === "9+" ? "9 ou mais" : r.quantidade_pessoas)
    );
    if (r.observacoes) {
      detalhes.append(criarParInfo("Observações", r.observacoes));
    }

    card.append(topo, detalhes);

    if (r.mensagem_resposta) {
      const respBox = document.createElement("div");
      respBox.className = "reserva-resposta";
      const label = document.createElement("strong");
      label.textContent = "Resposta da cafeteria: ";
      respBox.append(label, document.createTextNode(r.mensagem_resposta));
      card.appendChild(respBox);
    }

    if (r.status === "pendente" || r.status === "aceita") {
      const formEdicao = criarFormularioEdicao(r, card);

      const acoes = document.createElement("div");
      acoes.className = "reserva-acoes";

      const btnEditar = document.createElement("button");
      btnEditar.type = "button";
      btnEditar.className = "botao secundario botao-pequeno";
      btnEditar.textContent = "Editar data/horário";
      btnEditar.addEventListener("click", () => {
        formEdicao.hidden = !formEdicao.hidden;
      });

      const btnCancelar = document.createElement("button");
      btnCancelar.type = "button";
      btnCancelar.className = "botao botao-perigo botao-pequeno";
      btnCancelar.textContent = "Cancelar reserva";
      btnCancelar.addEventListener("click", async () => {
        if (!window.confirm("Tem certeza que deseja cancelar esta reserva?")) return;
        btnCancelar.disabled = true;
        try {
          const resp = await fetch(CONFIG.apiReserva + "?acao=atualizar", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id: r.id, cancelar: true })
          });
          const json = await resp.json();
          if (!resp.ok || !json.sucesso) {
            throw new Error(json.erro || "Erro ao cancelar reserva.");
          }
          mostrarAlerta(consultaFeedback, "sucesso-msg", "Reserva cancelada com sucesso.");
          await consultarReservas(ultimoTermoConsultado);
        } catch (err) {
          mostrarAlerta(consultaFeedback, "erro-msg", err.message || "Erro ao cancelar.");
          btnCancelar.disabled = false;
        }
      });

      acoes.append(btnEditar, btnCancelar);
      card.appendChild(acoes);
    }

    resultadosConsulta.appendChild(card);
  });
}

if (formConsulta) {
  formConsulta.addEventListener("submit", e => {
    e.preventDefault();
    consultarReservas(inputBusca.value);
  });
}

/* ===== Janela de confirmação de reserva ===== */
const modalConfirmacao = document.getElementById("modal-confirmacao");
const btnFecharModal = document.getElementById("modal-btn-fechar");
const btnOkModal = document.getElementById("modal-btn-ok");

function abrirModalConfirmacao() {
  if (!modalConfirmacao) return;
  modalConfirmacao.hidden = false;
  if (btnOkModal) btnOkModal.focus();
  document.addEventListener("keydown", fecharModalPorTeclado);
}

function fecharModalConfirmacao() {
  if (!modalConfirmacao) return;
  modalConfirmacao.hidden = true;
  document.removeEventListener("keydown", fecharModalPorTeclado);
}

function fecharModalPorTeclado(e) {
  if (e.key === "Escape") {
    fecharModalConfirmacao();
  }
}

if (linkWhatsapp) {
  linkWhatsapp.addEventListener("click", () => {
    abrirModalConfirmacao();
  });
}

if (btnFecharModal) {
  btnFecharModal.addEventListener("click", fecharModalConfirmacao);
}

if (btnOkModal) {
  btnOkModal.addEventListener("click", fecharModalConfirmacao);
}

if (modalConfirmacao) {
  modalConfirmacao.addEventListener("click", e => {
    if (e.target === modalConfirmacao) {
      fecharModalConfirmacao();
    }
  });
}
