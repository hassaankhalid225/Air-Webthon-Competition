import { Check, Minus } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/card";
import { cn } from "@/components/ui/cn";
import { can, type Action } from "@/lib/permissions";

const ACTION_COPY: { action: Action; label: string }[] = [
  { action: "order.create", label: "Paste chats and save new orders" },
  { action: "order.update", label: "Edit orders, send pakka links, move statuses" },
  { action: "order.delete", label: "Delete orders" },
  { action: "revenue.view", label: "See cash collected and revenue" },
  { action: "team.manage", label: "Add or remove team members" },
];

const ROLES = [
  { role: "owner", label: "Owner" },
  { role: "staff", label: "Staff" },
] as const;

/** Role matrix read straight from the permission rules, so it can never drift from what the server enforces. */
export function PermissionsCard() {
  return (
    <Card>
      <CardHeader title="Who can do what" description="Staff handle orders day to day. Money and team stay with you." />
      <table className="w-full text-left text-[13.5px]">
        <caption className="sr-only">Permissions for owner and staff</caption>
        <thead>
          <tr className="border-b border-line">
            <th scope="col" className="pb-2 font-mono text-[10.5px] font-medium uppercase tracking-[0.12em] text-muted">
              Action
            </th>
            {ROLES.map((r) => (
              <th
                key={r.role}
                scope="col"
                className="w-16 pb-2 text-center font-mono text-[10.5px] font-medium uppercase tracking-[0.12em] text-muted"
              >
                {r.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {ACTION_COPY.map(({ action, label }) => (
            <tr key={action}>
              <th scope="row" className="py-2.5 pr-3 font-normal text-ink-2">
                {label}
              </th>
              {ROLES.map(({ role }) => {
                const allowed = can({ role }, action);
                const Icon = allowed ? Check : Minus;
                return (
                  <td key={role} className="py-2.5 text-center">
                    <span
                      className={cn(
                        "inline-grid size-6 place-items-center rounded-full",
                        allowed ? "bg-accent-soft text-accent-soft-ink" : "text-faint",
                      )}
                    >
                      <Icon aria-hidden className="size-3.5" strokeWidth={allowed ? 3 : 2} />
                      <span className="sr-only">{allowed ? "Allowed" : "Not allowed"}</span>
                    </span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}
