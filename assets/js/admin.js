"use strict";

const API_AUTH = "../backend/auth.php";
const API_RESERVA = "../backend/reserva.php";
const API_CONTATO = "../backend/contato.php";

const ROTULOS_STATUS = {
  pendente: "Pendente",
  aceita: "Aceita",
  recusada: "Recusada",
  cancelada: "Cancelada"
};

function mostrarMensagem(el, tipo, texto) {
  if (!el) return;
  el.className = "alerta-msg " + tipo;
  el.textContent = texto;
  el.hidden = !texto;
}

function formatarData(iso) {
  if (!iso || !iso.includes("-")) return iso || "";
  const [a, m, d] = iso.split("-");
  return d + "/" + m + "/" + a;
}

function formatarHoraCurta(hora) {
  return String(hora || "").slice(0, 5);
}

function formatarDataHora(timestamp) {
  if (!timestamp) return "";
  const [data, hora] = String(timestamp).split(" ");
  return formatarData(data) + (hora ? " às " + hora.slice(0, 5) : "");
}

function criarParInfo(rotulo, valor) {
  const p = document.createElement("p");
  const strong = document.createElement("strong");
  strong.textContent = rotulo + ": ";
  p.append(strong, document.createTextNode(valor || "—"));
  return p;
}

/* ================================================
   PÁGINA DE LOGIN ADMIN
================================================ */
const formLogin = document.getElementById("form-admin-login");

if (formLogin) {
  const inputEmail = document.getElementById("admin-email");
  const inputSenha = document.getElementById("admin-senha");
  const btnLogin = document.getElementById("btn-login");
  const loginFeedback = document.getElementById("login-feedback");

  (async () => {
    try {
      const resp = await fetch(API_AUTH + "?acao=status", { credentials: "same-origin" });
      const json = await resp.json();
      if (json.autenticado) {
        window.location.replace("admin-reservas.html");
      }
    } catch (_) {
      // Ignora erro silencioso de verificação inicial
    }
  })();

  formLogin.addEventListener("submit", async e => {
    e.preventDefault();
    mostrarMensagem(loginFeedback, "erro-msg", "");

    const email = inputEmail.value.trim();
    const senha = inputSenha.value;

    if (!email || !senha) {
      mostrarMensagem(loginFeedback, "erro-msg", "Preencha e-mail e senha.");
      return;
    }

    btnLogin.disabled = true;
    btnLogin.textContent = "Entrando...";

    try {
      const resp = await fetch(API_AUTH + "?acao=login", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, senha })
      });
      const json = await resp.json();

      if (!resp.ok || !json.sucesso) {
        throw new Error(json.erro || "Falha ao fazer login.");
      }

      window.location.href = "admin-reservas.html";
    } catch (err) {
      mostrarMensagem(loginFeedback, "erro-msg", err.message || "Não foi possível entrar.");
      btnLogin.disabled = false;
      btnLogin.textContent = "Entrar";
    }
  });
}

/* ================================================
   PAINEL DE RESERVAS E MENSAGENS ADMIN
================================================ */
const painelAdmin = document.getElementById("painel-admin");

