"use strict";

// ================================================
// Formulário de Contato — envio ao back-end PHP
// (Compartilhado entre Início e Sobre Nós)
// ================================================
document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("contato-form");
  const feedback = document.getElementById("form-feedback");
  const btnEnviar = document.getElementById("btn-enviar");

  if (!form || !feedback || !btnEnviar) return;

  const endpointContato = window.location.pathname.includes("/pages/")
    ? "../backend/contato.php"
    : "backend/contato.php";

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const nome = document.getElementById("nome").value.trim();
    const email = document.getElementById("email").value.trim();
    const mensagem = document.getElementById("mensagem").value.trim();

    if (!nome || !email || !mensagem) {
      feedback.textContent = "⚠️ Por favor, preencha todos os campos.";
      feedback.style.color = "#c0392b";
      return;
    }

    btnEnviar.disabled = true;
    btnEnviar.textContent = "Enviando...";
    feedback.textContent = "";

    try {
      const resp = await fetch(endpointContato, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ acao: "enviar", nome, email, mensagem })
      });
      const json = await resp.json();

      if (!resp.ok || !json.sucesso) {
        throw new Error(json.erro || "Não foi possível enviar sua mensagem.");
      }

      feedback.textContent = "✅ " + (json.mensagem || "Mensagem enviada com sucesso! Em breve entraremos em contato.");
      feedback.style.color = "#27ae60";
      form.reset();
    } catch (err) {
      feedback.textContent = "⚠️ " + (err.message || "Erro ao conectar ao servidor.");
      feedback.style.color = "#c0392b";
    } finally {
      btnEnviar.disabled = false;
      btnEnviar.textContent = "Enviar Mensagem";
    }
  });
});
