<?php
declare(strict_types=1);

require_once __DIR__ . '/auth.php';

const MENSAGEM_RECUSA_PADRAO =
    'No momento o restaurante está com a capacidade completa para este horário. ' .
    'Entre em contato conosco para combinarmos outro horário ou data!';

function gerar_codigo(): string
{
    return 'ARM-' . strtoupper(bin2hex(random_bytes(3)));
}

function data_valida(string $data): bool
{
    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $data)) {
        return false;
    }
    $dt = DateTimeImmutable::createFromFormat('Y-m-d', $data);
    return $dt !== false && $dt->format('Y-m-d') === $data;
}

function hora_valida(string $hora): bool
{
    if (!preg_match('/^\d{2}:\d{2}(:\d{2})?$/', $hora)) {
        return false;
    }
    $formato = strlen($hora) === 5 ? 'H:i' : 'H:i:s';
    $dt = DateTimeImmutable::createFromFormat($formato, $hora);
    return $dt !== false && $dt->format($formato) === $hora;
}

$method = $_SERVER['REQUEST_METHOD'];
$input = json_decode(file_get_contents('php://input'), true);
$dados = is_array($input) ? $input : $_POST;
$acao = $_GET['acao'] ?? $dados['acao'] ?? '';

// CREATE: criar reserva pelo formulário do cliente
if ($method === 'POST' && ($acao === '' || $acao === 'criar')) {
    $nome = trim((string) ($dados['nome'] ?? ''));
    $email = trim((string) ($dados['email'] ?? ''));
    $telefone = preg_replace('/\D+/', '', (string) ($dados['telefone'] ?? ''));
    $data = trim((string) ($dados['data'] ?? ''));
    $hora = trim((string) ($dados['hora'] ?? ''));
    $pessoas = trim((string) ($dados['pessoas'] ?? ''));
    $obs = trim((string) ($dados['obs'] ?? ''));

    if ($nome === '' || mb_strlen($nome) < 3 || !str_contains($nome, ' ')) {
        enviar_json(400, ['sucesso' => false, 'erro' => 'Informe nome e sobrenome.']);
    }
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        enviar_json(400, ['sucesso' => false, 'erro' => 'E-mail inválido.']);
    }
    if (strlen($telefone) < 10 || strlen($telefone) > 11) {
        enviar_json(400, ['sucesso' => false, 'erro' => 'WhatsApp inválido.']);
    }
    if (!data_valida($data)) {
        enviar_json(400, ['sucesso' => false, 'erro' => 'Data inválida.']);
    }
    if (!hora_valida($hora)) {
        enviar_json(400, ['sucesso' => false, 'erro' => 'Horário inválido.']);
    }
    if (strlen($hora) === 5) {
        $hora .= ':00';
    }
    if ($pessoas === '') {
        enviar_json(400, ['sucesso' => false, 'erro' => 'Informe a quantidade de pessoas.']);
    }
    if (mb_strlen($obs) > 200) {
        enviar_json(400, ['sucesso' => false, 'erro' => 'Observações devem ter até 200 caracteres.']);
    }

    $codigo = gerar_codigo();
    $obsValor = $obs === '' ? null : $obs;

    $stmt = $pdo->prepare(
        'INSERT INTO reservas
            (codigo_acompanhamento, nome_cliente, email_cliente, telefone_cliente, data_reserva, hora_reserva, quantidade_pessoas, observacoes, status)
         VALUES
            (:codigo, :nome, :email, :telefone, :data_reserva, :hora_reserva, :pessoas, :obs, \'pendente\')'
    );
    $stmt->execute([
        'codigo' => $codigo,
        'nome' => $nome,
        'email' => $email,
        'telefone' => $telefone,
        'data_reserva' => $data,
        'hora_reserva' => $hora,
        'pessoas' => $pessoas,
        'obs' => $obsValor,
    ]);

    enviar_json(201, [
        'sucesso' => true,
        'id' => (int) $pdo->lastInsertId(),
        'codigo' => $codigo,
        'status' => 'pendente'
    ]);
}

