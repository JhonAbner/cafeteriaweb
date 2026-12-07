"use strict";

// ================================================
// Formulário de Contato — validação e feedback
// (Compartilhado entre Início e Sobre Nós)
// ================================================
document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("contato-form");
  const feedback = document.getElementById("form-feedback");
  const btnEnviar = document.getElementById("btn-enviar");

  if (!form || !feedback || !btnEnviar) return;

  form.addEventListener("submit", (e) => {
    e.preventDefault();

    const nome = document.getElementById("nome").value.trim();
    const email = document.getElementById("email").value.trim();
    const mensagem = document.getElementById("mensagem").value.trim();

    if (!nome || !email || !mensagem) {
      feedback.textContent = "⚠️ Por favor, preencha todos os campos.";
      feedback.style.color = "#c0392b";
      return;
    }

    // Simulação de envio (substituir por fetch para backend/contato.php)
    btnEnviar.disabled = true;
    btnEnviar.textContent = "Enviando...";

    setTimeout(() => {
      feedback.textContent = "✅ Mensagem enviada com sucesso! Em breve entraremos em contato.";
      feedback.style.color = "#27ae60";
      form.reset();
      btnEnviar.disabled = false;
      btnEnviar.textContent = "Enviar Mensagem";
    }, 1200);
  });
});
