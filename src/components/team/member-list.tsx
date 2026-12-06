import { UserMinus } from "lucide-react";
import { Avatar, RoleChip } from "@/components/shell/user-panel";
import { buttonClasses } from "@/components/ui/button";
import { formatDate } from "@/lib/format";
import type { TeamMember } from "@/lib/orders";
import { RemoveStaffButton } from "./remove-staff-button";

function blockedReason(member: TeamMember, viewerId: string, canManage: boolean): string | null {
  if (member.id === viewerId) return "You can’t remove yourself";
  if (member.role === "owner") return "The shop owner can’t be removed";
  if (!canManage) return "Only the shop owner can remove team members";
  return null;
}

/** Everyone with a login to this shop. Remove is offered only where it is allowed. */
export function MemberList({
  members,
  viewerId,
  canManage,
}: {
  members: TeamMember[];
  viewerId: string;
  canManage: boolean;
}) {
  return (
    <ul className="-my-1 divide-y divide-line">
      {members.map((m) => {
        const reason = blockedReason(m, viewerId, canManage);
        return (
          <li key={m.id} className="flex items-center gap-3 py-3">
            <Avatar name={m.name} />
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="truncate text-[14px] font-medium text-ink">{m.name}</span>
                {m.id === viewerId ? (
                  <span className="text-[12px] text-muted">(you)</span>
                ) : null}
                <RoleChip role={m.role} />
              </p>
              <p className="mt-0.5 truncate text-[12.5px] text-muted">
                {m.email}
                <span className="hidden sm:inline"> · joined {formatDate(m.createdAt)}</span>
              </p>
            </div>
            {reason ? (
              <span title={reason} className="shrink-0">
                <button
                  type="button"
                  disabled
                  aria-label={`Remove ${m.name} (not allowed: ${reason})`}
                  className={buttonClasses({ variant: "ghost", size: "sm" })}
                >
                  <UserMinus aria-hidden />
                  <span className="hidden sm:inline">Remove</span>
                </button>
              </span>
            ) : (
              <RemoveStaffButton userId={m.id} name={m.name} />
            )}
          </li>
        );
      })}
    </ul>
  );
}