// READ: listar reservas (admin vê todas; cliente pode buscar por código ou e-mail)
if ($method === 'GET') {
    if ($acao === 'admin_listar') {
        exigir_admin();
        $statusFiltro = $_GET['status'] ?? '';
        if ($statusFiltro !== '' && in_array($statusFiltro, ['pendente', 'aceita', 'recusada', 'cancelada'], true)) {
            $stmt = $pdo->prepare(
                'SELECT * FROM reservas WHERE status = :status ORDER BY data_reserva ASC, hora_reserva ASC, id DESC'
            );
            $stmt->execute(['status' => $statusFiltro]);
        } else {
            $stmt = $pdo->query(
                'SELECT * FROM reservas ORDER BY data_reserva ASC, hora_reserva ASC, id DESC'
            );
        }
        enviar_json(200, ['sucesso' => true, 'reservas' => $stmt->fetchAll()]);
    }

    $codigo = strtoupper(trim((string) ($_GET['codigo'] ?? '')));
    $email = trim((string) ($_GET['email'] ?? ''));

    if ($codigo !== '') {
        $stmt = $pdo->prepare(
            'SELECT id, codigo_acompanhamento, nome_cliente, email_cliente, telefone_cliente,
                    data_reserva, hora_reserva, quantidade_pessoas, observacoes, status, mensagem_resposta
             FROM reservas WHERE codigo_acompanhamento = :codigo'
        );
        $stmt->execute(['codigo' => $codigo]);
        enviar_json(200, ['sucesso' => true, 'reservas' => $stmt->fetchAll()]);
    }

    if ($email !== '') {
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            enviar_json(400, ['sucesso' => false, 'erro' => 'Informe um e-mail válido para consultar.']);
        }
        $stmt = $pdo->prepare(
            'SELECT id, codigo_acompanhamento, nome_cliente, email_cliente, telefone_cliente,
                    data_reserva, hora_reserva, quantidade_pessoas, observacoes, status, mensagem_resposta
             FROM reservas WHERE email_cliente = :email ORDER BY data_reserva DESC, id DESC'
        );
        $stmt->execute(['email' => $email]);
        enviar_json(200, ['sucesso' => true, 'reservas' => $stmt->fetchAll()]);
    }

    enviar_json(400, ['sucesso' => false, 'erro' => 'Informe o código ou e-mail da reserva para consultar.']);
}

