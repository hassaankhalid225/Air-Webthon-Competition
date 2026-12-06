import { Link2Off } from "lucide-react";
import { PublicFrame } from "@/components/public/public-frame";
import { Eyebrow } from "@/components/ui/eyebrow";

export default function OrderLinkNotFound() {
  return (
    <PublicFrame>
      <div className="flex flex-1 flex-col justify-center py-10">
        <span className="grid size-12 place-items-center rounded-full border border-line bg-surface text-muted">
          <Link2Off aria-hidden className="size-5" />
        </span>
        <Eyebrow className="mt-6">Link not found</Eyebrow>
        <h1 className="mt-2 text-[clamp(28px,8vw,38px)] font-semibold leading-[1.06] tracking-[-0.035em] text-ink">
          Ye link nahi mila.
        </h1>
        <p className="mt-3 max-w-[40ch] text-[15px] leading-relaxed text-muted">
          This order link doesn&rsquo;t exist or was removed by the shop. Please check you opened the full link, or
          message the shop you ordered from and ask them to send it again.
        </p>
        <p className="mt-4 max-w-[40ch] text-[14px] leading-relaxed text-muted">
          Is link se koi order confirm ya cancel nahi hua.
        </p>
      </div>
    </PublicFrame>
  );
}
