import { useEffect, useState } from "react";

type Kind = "orders" | "expenses";
type MoneyField = "amount" | "labor" | "parts" | "warehouse" | "managers";
const moneyLabels: Record<MoneyField, string> = {
  amount: "Сумма заказ-наряда",
  labor: "Расходы на работы",
  parts: "Расходы на запчасти",
  warehouse: "Расходы на работу склада",
  managers: "Расходы на работу менеджеров",
};
const moneyFields = Object.keys(moneyLabels) as MoneyField[];
type Row = {
  id: string;
  revision: number;
  date: string;
  name?: string;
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
  totals: Record<MoneyField | "profit" | "expenses" | "net", number>;
};
type Editor = {
  id?: string;
  revision?: number;
  date: string;
  name: string;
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
  const clean = value
    .trim()
    .replace(/[\s\u00a0\u202f]/g, "")
    .replace(",", ".");
  const m = /^(\d{1,9})(?:\.(\d{1,2}))?$/.exec(clean);
  return m ? Number(m[1]) * 100 + Number((m[2] || "").padEnd(2, "0")) : null;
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
      name: row?.name || "",
      plate: row?.plate || "",
      description: row?.description || "",
      amount: decimal(row?.amount || 0),
      labor: decimal(row?.labor || 0),
      parts: decimal(row?.parts || 0),
      warehouse: decimal(row?.warehouse || 0),
      managers: decimal(row?.managers || 0),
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
        remove ? { action: "delete", revision: record.revision } : record,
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
  const preview = editor
    ? (order ? moneyFields : (["amount"] as MoneyField[])).map((field) =>
        previewMoney(editor[field]),
      )
    : [];
  const profit =
    preview.every((v) => v !== null) && editor
      ? preview[0]! - preview.slice(1).reduce<number>((sum, v) => sum + v!, 0)
      : null;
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
              {(order
                ? [
                    ["name", "Название заказ-наряда", 250],
                    ["plate", "Госномер автомобиля", 40],
                  ]
                : [["description", "За что расход", 500]]
              ).map(([key, label, max]) => (
                <label className="field" key={key}>
                  <span>{label}</span>
                  <input
                    required
                    maxLength={Number(max)}
                    value={editor[key as "name" | "plate" | "description"]}
                    onChange={(e) =>
                      setEditor({ ...editor, [key]: e.target.value })
                    }
                  />
                </label>
              ))}
              {(order ? moneyFields : (["amount"] as MoneyField[])).map(
                (field) => (
                  <label className="field" key={field}>
                    <span>
                      {order ? moneyLabels[field] : "Сумма расхода"}, ₽
                    </span>
                    <input
                      required
                      inputMode="decimal"
                      value={editor[field]}
                      onChange={(e) =>
                        setEditor({ ...editor, [field]: e.target.value })
                      }
                    />
                  </label>
                ),
              )}
            </div>
            {order && (
              <p>
                Прибыль:{" "}
                <strong>
                  {profit === null ? "Проверьте суммы" : rubles(profit)}
                </strong>
              </p>
            )}
            <small>
              Суммы в рублях, от 0 до 999 999 999,99. Допускаются копейки через
              запятую или точку. Сохранение сразу обновляет бухгалтерию.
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
                    <th scope="col">Название заказ-наряда</th>
                    <th scope="col">Госномер автомобиля</th>
                  </>
                ) : (
                  <th scope="col">За что расход</th>
                )}
                {(order ? moneyFields : (["amount"] as MoneyField[])).map(
                  (field) => (
                    <th scope="col" key={field}>
                      {order ? moneyLabels[field] : "Сумма расхода"}, ₽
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
                      <td>{row.name}</td>
                      <td>{row.plate}</td>
                    </>
                  ) : (
                    <td>{row.description}</td>
                  )}
                  {(order ? moneyFields : (["amount"] as MoneyField[])).map(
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
                  <td colSpan={order ? 10 : 4}>
                    За выбранный период записей нет.
                  </td>
                </tr>
              )}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row" colSpan={order ? 3 : 2}>
                  Итого за период
                </th>
                {(order ? moneyFields : (["amount"] as MoneyField[])).map(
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
            {deleting.name || deleting.description} · {rubles(deleting.amount)}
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