// UPDATE: editar dados da reserva, aceitar/recusar (admin) ou cancelar
if ($method === 'POST' && $acao === 'atualizar') {
    $id = (int) ($dados['id'] ?? 0);
    if ($id <= 0) {
        enviar_json(400, ['sucesso' => false, 'erro' => 'ID de reserva inválido.']);
    }

    $stmtBusca = $pdo->prepare('SELECT * FROM reservas WHERE id = :id');
    $stmtBusca->execute(['id' => $id]);
    $reserva = $stmtBusca->fetch();
    if (!$reserva) {
        enviar_json(404, ['sucesso' => false, 'erro' => 'Reserva não encontrada.']);
    }

    // Decisão do administrador: aceitar ou recusar
    if (!empty($dados['decisao'])) {
        $adminId = exigir_admin();
        $decisao = (string) $dados['decisao'];

        if (($reserva['status'] ?? '') !== 'pendente') {
            enviar_json(409, [
                'sucesso' => false,
                'erro' => 'Apenas reservas pendentes podem ser aceitas ou recusadas.'
            ]);
        }

        if ($decisao === 'aceitar') {
            $msg = trim((string) ($dados['mensagem_resposta'] ?? ''));
            if ($msg === '') {
                $msg = 'Sua reserva foi confirmada pela Cafeteria Aroma!';
            }
            $stmtUpd = $pdo->prepare(
                'UPDATE reservas
                 SET status = \'aceita\',
                     mensagem_resposta = :msg,
                     admin_id = :admin_id,
                     respondido_em = NOW()
                 WHERE id = :id'
            );
            $stmtUpd->execute([
                'msg' => $msg,
                'admin_id' => $adminId,
                'id' => $id,
            ]);
            enviar_json(200, ['sucesso' => true, 'status' => 'aceita', 'mensagem_resposta' => $msg]);
        }

        if ($decisao === 'recusar') {
            $msg = trim((string) ($dados['mensagem_resposta'] ?? ''));
            if ($msg === '') {
                $msg = MENSAGEM_RECUSA_PADRAO;
            }
            $stmtUpd = $pdo->prepare(
                'UPDATE reservas
                 SET status = \'recusada\',
                     mensagem_resposta = :msg,
                     admin_id = :admin_id,
                     respondido_em = NOW()
                 WHERE id = :id'
            );
            $stmtUpd->execute([
                'msg' => $msg,
                'admin_id' => $adminId,
                'id' => $id,
            ]);
            enviar_json(200, [
                'sucesso' => true,
                'status' => 'recusada',
                'mensagem_resposta' => $msg
            ]);
        }

        enviar_json(400, ['sucesso' => false, 'erro' => 'Decisão inválida.']);
    }

    // Cancelar reserva
    if (!empty($dados['cancelar'])) {
        $stmtCanc = $pdo->prepare('UPDATE reservas SET status = \'cancelada\' WHERE id = :id');
        $stmtCanc->execute(['id' => $id]);
        enviar_json(200, ['sucesso' => true, 'status' => 'cancelada']);
    }

    // Editar dados da reserva
    $data = trim((string) ($dados['data'] ?? $reserva['data_reserva']));
    $hora = trim((string) ($dados['hora'] ?? substr((string) $reserva['hora_reserva'], 0, 5)));
    $pessoas = trim((string) ($dados['pessoas'] ?? $reserva['quantidade_pessoas']));
    $obs = trim((string) ($dados['obs'] ?? ($reserva['observacoes'] ?? '')));

    if (!data_valida($data)) {
        enviar_json(400, ['sucesso' => false, 'erro' => 'Data inválida.']);
    }
    if (!hora_valida($hora)) {
        enviar_json(400, ['sucesso' => false, 'erro' => 'Horário inválido.']);
    }
    if (strlen($hora) === 5) {
        $hora .= ':00';
    }
    if ($pessoas === '') {
        enviar_json(400, ['sucesso' => false, 'erro' => 'Quantidade de pessoas obrigatória.']);
    }
    if (mb_strlen($obs) > 200) {
        enviar_json(400, ['sucesso' => false, 'erro' => 'Observações devem ter até 200 caracteres.']);
    }

    $stmtEdit = $pdo->prepare(
        'UPDATE reservas
         SET data_reserva = :data_reserva,
             hora_reserva = :hora_reserva,
             quantidade_pessoas = :pessoas,
             observacoes = :obs,
             status = \'pendente\',
             mensagem_resposta = NULL,
             admin_id = NULL,
             respondido_em = NULL
         WHERE id = :id'
    );
    $stmtEdit->execute([
        'data_reserva' => $data,
        'hora_reserva' => $hora,
        'pessoas' => $pessoas,
        'obs' => $obs === '' ? null : $obs,
        'id' => $id,
    ]);

    enviar_json(200, ['sucesso' => true, 'mensagem' => 'Reserva atualizada com sucesso.']);
}

// DELETE: excluir definitivamente uma reserva (exige sessão de admin)
if ($method === 'POST' && $acao === 'excluir') {
    exigir_admin();
    $id = (int) ($dados['id'] ?? 0);
    if ($id <= 0) {
        enviar_json(400, ['sucesso' => false, 'erro' => 'ID inválido para exclusão.']);
    }

    $stmtDel = $pdo->prepare('DELETE FROM reservas WHERE id = :id');
    $stmtDel->execute(['id' => $id]);

    if ($stmtDel->rowCount() === 0) {
        enviar_json(404, ['sucesso' => false, 'erro' => 'Reserva não encontrada para exclusão.']);
    }

    enviar_json(200, ['sucesso' => true, 'mensagem' => 'Reserva excluída com sucesso.']);
}

enviar_json(405, ['sucesso' => false, 'erro' => 'Método ou ação não suportada.']);
