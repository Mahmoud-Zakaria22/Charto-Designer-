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
  return (
    <html lang="en">
      <body className="charto-theme">{children}</body>
    </html>
  );
}
