import type { Metadata } from "next";
import { ClipboardPaste, Search, SearchX, Users } from "lucide-react";
import { CustomerList } from "@/components/customers/customer-list";
import { PageHeader } from "@/components/customers/page-header";
import { Button, LinkButton } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { requireUser } from "@/lib/auth/session";
import { customerTrust, listCustomers } from "@/lib/orders";
import { can } from "@/lib/permissions";

export const metadata: Metadata = { title: "Customers" };

type PageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function CustomersPage({ searchParams }: PageProps) {
  const [user, sp] = await Promise.all([requireUser(), searchParams]);
  const raw = Array.isArray(sp.q) ? sp.q[0] : sp.q;
  const q = raw?.trim().slice(0, 80) ?? "";

  const customers = await listCustomers(user.shop.id, { q });
  const showRevenue = can(user, "revenue.view");
  const flagged = customers.filter((c) => {
    const t = customerTrust(c);
    return t === "risky" || t === "watch";
  }).length;

  const summary = q
    ? `${customers.length} ${customers.length === 1 ? "match" : "matches"} for “${q}”.`
    : customers.length === 0
      ? "Everyone who orders from you lands here, with their delivery record."
      : `${customers.length} ${customers.length === 1 ? "buyer" : "buyers"}${
          flagged ? ` · ${flagged} to double-check before shipping` : " · no one flagged"
        }.`;

  return (
    <div className="flex flex-col gap-6">
      <Notice />
      <PageHeader
        eyebrow="Customers"
        title="Your buyers"
        description={summary}
        action={
          <LinkButton href="/app/capture">
            <ClipboardPaste aria-hidden /> Paste a chat
          </LinkButton>
        }
      />

      {customers.length > 0 || q ? (
        <form method="get" role="search" className="flex gap-2">
          <label htmlFor="customer-q" className="sr-only">
            Search customers by name, phone or city
          </label>
          <div className="relative min-w-0 flex-1 sm:max-w-md">
            <Search aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <Input
              id="customer-q"
              name="q"
              type="search"
              defaultValue={q}
              placeholder="Name, phone or city"
              autoComplete="off"
              enterKeyHint="search"
              maxLength={80}
              className="pl-10!"
            />
          </div>
          <Button type="submit" variant="secondary" className="h-11!">
            Search
          </Button>
          {q ? (
            <LinkButton href="/app/customers" variant="ghost" className="h-11!">
              Clear
            </LinkButton>
          ) : null}
        </form>
      ) : null}

      {customers.length > 0 ? (
        <CustomerList customers={customers} showRevenue={showRevenue} />
      ) : q ? (
        <EmptyState
          icon={SearchX}
          title={`No customer matches “${q}”`}
          description="Try part of the phone number (e.g. 0321 or 4567), a first name, or the city."
          action={
            <LinkButton href="/app/customers" variant="secondary">
              Show all customers
            </LinkButton>
          }
        />
      ) : (
        <EmptyState
          icon={Users}
          title="No customers yet"
          description="Paste your first WhatsApp or Instagram order chat. Pakka saves the buyer here and tracks every delivery and return against their number."
          action={
            <LinkButton href="/app/capture">
              <ClipboardPaste aria-hidden /> Capture your first order
            </LinkButton>
          }
        />
      )}
    </div>
  );
}
