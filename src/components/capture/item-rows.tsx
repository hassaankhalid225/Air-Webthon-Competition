"use client";

import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { errorId, Input } from "@/components/ui/field";
import { formatPKR } from "@/lib/format";
import { digitsOnly, toWhole, type DraftItem } from "./draft";

const MAX_ITEMS = 30;

export function itemFieldId(index: number, part: "name" | "qty" | "price"): string {
  return `cap-item-${index}-${part}`;
}

export const ADD_ITEM_ID = "cap-add-item";

type ItemErrors = (part: "name" | "qty" | "price", index: number) => string | undefined;

export function ItemRows({
  items,
  fromChat,
  errorFor,
  listError,
  onChange,
  onAdd,
  onRemove,
}: {
  items: DraftItem[];
  /** True when the rows were read from a chat (shows the "price?" ask-the-customer hint). */
  fromChat: boolean;
  errorFor: ItemErrors;
  listError?: string;
  onChange: (key: string, patch: Partial<Omit<DraftItem, "key">>) => void;
  onAdd: () => void;
  onRemove: (key: string) => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      <div
        aria-hidden
        className="hidden grid-cols-[minmax(0,1fr)_72px_128px_40px] gap-2 px-0.5 text-[12px] font-medium text-muted sm:grid"
      >
        <span>Item</span>
        <span>Qty</span>
        <span>Price each (Rs)</span>
        <span />
      </div>

      <ol className="flex flex-col gap-3">
        {items.map((item, i) => {
          const nameErr = errorFor("name", i);
          const qtyErr = errorFor("qty", i);
          const priceMissing = !(toWhole(item.price) >= 1);
          const rawPriceErr = errorFor("price", i);
          // Schema says "at least 1"; when the box is simply empty, say what to do instead.
          const priceErr =
            rawPriceErr && item.price.trim() === ""
              ? fromChat
                ? "Price not in chat, ask the customer and add it"
                : "Add the price"
              : rawPriceErr;
          const qty = toWhole(item.qty);
          const line = priceMissing ? null : (Number.isFinite(qty) && qty > 0 ? qty : 1) * toWhole(item.price);
          const rowErrors = [nameErr, qtyErr, priceErr].filter(Boolean) as string[];
          const rowErrorId = errorId(itemFieldId(i, "name"));

          return (
            <li
              key={item.key}
              className="rounded-[var(--radius-field)] border border-line bg-surface p-3 sm:border-0 sm:bg-transparent sm:p-0"
            >
              <div className="grid grid-cols-[72px_minmax(0,1fr)_40px] items-end gap-2 sm:grid-cols-[minmax(0,1fr)_72px_128px_40px]">
                <div className="col-span-3 flex flex-col gap-1 sm:col-span-1">
                  <label htmlFor={itemFieldId(i, "name")} className="text-[11.5px] font-medium text-muted sm:sr-only">
                    Item {i + 1}
                  </label>
                  <Input
                    id={itemFieldId(i, "name")}
                    value={item.name}
                    onChange={(e) => onChange(item.key, { name: e.target.value.slice(0, 120) })}
                    placeholder="e.g. Black lawn suit (M)"
                    invalid={Boolean(nameErr)}
                    aria-describedby={rowErrors.length ? rowErrorId : undefined}
                    autoComplete="off"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor={itemFieldId(i, "qty")} className="text-[11.5px] font-medium text-muted sm:sr-only">
                    Qty
                  </label>
                  <Input
                    id={itemFieldId(i, "qty")}
                    value={item.qty}
                    onChange={(e) => onChange(item.key, { qty: digitsOnly(e.target.value, 2) })}
                    inputMode="numeric"
                    invalid={Boolean(qtyErr)}
                    aria-describedby={qtyErr ? rowErrorId : undefined}
                    className="text-center font-mono tabular"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor={itemFieldId(i, "price")} className="text-[11.5px] font-medium text-muted sm:sr-only">
                    Price each (Rs)
                  </label>
                  <Input
                    id={itemFieldId(i, "price")}
                    value={item.price}
                    onChange={(e) => onChange(item.key, { price: digitsOnly(e.target.value, 7) })}
                    inputMode="numeric"
                    placeholder="price?"
                    invalid={Boolean(priceErr)}
                    aria-describedby={priceErr ? rowErrorId : undefined}
                    className={cn(
                      "font-mono tabular",
                      priceMissing && !priceErr && "border-warn/60 bg-warn-soft/40 placeholder:text-warn",
                    )}
                  />
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onRemove(item.key)}
                  disabled={items.length <= 1}
                  aria-label={`Remove item ${i + 1}${item.name ? `, ${item.name}` : ""}`}
                  title={items.length <= 1 ? "An order needs at least one item" : "Remove item"}
                  className="text-muted hover:text-danger"
                >
                  <Trash2 aria-hidden />
                </Button>
              </div>

              <div className="mt-1.5 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-[12.5px] sm:pr-12">
                {rowErrors.length ? (
                  <p id={rowErrorId} role="alert" className="font-medium text-danger">
                    {rowErrors[0]}
                  </p>
                ) : priceMissing && item.name.trim() ? (
                  <p className="font-medium text-warn">
                    {fromChat ? "Price not in chat, ask the customer" : "Add the price"}
                  </p>
                ) : (
                  <span />
                )}
                {line !== null ? (
                  <span className="font-mono text-muted tabular">
                    {qty > 1 ? `${qty} × ${formatPKR(toWhole(item.price))} = ` : ""}
                    <span className="text-ink-2">{formatPKR(line)}</span>
                  </span>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>

      <div className="flex flex-col gap-1.5">
        <Button
          id={ADD_ITEM_ID}
          variant="secondary"
          size="sm"
          onClick={onAdd}
          disabled={items.length >= MAX_ITEMS}
          title={items.length >= MAX_ITEMS ? `Up to ${MAX_ITEMS} items per order` : undefined}
          className="self-start"
        >
          <Plus aria-hidden />
          Add item
        </Button>
        {listError ? (
          <p role="alert" className="text-[12.5px] font-medium text-danger">
            {listError}
          </p>
        ) : null}
      </div>
    </div>
  );
}
