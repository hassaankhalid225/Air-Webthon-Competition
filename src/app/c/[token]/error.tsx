"use client";

import { useEffect } from "react";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Eyebrow } from "@/components/ui/eyebrow";
import { PublicFrame } from "@/components/public/public-frame";

export default function CustomerOrderError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <PublicFrame>
      <div className="flex flex-1 flex-col justify-center py-10">
        <Eyebrow>Connection problem</Eyebrow>
        <h1 className="mt-2 text-[clamp(28px,8vw,38px)] font-semibold leading-[1.06] tracking-[-0.035em] text-ink">
          Order load nahi ho saka.
        </h1>
        <p className="mt-3 max-w-[40ch] text-[15px] leading-relaxed text-muted">
          We couldn&rsquo;t open your order right now — usually a weak signal. Your order is safe and nothing was
          changed. Please try again.
        </p>
        <Button size="lg" className="mt-7 w-full sm:w-auto" onClick={() => retry()}>
          <RotateCcw aria-hidden /> Try again
        </Button>
      </div>
    </PublicFrame>
  );
}
