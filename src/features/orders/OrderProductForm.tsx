import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { listSaleProducts } from './api';
import type { MenuChoice } from './api';
import {
  maxQuantity,
  money,
  parseQuantity,
  useOrderError,
} from './presentation';

interface OrderProductFormProps {
  token: string;
  disabled: boolean;
  onAdd: (productId: string, quantity: number) => void;
}

export function OrderProductForm({
  token,
  disabled,
  onAdd,
}: OrderProductFormProps) {
  const describe = useOrderError();
  const [products, setProducts] = useState<MenuChoice[]>();
  const [attempt, setAttempt] = useState(0);
  const [productId, setProductId] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    void listSaleProducts(token, controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) setProducts(data);
      },
      (cause: unknown) => {
        if (!controller.signal.aborted)
          setError(describe(cause, 'Không thể tải món đang bán.'));
      },
    );
    return () => controller.abort();
  }, [token, describe, attempt]);

  const selected = products?.find((choice) => choice.id === productId);
  const parsedQuantity = parseQuantity(quantity);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!disabled && selected && parsedQuantity !== null)
      onAdd(selected.id, parsedQuantity);
  }

  return (
    <section
      aria-labelledby="add-order-product"
      className="space-y-3 rounded-2xl border border-stone-200 bg-white p-5"
    >
      <h2 id="add-order-product" className="text-lg font-semibold">
        Thêm món
      </h2>
      {error && (
        <div className="space-y-2">
          <p role="alert" className="feedback-error">
            {error}
          </p>
          <button
            type="button"
            className="button-secondary"
            disabled={disabled}
            onClick={() => {
              setError('');
              setAttempt((value) => value + 1);
            }}
          >
            Thử tải lại món
          </button>
        </div>
      )}
      {!products && !error && (
        <p className="text-sm text-stone-600" role="status">
          Đang tải thực đơn…
        </p>
      )}
      {products?.length === 0 && (
        <p className="text-sm text-stone-600">Chưa có món đang bán.</p>
      )}
      {products && products.length > 0 && (
        <form onSubmit={submit} className="grid gap-3">
          <label className="field min-w-0">
            Món đang bán
            <select
              value={productId}
              required
              disabled={disabled}
              onChange={(event) => setProductId(event.target.value)}
            >
              <option value="">Chọn món</option>
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name} · {money.format(product.sellingPrice)}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            Số lượng
            <input
              type="number"
              min={1}
              max={maxQuantity}
              step={1}
              value={quantity}
              required
              disabled={disabled}
              onChange={(event) => setQuantity(event.target.value)}
            />
          </label>
          <button
            type="submit"
            className="button-primary"
            disabled={disabled || !selected || parsedQuantity === null}
          >
            Thêm vào đơn
          </button>
        </form>
      )}
    </section>
  );
}
