import type { Metadata } from "next";
import { CaptureWorkspace, type CapturePrefill } from "@/components/capture/capture-workspace";
import { requireUser } from "@/lib/auth/session";
import { getCustomer } from "@/lib/orders";
import { can } from "@/lib/permissions";

export const metadata: Metadata = {
  title: "Paste a chat",
};

export default async function CapturePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [user, params] = await Promise.all([requireUser(), searchParams]);
  const startManual = params.mode === "manual";

  // "New order" from a customer page: open manual mode with their saved details filled in.
  let prefill: CapturePrefill | undefined;
  if (typeof params.customer === "string") {
    const customer = await getCustomer(user.shop.id, params.customer);
    if (customer) {
      prefill = {
        customerName: customer.name,
        phone: `${customer.phone.slice(0, 4)}-${customer.phone.slice(4)}`,
        city: customer.city,
        address: customer.address,
      };
    }
  }

  return <CaptureWorkspace canCreate={can(user, "order.create")} startManual={startManual} prefill={prefill} />;
}
