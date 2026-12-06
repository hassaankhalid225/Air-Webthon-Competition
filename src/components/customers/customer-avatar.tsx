import { cn } from "@/components/ui/cn";
import { initials } from "@/lib/format";


export function CustomerAvatar({ name, size = "md", className }: { name: string; size?: "md" | "lg"; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid shrink-0 place-items-center rounded-full border border-line bg-sunken font-semibold text-ink-2",
        size === "lg" ? "size-14 text-[18px]" : "size-9 text-[12.5px]",
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}