if (painelAdmin) {
  const adminNomeEl = document.getElementById("admin-nome");
  const btnLogout = document.getElementById("btn-logout");
  const btnAtualizar = document.getElementById("btn-atualizar-admin");
  const adminFeedback = document.getElementById("admin-feedback");
  const listaReservas = document.getElementById("lista-admin-reservas");
  const listaMensagens = document.getElementById("lista-admin-mensagens");

  const statTotal = document.getElementById("stat-total");
  const statPendentes = document.getElementById("stat-pendentes");
  const statAceitas = document.getElementById("stat-aceitas");
  const statRecusadas = document.getElementById("stat-recusadas");

  const tabBotoes = document.querySelectorAll(".admin-tabs .filtro-btn");
  const abaReservas = document.getElementById("aba-reservas");
  const abaMensagens = document.getElementById("aba-mensagens");
  const filtroStatusBotoes = document.querySelectorAll(".admin-filtros .filtro-btn");

  const modalRecusa = document.getElementById("modal-recusa");
  const formRecusa = document.getElementById("form-recusa");
  const txtRecusaMensagem = document.getElementById("recusa-mensagem");
  const btnRecusaFechar = document.getElementById("modal-recusa-fechar");
  const btnRecusaCancelar = document.getElementById("modal-recusa-cancelar");
  const btnConfirmarRecusa = document.getElementById("btn-confirmar-recusa");

  let statusAtual = "";
  let reservaIdRecusa = null;

  async function verificarSessao() {
    const resp = await fetch(API_AUTH + "?acao=status", { credentials: "same-origin" });
    const json = await resp.json();
    if (!json.autenticado) {
      window.location.replace("admin-login.html");
      return false;
    }
    if (adminNomeEl && json.admin) {
      adminNomeEl.textContent = json.admin.nome;
    }
    painelAdmin.hidden = false;
    return true;
  }

  async function carregarResumoGeral() {
    const resp = await fetch(API_RESERVA + "?acao=admin_listar", { credentials: "same-origin" });
    if (resp.status === 401) {
      window.location.replace("admin-login.html");
      return;
    }
    const json = await resp.json();
    if (!json.sucesso) return;

    const todas = json.reservas || [];
    statTotal.textContent = String(todas.length);
    statPendentes.textContent = String(todas.filter(r => r.status === "pendente").length);
    statAceitas.textContent = String(todas.filter(r => r.status === "aceita").length);
    statRecusadas.textContent = String(todas.filter(r => r.status === "recusada").length);

    if (statusAtual === "") {
      renderizarReservas(todas);
    }
  }

  async function carregarReservas() {
    const query = statusAtual ? "&status=" + encodeURIComponent(statusAtual) : "";
    const resp = await fetch(API_RESERVA + "?acao=admin_listar" + query, { credentials: "same-origin" });

    if (resp.status === 401) {
      window.location.replace("admin-login.html");
      return;
    }

    const json = await resp.json();
    if (!resp.ok || !json.sucesso) {
      mostrarMensagem(adminFeedback, "erro-msg", json.erro || "Erro ao carregar reservas.");
      return;
    }

    renderizarReservas(json.reservas || []);
  }

  function renderizarReservas(reservas) {
    listaReservas.innerHTML = "";

    if (!reservas.length) {
      const vazio = document.createElement("p");
      vazio.className = "alerta-msg info-msg";
      vazio.textContent = "Nenhuma reserva encontrada para este filtro.";
      listaReservas.appendChild(vazio);
      return;
    }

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
        criarParInfo("E-mail", r.email_cliente),
        criarParInfo("WhatsApp", r.telefone_cliente),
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
        label.textContent = "Resposta enviada: ";
        respBox.append(label, document.createTextNode(r.mensagem_resposta));
        card.appendChild(respBox);
      }

      const acoes = document.createElement("div");
      acoes.className = "reserva-acoes";

      if (r.status === "pendente") {
        const btnAceitar = document.createElement("button");
        btnAceitar.type = "button";
        btnAceitar.className = "botao botao-sucesso botao-pequeno";
        btnAceitar.textContent = "Aceitar";
        btnAceitar.addEventListener("click", () => decidirReserva(r.id, "aceitar"));
        acoes.appendChild(btnAceitar);

        const btnRecusar = document.createElement("button");
        btnRecusar.type = "button";
        btnRecusar.className = "botao secundario botao-pequeno";
        btnRecusar.textContent = "Recusar";
        btnRecusar.addEventListener("click", () => abrirModalRecusa(r.id));
        acoes.appendChild(btnRecusar);
      }

      const btnExcluir = document.createElement("button");
      btnExcluir.type = "button";
      btnExcluir.className = "botao botao-perigo botao-pequeno";
      btnExcluir.textContent = "Excluir";
      btnExcluir.addEventListener("click", () => excluirReserva(r.id, r.codigo_acompanhamento));
      acoes.appendChild(btnExcluir);

      card.appendChild(acoes);
      listaReservas.appendChild(card);
    });
  }

  async function decidirReserva(id, decisao, mensagemResposta = "") {
    mostrarMensagem(adminFeedback, "info-msg", "");
    try {
      const resp = await fetch(API_RESERVA + "?acao=atualizar", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id,
          decisao,
          mensagem_resposta: mensagemResposta
        })
      });
      const json = await resp.json();
      if (!resp.ok || !json.sucesso) {
        throw new Error(json.erro || "Falha ao atualizar reserva.");
      }

      mostrarMensagem(
        adminFeedback,
        "sucesso-msg",
        decisao === "aceitar" ? "Reserva aceita com sucesso!" : "Reserva recusada e resposta registrada."
      );
      await Promise.all([carregarResumoGeral(), carregarReservas()]);
    } catch (err) {
      mostrarMensagem(adminFeedback, "erro-msg", err.message || "Erro na operação.");
    }
  }

  async function excluirReserva(id, codigo) {
    if (!window.confirm("Deseja excluir definitivamente a reserva " + codigo + "?")) return;

    try {
      const resp = await fetch(API_RESERVA + "?acao=excluir", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id })
      });
      const json = await resp.json();
      if (!resp.ok || !json.sucesso) {
        throw new Error(json.erro || "Erro ao excluir reserva.");
      }

      mostrarMensagem(adminFeedback, "sucesso-msg", "Reserva " + codigo + " excluída.");
      await Promise.all([carregarResumoGeral(), carregarReservas()]);
    } catch (err) {
      mostrarMensagem(adminFeedback, "erro-msg", err.message || "Erro ao excluir.");
    }
  }

  function abrirModalRecusa(id) {
    reservaIdRecusa = id;
    txtRecusaMensagem.value = "";
    modalRecusa.hidden = false;
    txtRecusaMensagem.focus();
  }

  function fecharModalRecusa() {
    reservaIdRecusa = null;
    modalRecusa.hidden = true;
  }

  if (btnRecusaFechar) btnRecusaFechar.addEventListener("click", fecharModalRecusa);
  if (btnRecusaCancelar) btnRecusaCancelar.addEventListener("click", fecharModalRecusa);
  if (modalRecusa) {
    modalRecusa.addEventListener("click", e => {
      if (e.target === modalRecusa) fecharModalRecusa();
    });
  }

  if (formRecusa) {
    formRecusa.addEventListener("submit", async e => {
      e.preventDefault();
      if (!reservaIdRecusa) return;
      const id = reservaIdRecusa;
      const msg = txtRecusaMensagem.value.trim();

      btnConfirmarRecusa.disabled = true;
      btnConfirmarRecusa.textContent = "Enviando...";
      await decidirReserva(id, "recusar", msg);
      btnConfirmarRecusa.disabled = false;
      btnConfirmarRecusa.textContent = "Confirmar recusa";
      fecharModalRecusa();
    });
  }

  /* Mensagens de contato */
  async function carregarMensagens() {
    const resp = await fetch(API_CONTATO + "?acao=admin_listar", { credentials: "same-origin" });
    if (resp.status === 401) {
      window.location.replace("admin-login.html");
      return;
    }

    const json = await resp.json();
    if (!resp.ok || !json.sucesso) {
      mostrarMensagem(adminFeedback, "erro-msg", json.erro || "Erro ao carregar mensagens.");
      return;
    }

    renderizarMensagens(json.mensagens || []);
  }

  function renderizarMensagens(mensagens) {
    listaMensagens.innerHTML = "";

    if (!mensagens.length) {
      const vazio = document.createElement("p");
      vazio.className = "alerta-msg info-msg";
      vazio.textContent = "Nenhuma mensagem de contato recebida até o momento.";
      listaMensagens.appendChild(vazio);
      return;
    }

    mensagens.forEach(m => {
      const card = document.createElement("article");
      card.className = "mensagem-card" + (Number(m.lida) === 1 ? " lida" : "");

      const topo = document.createElement("div");
      topo.className = "reserva-card-topo";

      const remetente = document.createElement("strong");
      remetente.textContent = m.nome + " (" + m.email + ")";

      const badge = document.createElement("span");
      badge.className = "status-badge " + (Number(m.lida) === 1 ? "status-cancelada" : "status-pendente");
      badge.textContent = Number(m.lida) === 1 ? "Lida" : "Nova";

      topo.append(remetente, badge);

      const dataEnvio = document.createElement("p");
      dataEnvio.style.fontSize = "0.85rem";
      dataEnvio.style.color = "var(--mocha)";
      dataEnvio.textContent = "Recebida em: " + formatarDataHora(m.criado_em);

      const texto = document.createElement("p");
      texto.className = "mensagem-texto";
      texto.textContent = m.mensagem;

      const acoes = document.createElement("div");
      acoes.className = "reserva-acoes";

      if (Number(m.lida) !== 1) {
        const btnLida = document.createElement("button");
        btnLida.type = "button";
        btnLida.className = "botao botao-sucesso botao-pequeno";
        btnLida.textContent = "Marcar como lida";
        btnLida.addEventListener("click", async () => {
          await fetch(API_CONTATO + "?acao=marcar_lida", {
            method: "POST",
            credentials: "same-origin",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id: m.id })
          });
          await carregarMensagens();
        });
        acoes.appendChild(btnLida);
      }

      const btnExcluirMsg = document.createElement("button");
      btnExcluirMsg.type = "button";
      btnExcluirMsg.className = "botao botao-perigo botao-pequeno";
      btnExcluirMsg.textContent = "Excluir";
      btnExcluirMsg.addEventListener("click", async () => {
        if (!window.confirm("Deseja excluir esta mensagem?")) return;
        await fetch(API_CONTATO + "?acao=excluir", {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: m.id })
        });
        await carregarMensagens();
      });
      acoes.appendChild(btnExcluirMsg);

      card.append(topo, dataEnvio, texto, acoes);
      listaMensagens.appendChild(card);
    });
  }

  /* Eventos de abas, filtros, atualizar e logout */
  tabBotoes.forEach(btn => {
    btn.addEventListener("click", () => {
      const tab = btn.dataset.tab;
      tabBotoes.forEach(b => {
        const ativo = b === btn;
        b.classList.toggle("ativo", ativo);
        b.setAttribute("aria-selected", String(ativo));
      });
      abaReservas.hidden = tab !== "reservas";
      abaMensagens.hidden = tab !== "mensagens";
      if (tab === "mensagens") {
        carregarMensagens();
      } else {
        carregarReservas();
      }
    });
  });

  filtroStatusBotoes.forEach(btn => {
    btn.addEventListener("click", () => {
      statusAtual = btn.dataset.status || "";
      filtroStatusBotoes.forEach(b => b.classList.toggle("ativo", b === btn));
      carregarReservas();
    });
  });

  btnAtualizar.addEventListener("click", async () => {
    mostrarMensagem(adminFeedback, "info-msg", "");
    await Promise.all([carregarResumoGeral(), carregarReservas(), carregarMensagens()]);
  });

  let sessaoEncerrada = false;

  async function encerrarSessaoAdmin() {
    if (sessaoEncerrada) return;
    sessaoEncerrada = true;
    await fetch(API_AUTH + "?acao=logout", {
      method: "POST",
      credentials: "same-origin",
      keepalive: true
    });
  }

  function encerrarSessaoBeacon() {
    if (sessaoEncerrada) return;
    sessaoEncerrada = true;
    if (navigator.sendBeacon) {
      navigator.sendBeacon(API_AUTH + "?acao=logout");
    } else {
      fetch(API_AUTH + "?acao=logout", {
        method: "POST",
        credentials: "same-origin",
        keepalive: true
      });
    }
  }

  document.querySelectorAll("a[href]").forEach(link => {
    link.addEventListener("click", async e => {
      const href = link.getAttribute("href");
      if (!href || href.startsWith("#")) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || link.target === "_blank") {
        encerrarSessaoBeacon();
        return;
      }
      e.preventDefault();
      try {
        await encerrarSessaoAdmin();
      } finally {
        window.location.href = link.href;
      }
    });
  });

  window.addEventListener("pagehide", () => {
    encerrarSessaoBeacon();
  });

  btnLogout.addEventListener("click", async () => {
    await encerrarSessaoAdmin();
    window.location.replace("admin-login.html");
  });

  (async () => {
    const ok = await verificarSessao();
    if (ok) {
      await Promise.all([carregarResumoGeral(), carregarReservas(), carregarMensagens()]);
    }
  })();
}
