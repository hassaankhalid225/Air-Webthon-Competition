import { ChevronDown, MessageSquareText } from "lucide-react";

/** The original WhatsApp / DM chat the order was parsed from, collapsed by default. */
export function RawChat({ text }: { text: string }) {
  return (
    <details className="group rounded-[var(--radius-card)] border border-line bg-surface shadow-1">
      <summary className="flex cursor-pointer list-none items-center gap-3 rounded-[var(--radius-card)] px-5 py-4 sm:px-6 [&::-webkit-details-marker]:hidden">
        <MessageSquareText aria-hidden className="size-4 text-muted" />
        <span className="flex-1 text-[15px] font-semibold text-ink">Original chat</span>
        <span className="text-[12.5px] text-muted group-open:hidden">Show</span>
        <span className="hidden text-[12.5px] text-muted group-open:inline">Hide</span>
        <ChevronDown aria-hidden className="size-4 text-muted transition-transform group-open:rotate-180" />
      </summary>
      <div className="px-5 pb-5 sm:px-6 sm:pb-6">
        <pre className="max-h-80 overflow-auto whitespace-pre-wrap break-words rounded-[var(--radius-field)] bg-chat p-4 font-sans text-[13.5px] leading-relaxed text-chat-ink">
          {text}
        </pre>
      </div>
    </details>
  );
}
