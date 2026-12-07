"use strict";

// ================================================
// Animação de entrada dos cards ao rolar a página
// ================================================
document.body.classList.add("animar-scroll");

function animarAoRolar() {
  const elementos = document.querySelectorAll(".card, .membro, .contato-item, .horario-linha");

  elementos.forEach((el) => {
    const topo = el.getBoundingClientRect().top;
    const alturaJanela = window.innerHeight;

    if (topo < alturaJanela - 60) {
      el.classList.add("visivel");
    }
  });
}

window.addEventListener("scroll", animarAoRolar);
window.addEventListener("load", animarAoRolar);
animarAoRolar();

// ================================================
// Destaque no link ativo da navbar ao rolar
// ================================================
const secoes = document.querySelectorAll("section[id]");
const linksNav = document.querySelectorAll(".topo nav a");

window.addEventListener("scroll", () => {
  let atual = "";

  secoes.forEach((secao) => {
    const topo = secao.offsetTop - 80;
    if (window.scrollY >= topo) {
      atual = secao.getAttribute("id");
    }
  });

  if (!atual) return;

  linksNav.forEach((link) => {
    const href = link.getAttribute("href");
    if (href && href.startsWith("#")) {
      if (href === "#" + atual) {
        link.setAttribute("aria-current", "page");
      } else {
        link.removeAttribute("aria-current");
      }
    }
  });
});
