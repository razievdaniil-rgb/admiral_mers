import { useEffect, useState } from "react";

type Kind = "orders" | "expenses";
type MoneyField =
  | "amount"
  | "labor"
  | "parts"
  | "warehouse"
  | "managers"
  | "service_km"
  | "drivers";
const moneyLabels: Record<MoneyField, string> = {
  amount: "Сумма заказ-наряда",
  labor: "Расходы на работы",
  parts: "Расходы на запчасти",
  warehouse: "Расходы на работу склада",
  managers: "Расходы на работу менеджеров",
  service_km: "Сервис КМ",
  drivers: "Вознаграждение водителям",
};
const moneyFields = Object.keys(moneyLabels) as MoneyField[];
const paymentLabels = { card: "Карта", sbp: "СБП", cash: "Наличные" };
type Payment = keyof typeof paymentLabels;
const columns = { ...moneyLabels, commission: "Комиссия", tax: "Налог" };
const orderColumns = Object.keys(columns) as (keyof typeof columns)[];
type Row = {
  order_number?: string | null;
  payment?: Payment | null;
  commission?: number;
  tax?: number;
  service_km?: number;
  drivers?: number;
  id: string;
  revision: number;
  date: string;
  plate?: string;
  description?: string;
  amount: number;
  labor?: number;
  parts?: number;
  warehouse?: number;
  managers?: number;
  profit?: number;
};
type Ledger = {
  orders: Row[];
  expenses: Row[];
  totals: Record<keyof typeof columns | "profit" | "expenses" | "net", number>;
};
type Editor = {
  payment: Payment | "";
  order_number: string;
  id?: string;
  revision?: number;
  date: string;
  plate: string;
  description: string;
} & Record<MoneyField, string>;
type Request = <T>(path: string, body?: unknown) => Promise<T>;

