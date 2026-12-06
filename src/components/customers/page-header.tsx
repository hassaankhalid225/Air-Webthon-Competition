import { Eyebrow } from "@/components/ui/eyebrow";
import { cn } from "@/components/ui/cn";

export function PageHeader({
  eyebrow,
  title,
  description,
  action,
  className,
}: {
  eyebrow: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between", className)}>
      <div className="min-w-0">
        <Eyebrow tone="accent">{eyebrow}</Eyebrow>
        <h1 className="mt-2 text-[clamp(26px,3.2vw,34px)] font-semibold leading-[1.08] tracking-[-0.035em] text-ink">
          {title}
        </h1>
        {description ? <p className="mt-1.5 max-w-[60ch] text-[14.5px] leading-relaxed text-muted">{description}</p> : null}
      </div>
      {action ? <div className="flex shrink-0 gap-2">{action}</div> : null}
    </div>
  );
}
