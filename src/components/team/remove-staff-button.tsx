"use client";

import { useState } from "react";
import { UserMinus } from "lucide-react";
import { removeStaffAction } from "@/app/app/team/actions";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

/** Remove-staff trigger + confirmation. Success redirects with a notice; failures show inline. */
export function RemoveStaffButton({ userId, name }: { userId: string; name: string }) {
  const [error, setError] = useState<string | null>(null);

  async function remove(formData: FormData) {
    setError(null);
    const result = await removeStaffAction(formData);
    if (result && !result.ok) setError(result.error ?? "Could not remove this team member.");
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <ConfirmDialog
        action={remove}
        fields={{ userId }}
        title={`Remove ${name}?`}
        description={
          <>
            {name} will be signed out and can&rsquo;t log in to your shop again. Orders they created stay as they
            are. You can add them back later with a new password.
          </>
        }
        confirmLabel="Remove staff"
        pendingLabel="Removing…"
        triggerLabel={
          <>
            <UserMinus aria-hidden />
            <span className="hidden sm:inline">Remove</span>
          </>
        }
        triggerAriaLabel={`Remove ${name}`}
        triggerVariant="ghost"
        triggerSize="sm"
        triggerClassName="text-danger! hover:bg-danger-soft hover:text-danger!"
      />
      {error ? (
        <p role="alert" className="max-w-[24ch] text-right text-[12px] font-medium text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
