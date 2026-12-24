import { useEffect, useState } from "react";

export const MAX_PRICE = 100_000_000;
export function readPrice(raw: string): number {
  const digits = raw.replace(/\s/g, "");
  if (!/^\d+$/.test(digits)) return NaN;
  const price = Number(digits);
  return Number.isSafeInteger(price) && price <= MAX_PRICE ? price : NaN;
}

export function PriceInput({
  id,
  name,
  value,
  onChange,
}: {
  id: string;
  name: string;
  value: number;
  onChange: (price: number) => void;
}) {
  const [raw, setRaw] = useState(String(value));
  useEffect(() => {
    if (Number.isFinite(value)) {
      setRaw((previous) =>
        readPrice(previous) === value ? previous : String(value),
      );
    }
  }, [value]);
  const invalid = !Number.isFinite(readPrice(raw));
  return (
    <div className="price-input">
      <label className="sr-only" htmlFor={"price-" + id}>
        Стоимость: {name}
      </label>
      <input
        id={"price-" + id}
        type="text"
        inputMode="numeric"
        value={raw}
        aria-invalid={invalid}
        aria-describedby={invalid ? "price-error-" + id : undefined}
        onChange={(event) => {
          setRaw(event.target.value);
          onChange(readPrice(event.target.value));
        }}
      />
      {invalid && (
        <small id={"price-error-" + id} role="status">
          {raw.trim() === ""
            ? "Введите цену, можно 0 ₽."
            : "Введите целую сумму от 0 до 100 000 000 ₽."}
        </small>
      )}
    </div>
  );
}
