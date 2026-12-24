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
function accountingMoney(mixed $value, string $label): int {
    if (is_int($value)) $value = (string)$value;
    $error = "Проверьте поле «$label». Введите от 0 до 999 999 999,99 ₽, например 12 500,50.";
    if (!is_string($value)) fail(422, $error);
    $value = preg_replace('/(?:₽|руб\.?|р\.?)$/iu', '', preg_replace('/[\s\x{feff}]/u', '', $value));
    if (preg_match('/^\d{1,3}(,\d{3})+\.\d{1,2}$/D', $value)) $value = str_replace(',', '', $value);
    if (preg_match('/^\d{1,3}(\.\d{3})+,\d{1,2}$/D', $value)) $value = str_replace('.', '', $value);
    $value = preg_replace('/^\.(?=\d)/', '0.', str_replace(',', '.', $value));
    if (!preg_match('/^([0-9]{1,9})(?:\.([0-9]{0,2}))?$/D', $value, $m)) fail(422, $error);
    return (int)$m[1] * 100 + (int)str_pad($m[2] ?? '', 2, '0');
}

const ORDER_COSTS = ['labor','parts','warehouse','managers','service_km','drivers'];
const ORDER_COLUMNS = ['amount', ...ORDER_COSTS, 'commission','tax','profit'];
// Rates in thousandths. Both deductions round independently to the nearest kopeck.
const PAYMENT_RATES = ['card'=>25, 'sbp'=>10, 'cash'=>0];

function accountingRow(array $row, bool $order): array {
    $row['amount'] = (int)$row['amount'];
    $row['revision'] = (int)$row['revision'];
    if (!$order) return $row;
    $rate = $row['payment'] === null ? 0 : PAYMENT_RATES[$row['payment']];
    $row['commission'] = intdiv($row['amount'] * $rate + 500, 1000);
    $row['tax'] = $rate ? intdiv($row['amount'] * 11 + 50, 100) : 0;
    $row['profit'] = $row['amount'] - $row['commission'] - $row['tax'];
    foreach (ORDER_COSTS as $field) {
        $row[$field] = (int)$row[$field];
        $row['profit'] -= $row[$field];
    }
    return $row;
}

function orderDetails(array $body, ?string $id): array {
    $old = $id ? query('SELECT * FROM accounting_orders WHERE id=?',[$id])->fetch() : null;
    if ($id && !$old) fail(409, 'Запись удалена. Обновите таблицу.');
    $labels = ['labor'=>'Расходы на работы','parts'=>'Расходы на запчасти','warehouse'=>'Расходы на работу склада',
        'managers'=>'Расходы на работу менеджеров','service_km'=>'Сервис КМ','drivers'=>'Вознаграждение водителям'];
    $values = [];
    foreach (['order_number','payment'] as $field) {
        $value = array_key_exists($field,$body) ? $body[$field] : ($old[$field] ?? null);
        // Only a migrated record may retain an unspecified number or payment.
        if (($value === '' || $value === null) && $old && $old[$field] === null) {
            $values[$field] = null;
            continue;
        }
        if ($field === 'order_number' && (!is_string($value) || !preg_match('/^[0-9]{1,32}$/D',$value)))
            fail(422, 'Укажите номер заказ-наряда цифрами.');
        if ($field === 'payment' && (!is_string($value) || !isset(PAYMENT_RATES[$value])))
            fail(422, 'Выберите способ оплаты.');
        $values[$field] = $value;
    }
    foreach (ORDER_COSTS as $field) {
        if (!array_key_exists($field,$body)) {
            $values[$field] = (int)($old[$field] ?? 0);
            continue;
        }
        $value = $body[$field];
        $values[$field] = $value === null || (is_string($value) && preg_match('/^[\s\x{feff}]*$/uD',$value)) ? 0 : accountingMoney($value, $labels[$field]);
    }
    return $values;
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
        $totals = array_fill_keys([...ORDER_COLUMNS,'expenses','net'], 0);
        foreach ($orders as $row) foreach (ORDER_COLUMNS as $field) $totals[$field] += $row[$field];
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
            $values += orderDetails($body, $id);
            // Keep historical titles intact when the editor omits the field.
            if (!$id) $values['name'] = trim(stringValue($body['name'] ?? '',250));
            if (!$id || array_key_exists('plate', $body)) $values['plate'] = trim(stringValue($body['plate'] ?? '',40));
        } else $values['description'] = trim(stringValue($body['description'] ?? null,500,true));
        $values['amount'] = accountingMoney($body['amount'] ?? null, $order ? 'Сумма заказ-наряда' : 'Сумма расхода');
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
