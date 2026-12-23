<?php
declare(strict_types=1);

function requireRole(array $roles): void {
    if (!isset($_SESSION['admin'])) fail(401, 'Войдите в админку.');
    if (!in_array($_SESSION['role'] ?? '', $roles, true)) fail(403, 'У вашей учётной записи нет доступа к этому разделу.');
}

function accountingDate(mixed $value): string {
    if (!is_string($value) || !preg_match('/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/D', $value)) fail(422, 'Укажите дату в формате ГГГГ-ММ-ДД.');
    $date = DateTimeImmutable::createFromFormat('!Y-m-d', $value);
    if (!$date || $date->format('Y-m-d') !== $value || $value < '1000-01-01') fail(422, 'Укажите существующую дату.');
    return $value;
}

// Request amounts are decimal ruble strings; the database and responses use integer kopecks.
function accountingMoney(mixed $value): int {
    if (is_int($value)) $value = (string)$value;
    if (!is_string($value)) fail(422, 'Сумма должна быть неотрицательным числом рублей, до двух знаков после запятой.');
    $value = str_replace([" ", "\u{00a0}", "\u{202f}", ','], ['', '', '', '.'], trim($value));
    if (!preg_match('/^([0-9]{1,9})(?:\.([0-9]{1,2}))?$/D', $value, $m)) fail(422, 'Сумма: от 0 до 999 999 999,99 ₽, до двух знаков после запятой.');
    return (int)$m[1] * 100 + (int)str_pad($m[2] ?? '', 2, '0');
}

function accountingRow(array $row, bool $order): array {
    foreach ($order ? ['amount','labor','parts','warehouse','managers','revision'] : ['amount','revision'] as $field) $row[$field] = (int)$row[$field];
    if ($order) $row['profit'] = $row['amount'] - $row['labor'] - $row['parts'] - $row['warehouse'] - $row['managers'];
    return $row;
}

function accountingApi(string $path, string $method): never {
    if ($path === '/api/accounting' && $method === 'GET') {
        $from = ($_GET['from'] ?? '') === '' ? null : accountingDate($_GET['from']);
        $to = ($_GET['to'] ?? '') === '' ? null : accountingDate($_GET['to']);
        if ($from && $to && $from > $to) fail(422, 'Начало периода не может быть позже окончания.');
        $conditions = []; $params = [];
        if ($from) { $conditions[] = 'date>=?'; $params[] = $from; }
        if ($to) { $conditions[] = 'date<=?'; $params[] = $to; }
        $where = $conditions ? ' WHERE '.implode(' AND ', $conditions) : '';
        // Both tables and their summaries come from the same database snapshot.
        db()->beginTransaction();
        try {
            $orders = array_map(fn($r) => accountingRow($r, true), query('SELECT * FROM accounting_orders'.$where.' ORDER BY date DESC,id', $params)->fetchAll());
            $expenses = array_map(fn($r) => accountingRow($r, false), query('SELECT * FROM accounting_expenses'.$where.' ORDER BY date DESC,id', $params)->fetchAll());
            db()->commit();
        } catch (Throwable $e) { db()->rollBack(); throw $e; }
        $totals = array_fill_keys(['amount','labor','parts','warehouse','managers','profit','expenses','net'], 0);
        foreach ($orders as $row) foreach (['amount','labor','parts','warehouse','managers','profit'] as $field) $totals[$field] += $row[$field];
        foreach ($expenses as $row) $totals['expenses'] += $row['amount'];
        $totals['net'] = $totals['profit'] - $totals['expenses'];
        foreach ($totals as $total) if (!is_int($total) || abs($total) > 9007199254740991) fail(422, 'Выберите более короткий период для расчёта сумм.');
        send(['orders'=>$orders, 'expenses'=>$expenses, 'totals'=>$totals, 'from'=>$from, 'to'=>$to]);
    }
    if ($method === 'POST' && preg_match('#^/api/accounting/(orders|expenses)(?:/([a-f0-9]{32}))?$#D', $path, $m)) {
        $order = $m[1] === 'orders'; $table = $order ? 'accounting_orders' : 'accounting_expenses';
        $body = input(); $id = $m[2] ?? null; $action = $body['action'] ?? 'save';
        if (!in_array($action, ['save','delete'], true) || (!$id && $action === 'delete')) fail(422, 'Неизвестное действие.');
        if ($id && (!is_int($body['revision'] ?? null) || $body['revision'] < 1)) fail(422, 'Обновите запись перед сохранением.');
        if ($action === 'delete') {
            $q = query("DELETE FROM $table WHERE id=? AND revision=?", [$id,$body['revision']]);
            if ($q->rowCount() !== 1) fail(409, 'Запись уже изменена или удалена. Обновите таблицу.');
            send(['ok'=>true]);
        }
        $values = ['date'=>accountingDate($body['date'] ?? null)];
        if ($order) {
            $values['name'] = trim(stringValue($body['name'] ?? null,250,true));
            $values['plate'] = trim(stringValue($body['plate'] ?? null,40,true));
        } else $values['description'] = trim(stringValue($body['description'] ?? null,500,true));
        foreach ($order ? ['amount','labor','parts','warehouse','managers'] : ['amount'] as $field) $values[$field] = accountingMoney($body[$field] ?? null);
        if ($id) {
            $set = implode(',',array_map(fn($field)=>"$field=?",array_keys($values)));
            $q = query("UPDATE $table SET $set,revision=revision+1 WHERE id=? AND revision=?", [...array_values($values),$id,$body['revision']]);
            if ($q->rowCount() !== 1) fail(409, 'Запись уже изменена или удалена. Обновите таблицу.');
        } else {
            $id = bin2hex(random_bytes(16));
            $columns = implode(',',array_keys($values)); $placeholders = implode(',',array_fill(0,count($values),'?'));
            query("INSERT INTO $table (id,$columns,revision) VALUES(?,$placeholders,1)", [$id,...array_values($values)]);
        }
        send(accountingRow(query("SELECT * FROM $table WHERE id=?",[$id])->fetch(), $order), isset($m[2]) ? 200 : 201);
    }
    fail(404, 'Адрес не найден.');
}
