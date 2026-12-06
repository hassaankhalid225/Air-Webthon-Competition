"use client";

import { useActionState } from "react";
import { BadgeCheck, ExternalLink, MessageCircle } from "lucide-react";
import { markLinkSentAction } from "@/app/app/orders/actions";
import type { OrderStatus } from "@/db/schema";
import { Card } from "@/components/ui/card";
import { Eyebrow } from "@/components/ui/eyebrow";
import { SubmitButton } from "@/components/ui/submit-button";
import { ActionFeedback } from "./action-feedback";
import { CopyLinkField } from "./copy-link-button";

export type ConfirmLinkCardProps = {
  orderId: string;
  status: OrderStatus;
  customerName: string;
  /** Public /c/[token] URL. */
  url: string;
  /** wa.me link with the prefilled confirmation message. */
  waHref: string;
  phoneValid: boolean;
  /** e.g. "3h ago by Bilal" */
  lastSent: string | null;
  /** e.g. "6 Dec, 3:40 pm" when the order was confirmed. */
  confirmedAt: string | null;
  confirmedByCustomer: boolean;
};

export function ConfirmLinkCard({
  orderId,
  status,
  customerName,
  url,
  waHref,
  phoneValid,
  lastSent,
  confirmedAt,
  confirmedByCustomer,
}: ConfirmLinkCardProps) {
  const [state, formAction] = useActionState(markLinkSentAction, null);
  const canSend = status === "new" || status === "awaiting";
  const firstName = customerName.split(/\s+/)[0] || customerName;
  const pakka = confirmedAt && (status === "confirmed" || status === "shipped" || status === "delivered") ? confirmedAt : null;

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Eyebrow>Pakka link</Eyebrow>
          <h2 className="mt-1.5 text-[17px] font-semibold tracking-[-0.01em] text-ink">
            {canSend
              ? `Ask ${firstName} to confirm`
              : pakka
                ? confirmedByCustomer
                  ? `${firstName} confirmed`
                  : "Confirmed by your team"
                : "Link closed"}
          </h2>
          <p className="mt-1 text-[13.5px] leading-relaxed text-muted">
            {canSend
              ? "They open the link, check items and address, and tap “Haan, pakka order”. No login needed."
              : pakka
                ? `Pakka since ${pakka}. The link now shows the order as read-only.`
                : "This order is closed, so the customer can only view it."}
          </p>
        </div>
        {pakka ? (
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-accent-soft text-accent-soft-ink">
            <BadgeCheck aria-hidden className="size-5" />
          </span>
        ) : null}
      </div>

      <CopyLinkField id={`link-${orderId}`} url={url} />

      <ActionFeedback state={state} />

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        {canSend ? (
          <form
            action={formAction}
            // Open WhatsApp inside the click so popup blockers allow it; the action logs it.
            onSubmit={() => window.open(waHref, "_blank", "noopener,noreferrer")}
          >
            <input type="hidden" name="orderId" value={orderId} />
            <SubmitButton pendingLabel="Logging…" className="w-full sm:w-auto">
              <MessageCircle aria-hidden /> Send on WhatsApp
            </SubmitButton>
          </form>
        ) : null}
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full px-4 text-[13.5px] font-medium text-ink-2 hover:bg-sunken hover:text-ink"
        >
          Preview customer page <ExternalLink aria-hidden className="size-3.5" />
          <span className="sr-only">(opens in a new tab)</span>
        </a>
      </div>

      {canSend ? (
        <p className="-mt-2 text-[12.5px] text-muted">
          {lastSent ? `Last sent ${lastSent}. ` : ""}
          {phoneValid
            ? "Opens WhatsApp with a ready message in Roman Urdu."
            : "Phone number looks invalid, WhatsApp will ask you to pick the chat."}
          {status === "new" ? " Order moves to Awaiting." : ""}
        </p>
      ) : null}
    </Card>
  );
}
