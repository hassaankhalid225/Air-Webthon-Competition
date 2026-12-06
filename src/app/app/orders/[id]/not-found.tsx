import { PackageSearch } from "lucide-react";
import { LinkButton } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export default function OrderNotFound() {
  return (
    <EmptyState
      icon={PackageSearch}
      title="Order nahi mila"
      description="This order doesn't exist in your shop. It may have been deleted, or the link is from another shop."
      action={<LinkButton href="/app/orders">Back to orders</LinkButton>}
    />
  );
}
