"use strict";

// ================================================
// Filtro de categorias do cardápio
// ================================================
document.addEventListener("DOMContentLoaded", () => {
  const botoes = document.querySelectorAll(".filtro-btn");
  const categorias = document.querySelectorAll(".categoria");

  if (!botoes.length || !categorias.length) return;

  botoes.forEach((botao) => {
    botao.addEventListener("click", () => {
      const filtro = botao.dataset.filtro;

      botoes.forEach((b) => {
        const ativo = b === botao;
        b.classList.toggle("ativo", ativo);
        b.setAttribute("aria-pressed", String(ativo));
      });

      categorias.forEach((cat) => {
        cat.hidden = !(filtro === "todos" || cat.dataset.categoria === filtro);
      });
    });
  });
});
