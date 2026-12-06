import { UserX } from "lucide-react";
import { LinkButton } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export default function CustomerNotFound() {
  return (
    <EmptyState
      icon={UserX}
      title="Customer not found"
      description="This customer doesn't exist in your shop, or the link is mistyped."
      action={<LinkButton href="/app/customers">Back to customers</LinkButton>}
    />
  );
}
