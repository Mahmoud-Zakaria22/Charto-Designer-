import type { Metadata } from "next";
import type { ReactNode } from "react";

import "@charto/design-system/styles.css";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Charto Designer — Data stories, beautifully designed",
    template: "%s · Charto Designer",
  },
  description:
    "Turn spreadsheet data into polished, on-brand charts and presentation-ready stories.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  // Browser extensions (accessibility helpers, Material Design Lite shims and
  // similar) mutate the document element class list before React hydrates.
  // Suppressing the attribute warning on the document shell keeps the console
  // clean without hiding real mismatches inside the application tree.
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="charto-theme" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
