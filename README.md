# Cafeteria Aroma (`cafeteriaweb`)

Estrutura organizada para front-end estático (HTML, CSS único e JavaScript) e futura integração com back-end em PHP e JavaScript.

## Estrutura de Pastas

```text
cafeteriaweb/
├── index.html                  # Página inicial (raiz para o XAMPP/Apache)
├── pages/                      # Páginas secundárias HTML
│   ├── cardapio.html
│   ├── reserva.html
│   └── sobre.html
├── assets/                     # Arquivos estáticos do front-end
│   ├── css/
│   │   └── style.css           # Arquivo CSS único compartilhado por todas as páginas
│   ├── js/                     # Scripts JavaScript separados por responsabilidade
│   │   ├── main.js             # Funcionalidades globais (formulário de contato)
│   │   ├── cardapio.js         # Filtro de categorias do cardápio
│   │   ├── reserva.js          # Validação e fluxo de reserva de mesas
│   │   └── sobre.js            # Animações e navegação da página Sobre Nós
│   └── img/                    # Imagens e ícones
├── backend/                    # Arquivos do back-end em PHP e SQL (ex: conexao.php, contato.php, reserva.php)
└── docs/                       # Documentos do projeto
```
