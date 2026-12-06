/**
 * Reveal choreography for the capture screen, colocated with its components.
 * React hoists and de-duplicates this <style> by href. Timing: scan sweeps the chat,
 * marks land in field order, then draft fields fill in. The global reduced-motion rule
 * collapses every animation to its end state.
 */
const css = `
@keyframes cap-in { to { opacity: 1; transform: none; } }
@keyframes cap-meter { from { transform: scaleX(0); } }
@keyframes cap-mark {
  to {
    background: color-mix(in oklab, var(--accent) 16%, transparent);
    box-shadow: inset 0 -0.14em 0 color-mix(in oklab, var(--accent) 55%, transparent);
  }
}
@keyframes cap-scan {
  0% { opacity: 0; transform: translateY(0); }
  12% { opacity: 1; }
  88% { opacity: 1; }
  100% { opacity: 0; transform: translateY(100%); }
}
@keyframes cap-ring {
  0% { box-shadow: 0 0 0 0 transparent; }
  35% { box-shadow: 0 0 0 4px color-mix(in oklab, var(--accent) 22%, transparent); }
  100% { box-shadow: 0 0 0 0 transparent; }
}

.cap-in {
  opacity: 0;
  transform: translateY(8px);
  animation: cap-in 460ms var(--ease-out-soft) forwards;
  animation-delay: calc(380ms + var(--i, 0) * 90ms);
}
.cap-mark {
  background: transparent;
  color: inherit;
  border-radius: 4px;
  padding: 0 1px;
  margin: 0 -1px;
  animation: cap-mark 460ms var(--ease-out-soft) forwards;
  animation-delay: calc(260ms + var(--i, 0) * 110ms);
}
.cap-scan {
  opacity: 0;
  animation: cap-scan 1000ms var(--ease-out-soft) 60ms forwards;
}
.cap-meter {
  transform-origin: left center;
  animation: cap-meter 900ms var(--ease-out-soft) 250ms both;
}
.cap-ring {
  /* No fill mode: once done the control's own focus ring (box-shadow) is untouched. */
  animation: cap-ring 900ms var(--ease-out-soft);
  animation-delay: calc(520ms + var(--i, 0) * 90ms);
}
@media (prefers-reduced-motion: reduce) {
  .cap-scan { display: none; }
}
`;

export function CaptureStyles() {
  return (
    <style href="pakka-capture-reveal" precedence="medium">
      {css}
    </style>
  );
}