function localDate(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
function monthPeriod() {
  const now = new Date();
  return {
    from: localDate(new Date(now.getFullYear(), now.getMonth(), 1)),
    to: localDate(new Date(now.getFullYear(), now.getMonth() + 1, 0)),
  };
}
function decimal(value: number) {
  return `${Math.trunc(value / 100)}.${String(value % 100).padStart(2, "0")}`;
}
export function rubles(value: number) {
  const n = BigInt(value),
    absolute = n < 0n ? -n : n;
  return `${n < 0n ? "−" : ""}${new Intl.NumberFormat("ru-RU").format(absolute / 100n)},${String(absolute % 100n).padStart(2, "0")} ₽`;
}
function previewMoney(value: string) {
  let clean = value.replace(/\s/g, "").replace(/(?:₽|руб\.?|р\.?)$/i, "");
  if (/^\d{1,3}(,\d{3})+\.\d{1,2}$/.test(clean))
    clean = clean.replaceAll(",", "");
  if (/^\d{1,3}(\.\d{3})+,\d{1,2}$/.test(clean))
    clean = clean.replaceAll(".", "");
  clean = clean.replace(",", ".").replace(/^\.(?=\d)/, "0.");
  const m = /^(\d{1,9})(?:\.(\d{0,2}))?$/.exec(clean);
  return m ? Number(m[1]) * 100 + Number((m[2] || "").padEnd(2, "0")) : null;
}

function fieldKopecks(field: MoneyField, value: string) {
  return field !== "amount" && !value.trim() ? 0 : previewMoney(value);
}

export function savePayload(editor: Editor, order: boolean) {
  const body = { ...editor };
  for (const field of moneyFields) {
    if (!order && field !== "amount") continue;
    const cents = fieldKopecks(field, editor[field]);
    if (cents === null)
      throw new Error(
        `Проверьте поле «${order ? moneyLabels[field] : "Сумма расхода"}».`,
      );
    body[field] = decimal(cents);
  }
  return body;
}

export function previewOrder(
  editor: Pick<Editor, MoneyField | "payment"> | null,
  order = true,
) {
  const preview = editor
    ? (order ? moneyFields : (["amount"] as MoneyField[])).map((field) =>
        fieldKopecks(field, editor[field]),
      )
    : [];
  const gross = preview[0] ?? 0;
  const rate =
    editor?.payment === "card" ? 25 : editor?.payment === "sbp" ? 10 : 0;
  const commission = Number((BigInt(gross) * BigInt(rate) + 500n) / 1000n);
  const tax = rate ? Number((BigInt(gross) * 11n + 50n) / 100n) : 0;
  const profit =
    preview.every((v) => v !== null) && editor
      ? gross -
        commission -
        tax -
        preview.slice(1).reduce<number>((sum, v) => sum + v!, 0)
      : null;
  return { commission, tax, profit };
}

export function Accounting({
  kind,
  request,
  onDirty,
}: {
  kind: Kind;
  request: Request;
  onDirty: (dirty: boolean) => void;
}) {
  const [period, setPeriod] = useState(monthPeriod);
  const [applied, setApplied] = useState(period);
  const [ledger, setLedger] = useState<Ledger | null>(null);
  const [editor, setEditor] = useState<Editor | null>(null);
  const [deleting, setDeleting] = useState<Row | null>(null);
  const [busy, setBusy] = useState(false),
    [loading, setLoading] = useState(true);
  const [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const [refresh, setRefresh] = useState(0);
  const order = kind === "orders";
  const title = order ? "Заказ-наряды" : "Расходы";
  useEffect(() => {
    onDirty(!!editor);
    return () => onDirty(false);
  }, [editor, onDirty]);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    const query = new URLSearchParams(applied);
    void request<Ledger>(`accounting?${query}`)
      .then((data) => {
        if (active) setLedger(data);
      })
      .catch((e) => {
        if (active) {
          setLedger(null);
          setError(e.message);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [applied, refresh, request]);
  function edit(row?: Row) {
    setError("");
    setNotice("");
    setEditor({
      id: row?.id,
      revision: row?.revision,
      date: row?.date || localDate(),
      plate: row?.plate || "",
      description: row?.description || "",
      order_number: row?.order_number ?? "",
      payment: row?.payment ?? "",
      amount: row ? decimal(row.amount) : "",
      ...(Object.fromEntries(
        moneyFields
          .slice(1)
          .map((field) => [field, row?.[field] ? decimal(row[field]) : ""]),
      ) as Record<Exclude<MoneyField, "amount">, string>),
    });
  }
  async function mutate(remove = false) {
    const record = remove ? deleting : editor;
    if (!record) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await request(
        `accounting/${kind}${record.id ? "/" + record.id : ""}`,
        remove
          ? { action: "delete", revision: record.revision }
          : savePayload(editor!, order),
      );
      setEditor(null);
      setDeleting(null);
      setRefresh((v) => v + 1);
      const outside =
        !remove &&
        editor &&
        ((applied.from && editor.date < applied.from) ||
          (applied.to && editor.date > applied.to));
      setNotice(
        remove
          ? "Запись удалена. Итоги пересчитаны."
          : outside
            ? "Запись сохранена. Её дата вне выбранного периода — смените период, чтобы увидеть запись."
            : "Запись сохранена. Итоги пересчитаны.",
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const original = ledger?.orders.find((row) => row.id === editor?.id);
  const allowNoPayment = original?.payment === null;
  const allowNoNumber = original?.order_number === null;
  const { commission, tax, profit } = previewOrder(editor, order);
  const rows = ledger?.[kind] || [];
  return (
    <div className="accounting">
      <form
        className="panel accounting-period"
        onSubmit={(e) => {
          e.preventDefault();
          if (!editor && !busy) setApplied({ ...period });
        }}
      >
        <label className="field">
          <span>Период с</span>
          <input
            aria-label="Начало периода"
            type="date"
            min="1000-01-01"
            max={period.to || "9999-12-31"}
            value={period.from}
            disabled={!!editor || busy}
            onChange={(e) => setPeriod({ ...period, from: e.target.value })}
          />
        </label>
        <label className="field">
          <span>По включительно</span>
          <input
            aria-label="Окончание периода"
            type="date"
            min={period.from || "1000-01-01"}
            max="9999-12-31"
            value={period.to}
            disabled={!!editor || busy}
            onChange={(e) => setPeriod({ ...period, to: e.target.value })}
          />
        </label>
        <button className="primary" disabled={!!editor || busy || loading}>
          Показать
        </button>
        <button
          type="button"
          disabled={!!editor || busy || loading}
          onClick={() => {
            const p = monthPeriod();
            setPeriod(p);
            setApplied(p);
          }}
        >
          Текущий месяц
        </button>
        <button
          type="button"
          disabled={!!editor || busy || loading}
          onClick={() => {
            const p = { from: "", to: "" };
            setPeriod(p);
            setApplied(p);
          }}
        >
          За всё время
        </button>
      </form>
      {error && (
        <div className="notice error" role="alert">
          {error}
          <button disabled={busy} onClick={() => setRefresh((v) => v + 1)}>
            Обновить таблицу
          </button>
        </div>
      )}
      {notice && (
        <div className="notice success" role="status">
          {notice}
        </div>
      )}
      {loading ? (
        <section className="panel" role="status">
          Загружаем бухгалтерию…
        </section>
      ) : (
        ledger && (
          <>
            <div
              className="accounting-summary"
              aria-label="Итоги за выбранный период"
            >
              {(
                [
                  ["Общая прибыль по заказ-нарядам", ledger.totals.profit],
                  ["Дополнительные расходы", ledger.totals.expenses],
                  ["Чистая прибыль", ledger.totals.net],
                ] as const
              ).map(([label, amount]) => (
                <section className="panel" key={label}>
                  <p>{label}</p>
                  <strong className={amount < 0 ? "negative" : ""}>
                    {rubles(amount)}
                  </strong>
                </section>
              ))}
            </div>
            <div className="accounting-heading">
              <h2>{title}</h2>
              <button
                className="primary"
                disabled={!!editor || busy || !!deleting}
                onClick={() => edit()}
              >
                {order ? "Добавить заказ-наряд" : "Добавить расход"}
              </button>
            </div>
          </>
        )
      )}
      {editor && (
        <form
          className="panel accounting-editor"
          onSubmit={(e) => {
            e.preventDefault();
            void mutate();
          }}
        >
          <h2>
            {editor.id
              ? "Редактирование записи"
              : order
                ? "Новый заказ-наряд"
                : "Новый расход"}
          </h2>
          <fieldset disabled={busy}>
            <div className="accounting-fields">
              <label className="field">
                <span>{order ? "Дата" : "Дата расхода"}</span>
                <input
                  type="date"
                  required
                  min="1000-01-01"
                  max="9999-12-31"
                  value={editor.date}
                  onChange={(e) =>
                    setEditor({ ...editor, date: e.target.value })
                  }
                />
              </label>
              {order && (
                <>
                  <label className="field">
                    <span>Номер заказ-наряда</span>
                    <div className="order-number">
                      <b aria-hidden="true">З/Н</b>
                      <input
                        inputMode="numeric"
                        pattern="[0-9]+"
                        maxLength={32}
                        placeholder="1234"
                        required={!allowNoNumber}
                        value={editor.order_number}
                        onChange={(e) =>
                          setEditor({
                            ...editor,
                            order_number: e.target.value.replace(/[^0-9]/g, ""),
                          })
                        }
                      />
                    </div>
                  </label>
                  <label className="field">
                    <span>Способ оплаты</span>
                    <select
                      required={!allowNoPayment}
                      value={editor.payment}
                      onChange={(e) =>
                        setEditor({
                          ...editor,
                          payment: e.target.value as Editor["payment"],
                        })
                      }
                    >
                      <option value="" disabled={!allowNoPayment}>
                        {allowNoPayment ? "Не указан" : "Выберите способ"}
                      </option>
                      <option value="card">Карта · 2,5% + 11%</option>
                      <option value="sbp">СБП · 1% + 11%</option>
                      <option value="cash">Наличные · 0%</option>
                    </select>
                  </label>
                </>
              )}
              {(order
                ? [["plate", "Госномер автомобиля (необязательно)", 40]]
                : [["description", "За что расход", 500]]
              ).map(([key, label, max]) => (
                <label className="field" key={key}>
                  <span>{label}</span>
                  <input
                    required={!order}
                    maxLength={Number(max)}
                    value={editor[key as "plate" | "description"]}
                    onChange={(e) =>
                      setEditor({ ...editor, [key]: e.target.value })
                    }
                  />
                </label>
              ))}
              {(order ? moneyFields : (["amount"] as MoneyField[])).map(
                (field) => {
                  const invalid =
                    !!editor[field].trim() &&
                    previewMoney(editor[field]) === null;
                  return (
                    <label className="field" key={field}>
                      <span>
                        {order ? moneyLabels[field] : "Сумма расхода"}, ₽
                      </span>
                      <input
                        required={field === "amount"}
                        placeholder={
                          field === "amount" ? "Введите сумму" : "0,00"
                        }
                        inputMode="decimal"
                        aria-invalid={invalid}
                        value={editor[field]}
                        onChange={(e) =>
                          setEditor({ ...editor, [field]: e.target.value })
                        }
                      />
                      {invalid && (
                        <small role="alert" className="negative">
                          Введите от 0 до 999 999 999,99 ₽. Например, 12 500,50.
                        </small>
                      )}
                    </label>
                  );
                },
              )}
            </div>
            {order && (
              <div className="order-preview" aria-live="polite">
                {profit === null ? (
                  <p>
                    {editor.amount
                      ? "Проверьте суммы"
                      : "Введите сумму заказ-наряда"}
                  </p>
                ) : !editor.payment && !allowNoPayment ? (
                  <p>Выберите способ оплаты для расчёта прибыли</p>
                ) : (
                  <>
                    <span>
                      Комиссия <strong>{rubles(commission)}</strong>
                    </span>
                    <span>
                      Налог <strong>{rubles(tax)}</strong>
                    </span>
                    <span>
                      Прибыль{" "}
                      <strong className={profit < 0 ? "negative" : ""}>
                        {rubles(profit)}
                      </strong>
                    </span>
                  </>
                )}
              </div>
            )}
            <small>
              {order && "Пустые поля расходов считаются нулём. "}Копейки можно
              вводить через запятую или точку.
            </small>
            <div className="accounting-actions">
              <button className="primary" disabled={busy || profit === null}>
                {busy ? "Сохраняем…" : "Сохранить"}
              </button>
              <button type="button" onClick={() => setEditor(null)}>
                Отмена
              </button>
            </div>
          </fieldset>
        </form>
      )}
      {!loading && ledger && (
        <div
          className="panel accounting-table-wrap"
          tabIndex={0}
          role="region"
          aria-label={`${title}: таблица с горизонтальной прокруткой`}
        >
          <table
            className={order ? "accounting-table orders" : "accounting-table"}
          >
            <caption>
              {title} за период {applied.from || "с начала учёта"} —{" "}
              {applied.to || "по последнюю запись"}. Все суммы в рублях.
            </caption>
            <thead>
              <tr>
                <th scope="col">{order ? "Дата" : "Дата расхода"}</th>
                {order ? (
                  <>
                    <th scope="col">Номер</th>
                    <th scope="col">Госномер автомобиля</th>
                    <th scope="col">Оплата</th>
                  </>
                ) : (
                  <th scope="col">За что расход</th>
                )}
                {(order ? orderColumns : (["amount"] as MoneyField[])).map(
                  (field) => (
                    <th scope="col" key={field}>
                      {order ? columns[field] : "Сумма расхода"}, ₽
                    </th>
                  ),
                )}
                {order && <th scope="col">Прибыль, ₽</th>}
                <th scope="col">Действия</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td>
                    <time dateTime={row.date}>
                      {row.date.split("-").reverse().join(".")}
                    </time>
                  </td>
                  {order ? (
                    <>
                      <td>
                        {row.order_number ? "З/Н " + row.order_number : "—"}
                      </td>
                      <td>{row.plate}</td>
                      <td>
                        {row.payment ? paymentLabels[row.payment] : "Не указан"}
                      </td>
                    </>
                  ) : (
                    <td>{row.description}</td>
                  )}
                  {(order ? orderColumns : (["amount"] as MoneyField[])).map(
                    (field) => (
                      <td className="money" key={field}>
                        {rubles(row[field] || 0)}
                      </td>
                    ),
                  )}
                  {order && (
                    <td
                      className={"money " + (row.profit! < 0 ? "negative" : "")}
                    >
                      {rubles(row.profit!)}
                    </td>
                  )}
                  <td>
                    <div className="accounting-actions">
                      <button
                        disabled={!!editor || busy || !!deleting}
                        onClick={() => edit(row)}
                      >
                        Изменить
                      </button>
                      <button
                        disabled={!!editor || busy || !!deleting}
                        onClick={() => {
                          setError("");
                          setDeleting(row);
                        }}
                      >
                        Удалить
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {!rows.length && (
                <tr>
                  <td colSpan={order ? 6 + orderColumns.length : 4}>
                    За выбранный период записей нет.
                  </td>
                </tr>
              )}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row" colSpan={order ? 4 : 2}>
                  Итого за период
                </th>
                {(order ? orderColumns : (["amount"] as MoneyField[])).map(
                  (field) => (
                    <td className="money" key={field}>
                      {rubles(
                        order ? ledger.totals[field] : ledger.totals.expenses,
                      )}
                    </td>
                  ),
                )}
                {order && (
                  <td className="money">{rubles(ledger.totals.profit)}</td>
                )}
                <td />
              </tr>
            </tfoot>
          </table>
        </div>
      )}
      {deleting && (
        <dialog
          className="accounting-confirm"
          ref={(node) => {
            if (node && !node.open) node.showModal();
          }}
          onCancel={(e) => {
            e.preventDefault();
            if (!busy) setDeleting(null);
          }}
          aria-labelledby="accounting-delete-title"
        >
          <h2 id="accounting-delete-title">Удалить запись?</h2>
          <p>
            {deleting.order_number && "З/Н " + deleting.order_number + " · "}
            {deleting.plate || deleting.description || deleting.date} ·{" "}
            {rubles(deleting.amount)}
          </p>
          <p>Запись будет удалена, итоги пересчитаются.</p>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <div className="accounting-actions">
            <button autoFocus disabled={busy} onClick={() => setDeleting(null)}>
              Отмена
            </button>
            <button
              className="primary"
              disabled={busy}
              onClick={() => void mutate(true)}
            >
              {busy ? "Удаляем…" : "Удалить"}
            </button>
          </div>
        </dialog>
      )}
    </div>
  );
}
