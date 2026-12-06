import type { Metadata } from "next";
import { ForceLightTheme } from "@/components/public/force-light";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

// Runs before the page paints so a seller previewing the link in dark mode still sees the light receipt.
const FORCE_LIGHT = `document.documentElement.dataset.theme="light";`;

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: FORCE_LIGHT }} />
      <ForceLightTheme />
      {children}
    </>
  );
}
