# Cafeteria Aroma (`cafeteriaweb`)

Sistema web para cafeteria com front-end estático (HTML, CSS único e JavaScript) integrado a back-end em PHP e banco de dados MySQL (`cafeteria_aroma`).

## Estrutura de Pastas

```text
cafeteriaweb/
├── index.html                  # Página inicial (raiz para o XAMPP/Apache)
├── pages/                      # Páginas secundárias HTML
│   ├── cardapio.html
│   ├── reserva.html            # Solicitação, consulta, edição e cancelamento de reservas
│   ├── sobre.html
│   ├── admin-login.html        # Login do administrador
│   └── admin-reservas.html     # Painel administrativo (reservas e mensagens)
├── assets/                     # Arquivos estáticos do front-end
│   ├── css/
│   │   └── style.css           # Arquivo CSS único compartilhado por todas as páginas
│   ├── js/                     # Scripts JavaScript separados por responsabilidade
│   │   ├── main.js             # Formulário de contato ligado ao backend/contato.php
│   │   ├── cardapio.js         # Filtro de categorias do cardápio
│   │   ├── reserva.js          # Validação e CRUD de reservas no MySQL
│   │   ├── sobre.js            # Animações e navegação da página Sobre Nós
│   │   └── admin.js            # Autenticação e painel do administrador
│   └── img/                    # Imagens e ícones
├── backend/                    # Back-end em PHP (PDO + Sessão)
│   ├── conexao.php             # Conexão PDO com o banco cafeteria_aroma
│   ├── auth.php                # Login, logout e verificação de sessão admin
│   ├── reserva.php             # CRUD e decisões (aceitar/recusar) de reservas
│   └── contato.php             # Registro e gestão de mensagens de contato
├── database/
│   └── cafeteria_aroma.sql     # Criação do banco, tabelas e admin inicial
└── docs/                       # Documentos do projeto
```
