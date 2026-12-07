<?php
declare(strict_types=1);

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

require_once __DIR__ . '/conexao.php';

function enviar_json(int $statusCode, array $payload): void
{
    http_response_code($statusCode);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($payload, JSON_UNESCAPED_UNICODE);
    exit;
}

function exigir_admin(): int
{
    if (empty($_SESSION['admin_id'])) {
        enviar_json(401, [
            'sucesso' => false,
            'erro' => 'Acesso não autorizado. Faça login como administrador.'
        ]);
    }
    return (int) $_SESSION['admin_id'];
}

$acao = $_GET['acao'] ?? $_POST['acao'] ?? '';

if ($_SERVER['REQUEST_METHOD'] === 'POST' && $acao === 'login') {
    $input = json_decode(file_get_contents('php://input'), true);
    $dados = is_array($input) ? $input : $_POST;

    $email = trim((string) ($dados['email'] ?? ''));
    $senha = (string) ($dados['senha'] ?? '');

    if ($email === '' || $senha === '') {
        enviar_json(400, [
            'sucesso' => false,
            'erro' => 'Preencha e-mail e senha.'
        ]);
    }

    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        enviar_json(400, [
            'sucesso' => false,
            'erro' => 'E-mail inválido.'
        ]);
    }

    $stmt = $pdo->prepare(
        'SELECT id, nome, email, senha_hash, ativo FROM administradores WHERE email = :email LIMIT 1'
    );
    $stmt->execute(['email' => $email]);
    $admin = $stmt->fetch();

    if (!$admin || (int) $admin['ativo'] !== 1 || !password_verify($senha, (string) $admin['senha_hash'])) {
        enviar_json(401, [
            'sucesso' => false,
            'erro' => 'E-mail ou senha incorretos.'
        ]);
    }

    session_regenerate_id(true);
    $_SESSION['admin_id'] = (int) $admin['id'];
    $_SESSION['admin_nome'] = (string) $admin['nome'];

    enviar_json(200, [
        'sucesso' => true,
        'admin' => [
            'id' => (int) $admin['id'],
            'nome' => (string) $admin['nome']
        ]
    ]);
}

if ($acao === 'logout') {
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        $params = session_get_cookie_params();
        setcookie(
            session_name(),
            '',
            time() - 42000,
            $params['path'],
            $params['domain'],
            $params['secure'],
            $params['httponly']
        );
    }
    session_destroy();
    enviar_json(200, ['sucesso' => true, 'mensagem' => 'Sessão encerrada.']);
}

if ($acao === 'status') {
    if (empty($_SESSION['admin_id'])) {
        enviar_json(200, ['autenticado' => false]);
    }
    enviar_json(200, [
        'autenticado' => true,
        'admin' => [
            'id' => (int) $_SESSION['admin_id'],
            'nome' => (string) ($_SESSION['admin_nome'] ?? 'Administrador')
        ]
    ]);
}
