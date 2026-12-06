"use client";

import { useActionState, useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { createOrderAction, lookupCustomerAction } from "@/app/app/capture/actions";
import type { CreateOrderState, CustomerLookup, FieldErrors, ParsedOrder } from "@/app/app/capture/types";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/components/ui/cn";
import { Field, Input, Textarea } from "@/components/ui/field";
import { NoticeBanner } from "@/components/ui/notice";
import { SubmitButton } from "@/components/ui/submit-button";
import { normalisePhone } from "@/lib/phone";
import { scoreRisk } from "@/lib/risk";
import { fieldErrorsOf, orderFormSchema } from "@/lib/validation";
import {
  blankItem,
  CITY_SUGGESTIONS,
  digitsOnly,
  draftToFormInput,
  draftTotals,
  type Draft,
  type DraftField,
  type DraftItem,
} from "./draft";
import { ADD_ITEM_ID, itemFieldId, ItemRows } from "./item-rows";
import { ReturningCustomer, type LookupView } from "./returning-customer";
import { RiskPreview, type HistoryKnowledge } from "./risk-preview";

type CSSVars = React.CSSProperties & Record<`--${string}`, string | number>;

const FIELD_IDS: Record<DraftField | "deliveryFee", string> = {
  customerName: "cap-customerName",
  phone: "cap-phone",
  city: "cap-city",
  address: "cap-address",
  notes: "cap-notes",
  deliveryFee: "cap-deliveryFee",
};
const FOCUS_ORDER = ["customerName", "phone", "city", "address", "items", "deliveryFee", "notes"];
const LOOKUP_DELAY_MS = 350;
const INITIAL_STATE: CreateOrderState = { ok: true };

function idForErrorKey(key: string): string {
  const m = /^items\.(\d+)\.(name|qty|price)$/.exec(key);
  if (m) return itemFieldId(Number(m[1]), m[2] as "name" | "qty" | "price");
  if (key === "items") return ADD_ITEM_ID;
  return FIELD_IDS[key as DraftField] ?? FIELD_IDS.customerName;
}

function focusFirstError(errors: FieldErrors) {
  const keys = Object.keys(errors).sort((a, b) => {
    const ia = FOCUS_ORDER.indexOf(a.split(".")[0] ?? a);
    const ib = FOCUS_ORDER.indexOf(b.split(".")[0] ?? b);
    return ia - ib || a.localeCompare(b, "en", { numeric: true });
  });
  const first = keys[0];
  if (!first) return;
  requestAnimationFrame(() => document.getElementById(idForErrorKey(first))?.focus());
}

/** "From chat" / "Not in chat" / "Edited" tag next to a field label. */
function SourceTag({ parsedValue, value }: { parsedValue: string | undefined; value: string }) {
  if (parsedValue === undefined) return null;
  if (!parsedValue.trim()) {
    return value.trim() ? (
      <Badge tone="muted" className="h-5 px-2 text-[11px]">Added by you</Badge>
    ) : (
      <Badge tone="warn" className="h-5 px-2 text-[11px]">Not in chat</Badge>
    );
  }
  return value.trim() === parsedValue.trim() ? (
    <Badge tone="accent" className="h-5 px-2 text-[11px]">From chat</Badge>
  ) : (
    <Badge tone="muted" className="h-5 px-2 text-[11px]">Edited</Badge>
  );
}

export function OrderDraftForm({
  initial,
  parsed,
  rawChat,
  canCreate,
}: {
  initial: Draft;
  /** Present when the draft came from a chat: drives tags and the reveal. */
  parsed: ParsedOrder | null;
  rawChat: string | null;
  canCreate: boolean;
}) {
  const [draft, setDraft] = useState<Draft>(initial);
  const [state, formAction] = useActionState(createOrderAction, INITIAL_STATE);
  const [clientErrors, setClientErrors] = useState<FieldErrors>({});
  const [edited, setEdited] = useState<ReadonlySet<string>>(() => new Set());
  const [lookups, setLookups] = useState<Record<string, CustomerLookup>>({});
  const requested = useRef(new Set<string>());
  const lookupTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reveal = parsed !== null;

  /* ------------------------- returning customer ------------------------- */

  const requestLookup = useCallback((phone: string) => {
    if (requested.current.has(phone)) return;
    requested.current.add(phone);
    lookupCustomerAction(phone).then(
      (result) => setLookups((prev) => ({ ...prev, [phone]: result })),
      () =>
        setLookups((prev) => ({
          ...prev,
          [phone]: { ok: false, error: "Couldn't check this number's history right now." },
        })),
    );
  }, []);

  useEffect(() => {
    const p = normalisePhone(initial.phone);
    if (p) requestLookup(p);
  }, [initial.phone, requestLookup]);

  useEffect(() => () => {
    if (lookupTimer.current) clearTimeout(lookupTimer.current);
  }, []);

  const phone = normalisePhone(draft.phone);
  const lookupResult = phone ? lookups[phone] : undefined;
  const lookupView: LookupView | null = phone
    ? lookupResult
      ? { status: "done", result: lookupResult }
      : { status: "checking" }
    : null;

  function retryLookup() {
    if (!phone) return;
    requested.current.delete(phone);
    setLookups((prev) => {
      const next = { ...prev };
      delete next[phone];
      return next;
    });
    requestLookup(phone);
  }

  /* ------------------------------ editing ------------------------------- */

  function markEdited(key: string) {
    setEdited((prev) => (prev.has(key) ? prev : new Set(prev).add(key)));
  }

  function update(field: DraftField, value: string) {
    setDraft((d) => ({ ...d, [field]: value }));
    markEdited(field);
    if (field === "phone") {
      if (lookupTimer.current) clearTimeout(lookupTimer.current);
      const p = normalisePhone(value);
      if (p) lookupTimer.current = setTimeout(() => requestLookup(p), LOOKUP_DELAY_MS);
    }
  }

  function updateItem(key: string, patch: Partial<Omit<DraftItem, "key">>) {
    setDraft((d) => ({ ...d, items: d.items.map((it) => (it.key === key ? { ...it, ...patch } : it)) }));
    const index = draft.items.findIndex((it) => it.key === key);
    for (const part of Object.keys(patch)) markEdited(`items.${index}.${part}`);
  }

  function addItem() {
    const item = blankItem();
    const index = draft.items.length;
    setDraft((d) => ({ ...d, items: [...d.items, item] }));
    markEdited("items");
    requestAnimationFrame(() => document.getElementById(itemFieldId(index, "name"))?.focus());
  }

  function removeItem(key: string) {
    setDraft((d) => (d.items.length <= 1 ? d : { ...d, items: d.items.filter((it) => it.key !== key) }));
    // Row indices shift, so earlier per-row errors no longer line up.
    markEdited("items.*");
  }

  function applySavedDetails() {
    if (!lookupResult?.ok || !lookupResult.found) return;
    const saved = lookupResult;
    setDraft((d) => ({
      ...d,
      customerName: d.customerName.trim() ? d.customerName : saved.name,
      city: saved.city,
      address: saved.address,
    }));
    ["customerName", "city", "address"].forEach(markEdited);
  }

  /* ------------------------------ errors -------------------------------- */

  const serverErrors = state.fieldErrors ?? {};
  function errorFor(key: string): string | undefined {
    if (edited.has(key)) return undefined;
    if (key.startsWith("items.") && edited.has("items.*")) return undefined;
    return clientErrors[key]?.[0] ?? serverErrors[key]?.[0];
  }
  const errorCount = Object.keys({ ...serverErrors, ...clientErrors }).filter((k) => errorFor(k)).length;
  const formError =
    Object.keys(clientErrors).length > 0
      ? "A few details need fixing before this order can be saved."
      : !state.ok
        ? state.error
        : undefined;

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    setEdited(new Set());
    const result = orderFormSchema.safeParse(draftToFormInput(draft, rawChat));
    if (!result.success) {
      e.preventDefault();
      const errors = fieldErrorsOf(result.error);
      setClientErrors(errors);
      focusFirstError(errors);
      return;
    }
    setClientErrors({});
  }

  useEffect(() => {
    if (state.fieldErrors) focusFirstError(state.fieldErrors);
  }, [state]);

  /* ------------------------------ derived ------------------------------- */

  const totals = draftTotals(draft);
  const historyKnown =
    lookupResult?.ok === true && (lookupResult.found || lookupResult.phone !== null);
  const history: HistoryKnowledge = historyKnown ? "known" : lookupView?.status === "checking" ? "checking" : "unknown";
  const risk = useMemo(
    () =>
      scoreRisk({
        phone: draft.phone,
        address: draft.address,
        city: draft.city,
        total: totals.total,
        history:
          lookupResult?.ok && lookupResult.found
            ? { previousOrders: lookupResult.previousOrders, returned: lookupResult.returned }
            : { previousOrders: 0, returned: 0 },
      }),
    [draft.phone, draft.address, draft.city, totals.total, lookupResult],
  );
  const savedDiffers =
    lookupResult?.ok === true &&
    lookupResult.found &&
    (lookupResult.address.trim() !== draft.address.trim() || lookupResult.city.trim() !== draft.city.trim());

  const fromChat = (field: DraftField) => (parsed ? (field === "phone" ? parsed.phone : parsed[field]) : undefined);
  // Reveal choreography: sections fade in one by one, fields read from the chat pulse once.
  const stepCls = reveal ? "cap-in" : undefined;
  const order = (i: number) => (reveal ? ({ "--i": i } as CSSVars) : undefined);
  const ringCls = (field: DraftField) => (reveal && fromChat(field)?.trim() ? "cap-ring" : undefined);

  const sectionTitle = "text-[13px] font-semibold uppercase tracking-[0.08em] text-muted font-mono";

  return (
    <form action={formAction} onSubmit={handleSubmit} noValidate className="flex flex-col gap-6">
      <input type="hidden" name="items" value={JSON.stringify(draftToFormInput(draft, rawChat).items)} />
      <input type="hidden" name="rawChat" value={rawChat ?? ""} />
      <input type="hidden" name="source" value={rawChat ? "chat" : "manual"} />

      {formError ? (
        <NoticeBanner
          tone="error"
          message={
            errorCount > 1 ? `${formError} (${errorCount} fields)` : formError
          }
        />
      ) : null}

      <fieldset className="flex flex-col gap-4">
        <legend className={cn(sectionTitle, "mb-3")}>Customer</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className={stepCls} style={order(0)}>
            <Field
              id={FIELD_IDS.customerName}
              label="Customer name"
              error={errorFor("customerName")}
              aside={<SourceTag parsedValue={fromChat("customerName")} value={draft.customerName} />}
            >
              <Input
                id={FIELD_IDS.customerName}
                name="customerName"
                value={draft.customerName}
                onChange={(e) => update("customerName", e.target.value.slice(0, 80))}
                invalid={Boolean(errorFor("customerName"))}
                autoComplete="off"
                placeholder="Ayesha Khan"
                className={ringCls("customerName")}
              />
            </Field>
          </div>
          <div className={stepCls} style={order(1)}>
            <Field
              id={FIELD_IDS.phone}
              label="Phone (WhatsApp)"
              error={errorFor("phone")}
              aside={<SourceTag parsedValue={fromChat("phone")} value={normalisePhone(draft.phone) ?? draft.phone} />}
            >
              <Input
                id={FIELD_IDS.phone}
                name="phone"
                type="tel"
                inputMode="tel"
                value={draft.phone}
                onChange={(e) => update("phone", e.target.value.slice(0, 20))}
                invalid={Boolean(errorFor("phone"))}
                autoComplete="off"
                placeholder="0321-4567890"
                className={cn("font-mono tabular", ringCls("phone"))}
              />
            </Field>
          </div>
        </div>

        {lookupView ? (
          <div aria-live="polite">
            <ReturningCustomer
              lookup={lookupView}
              savedDiffers={savedDiffers}
              onUseSaved={applySavedDetails}
              onRetry={retryLookup}
            />
          </div>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
          <div className={stepCls} style={order(3)}>
            <Field
              id={FIELD_IDS.city}
              label="City"
              error={errorFor("city")}
              aside={<SourceTag parsedValue={fromChat("city")} value={draft.city} />}
            >
              <Input
                id={FIELD_IDS.city}
                name="city"
                list="cap-city-options"
                value={draft.city}
                onChange={(e) => update("city", e.target.value.slice(0, 60))}
                invalid={Boolean(errorFor("city"))}
                autoComplete="off"
                placeholder="Lahore"
                className={ringCls("city")}
              />
              <datalist id="cap-city-options">
                {CITY_SUGGESTIONS.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </Field>
          </div>
          <div className={stepCls} style={order(2)}>
            <Field
              id={FIELD_IDS.address}
              label="Delivery address"
              error={errorFor("address")}
              aside={<SourceTag parsedValue={fromChat("address")} value={draft.address} />}
            >
              <Textarea
                id={FIELD_IDS.address}
                name="address"
                rows={2}
                value={draft.address}
                onChange={(e) => update("address", e.target.value.slice(0, 300))}
                invalid={Boolean(errorFor("address"))}
                placeholder="House 14, Gali 3, Model Town"
                className={cn("min-h-[72px]", ringCls("address"))}
              />
            </Field>
          </div>
        </div>
      </fieldset>

      <fieldset className={cn("flex flex-col gap-3 border-t border-line pt-5", stepCls)} style={order(4)}>
        <legend className={cn(sectionTitle, "float-left mb-3 w-full")}>
          Items{" "}
          {parsed ? (
            <span className="ml-1 font-sans text-[12px] font-normal normal-case tracking-normal text-muted">
              {parsed.items.length
                ? `${parsed.items.length} read from chat`
                : "none found in chat, add them below"}
            </span>
          ) : null}
        </legend>
        <ItemRows
          items={draft.items}
          fromChat={reveal}
          errorFor={(part, i) => errorFor(`items.${i}.${part}`)}
          listError={errorFor("items")}
          onChange={updateItem}
          onAdd={addItem}
          onRemove={removeItem}
        />
      </fieldset>

      <fieldset
        className={cn("grid gap-4 border-t border-line pt-5 sm:grid-cols-[180px_minmax(0,1fr)]", stepCls)}
        style={order(5)}
      >
        <legend className={cn(sectionTitle, "float-left mb-3 w-full sm:col-span-2")}>Delivery</legend>
        <Field
          id={FIELD_IDS.deliveryFee}
          label="Delivery fee (Rs)"
          error={errorFor("deliveryFee")}
          hint="Charged to the customer"
        >
          <Input
            id={FIELD_IDS.deliveryFee}
            name="deliveryFee"
            inputMode="numeric"
            value={draft.deliveryFee}
            onChange={(e) => {
              const value = digitsOnly(e.target.value, 4);
              setDraft((d) => ({ ...d, deliveryFee: value }));
              markEdited("deliveryFee");
            }}
            invalid={Boolean(errorFor("deliveryFee"))}
            hasHint
            className="font-mono tabular"
          />
        </Field>
        <Field
          id={FIELD_IDS.notes}
          label="Notes"
          optional
          error={errorFor("notes")}
          aside={parsed?.notes ? <SourceTag parsedValue={parsed.notes} value={draft.notes} /> : null}
        >
          <Textarea
            id={FIELD_IDS.notes}
            name="notes"
            rows={2}
            value={draft.notes}
            onChange={(e) => update("notes", e.target.value.slice(0, 1000))}
            invalid={Boolean(errorFor("notes"))}
            placeholder="Size M, call after 5 pm, gift wrap…"
            className="min-h-[72px]"
          />
        </Field>
      </fieldset>

      <div className={cn("flex flex-col gap-4", stepCls)} style={order(6)}>
        <RiskPreview
          risk={risk}
          history={history}
          subtotal={totals.subtotal}
          deliveryFee={totals.deliveryFee}
          total={totals.total}
          missingPrices={totals.missingPrices}
          ready={draft.phone.trim() !== "" || draft.address.trim() !== ""}
        />

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[12.5px] text-muted">
            Saves as <span className="font-medium text-ink-2">Awaiting confirmation</span>. Next: send the
            customer the pakka link.
          </p>
          <span title={canCreate ? undefined : "Your role can't create orders"} className="flex">
            <SubmitButton size="lg" pendingLabel="Saving order…" disabled={!canCreate} className="w-full sm:w-auto">
              Save order
            </SubmitButton>
          </span>
        </div>
      </div>
    </form>
  );
}
