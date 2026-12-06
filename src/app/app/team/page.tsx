import type { Metadata } from "next";
import { Lock, UserPlus, UsersRound } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Eyebrow } from "@/components/ui/eyebrow";
import { Notice } from "@/components/ui/notice";
import { AddStaffForm } from "@/components/team/add-staff-form";
import { MemberList } from "@/components/team/member-list";
import { PermissionsCard } from "@/components/team/permissions-card";
import { requireUser } from "@/lib/auth/session";
import { listTeam } from "@/lib/orders";
import { can } from "@/lib/permissions";

export const metadata: Metadata = { title: "Team" };

export default async function TeamPage() {
  const user = await requireUser();
  const members = await listTeam(user.shop.id);
  const canManage = can(user, "team.manage");
  const staffCount = members.filter((m) => m.role === "staff").length;

  return (
    <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-5 lg:gap-7">
      <header>
        <Eyebrow>{user.shop.name}</Eyebrow>
        <h1 className="mt-2 text-[clamp(26px,3.2vw,36px)] font-semibold leading-[1.08] tracking-[-0.035em] text-ink">
          Team
        </h1>
        <p className="mt-1 max-w-[60ch] text-[14px] text-muted">
          Give your helpers their own login so every order shows who captured or moved it.
        </p>
      </header>

      <Notice />

      {!canManage ? (
        <div
          role="note"
          className="flex items-start gap-3 rounded-[var(--radius-card)] border border-line bg-sunken px-4 py-3 text-[14px] text-ink-2"
        >
          <Lock aria-hidden className="mt-0.5 size-4 shrink-0 text-muted" />
          <p>
            You&rsquo;re signed in as staff, so this list is read-only. Ask the shop owner to add or remove team
            members.
          </p>
        </div>
      ) : null}

      <div
        className={
          canManage
            ? "grid items-start gap-4 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-6"
            : "grid max-w-[860px] gap-4 lg:gap-6"
        }
      >
        <Card className="lg:col-start-1">
          <CardHeader
            title="People with access"
            description={`${members.length} ${members.length === 1 ? "login" : "logins"} · ${staffCount} staff`}
          />
          <MemberList members={members} viewerId={user.id} canManage={canManage} />
          {staffCount === 0 ? (
            <EmptyState
              compact
              icon={UsersRound}
              className="mt-4"
              title="Abhi sirf aap hain"
              description={
                canManage
                  ? "No staff yet. Add the person who answers your DMs so they can paste chats and confirm orders."
                  : "No staff logins yet."
              }
              action={
                canManage ? (
                  <a
                    href="#add-staff"
                    className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-accent underline-offset-4 hover:underline"
                  >
                    <UserPlus aria-hidden className="size-4" /> Add your first staff member
                  </a>
                ) : undefined
              }
            />
          ) : null}
        </Card>

        {canManage ? (
          <Card id="add-staff" className="scroll-mt-24 lg:sticky lg:top-8 lg:col-start-2 lg:row-span-2 lg:row-start-1">
            <CardHeader
              title="Add a staff member"
              description="They can capture and update orders, but can't delete orders, see revenue or manage the team."
            />
            <AddStaffForm />
          </Card>
        ) : null}

        <div className="lg:col-start-1">
          <PermissionsCard />
        </div>
      </div>
    </div>
  );
}
