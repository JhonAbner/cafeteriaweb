<?php
declare(strict_types=1);

require_once __DIR__ . '/auth.php';

$method = $_SERVER['REQUEST_METHOD'];
$input = json_decode(file_get_contents('php://input'), true);
$dados = is_array($input) ? $input : $_POST;
$acao = $_GET['acao'] ?? $dados['acao'] ?? '';

// CREATE: salvar mensagem enviada pelo formulário de contato
if ($method === 'POST' && ($acao === '' || $acao === 'enviar')) {
    $nome = trim((string) ($dados['nome'] ?? ''));
    $email = trim((string) ($dados['email'] ?? ''));
    $mensagem = trim((string) ($dados['mensagem'] ?? ''));

    if ($nome === '' || $email === '' || $mensagem === '') {
        enviar_json(400, [
            'sucesso' => false,
            'erro' => 'Por favor, preencha todos os campos.'
        ]);
    }

    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        enviar_json(400, [
            'sucesso' => false,
            'erro' => 'Informe um e-mail válido.'
        ]);
    }

    $stmt = $pdo->prepare(
        'INSERT INTO mensagens_contato (nome, email, mensagem) VALUES (:nome, :email, :mensagem)'
    );
    $stmt->execute([
        'nome' => $nome,
        'email' => $email,
        'mensagem' => $mensagem,
    ]);

    enviar_json(201, [
        'sucesso' => true,
        'id' => (int) $pdo->lastInsertId(),
        'mensagem' => 'Mensagem enviada com sucesso! Em breve entraremos em contato.'
    ]);
}

// READ (admin): listar mensagens de contato
if ($method === 'GET' && $acao === 'admin_listar') {
    exigir_admin();
    $stmt = $pdo->query(
        'SELECT id, nome, email, mensagem, lida, criado_em
         FROM mensagens_contato
         ORDER BY lida ASC, criado_em DESC, id DESC'
    );
    enviar_json(200, ['sucesso' => true, 'mensagens' => $stmt->fetchAll()]);
}

// UPDATE (admin): marcar mensagem como lida
if ($method === 'POST' && $acao === 'marcar_lida') {
    exigir_admin();
    $id = (int) ($dados['id'] ?? 0);
    if ($id <= 0) {
        enviar_json(400, ['sucesso' => false, 'erro' => 'ID inválido.']);
    }

    $stmt = $pdo->prepare('UPDATE mensagens_contato SET lida = 1 WHERE id = :id');
    $stmt->execute(['id' => $id]);
    enviar_json(200, ['sucesso' => true]);
}

// DELETE (admin): excluir mensagem
if ($method === 'POST' && $acao === 'excluir') {
    exigir_admin();
    $id = (int) ($dados['id'] ?? 0);
    if ($id <= 0) {
        enviar_json(400, ['sucesso' => false, 'erro' => 'ID inválido.']);
    }

    $stmt = $pdo->prepare('DELETE FROM mensagens_contato WHERE id = :id');
    $stmt->execute(['id' => $id]);
    enviar_json(200, ['sucesso' => true]);
}

enviar_json(405, ['sucesso' => false, 'erro' => 'Método ou ação não suportada.']);
