import { money } from '../orders/presentation';
import type { InvoiceItem } from './api';

export function InvoiceItems({
  items,
  total,
}: {
  items: InvoiceItem[];
  total: number;
}) {
  return (
    <div className="space-y-3">
      <ul className="divide-y divide-stone-200" aria-label="Các món">
        {items.map((item, index) => (
          <li key={index} className="flex flex-wrap justify-between gap-2 py-3">
            <div>
              <p className="font-medium">{item.productName}</p>
              <p className="text-sm text-stone-600">
                {item.quantity} × {money.format(item.unitPrice)}
              </p>
            </div>
            <strong className="text-sm">
              {money.format(item.unitPrice * item.quantity)}
            </strong>
          </li>
        ))}
      </ul>
      <p className="flex flex-wrap justify-between gap-2 border-t border-stone-200 pt-3 text-lg font-semibold">
        <span>Tổng tiền</span>
        {money.format(total)}
      </p>
    </div>
  );
}
